import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateFamilyInfoPages1733000007000 implements MigrationInterface {
  name = 'CreateFamilyInfoPages1733000007000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`family_info_pages\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`page_order\` INT NOT NULL DEFAULT 1,
        \`title\` VARCHAR(120) NULL,
        \`file_path\` VARCHAR(255) NOT NULL,
        \`file_name\` VARCHAR(255) NOT NULL,
        \`mime_type\` VARCHAR(60) NOT NULL,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updated_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        INDEX \`idx_family_info_order\` (\`page_order\`, \`id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`family_info_pages\``);
  }
}
