import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBatchDispensasiFiles1733000005000 implements MigrationInterface {
  name = 'AddBatchDispensasiFiles1733000005000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`batches\`
      ADD COLUMN \`dispensasi_file_path\` VARCHAR(255) NULL AFTER \`notes\`,
      ADD COLUMN \`dispensasi_file_name\` VARCHAR(255) NULL AFTER \`dispensasi_file_path\`,
      ADD COLUMN \`dispensasi_uploaded_at\` DATETIME(3) NULL AFTER \`dispensasi_file_name\`,
      ADD COLUMN \`undangan_file_path\` VARCHAR(255) NULL AFTER \`dispensasi_uploaded_at\`,
      ADD COLUMN \`undangan_file_name\` VARCHAR(255) NULL AFTER \`undangan_file_path\`,
      ADD COLUMN \`undangan_uploaded_at\` DATETIME(3) NULL AFTER \`undangan_file_name\`
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`batches\`
      DROP COLUMN \`undangan_uploaded_at\`,
      DROP COLUMN \`undangan_file_name\`,
      DROP COLUMN \`undangan_file_path\`,
      DROP COLUMN \`dispensasi_uploaded_at\`,
      DROP COLUMN \`dispensasi_file_name\`,
      DROP COLUMN \`dispensasi_file_path\`
    `);
  }
}
