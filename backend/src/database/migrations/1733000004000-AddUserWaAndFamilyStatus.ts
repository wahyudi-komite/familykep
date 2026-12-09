import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserWaAndFamilyStatus1733000004000 implements MigrationInterface {
  name = 'AddUserWaAndFamilyStatus1733000004000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`users\`
      ADD COLUMN \`wa\` VARCHAR(30) NULL AFTER \`name\`,
      ADD COLUMN \`family_status\` VARCHAR(10) NULL AFTER \`wa\`
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`users\`
      DROP COLUMN \`family_status\`,
      DROP COLUMN \`wa\`
    `);
  }
}
