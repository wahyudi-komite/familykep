import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateParticipantsAndAssignments1732790000000
  implements MigrationInterface
{
  name = 'CreateParticipantsAndAssignments1732790000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`participants\` (
        \`id\` CHAR(36) NOT NULL,
        \`participant_code\` VARCHAR(64) NOT NULL,
        \`full_name\` VARCHAR(150) NOT NULL,
        \`email\` VARCHAR(255) NULL,
        \`phone\` VARCHAR(50) NULL,
        \`department\` VARCHAR(150) NULL,
        \`pin_hash\` VARCHAR(255) NULL,
        \`pin_issued_at\` DATETIME(3) NULL,
        \`pin_issued_by\` CHAR(36) NULL,
        \`status\` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
        \`last_login_at\` DATETIME(3) NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        \`created_by\` CHAR(36) NULL,
        \`updated_by\` CHAR(36) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_participants_code\` (\`participant_code\`),
        KEY \`idx_participants_status\` (\`status\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`participant_assignments\` (
        \`id\` CHAR(36) NOT NULL,
        \`participant_id\` CHAR(36) NOT NULL,
        \`batch_id\` CHAR(36) NOT NULL,
        \`sub_batch_id\` CHAR(36) NOT NULL,
        \`assignment_status\` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
        \`is_current\` TINYINT(1) NOT NULL DEFAULT 1,
        \`assigned_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`assigned_by\` CHAR(36) NULL,
        \`unassigned_at\` DATETIME(3) NULL,
        \`notes\` TEXT NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        KEY \`idx_pa_participant_current\` (\`participant_id\`, \`is_current\`),
        KEY \`idx_pa_sub_batch_status\` (\`sub_batch_id\`, \`assignment_status\`),
        KEY \`idx_pa_batch_sub_batch\` (\`batch_id\`, \`sub_batch_id\`),
        KEY \`idx_pa_sub_batch_batch\` (\`sub_batch_id\`, \`batch_id\`),
        CONSTRAINT \`fk_pa_participant\` FOREIGN KEY (\`participant_id\`) REFERENCES \`participants\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_pa_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_pa_sub_batch_batch\` FOREIGN KEY (\`sub_batch_id\`, \`batch_id\`) REFERENCES \`sub_batches\` (\`id\`, \`batch_id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`participant_assignments\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`participants\``);
  }
}
