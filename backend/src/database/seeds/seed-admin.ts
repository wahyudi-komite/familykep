import 'dotenv/config';
import 'reflect-metadata';
import bcrypt from 'bcryptjs';
import { RoleCode } from '../../common/enums/domain.enums.js';
import { RoleEntity } from '../../roles/entities/role.entity.js';
import { UserRoleEntity } from '../../users/entities/user-role.entity.js';
import { UserEntity } from '../../users/entities/user.entity.js';
import AppDataSource from '../data-source.js';

async function seedSuperAdmin(): Promise<void> {
  const email = (process.env['SEED_SUPER_ADMIN_EMAIL'] ?? '')
    .trim()
    .toLowerCase();
  const password = process.env['SEED_SUPER_ADMIN_PASSWORD'] ?? '';
  const fullName = (
    process.env['SEED_SUPER_ADMIN_NAME'] ?? 'Super Admin'
  ).trim();

  if (!email || !password) {
    throw new Error(
      'SEED_SUPER_ADMIN_EMAIL and SEED_SUPER_ADMIN_PASSWORD must be set in .env',
    );
  }

  await AppDataSource.initialize();

  try {
    await AppDataSource.transaction(async (manager) => {
      const roleRepo = manager.getRepository(RoleEntity);
      const userRepo = manager.getRepository(UserEntity);
      const userRoleRepo = manager.getRepository(UserRoleEntity);

      const superAdminRole = await roleRepo.findOne({
        where: { code: RoleCode.SUPER_ADMIN },
      });
      if (!superAdminRole) {
        throw new Error(
          'SUPER_ADMIN role not found. Run `npm run migration:run` first.',
        );
      }

      let user = await userRepo.findOne({ where: { email } });
      if (!user) {
        const passwordHash = await bcrypt.hash(password, 12);
        user = await userRepo.save(
          userRepo.create({
            email,
            fullName,
            passwordHash,
            isActive: true,
          }),
        );
        console.log(`Created Super Admin user: ${email}`);
      } else {
        console.log(`Super Admin user already exists: ${email}`);
      }

      const existingLink = await userRoleRepo.findOne({
        where: { userId: user.id, roleId: superAdminRole.id },
      });
      if (!existingLink) {
        await userRoleRepo.save(
          userRoleRepo.create({
            userId: user.id,
            roleId: superAdminRole.id,
            assignedAt: new Date(),
            assignedBy: null,
          }),
        );
        console.log(`Assigned SUPER_ADMIN role to ${email}`);
      }
    });
  } finally {
    await AppDataSource.destroy();
  }
}

await seedSuperAdmin();
