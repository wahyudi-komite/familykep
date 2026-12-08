import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Authentication foundation modelled on Employee Day 2026:
 * username/password users, roles, role-permissions and first-login password
 * change support (`cpasswd`).
 */
export class InitialAuth1733000000000 implements MigrationInterface {
  name = 'InitialAuth1733000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`roles\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`name\` VARCHAR(50) NOT NULL,
        \`description\` VARCHAR(255) NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_roles_name\` (\`name\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`permissions\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`name\` VARCHAR(100) NOT NULL,
        \`description\` VARCHAR(255) NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_permissions_name\` (\`name\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`role_permissions\` (
        \`role_id\` INT NOT NULL,
        \`permission_id\` INT NOT NULL,
        PRIMARY KEY (\`role_id\`, \`permission_id\`),
        KEY \`idx_role_permissions_permission\` (\`permission_id\`),
        CONSTRAINT \`fk_role_permissions_role\` FOREIGN KEY (\`role_id\`) REFERENCES \`roles\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT \`fk_role_permissions_permission\` FOREIGN KEY (\`permission_id\`) REFERENCES \`permissions\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`users\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`username\` VARCHAR(50) NOT NULL,
        \`name\` VARCHAR(150) NOT NULL,
        \`password\` VARCHAR(191) NOT NULL,
        \`salt\` VARCHAR(32) NOT NULL,
        \`role_id\` INT NOT NULL,
        \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
        \`cpasswd\` TINYINT NOT NULL DEFAULT 0,
        \`last_login_at\` DATETIME(3) NULL,
        \`login_count\` INT NOT NULL DEFAULT 0,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_users_username\` (\`username\`),
        KEY \`idx_users_role_id\` (\`role_id\`),
        CONSTRAINT \`fk_users_role\` FOREIGN KEY (\`role_id\`) REFERENCES \`roles\` (\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const roles = [
      {
        name: 'superadmin',
        description:
          'Full platform access, including user and role management and settings',
      },
      {
        name: 'admin',
        description: 'Day-to-day event administration',
      },
      {
        name: 'participant',
        description: 'Read-only access to their own family visit information',
      },
    ];

    for (const role of roles) {
      await queryRunner.query(
        'INSERT IGNORE INTO `roles` (`name`, `description`) VALUES (?, ?)',
        [role.name, role.description],
      );
    }

    const permissions = [
      ['users.read', 'View platform users'],
      ['users.write', 'Create, update and deactivate platform users'],
      ['roles.read', 'View roles and permissions'],
      ['roles.write', 'Manage roles and permissions'],
      ['settings.write', 'Update platform settings'],
      ['profile.read', 'View own profile'],
    ];

    for (const [name, description] of permissions) {
      await queryRunner.query(
        'INSERT IGNORE INTO `permissions` (`name`, `description`) VALUES (?, ?)',
        [name, description],
      );
    }

    await queryRunner.query(`
      INSERT IGNORE INTO \`role_permissions\` (\`role_id\`, \`permission_id\`)
      SELECT r.id, p.id
      FROM \`roles\` r
      CROSS JOIN \`permissions\` p
      WHERE r.name = 'superadmin'
    `);

    await queryRunner.query(`
      INSERT IGNORE INTO \`role_permissions\` (\`role_id\`, \`permission_id\`)
      SELECT r.id, p.id
      FROM \`roles\` r
      CROSS JOIN \`permissions\` p
      WHERE r.name = 'admin'
        AND p.name IN ('users.read', 'users.write', 'roles.read', 'profile.read')
    `);

    await queryRunner.query(`
      INSERT IGNORE INTO \`role_permissions\` (\`role_id\`, \`permission_id\`)
      SELECT r.id, p.id
      FROM \`roles\` r
      CROSS JOIN \`permissions\` p
      WHERE r.name = 'participant'
        AND p.name IN ('profile.read')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS `users`');
    await queryRunner.query('DROP TABLE IF EXISTS `role_permissions`');
    await queryRunner.query('DROP TABLE IF EXISTS `permissions`');
    await queryRunner.query('DROP TABLE IF EXISTS `roles`');
  }
}
