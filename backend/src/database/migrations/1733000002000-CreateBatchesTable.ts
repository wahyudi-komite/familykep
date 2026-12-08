import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBatchesTable1733000002000 implements MigrationInterface {
  name = 'CreateBatchesTable1733000002000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`batches\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`code\` VARCHAR(40) NOT NULL,
        \`name\` VARCHAR(120) NOT NULL,
        \`visit_date\` DATE NOT NULL,
        \`start_time\` VARCHAR(10) NOT NULL,
        \`end_time\` VARCHAR(10) NOT NULL,
        \`quota\` INT NOT NULL DEFAULT 50,
        \`location\` VARCHAR(120) NOT NULL DEFAULT 'ADM Engine Plant',
        \`status\` VARCHAR(20) NOT NULL DEFAULT 'open',
        \`notes\` VARCHAR(255) NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_batches_code\` (\`code\`),
        KEY \`idx_batches_visit_date\` (\`visit_date\`),
        KEY \`idx_batches_status\` (\`status\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`batches\``);
  }
}
