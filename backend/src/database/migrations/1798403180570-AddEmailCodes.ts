import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Codes envoyés par e-mail et confirmation de l'adresse.
 *
 * Les comptes déjà créés l'ont été sans confirmation possible : ils sont
 * considérés comme confirmés, sans quoi leurs titulaires ne pourraient plus
 * se connecter.
 */
export class AddEmailCodes1798403180570 implements MigrationInterface {
  name = 'AddEmailCodes1798403180570';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "email_code" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "purpose" character varying(32) NOT NULL, "codeHash" character varying(64), "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "attempts" integer NOT NULL DEFAULT '0', "lastSentAt" TIMESTAMP WITH TIME ZONE NOT NULL, "windowStartedAt" TIMESTAMP WITH TIME ZONE NOT NULL, "sentCount" integer NOT NULL DEFAULT '1', CONSTRAINT "UQ_4829f63eec392aab0c643e633fc" UNIQUE ("userId", "purpose"), CONSTRAINT "PK_d2df8df5dfc4063f18fb7a576da" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "emailVerifiedAt" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(`UPDATE "user" SET "emailVerifiedAt" = now()`);
    await queryRunner.query(
      `ALTER TABLE "email_code" ADD CONSTRAINT "FK_9c81d346ea444b9ff7f38115dc6" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "email_code" DROP CONSTRAINT "FK_9c81d346ea444b9ff7f38115dc6"`,
    );
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "emailVerifiedAt"`);
    await queryRunner.query(`DROP TABLE "email_code"`);
  }
}
