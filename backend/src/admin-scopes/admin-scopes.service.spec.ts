import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import type { BatchEntity } from '../batches/entities/batch.entity.js';
import { RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import type { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';
import type { UserEntity } from '../users/entities/user.entity.js';
import { AdminScopesService } from './admin-scopes.service.js';
import type { AdminScopeEntity } from './entities/admin-scope.entity.js';

describe('AdminScopesService', () => {
  const superAdmin: AuthenticatedUser = {
    id: 'sa-1',
    email: 'sa@example.local',
    fullName: 'Super',
    roles: [RoleCode.SUPER_ADMIN],
    subjectType: 'USER',
  };

  const eventAdmin: AuthenticatedUser = {
    id: 'ea-1',
    email: 'ea@example.local',
    fullName: 'Event Admin',
    roles: [RoleCode.EVENT_ADMIN],
    subjectType: 'USER',
  };

  function createService(scopes: Partial<AdminScopeEntity>[] = []) {
    const scopeRepo = {
      find: vi.fn().mockResolvedValue(scopes),
      findOne: vi.fn().mockResolvedValue(null),
      create: vi.fn((v) => v),
      save: vi.fn(async (v) => ({ id: 'scope-1', ...v })),
      delete: vi.fn(),
    } as unknown as Repository<AdminScopeEntity>;

    const userRepo = {
      findOne: vi.fn().mockResolvedValue({
        id: 'ea-1',
        userRoles: [{ role: { code: RoleCode.EVENT_ADMIN } }],
      }),
    } as unknown as Repository<UserEntity>;

    const batchRepo = {
      findOne: vi.fn().mockResolvedValue({ id: 'batch-1' }),
    } as unknown as Repository<BatchEntity>;

    const subBatchRepo = {
      findOne: vi.fn().mockResolvedValue({ id: 'sub-2a', batchId: 'batch-2' }),
    } as unknown as Repository<SubBatchEntity>;

    const auditLogs = {
      record: vi.fn().mockResolvedValue({}),
    } as unknown as AuditLogsService;

    return {
      service: new AdminScopesService(
        scopeRepo,
        userRepo,
        batchRepo,
        subBatchRepo,
        auditLogs,
      ),
      auditLogs,
    };
  }

  it('allows SUPER_ADMIN across global and all batch scopes', async () => {
    const { service } = createService();
    await expect(
      service.assertCanManage(superAdmin, {}),
    ).resolves.toBeUndefined();
    await expect(
      service.assertCanManage(superAdmin, { batchId: 'any-batch' }),
    ).resolves.toBeUndefined();
  });

  it('blocks EVENT_ADMIN from global scope and unassigned batches (AC-26)', async () => {
    const { service } = createService([
      { userId: 'ea-1', batchId: 'batch-1', subBatchId: 'sub-1a' },
    ]);

    await expect(service.assertCanManage(eventAdmin, {})).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      service.assertCanManage(eventAdmin, { batchId: 'batch-2' }),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.assertCanManage(eventAdmin, {
        batchId: 'batch-1',
        subBatchId: 'sub-1b',
      }),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.assertCanManage(eventAdmin, {
        batchId: 'batch-1',
        subBatchId: 'sub-1a',
      }),
    ).resolves.toBeUndefined();
  });

  it('rejects granting scope when subBatch does not belong to batch', async () => {
    const { service } = createService();
    await expect(
      service.grantScope(
        { userId: 'ea-1', batchId: 'batch-1', subBatchId: 'sub-2a' },
        superAdmin,
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
