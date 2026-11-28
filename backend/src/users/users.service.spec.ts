import { BadRequestException, ConflictException } from '@nestjs/common';
import { DataSource, QueryFailedError, type Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { PasswordHashService } from '../auth/services/password-hash.service.js';
import { RoleCode } from '../common/enums/domain.enums.js';
import type { RolesService } from '../roles/roles.service.js';
import type { UserEntity } from './entities/user.entity.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  it('maps duplicate email error to ConflictException', async () => {
    const userRepo = {} as Repository<UserEntity>;
    const dupError = new QueryFailedError('INSERT INTO users...', [], {
      code: 'ER_DUP_ENTRY',
      errno: 1062,
    } as unknown as Error);
    const dataSource = {
      transaction: vi.fn().mockRejectedValue(dupError),
    } as unknown as DataSource;
    const rolesService = {
      findByCodes: vi.fn().mockResolvedValue([{ id: 'r-1', code: RoleCode.EVENT_ADMIN }]),
    } as unknown as RolesService;
    const passwordHashService = {
      hash: vi.fn().mockResolvedValue('hashed-pw'),
    } as unknown as PasswordHashService;

    const service = new UsersService(
      userRepo,
      dataSource,
      rolesService,
      passwordHashService,
    );

    await expect(
      service.createAdminUser(
        {
          email: 'dup@example.local',
          fullName: 'Duplicate',
          password: 'Password!123',
          roles: [RoleCode.EVENT_ADMIN],
        },
        'actor-1',
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('prevents admins from disabling their own account', async () => {
    const service = new UsersService(
      {} as Repository<UserEntity>,
      {} as DataSource,
      {} as RolesService,
      {} as PasswordHashService,
    );

    await expect(service.updateStatus('actor-1', false, 'actor-1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('omits passwordHash from paginated responses', async () => {
    const userRepo = {
      findAndCount: vi.fn().mockResolvedValue([
        [
          {
            id: 'u-1',
            email: 'admin@example.local',
            fullName: 'Admin',
            passwordHash: 'secret-hash',
            isActive: true,
            lastLoginAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
            userRoles: [{ role: { code: RoleCode.SUPER_ADMIN } }],
          },
        ],
        1,
      ]),
    } as unknown as Repository<UserEntity>;

    const service = new UsersService(
      userRepo,
      {} as DataSource,
      {} as RolesService,
      {} as PasswordHashService,
    );

    const res = await service.findAllPaginated({ page: 1, limit: 20 });
    expect(res.items).toHaveLength(1);
    expect(res.items[0]).not.toHaveProperty('passwordHash');
    expect(res.items[0].roles).toEqual([RoleCode.SUPER_ADMIN]);
  });
});
