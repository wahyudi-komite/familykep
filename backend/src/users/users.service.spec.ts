import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import type { Repository } from 'typeorm';
import { PasswordHashService } from '../auth/services/password-hash.service.js';
import type { BatchEntity } from '../batches/entities/batch.entity.js';
import type { RoleEntity } from '../roles/entities/role.entity.js';
import type { UserEntity } from './entities/user.entity.js';
import { UsersService } from './users.service.js';

function createMocks() {
  const qb = {
    where: vi.fn().mockReturnThis(),
    getOne: vi.fn().mockResolvedValue(null),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    execute: vi.fn().mockResolvedValue({ affected: 1 }),
  };

  const usersRepository = {
    createQueryBuilder: vi.fn().mockReturnValue(qb),
    findOne: vi.fn(),
    create: vi.fn((data: Partial<UserEntity>) => data as UserEntity),
    save: vi.fn((entity: UserEntity) =>
      Promise.resolve({
        ...entity,
        id: entity.id ?? 99,
        createdAt: entity.createdAt ?? new Date(),
      }),
    ),
  } as unknown as Repository<UserEntity>;

  const rolesRepository = {
    findOne: vi.fn().mockResolvedValue({
      id: 3,
      name: 'participant',
      description: 'Participant',
    } as RoleEntity),
  } as unknown as Repository<RoleEntity>;

  const batchesRepository = {
    findOne: vi.fn().mockResolvedValue({
      id: 1,
      code: 'BATCH-01-A',
    } as BatchEntity),
  } as unknown as Repository<BatchEntity>;

  const service = new UsersService(
    usersRepository,
    rolesRepository,
    batchesRepository,
    new PasswordHashService(),
  );

  return {
    service,
    usersRepository,
    rolesRepository,
    batchesRepository,
    qb,
  };
}

describe('UsersService', () => {
  it('creates a participant user with cpasswd=0', async () => {
    const { service } = createMocks();

    const created = await service.createUser(
      {
        username: '55001',
        name: 'Peserta Baru',
        wa: '628123456789',
        familyStatus: 'k02',
        roleName: 'participant',
        batchId: 1,
      },
      'admin',
    );

    expect(created.username).toBe('55001');
    expect(created.familyStatus).toBe('K02');
    expect(created.role).toBe('participant');
    expect(created.batchCode).toBe('BATCH-01-A');
    expect(created.cpasswd).toBe(0);
  });

  it('forbids non-superadmin from creating a superadmin', async () => {
    const { service } = createMocks();

    await expect(
      service.createUser(
        {
          username: 'root2',
          name: 'Root Two',
          roleName: 'superadmin',
        },
        'admin',
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects duplicate username on create', async () => {
    const { service, qb } = createMocks();
    qb.getOne.mockResolvedValueOnce({ id: 5, username: '15080' });

    await expect(
      service.createUser(
        {
          username: '15080',
          name: 'Dup User',
          roleName: 'participant',
        },
        'admin',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('prevents an admin from deactivating their own account', async () => {
    const { service, usersRepository } = createMocks();
    vi.mocked(usersRepository.findOne).mockResolvedValue({
      id: 2,
      username: 'admin1',
      name: 'Admin 1',
      role: { id: 2, name: 'admin' } as RoleEntity,
      batch: null,
      batchId: null,
      isActive: true,
      cpasswd: 1,
      tokenVersion: 0,
    } as UserEntity);

    await expect(
      service.updateUser(2, { isActive: false }, { id: 2, roleName: 'admin' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('increments tokenVersion when deactivating another user', async () => {
    const { service, usersRepository } = createMocks();
    vi.mocked(usersRepository.findOne).mockResolvedValue({
      id: 10,
      username: '15080',
      name: 'Anggun',
      role: { id: 3, name: 'participant' } as RoleEntity,
      batch: null,
      batchId: null,
      isActive: true,
      cpasswd: 1,
      tokenVersion: 2,
      createdAt: new Date(),
    } as UserEntity);

    const updated = await service.updateUser(
      10,
      { isActive: false },
      { id: 1, roleName: 'admin' },
    );

    expect(updated.isActive).toBe(false);
    expect(usersRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ tokenVersion: 3 }),
    );
  });
});
