import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserChildrenAndAttendance1733000006000 implements MigrationInterface {
  name = 'AddUserChildrenAndAttendance1733000006000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`users\`
      MODIFY COLUMN \`family_status\` VARCHAR(40) NULL,
      ADD COLUMN \`qr_token\` VARCHAR(64) NULL AFTER \`family_status\`,
      ADD COLUMN \`transport_mode\` VARCHAR(60) NULL AFTER \`qr_token\`,
      ADD COLUMN \`declared_children_count\` INT NULL AFTER \`transport_mode\`,
      ADD UNIQUE INDEX \`uq_users_qr_token\` (\`qr_token\`)
    `);

    await queryRunner.query(`
      UPDATE \`users\`
      SET \`qr_token\` = UUID()
      WHERE \`qr_token\` IS NULL
    `);

    await queryRunner.query(`
      CREATE TABLE \`user_children\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`user_id\` INT NOT NULL,
        \`child_order\` INT NOT NULL DEFAULT 1,
        \`name\` VARCHAR(150) NOT NULL,
        \`age_range\` VARCHAR(40) NOT NULL,
        \`is_adult_portion\` TINYINT(1) NOT NULL DEFAULT 0,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        INDEX \`idx_user_children_user\` (\`user_id\`, \`child_order\`),
        CONSTRAINT \`fk_user_children_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`attendance_scans\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`user_id\` INT NOT NULL,
        \`batch_id\` INT NULL,
        \`checkpoint\` VARCHAR(20) NOT NULL,
        \`adult_count\` INT NOT NULL,
        \`child_count\` INT NOT NULL,
        \`scanned_by_user_id\` INT NULL,
        \`scanned_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_attendance_user_batch_checkpoint\` (\`user_id\`, \`batch_id\`, \`checkpoint\`),
        INDEX \`idx_attendance_batch_checkpoint\` (\`batch_id\`, \`checkpoint\`),
        CONSTRAINT \`fk_attendance_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_attendance_batch\` FOREIGN KEY (\`batch_id\`) REFERENCES \`batches\` (\`id\`) ON DELETE SET NULL,
        CONSTRAINT \`fk_attendance_scanned_by\` FOREIGN KEY (\`scanned_by_user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`attendance_scans\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`user_children\``);
    await queryRunner.query(`
      ALTER TABLE \`users\`
      DROP INDEX \`uq_users_qr_token\`,
      DROP COLUMN \`declared_children_count\`,
      DROP COLUMN \`transport_mode\`,
      DROP COLUMN \`qr_token\`
    `);
  }
}
