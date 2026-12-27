import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { Repository } from 'typeorm';
import { EmailCode, EmailCodePurpose } from './entities/email-code.entity';
import { getJwtSecret } from './jwt.constants';

export const CODE_TTL_MINUTES = 15;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_SENT_PER_DAY = 10;

/**
 * Émission et vérification des codes à 6 chiffres.
 *
 * Un code aussi court ne tient que par ses limites : 5 essais par code et
 * 10 codes par 24 h et par compte, soit au plus 50 essais par jour sur un
 * million de combinaisons, quel que soit le nombre d'adresses IP employées.
 * Ces mêmes limites évitent que l'API serve à inonder une boîte de réception.
 *
 * Les compteurs sont tenus par des requêtes atomiques : des appels simultanés
 * ne peuvent pas les contourner.
 */
@Injectable()
export class EmailCodeService {
  constructor(
    @InjectRepository(EmailCode)
    private readonly repository: Repository<EmailCode>,
  ) {}

  /** Renvoie un nouveau code, ou `null` si la limite d'envoi est atteinte. */
  async issue(
    userId: string,
    purpose: EmailCodePurpose,
  ): Promise<string | null> {
    const code = randomInt(1_000_000).toString().padStart(6, '0');
    const windowExpired = `c."windowStartedAt" <= now() - interval '24 hours'`;

    const rows: unknown[] = await this.repository.query(
      `INSERT INTO "email_code" AS c
         ("userId", "purpose", "codeHash", "expiresAt", "attempts",
          "lastSentAt", "windowStartedAt", "sentCount")
       VALUES ($1, $2, $3, now() + make_interval(mins => $4), 0, now(), now(), 1)
       ON CONFLICT ("userId", "purpose") DO UPDATE SET
         "codeHash" = EXCLUDED."codeHash",
         "expiresAt" = EXCLUDED."expiresAt",
         "attempts" = 0,
         "lastSentAt" = now(),
         "windowStartedAt" = CASE WHEN ${windowExpired} THEN now() ELSE c."windowStartedAt" END,
         "sentCount" = CASE WHEN ${windowExpired} THEN 1 ELSE c."sentCount" + 1 END
       WHERE c."lastSentAt" <= now() - make_interval(secs => $5)
         AND (c."sentCount" < $6 OR ${windowExpired})
       RETURNING c."id"`,
      [
        userId,
        purpose,
        this.hash(userId, purpose, code),
        CODE_TTL_MINUTES,
        RESEND_COOLDOWN_SECONDS,
        MAX_SENT_PER_DAY,
      ],
    );
    return rows.length > 0 ? code : null;
  }

  /** Vérifie un code et le rend inutilisable. Chaque appel compte un essai. */
  async consume(
    userId: string,
    purpose: EmailCodePurpose,
    code: string,
  ): Promise<boolean> {
    // Pour un UPDATE, le pilote renvoie [lignes, nombre de lignes].
    const [rows]: [{ codeHash: string }[], number] =
      await this.repository.query(
        `UPDATE "email_code" SET "attempts" = "attempts" + 1
          WHERE "userId" = $1 AND "purpose" = $2 AND "codeHash" IS NOT NULL
            AND "expiresAt" > now() AND "attempts" < $3
          RETURNING "codeHash"`,
        [userId, purpose, MAX_ATTEMPTS],
      );
    if (rows.length === 0) return false;

    const expected = rows[0].codeHash;
    const actual = this.hash(userId, purpose, code);
    if (!timingSafeEqual(Buffer.from(expected), Buffer.from(actual))) {
      return false;
    }

    // Le filtre sur l'empreinte garantit l'usage unique si deux requêtes
    // présentent le bon code au même instant.
    const { affected } = await this.repository.update(
      { userId, purpose, codeHash: expected },
      { codeHash: null, sentCount: 0 },
    );
    return affected === 1;
  }

  /**
   * Un simple hachage de 6 chiffres s'inverse instantanément : l'empreinte est
   * donc calculée avec une clé absente de la base.
   */
  private hash(
    userId: string,
    purpose: EmailCodePurpose,
    code: string,
  ): string {
    return createHmac('sha256', getJwtSecret())
      .update(`email-code:${purpose}:${userId}:${code}`)
      .digest('hex');
  }
}
