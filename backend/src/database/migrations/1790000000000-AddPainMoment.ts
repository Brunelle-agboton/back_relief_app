import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Ajoute le moment de la douleur par rapport à la séance.
 *
 * Colonne facultative et sans valeur par défaut : les relevés existants
 * restent à `NULL`, ce qui se lit « moment non renseigné » et non « avant ».
 * Strictement additive, donc réversible sans perte autre que le champ
 * lui-même.
 */
export class AddPainMoment1790000000000 implements MigrationInterface {
  name = 'AddPainMoment1790000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "pain_record" ADD "painMoment" character varying(16)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "pain_record" DROP COLUMN "painMoment"`,
    );
  }
}
