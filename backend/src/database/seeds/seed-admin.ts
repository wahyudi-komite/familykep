import 'dotenv/config';
import 'reflect-metadata';
import { randomBytes } from 'node:crypto';
import { RoleEntity } from '../../roles/entities/role.entity.js';
import { UserEntity } from '../../users/entities/user.entity.js';
import { PasswordHashService } from '../../auth/services/password-hash.service.js';
import AppDataSource from '../data-source.js';

async function seedAdmin(): Promise<void> {
  const username = (
    process.env['SEED_ADMIN_USERNAME'] ??
    process.env['SEED_SUPER_ADMIN_EMAIL'] ??
    'superadmin'
  )
    .trim()
    .toLowerCase();

  const password =
    process.env['SEED_ADMIN_PASSWORD'] ??
    process.env['SEED_SUPER_ADMIN_PASSWORD'] ??
    '';

  const name = (
    process.env['SEED_ADMIN_NAME'] ??
    process.env['SEED_SUPER_ADMIN_NAME'] ??
    'Super Admin'
  ).trim();

  if (!username || !password) {
    throw new Error(
      'SEED_ADMIN_USERNAME and SEED_ADMIN_PASSWORD must be set in .env',
    );
  }

  if (password.length < 8) {
    throw new Error('SEED_ADMIN_PASSWORD must be at least 8 characters');
  }

  await AppDataSource.initialize();

  try {
    await AppDataSource.transaction(async (manager) => {
      const roleRepo = manager.getRepository(RoleEntity);
      const userRepo = manager.getRepository(UserEntity);

      const superAdminRole = await roleRepo.findOne({
        where: { name: 'superadmin' },
      });
      if (!superAdminRole) {
        throw new Error(
          'superadmin role not found. Run `npm run migration:run` first.',
        );
      }

      const existing = await userRepo.findOne({ where: { username } });
      if (existing) {
        existing.role = superAdminRole;
        existing.isActive = true;
        await userRepo.save(existing);
        console.log(`Admin user already exists: ${username}`);
        return;
      }

      const passwordHashService = new PasswordHashService();
      const salt = randomBytes(8).toString('hex');
      const passwordHash = await passwordHashService.hashWithSalt(
        password,
        salt,
      );

      await userRepo.save(
        userRepo.create({
          username,
          name,
          password: passwordHash,
          salt,
          role: superAdminRole,
          isActive: true,
          cpasswd: 1,
        }),
      );
      console.log(`Created admin user: ${username}`);
    });
  } finally {
    await AppDataSource.destroy();
  }
}

await seedAdmin();
