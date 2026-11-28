import { randomUUID } from 'node:crypto';
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialAuthAndRoles1732770000000 implements MigrationInterface {
  name = 'InitialAuthAndRoles1732770000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`roles\` (
        \`id\` CHAR(36) NOT NULL,
        \`code\` VARCHAR(50) NOT NULL,
        \`name\` VARCHAR(100) NOT NULL,
        \`description\` TEXT NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_roles_code\` (\`code\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`users\` (
        \`id\` CHAR(36) NOT NULL,
        \`email\` VARCHAR(255) NOT NULL,
        \`password_hash\` VARCHAR(255) NOT NULL,
        \`full_name\` VARCHAR(150) NOT NULL,
        \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
        \`last_login_at\` DATETIME(3) NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_users_email\` (\`email\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`user_roles\` (
        \`id\` CHAR(36) NOT NULL,
        \`user_id\` CHAR(36) NOT NULL,
        \`role_id\` CHAR(36) NOT NULL,
        \`assigned_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`assigned_by\` CHAR(36) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_user_roles_user_role\` (\`user_id\`, \`role_id\`),
        KEY \`idx_user_roles_role_id\` (\`role_id\`),
        CONSTRAINT \`fk_user_roles_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT \`fk_user_roles_role\` FOREIGN KEY (\`role_id\`) REFERENCES \`roles\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const canonicalRoles = [
      {
        code: 'SUPER_ADMIN',
        name: 'Super Admin',
        description:
          'Manage all batches, sub-batches, users, roles, global settings, and platform configuration',
      },
      {
        code: 'EVENT_ADMIN',
        name: 'Event Admin',
        description: 'Manage assigned batches/sub-batches and related content',
      },
      {
        code: 'PARTICIPANT',
        name: 'Participant',
        description:
          'Browse all published information and view own sub-batch assignment when identified',
      },
    ];

    for (const role of canonicalRoles) {
      await queryRunner.query(
        `INSERT IGNORE INTO \`roles\` (\`id\`, \`code\`, \`name\`, \`description\`) VALUES (?, ?, ?, ?)`,
        [randomUUID(), role.code, role.name, role.description],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`user_roles\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`users\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`roles\``);
  }
}
