import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * CONF-01 : preuve du consentement recueilli à l'inscription.
 *
 * Date et version du texte accepté, pour chacun des deux consentements
 * distincts : CGU et politique de confidentialité d'une part, traitement des
 * données de santé (RGPD art. 9) d'autre part. Colonnes nullables : la
 * migration est strictement additive.
 */
export class AddConsentProof1797465700000 implements MigrationInterface {
  name = 'AddConsentProof1797465700000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "termsAcceptedAt" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "termsVersion" character varying(32)`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "privacyVersion" character varying(32)`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "healthDataConsentAt" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "healthDataConsentVersion" character varying(32)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "healthDataConsentVersion"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "healthDataConsentAt"`,
    );
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "privacyVersion"`);
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "termsVersion"`);
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "termsAcceptedAt"`);
  }
}
