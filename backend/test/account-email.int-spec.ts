/**
 * Confirmation de l'adresse e-mail et réinitialisation du mot de passe, contre
 * une vraie base : les limites d'essais et d'envois sont tenues en SQL. Seul
 * l'envoi SMTP est remplacé, par une boîte de réception en mémoire.
 */
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getStorageToken, ThrottlerStorageService } from '@nestjs/throttler';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { buildValidationPipe } from '../src/common/pipes/validation.pipe';
import { MailMessage, MailService } from '../src/modules/mail/mail.service';

const PASSWORD = 'password123';

describe('Codes envoyés par e-mail (base réelle)', () => {
  let app: INestApplication<App>;
  let db: DataSource;
  let email: string;
  let sequence = 0;
  const inbox: MailMessage[] = [];
  const send = jest.fn();

  const post = (path: string, body: object) =>
    request(app.getHttpServer()).post(path).send(body);
  const login = (password = PASSWORD) =>
    post('/user/login', { email, password });
  const settle = () => new Promise((resolve) => setTimeout(resolve, 150));

  /** L'envoi se poursuit après la réponse : attend le n-ième message. */
  const codeFromMail = async (count: number): Promise<string> => {
    for (let i = 0; i < 100 && inbox.length < count; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    expect(inbox).toHaveLength(count);
    expect(inbox[count - 1].to).toBe(email);
    return /\b\d{6}\b/.exec(inbox[count - 1].text)![0];
  };
  const wrong = (code: string) => (code === '000000' ? '111111' : '000000');
  const age = (interval: string) =>
    db.query(
      `UPDATE "email_code" SET "lastSentAt" = "lastSentAt" - $2::interval,
              "windowStartedAt" = "windowStartedAt" - $2::interval,
              "expiresAt" = "expiresAt" - $2::interval
        WHERE "userId" = (SELECT id FROM "user" WHERE email = $1)`,
      [email, interval],
    );

  const register = () =>
    post('/user/register', {
      userName: 'Compte Test',
      email,
      password: PASSWORD,
      acceptTerms: true,
      consentHealthData: true,
    });
  const registerVerified = async () => {
    await register().expect(201);
    const code = await codeFromMail(1);
    await post('/auth/verify-email', { email, code }).expect(200);
    inbox.length = 0;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue({ send })
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(buildValidationPipe());
    await app.init();
    db = app.get(DataSource);
    await db.runMigrations();
  });

  beforeEach(() => {
    app.get<ThrottlerStorageService>(getStorageToken()).storage.clear();
    inbox.length = 0;
    send.mockReset().mockImplementation((message: MailMessage) => {
      inbox.push(message);
      return Promise.resolve();
    });
    email = `code-${Date.now()}-${sequence++}@test.local`;
  });

  afterAll(async () => {
    await app?.close();
  });

  describe("confirmation de l'adresse", () => {
    it('bloque la connexion jusqu’à la saisie du code, utilisable une fois', async () => {
      await register().expect(201);
      const code = await codeFromMail(1);

      const refused = await login().expect(403);
      expect(refused.body).toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
      // Le statut du compte n'est révélé qu'à qui connaît le mot de passe.
      await login('mauvais-mot-de-passe').expect(401);

      await post('/auth/verify-email', { email, code: wrong(code) }).expect(
        400,
      );
      await post('/auth/verify-email', {
        email: email.toUpperCase(),
        code,
      }).expect(200);
      await login().expect(200);
      await post('/auth/verify-email', { email, code }).expect(400);
    });

    it('invalide le code après 5 essais', async () => {
      await register().expect(201);
      const code = await codeFromMail(1);
      for (let i = 0; i < 5; i++) {
        await post('/auth/verify-email', { email, code: wrong(code) }).expect(
          400,
        );
      }
      await post('/auth/verify-email', { email, code }).expect(400);
    });

    it('refuse un code expiré', async () => {
      await register().expect(201);
      const code = await codeFromMail(1);
      await age('16 minutes');
      await post('/auth/verify-email', { email, code }).expect(400);
    });

    it("n'accepte qu'une seule de deux saisies simultanées", async () => {
      await register().expect(201);
      const code = await codeFromMail(1);
      const statuses = await Promise.all(
        [1, 2, 3].map(async () => {
          const res = await post('/auth/verify-email', { email, code });
          return res.status;
        }),
      );
      expect(statuses.sort()).toEqual([200, 400, 400]);
    });

    it('un renvoi attend 60 s et remplace le code précédent', async () => {
      await register().expect(201);
      const first = await codeFromMail(1);

      await post('/auth/resend-verification', { email }).expect(200);
      await settle();
      expect(inbox).toHaveLength(1);

      await age('61 seconds');
      await post('/auth/resend-verification', { email }).expect(200);
      const second = await codeFromMail(2);
      if (first !== second) {
        await post('/auth/verify-email', { email, code: first }).expect(400);
      }
      await post('/auth/verify-email', { email, code: second }).expect(200);
    });

    it('plafonne les envois à 10 par 24 h, puis les rouvre', async () => {
      await register().expect(201);
      await codeFromMail(1);
      await db.query(
        `UPDATE "email_code" SET "sentCount" = 10
          WHERE "userId" = (SELECT id FROM "user" WHERE email = $1)`,
        [email],
      );
      await age('1 hour');
      await post('/auth/resend-verification', { email }).expect(200);
      await settle();
      expect(inbox).toHaveLength(1);

      await age('24 hours');
      await post('/auth/resend-verification', { email }).expect(200);
      await codeFromMail(2);
    });

    it("une panne SMTP ne fait pas échouer l'inscription", async () => {
      send.mockRejectedValue(new Error('SMTP indisponible'));
      await register().expect(201);
      await settle();
      expect(send).toHaveBeenCalledTimes(1);
    });
  });

  describe('mot de passe oublié', () => {
    it('remplace le mot de passe et révoque les sessions ouvertes', async () => {
      await registerVerified();
      const session = await login().expect(200);
      const { access_token, refresh_token } = session.body as {
        access_token: string;
        refresh_token: string;
      };

      await post('/auth/forgot-password', { email }).expect(200);
      const code = await codeFromMail(1);
      await post('/auth/reset-password', {
        email,
        code,
        newPassword: 'court',
      }).expect(400);
      await post('/auth/reset-password', {
        email,
        code,
        newPassword: 'nouveau-mdp',
      }).expect(200);

      await login().expect(401);
      await login('nouveau-mdp').expect(200);
      await request(app.getHttpServer())
        .get('/user/me')
        .set('Authorization', `Bearer ${access_token}`)
        .expect(401);
      await post('/auth/refresh', { refresh_token }).expect(401);
    });

    it("confirme aussi l'adresse d'un compte qui ne l'était pas", async () => {
      await register().expect(201);
      const verification = await codeFromMail(1);
      await post('/auth/forgot-password', { email }).expect(200);
      const code = await codeFromMail(2);

      // Un code ne vaut que pour l'usage auquel il est destiné.
      if (verification !== code) {
        await post('/auth/reset-password', {
          email,
          code: verification,
          newPassword: 'nouveau-mdp',
        }).expect(400);
      }
      await post('/auth/reset-password', {
        email,
        code,
        newPassword: 'nouveau-mdp',
      }).expect(200);
      await login('nouveau-mdp').expect(200);
    });

    it('ne révèle pas si un compte existe', async () => {
      await registerVerified();
      const known = await post('/auth/forgot-password', { email }).expect(200);
      await codeFromMail(1);
      const unknown = await post('/auth/forgot-password', {
        email: 'inconnu@test.local',
      }).expect(200);
      await settle();

      expect(unknown.body).toEqual(known.body);
      expect(inbox).toHaveLength(1);
    });
  });
});
