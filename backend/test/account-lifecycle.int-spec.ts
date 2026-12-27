/**
 * CONF-01 / CONF-02 — test d'intégration du cycle de vie d'un compte :
 * consentement à l'inscription, puis suppression.
 *
 * Contrairement aux tests e2e (services simulés), celui-ci démarre
 * l'application complète contre une vraie base PostgreSQL migrée : c'est la
 * seule façon d'éprouver les règles `ON DELETE` du schéma, dont dépend la
 * suppression. Il exige les variables POSTGRES_* d'une base de test, sur
 * laquelle les migrations sont jouées au démarrage.
 *
 *   npm run test:integration
 */
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getStorageToken, ThrottlerStorageService } from '@nestjs/throttler';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { buildValidationPipe } from '../src/common/pipes/validation.pipe';
import { LEGAL_VERSIONS } from '../src/legal/legal-versions';

describe('CONF-01 / CONF-02 — consentement et suppression de compte (base réelle)', () => {
  let app: INestApplication<App>;
  let db: DataSource;

  const count = async (sql: string, params: unknown[]): Promise<number> => {
    const [row] = (await db.query(sql, params)) as [{ n: string }];
    return Number(row.n);
  };

  /** Crée un compte patient par l'API et renvoie son id et son jeton. */
  const registerAndLogin = async (email: string) => {
    await request(app.getHttpServer())
      .post('/user/register')
      .send({
        userName: 'Compte Test',
        email,
        password: 'password123',
        age: 40,
        poids: 70,
        taille: 175,
        sexe: 'Femme',
        acceptTerms: true,
        consentHealthData: true,
      })
      .expect(201);

    // La confirmation de l'adresse est éprouvée par account-email.int-spec.ts.
    await db.query(
      `UPDATE "user" SET "emailVerifiedAt" = now() WHERE email = $1`,
      [email],
    );

    const login = await request(app.getHttpServer())
      .post('/user/login')
      .send({ email, password: 'password123' })
      .expect(200);
    const token = (login.body as { access_token: string }).access_token;

    const me = await request(app.getHttpServer())
      .get('/user/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    return { id: (me.body as { id: string }).id, token };
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(buildValidationPipe());
    await app.init();

    db = app.get(DataSource);
    await db.runMigrations();
  });

  // L'inscription est limitée à 5 appels par minute : le compteur est remis à
  // zéro entre deux tests plutôt que le plafond relâché.
  beforeEach(() => {
    app.get<ThrottlerStorageService>(getStorageToken()).storage.clear();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('CONF-01 : enregistre en base la preuve des deux consentements', async () => {
    const before = new Date();
    const { id } = await registerAndLogin(
      `consentement-${Date.now()}@test.local`,
    );

    const [row] = (await db.query(
      `SELECT "termsAcceptedAt", "termsVersion", "privacyVersion",
              "healthDataConsentAt", "healthDataConsentVersion"
         FROM "user" WHERE id = $1`,
      [id],
    )) as [Record<string, Date | string>];

    expect(row.termsVersion).toBe(LEGAL_VERSIONS.terms);
    expect(row.privacyVersion).toBe(LEGAL_VERSIONS.privacy);
    expect(row.healthDataConsentVersion).toBe(LEGAL_VERSIONS.healthData);
    expect((row.termsAcceptedAt as Date).getTime()).toBeGreaterThanOrEqual(
      before.getTime() - 1000,
    );
    expect((row.healthDataConsentAt as Date).getTime()).toBeGreaterThanOrEqual(
      before.getTime() - 1000,
    );
  });

  it('CONF-01 : refuse une inscription sans consentement, sans rien écrire en base', async () => {
    const email = `refus-${Date.now()}@test.local`;
    await request(app.getHttpServer())
      .post('/user/register')
      .send({
        userName: 'Refus',
        email,
        password: 'password123',
        acceptTerms: true,
      })
      .expect(400);

    expect(
      await count(`SELECT count(*) AS n FROM "user" WHERE email = $1`, [email]),
    ).toBe(0);
  });

  it('supprime le compte et toutes ses données de santé (204, aucune ligne résiduelle)', async () => {
    const { id, token } = await registerAndLogin(
      `suppression-${Date.now()}@test.local`,
    );
    const auth = { Authorization: `Bearer ${token}` };

    // Données créées par l'API, comme le ferait l'application.
    await request(app.getHttpServer())
      .post('/health/pain')
      .set(auth)
      .send({ painLocation: 'Trapèze', painLevel: 4, painMoment: 'apres' })
      .expect(201);
    await request(app.getHttpServer())
      .put('/health/hydration/today')
      .set(auth)
      .send({ glasses: 2 })
      .expect(200);
    await request(app.getHttpServer())
      .post('/activity')
      .set(auth)
      .send({ type: 'pause_completed', metadata: { lineOrder: 1 } })
      .expect(201);

    // Les notifications et rendez-vous n'ont pas de route patient en V1.
    await db.query(
      `INSERT INTO notification ("title", "description", "date", "userId") VALUES ('Rappel', 'Pause', now(), $1)`,
      [id],
    );
    await db.query(
      `INSERT INTO appointments ("start_at", "end_at", "patient_id") VALUES (now(), now() + interval '30 minutes', $1)`,
      [id],
    );

    const tables = [
      'pain_record',
      'hydration_record',
      'activity',
      'notification',
    ];
    for (const table of tables) {
      expect(
        await count(
          `SELECT count(*) AS n FROM "${table}" WHERE "userId" = $1`,
          [id],
        ),
      ).toBeGreaterThan(0);
    }

    await request(app.getHttpServer()).delete('/user/me').set(auth).expect(204);

    expect(
      await count(`SELECT count(*) AS n FROM "user" WHERE id = $1`, [id]),
    ).toBe(0);
    for (const table of tables) {
      expect(
        await count(
          `SELECT count(*) AS n FROM "${table}" WHERE "userId" = $1`,
          [id],
        ),
      ).toBe(0);
    }
    expect(
      await count(
        `SELECT count(*) AS n FROM appointments WHERE patient_id = $1`,
        [id],
      ),
    ).toBe(0);

    // Le jeton d'un compte supprimé n'ouvre plus rien.
    await request(app.getHttpServer()).get('/user/me').set(auth).expect(401);
  });

  it('DELETE /user/:id sur son propre compte renvoie aussi 204', async () => {
    const { id, token } = await registerAndLogin(
      `suppression-id-${Date.now()}@test.local`,
    );

    await request(app.getHttpServer())
      .delete(`/user/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);

    expect(
      await count(`SELECT count(*) AS n FROM "user" WHERE id = $1`, [id]),
    ).toBe(0);
  });

  it('supprime un compte praticien : créneaux effacés, rendez-vous des patients conservés', async () => {
    const practitioner = await registerAndLogin(
      `praticien-${Date.now()}@test.local`,
    );
    const patient = await registerAndLogin(`patient-${Date.now()}@test.local`);

    const [profile] = (await db.query(
      `INSERT INTO practitioner_profile ("professionalType", "postalCode", "user_id")
       VALUES ('kinesiologue', 'H1H1H1', $1) RETURNING id`,
      [practitioner.id],
    )) as [{ id: string }];
    await db.query(
      `INSERT INTO availabilities ("startTime", "endTime", "timezone", "practitioner_profile_id")
       VALUES (now(), now() + interval '30 minutes', 'America/Montreal', $1)`,
      [profile.id],
    );
    const [appointment] = (await db.query(
      `INSERT INTO appointments ("start_at", "end_at", "patient_id", "practitioner_id")
       VALUES (now(), now() + interval '30 minutes', $1, $2) RETURNING id`,
      [patient.id, profile.id],
    )) as [{ id: string }];

    await request(app.getHttpServer())
      .delete('/user/me')
      .set('Authorization', `Bearer ${practitioner.token}`)
      .expect(204);

    expect(
      await count(
        `SELECT count(*) AS n FROM practitioner_profile WHERE id = $1`,
        [profile.id],
      ),
    ).toBe(0);
    expect(
      await count(
        `SELECT count(*) AS n FROM availabilities WHERE practitioner_profile_id = $1`,
        [profile.id],
      ),
    ).toBe(0);

    // Le patient garde la trace de son rendez-vous, sans praticien rattaché.
    const [kept] = (await db.query(
      `SELECT practitioner_id FROM appointments WHERE id = $1`,
      [appointment.id],
    )) as [{ practitioner_id: string | null }];
    expect(kept.practitioner_id).toBeNull();
  });
});
