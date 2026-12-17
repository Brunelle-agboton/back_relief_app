import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * CONF-02 : la suppression de compte échouait en base.
 *
 * La migration initiale créait toutes les clés étrangères vers `user` en
 * `ON DELETE NO ACTION`. Dès qu'un utilisateur avait saisi une douleur, un
 * verre d'eau ou reçu une notification, `DELETE /user/:id` violait une
 * contrainte d'intégrité et renvoyait 500 : la route existait, mais ne
 * fonctionnait pas (Apple 5.1.1(v), RGPD art. 17, Loi 25).
 *
 * La cohérence est garantie par le schéma et non par le code applicatif : un
 * autre chemin de suppression ne pourra pas laisser de données de santé
 * orphelines.
 *
 * Au-delà des six contraintes vers `user`, deux contraintes vers
 * `practitioner_profile` sont corrigées : ce profil cascade déjà avec le
 * compte, mais ses créneaux et rendez-vous bloquaient à leur tour la
 * suppression d'un compte praticien.
 */
type Rule = 'CASCADE' | 'SET NULL' | 'NO ACTION';

interface ForeignKey {
  table: string;
  name: string;
  column: string;
  references: string;
  target: Rule;
}

const FOREIGN_KEYS: ForeignKey[] = [
  // Données de santé et d'usage : supprimées avec le compte.
  {
    table: 'pain_record',
    name: 'FK_2e50921423e681c4e2956e4d39f',
    column: 'userId',
    references: 'user',
    target: 'CASCADE',
  },
  {
    table: 'hydration_record',
    name: 'FK_e093b813e2b790c875710de0be5',
    column: 'userId',
    references: 'user',
    target: 'CASCADE',
  },
  {
    table: 'activity',
    name: 'FK_3571467bcbe021f66e2bdce96ea',
    column: 'userId',
    references: 'user',
    target: 'CASCADE',
  },
  {
    table: 'notification',
    name: 'FK_1ced25315eb974b73391fb1c81b',
    column: 'userId',
    references: 'user',
    target: 'CASCADE',
  },
  {
    table: 'appointments',
    name: 'FK_3330f054416745deaa2cc130700',
    column: 'patient_id',
    references: 'user',
    target: 'CASCADE',
  },
  // Simple trace de l'auteur d'une annulation.
  {
    table: 'appointments',
    name: 'FK_671b4499922315bccf6c4fa8c65',
    column: 'cancelled_by',
    references: 'user',
    target: 'SET NULL',
  },
  // Compte praticien : ses créneaux disparaissent, les rendez-vous des
  // patients sont conservés sans praticien rattaché.
  {
    table: 'availabilities',
    name: 'FK_951bd56761c36bc0fa35f4cba60',
    column: 'practitioner_profile_id',
    references: 'practitioner_profile',
    target: 'CASCADE',
  },
  {
    table: 'appointments',
    name: 'FK_4fa766bb5981c57e19e9709cfb8',
    column: 'practitioner_id',
    references: 'practitioner_profile',
    target: 'SET NULL',
  },
];

async function setRule(
  queryRunner: QueryRunner,
  fk: ForeignKey,
  rule: Rule,
): Promise<void> {
  await queryRunner.query(
    `ALTER TABLE "${fk.table}" DROP CONSTRAINT "${fk.name}"`,
  );
  await queryRunner.query(
    `ALTER TABLE "${fk.table}" ADD CONSTRAINT "${fk.name}" FOREIGN KEY ("${fk.column}") ` +
      `REFERENCES "${fk.references}"("id") ON DELETE ${rule} ON UPDATE NO ACTION`,
  );
}

export class CascadeAccountDeletion1797465600000 implements MigrationInterface {
  name = 'CascadeAccountDeletion1797465600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const fk of FOREIGN_KEYS) {
      await setRule(queryRunner, fk, fk.target);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const fk of [...FOREIGN_KEYS].reverse()) {
      await setRule(queryRunner, fk, 'NO ACTION');
    }
  }
}
