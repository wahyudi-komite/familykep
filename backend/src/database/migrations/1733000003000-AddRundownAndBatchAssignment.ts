import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRundownAndBatchAssignment1733000003000
  implements MigrationInterface
{
  name = 'AddRundownAndBatchAssignment1733000003000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`batch_rundowns\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`batch_id\` INT NOT NULL,
        \`title\` VARCHAR(150) NOT NULL,
        \`description\` VARCHAR(500) NULL,
        \`start_time\` VARCHAR(5) NOT NULL,
        \`end_time\` VARCHAR(5) NOT NULL,
        \`pic\` VARCHAR(120) NULL,
        \`location\` VARCHAR(120) NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        KEY \`idx_batch_rundowns_batch_start\` (\`batch_id\`, \`start_time\`),
        CONSTRAINT \`fk_batch_rundowns_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      ALTER TABLE \`users\`
        ADD COLUMN \`batch_id\` INT NULL AFTER \`role_id\`,
        ADD KEY \`idx_users_batch\` (\`batch_id\`),
        ADD CONSTRAINT \`fk_users_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE SET NULL ON UPDATE CASCADE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`users\`
        DROP FOREIGN KEY \`fk_users_batch\`,
        DROP KEY \`idx_users_batch\`,
        DROP COLUMN \`batch_id\`
    `);

    await queryRunner.query(`DROP TABLE IF EXISTS \`batch_rundowns\``);
  }
}
