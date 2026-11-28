import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDomainFoundation1732780000000 implements MigrationInterface {
  name = 'CreateDomainFoundation1732780000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`batches\` (
        \`id\` CHAR(36) NOT NULL,
        \`code\` VARCHAR(64) NOT NULL,
        \`name\` VARCHAR(200) NOT NULL,
        \`description\` TEXT NULL,
        \`event_concept\` TEXT NULL,
        \`cover_media_id\` CHAR(36) NULL,
        \`date_start\` DATE NULL,
        \`date_end\` DATE NULL,
        \`timezone\` VARCHAR(64) NOT NULL DEFAULT 'Asia/Jakarta',
        \`status\` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
        \`is_active\` TINYINT(1) NOT NULL DEFAULT 0,
        \`show_in_active_home\` TINYINT(1) NOT NULL DEFAULT 0,
        \`is_public_archive\` TINYINT(1) NOT NULL DEFAULT 0,
        \`active_changed_at\` DATETIME(3) NULL,
        \`active_changed_by\` CHAR(36) NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        \`created_by\` CHAR(36) NULL,
        \`updated_by\` CHAR(36) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_batches_code\` (\`code\`),
        KEY \`idx_batches_home\` (\`status\`, \`is_active\`, \`show_in_active_home\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`sub_batches\` (
        \`id\` CHAR(36) NOT NULL,
        \`batch_id\` CHAR(36) NOT NULL,
        \`code\` VARCHAR(64) NOT NULL,
        \`name\` VARCHAR(200) NOT NULL,
        \`description\` TEXT NULL,
        \`event_concept_override\` TEXT NULL,
        \`event_date\` DATE NULL,
        \`start_time\` TIME NULL,
        \`end_time\` TIME NULL,
        \`venue\` VARCHAR(255) NULL,
        \`capacity\` INT NULL,
        \`status\` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
        \`is_active\` TINYINT(1) NOT NULL DEFAULT 0,
        \`show_in_active_home\` TINYINT(1) NOT NULL DEFAULT 0,
        \`display_order\` INT NOT NULL DEFAULT 0,
        \`active_changed_at\` DATETIME(3) NULL,
        \`active_changed_by\` CHAR(36) NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        \`created_by\` CHAR(36) NULL,
        \`updated_by\` CHAR(36) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_sub_batches_batch_code\` (\`batch_id\`, \`code\`),
        UNIQUE KEY \`uq_sub_batches_id_batch\` (\`id\`, \`batch_id\`),
        KEY \`idx_sub_batches_home\` (\`status\`, \`is_active\`, \`show_in_active_home\`),
        KEY \`idx_sub_batches_batch_order\` (\`batch_id\`, \`display_order\`),
        CONSTRAINT \`fk_sub_batches_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`admin_scopes\` (
        \`id\` CHAR(36) NOT NULL,
        \`user_id\` CHAR(36) NOT NULL,
        \`batch_id\` CHAR(36) NOT NULL,
        \`sub_batch_id\` CHAR(36) NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`created_by\` CHAR(36) NULL,
        PRIMARY KEY (\`id\`),
        KEY \`idx_admin_scopes_user_batch\` (\`user_id\`, \`batch_id\`),
        KEY \`idx_admin_scopes_batch\` (\`batch_id\`),
        KEY \`idx_admin_scopes_sub_batch_batch\` (\`sub_batch_id\`, \`batch_id\`),
        CONSTRAINT \`fk_admin_scopes_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_admin_scopes_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_admin_scopes_sub_batch\` FOREIGN KEY (\`sub_batch_id\`, \`batch_id\`) REFERENCES \`sub_batches\` (\`id\`, \`batch_id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`platform_settings\` (
        \`setting_key\` VARCHAR(100) NOT NULL,
        \`value_json\` JSON NOT NULL,
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        \`updated_by\` CHAR(36) NULL,
        PRIMARY KEY (\`setting_key\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`audit_logs\` (
        \`id\` CHAR(36) NOT NULL,
        \`actor_user_id\` CHAR(36) NULL,
        \`actor_role\` VARCHAR(50) NULL,
        \`action\` VARCHAR(100) NOT NULL,
        \`entity_type\` VARCHAR(64) NOT NULL,
        \`entity_id\` VARCHAR(64) NOT NULL,
        \`change_summary\` JSON NULL,
        \`ip_address\` VARCHAR(64) NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        KEY \`idx_audit_logs_entity\` (\`entity_type\`, \`entity_id\`),
        KEY \`idx_audit_logs_actor\` (\`actor_user_id\`, \`created_at\`),
        KEY \`idx_audit_logs_created\` (\`created_at\`),
        CONSTRAINT \`fk_audit_logs_actor\` FOREIGN KEY (\`actor_user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(
      `INSERT IGNORE INTO \`platform_settings\` (\`setting_key\`, \`value_json\`) VALUES (?, ?)`,
      [
        'home_empty_state',
        JSON.stringify({
          title: 'Belum ada sesi acara aktif saat ini',
          message:
            'Silakan lihat katalog All Batches untuk melihat daftar batch yang telah dipublikasikan.',
        }),
      ],
    );

    await queryRunner.query(
      `INSERT IGNORE INTO \`platform_settings\` (\`setting_key\`, \`value_json\`) VALUES (?, ?)`,
      ['default_timezone', JSON.stringify({ timezone: 'Asia/Jakarta' })],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`audit_logs\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`platform_settings\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`admin_scopes\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`sub_batches\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`batches\``);
  }
}
