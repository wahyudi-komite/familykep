import {
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { UserEntity } from '../users/entities/user.entity.js';
import type { PermissionEntity } from './entities/permission.entity.js';
import type { RoleEntity } from './entities/role.entity.js';
import { RolesService } from './roles.service.js';

function createMocks() {
  const qb = {
    where: vi.fn().mockReturnThis(),
    getOne: vi.fn().mockResolvedValue(null),
  };

  const rolesRepository = {
    find: vi.fn().mockResolvedValue([]),
    findOne: vi.fn(),
    createQueryBuilder: vi.fn().mockReturnValue(qb),
    create: vi.fn((data: Partial<RoleEntity>) => data as RoleEntity),
    save: vi.fn((entity: RoleEntity) =>
      Promise.resolve({ ...entity, id: entity.id ?? 4 }),
    ),
    remove: vi.fn().mockResolvedValue(undefined),
  } as unknown as Repository<RoleEntity>;

  const permissionsRepository = {
    find: vi.fn().mockResolvedValue([
      { id: 1, name: 'users.read', description: 'View users' },
      { id: 2, name: 'profile.read', description: 'View profile' },
    ] as PermissionEntity[]),
  } as unknown as Repository<PermissionEntity>;

  const userQb = {
    select: vi.fn().mockReturnThis(),
    addSelect: vi.fn().mockReturnThis(),
    groupBy: vi.fn().mockReturnThis(),
    getRawMany: vi.fn().mockResolvedValue([]),
  };

  const usersRepository = {
    createQueryBuilder: vi.fn().mockReturnValue(userQb),
    count: vi.fn().mockResolvedValue(0),
  } as unknown as Repository<UserEntity>;

  const service = new RolesService(
    rolesRepository,
    permissionsRepository,
    usersRepository,
  );

  return {
    service,
    rolesRepository,
    permissionsRepository,
    usersRepository,
    qb,
  };
}

describe('RolesService', () => {
  it('creates a custom role with sorted permissions', async () => {
    const { service } = createMocks();

    const created = await service.createRole({
      name: '  Scanner ',
      description: 'Check-in scanner operator',
      permissionIds: [1, 2],
    });

    expect(created.name).toBe('scanner');
    expect(created.isSystem).toBe(false);
    expect(created.permissions.map((p) => p.name)).toEqual([
      'profile.read',
      'users.read',
    ]);
  });

  it('rejects duplicate role names', async () => {
    const { service, qb } = createMocks();
    qb.getOne.mockResolvedValueOnce({ id: 2, name: 'admin' });

    await expect(
      service.createRole({ name: 'admin' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('forbids modifying superadmin permissions', async () => {
    const { service, rolesRepository } = createMocks();
    vi.mocked(rolesRepository.findOne).mockResolvedValue({
      id: 1,
      name: 'superadmin',
      description: 'Super Admin',
      permissions: [],
    } as unknown as RoleEntity);

    await expect(
      service.updateRole(1, { permissionIds: [1] }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('forbids deleting system roles', async () => {
    const { service, rolesRepository } = createMocks();
    vi.mocked(rolesRepository.findOne).mockResolvedValue({
      id: 2,
      name: 'admin',
    } as RoleEntity);

    await expect(service.deleteRole(2)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('prevents deleting a custom role that still has users', async () => {
    const { service, rolesRepository, usersRepository } = createMocks();
    vi.mocked(rolesRepository.findOne).mockResolvedValue({
      id: 4,
      name: 'scanner',
    } as RoleEntity);
    vi.mocked(usersRepository.count).mockResolvedValue(3);

    await expect(service.deleteRole(4)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });
});
