import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEventContentTables1732800000000
  implements MigrationInterface
{
  name = 'CreateEventContentTables1732800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`media_assets\` (
        \`id\` CHAR(36) NOT NULL,
        \`storage_key\` VARCHAR(255) NOT NULL,
        \`original_name\` VARCHAR(255) NOT NULL,
        \`mime_type\` VARCHAR(128) NOT NULL,
        \`size_bytes\` INT NOT NULL,
        \`public_url\` VARCHAR(500) NOT NULL,
        \`alt_text\` VARCHAR(255) NULL,
        \`scope_type\` VARCHAR(20) NOT NULL DEFAULT 'GLOBAL',
        \`batch_id\` CHAR(36) NULL,
        \`sub_batch_id\` CHAR(36) NULL,
        \`uploaded_by\` CHAR(36) NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_media_storage_key\` (\`storage_key\`),
        KEY \`idx_media_scope\` (\`scope_type\`, \`batch_id\`, \`sub_batch_id\`),
        CONSTRAINT \`fk_media_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_media_sub_batch\` FOREIGN KEY (\`sub_batch_id\`, \`batch_id\`) REFERENCES \`sub_batches\` (\`id\`, \`batch_id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`agenda_items\` (
        \`id\` CHAR(36) NOT NULL,
        \`scope_type\` VARCHAR(20) NOT NULL,
        \`batch_id\` CHAR(36) NULL,
        \`sub_batch_id\` CHAR(36) NULL,
        \`title\` VARCHAR(200) NOT NULL,
        \`description\` TEXT NULL,
        \`start_time\` TIME NOT NULL,
        \`end_time\` TIME NULL,
        \`location\` VARCHAR(255) NULL,
        \`phase_category\` VARCHAR(100) NULL,
        \`icon_or_media_id\` VARCHAR(100) NULL,
        \`display_order\` INT NOT NULL DEFAULT 0,
        \`status\` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
        \`is_placeholder\` TINYINT(1) NOT NULL DEFAULT 0,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        \`created_by\` CHAR(36) NULL,
        \`updated_by\` CHAR(36) NULL,
        PRIMARY KEY (\`id\`),
        KEY \`idx_agenda_scope\` (\`scope_type\`, \`batch_id\`, \`sub_batch_id\`, \`status\`),
        CONSTRAINT \`fk_agenda_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_agenda_sub_batch\` FOREIGN KEY (\`sub_batch_id\`, \`batch_id\`) REFERENCES \`sub_batches\` (\`id\`, \`batch_id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`factory_routes\` (
        \`id\` CHAR(36) NOT NULL,
        \`scope_type\` VARCHAR(20) NOT NULL,
        \`batch_id\` CHAR(36) NULL,
        \`sub_batch_id\` CHAR(36) NULL,
        \`title\` VARCHAR(200) NOT NULL,
        \`description\` TEXT NULL,
        \`map_media_id\` CHAR(36) NULL,
        \`safety_notice\` TEXT NULL,
        \`is_verified\` TINYINT(1) NOT NULL DEFAULT 0,
        \`display_order\` INT NOT NULL DEFAULT 0,
        \`status\` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
        \`is_placeholder\` TINYINT(1) NOT NULL DEFAULT 0,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        \`created_by\` CHAR(36) NULL,
        \`updated_by\` CHAR(36) NULL,
        PRIMARY KEY (\`id\`),
        KEY \`idx_routes_scope\` (\`scope_type\`, \`batch_id\`, \`sub_batch_id\`, \`status\`),
        CONSTRAINT \`fk_routes_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_routes_sub_batch\` FOREIGN KEY (\`sub_batch_id\`, \`batch_id\`) REFERENCES \`sub_batches\` (\`id\`, \`batch_id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`factory_route_stops\` (
        \`id\` CHAR(36) NOT NULL,
        \`factory_route_id\` CHAR(36) NOT NULL,
        \`title\` VARCHAR(200) NOT NULL,
        \`description\` TEXT NULL,
        \`visitor_instructions\` TEXT NULL,
        \`estimated_duration_minutes\` INT NULL,
        \`image_media_id\` CHAR(36) NULL,
        \`map_coord_x\` DECIMAL(6,2) NULL,
        \`map_coord_y\` DECIMAL(6,2) NULL,
        \`display_order\` INT NOT NULL DEFAULT 0,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        KEY \`idx_route_stops_order\` (\`factory_route_id\`, \`display_order\`),
        CONSTRAINT \`fk_route_stops_route\` FOREIGN KEY (\`factory_route_id\`) REFERENCES \`factory_routes\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`preparation_items\` (
        \`id\` CHAR(36) NOT NULL,
        \`scope_type\` VARCHAR(20) NOT NULL,
        \`batch_id\` CHAR(36) NULL,
        \`sub_batch_id\` CHAR(36) NULL,
        \`title\` VARCHAR(200) NOT NULL,
        \`explanation\` TEXT NULL,
        \`category\` VARCHAR(40) NOT NULL DEFAULT 'OTHER',
        \`is_mandatory\` TINYINT(1) NOT NULL DEFAULT 0,
        \`display_order\` INT NOT NULL DEFAULT 0,
        \`status\` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
        \`is_placeholder\` TINYINT(1) NOT NULL DEFAULT 0,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        \`created_by\` CHAR(36) NULL,
        \`updated_by\` CHAR(36) NULL,
        PRIMARY KEY (\`id\`),
        KEY \`idx_prep_scope\` (\`scope_type\`, \`batch_id\`, \`sub_batch_id\`, \`status\`),
        CONSTRAINT \`fk_prep_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_prep_sub_batch\` FOREIGN KEY (\`sub_batch_id\`, \`batch_id\`) REFERENCES \`sub_batches\` (\`id\`, \`batch_id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`information_pages\` (
        \`id\` CHAR(36) NOT NULL,
        \`scope_type\` VARCHAR(20) NOT NULL,
        \`batch_id\` CHAR(36) NULL,
        \`sub_batch_id\` CHAR(36) NULL,
        \`slug\` VARCHAR(100) NOT NULL,
        \`category\` VARCHAR(40) NOT NULL DEFAULT 'OVERVIEW',
        \`title\` VARCHAR(200) NOT NULL,
        \`body_markdown\` TEXT NOT NULL,
        \`display_order\` INT NOT NULL DEFAULT 0,
        \`status\` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
        \`is_placeholder\` TINYINT(1) NOT NULL DEFAULT 0,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        \`created_by\` CHAR(36) NULL,
        \`updated_by\` CHAR(36) NULL,
        PRIMARY KEY (\`id\`),
        KEY \`idx_info_scope\` (\`scope_type\`, \`batch_id\`, \`sub_batch_id\`, \`status\`),
        KEY \`idx_info_slug_scope\` (\`slug\`, \`scope_type\`),
        CONSTRAINT \`fk_info_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_info_sub_batch\` FOREIGN KEY (\`sub_batch_id\`, \`batch_id\`) REFERENCES \`sub_batches\` (\`id\`, \`batch_id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`parking_information\` (
        \`id\` CHAR(36) NOT NULL,
        \`scope_type\` VARCHAR(20) NOT NULL,
        \`batch_id\` CHAR(36) NULL,
        \`sub_batch_id\` CHAR(36) NULL,
        \`title\` VARCHAR(200) NOT NULL,
        \`description\` TEXT NULL,
        \`entry_gate\` VARCHAR(150) NULL,
        \`arrival_guidance\` TEXT NULL,
        \`notes\` TEXT NULL,
        \`map_media_id\` CHAR(36) NULL,
        \`display_order\` INT NOT NULL DEFAULT 0,
        \`status\` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
        \`is_placeholder\` TINYINT(1) NOT NULL DEFAULT 0,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        \`created_by\` CHAR(36) NULL,
        \`updated_by\` CHAR(36) NULL,
        PRIMARY KEY (\`id\`),
        KEY \`idx_parking_scope\` (\`scope_type\`, \`batch_id\`, \`sub_batch_id\`, \`status\`),
        CONSTRAINT \`fk_parking_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_parking_sub_batch\` FOREIGN KEY (\`sub_batch_id\`, \`batch_id\`) REFERENCES \`sub_batches\` (\`id\`, \`batch_id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`activities\` (
        \`id\` CHAR(36) NOT NULL,
        \`scope_type\` VARCHAR(20) NOT NULL,
        \`batch_id\` CHAR(36) NULL,
        \`sub_batch_id\` CHAR(36) NULL,
        \`title\` VARCHAR(200) NOT NULL,
        \`description\` TEXT NULL,
        \`schedule_text\` VARCHAR(200) NULL,
        \`location\` VARCHAR(255) NULL,
        \`target_audience\` VARCHAR(200) NULL,
        \`image_media_id\` CHAR(36) NULL,
        \`linked_agenda_item_id\` CHAR(36) NULL,
        \`display_order\` INT NOT NULL DEFAULT 0,
        \`status\` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
        \`is_placeholder\` TINYINT(1) NOT NULL DEFAULT 0,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        \`created_by\` CHAR(36) NULL,
        \`updated_by\` CHAR(36) NULL,
        PRIMARY KEY (\`id\`),
        KEY \`idx_activities_scope\` (\`scope_type\`, \`batch_id\`, \`sub_batch_id\`, \`status\`),
        CONSTRAINT \`fk_activities_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_activities_sub_batch\` FOREIGN KEY (\`sub_batch_id\`, \`batch_id\`) REFERENCES \`sub_batches\` (\`id\`, \`batch_id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_activities_agenda\` FOREIGN KEY (\`linked_agenda_item_id\`) REFERENCES \`agenda_items\` (\`id\`) ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`emergency_contacts\` (
        \`id\` CHAR(36) NOT NULL,
        \`scope_type\` VARCHAR(20) NOT NULL,
        \`batch_id\` CHAR(36) NULL,
        \`sub_batch_id\` CHAR(36) NULL,
        \`label\` VARCHAR(150) NOT NULL,
        \`contact_type\` VARCHAR(20) NOT NULL DEFAULT 'EMERGENCY',
        \`phone_number\` VARCHAR(64) NOT NULL,
        \`instructions\` TEXT NULL,
        \`is_verified\` TINYINT(1) NOT NULL DEFAULT 0,
        \`display_order\` INT NOT NULL DEFAULT 0,
        \`status\` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
        \`is_placeholder\` TINYINT(1) NOT NULL DEFAULT 0,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        \`created_by\` CHAR(36) NULL,
        \`updated_by\` CHAR(36) NULL,
        PRIMARY KEY (\`id\`),
        KEY \`idx_emergency_scope\` (\`scope_type\`, \`batch_id\`, \`sub_batch_id\`, \`status\`),
        CONSTRAINT \`fk_emergency_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_emergency_sub_batch\` FOREIGN KEY (\`sub_batch_id\`, \`batch_id\`) REFERENCES \`sub_batches\` (\`id\`, \`batch_id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`announcements\` (
        \`id\` CHAR(36) NOT NULL,
        \`scope_type\` VARCHAR(20) NOT NULL,
        \`batch_id\` CHAR(36) NULL,
        \`sub_batch_id\` CHAR(36) NULL,
        \`target_participant_id\` CHAR(36) NULL,
        \`title\` VARCHAR(200) NOT NULL,
        \`message\` TEXT NOT NULL,
        \`priority\` VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
        \`is_pinned\` TINYINT(1) NOT NULL DEFAULT 0,
        \`publish_at\` DATETIME(3) NULL,
        \`expire_at\` DATETIME(3) NULL,
        \`attachment_media_id\` CHAR(36) NULL,
        \`display_order\` INT NOT NULL DEFAULT 0,
        \`status\` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        \`created_by\` CHAR(36) NULL,
        \`updated_by\` CHAR(36) NULL,
        PRIMARY KEY (\`id\`),
        KEY \`idx_ann_scope\` (\`scope_type\`, \`batch_id\`, \`sub_batch_id\`, \`status\`),
        CONSTRAINT \`fk_ann_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_ann_sub_batch\` FOREIGN KEY (\`sub_batch_id\`, \`batch_id\`) REFERENCES \`sub_batches\` (\`id\`, \`batch_id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_ann_participant\` FOREIGN KEY (\`target_participant_id\`) REFERENCES \`participants\` (\`id\`) ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`announcements\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`emergency_contacts\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`activities\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`parking_information\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`information_pages\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`preparation_items\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`factory_route_stops\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`factory_routes\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`agenda_items\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`media_assets\``);
  }
}
