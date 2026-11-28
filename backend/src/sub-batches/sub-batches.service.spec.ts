import { ConflictException, NotFoundException } from '@nestjs/common';
import { QueryFailedError, type Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import type { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import type { BatchEntity } from '../batches/entities/batch.entity.js';
import { PublishStatus, RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import type { SubBatchEntity } from './entities/sub-batch.entity.js';
import { SubBatchesService } from './sub-batches.service.js';

describe('SubBatchesService', () => {
  const actor: AuthenticatedUser = {
    id: 'sa-1',
    email: 'sa@example.local',
    fullName: 'Super Admin',
    roles: [RoleCode.SUPER_ADMIN],
    subjectType: 'USER',
  };

  it('rejects creating sub-batch when parent batch is missing (AC-03)', async () => {
    const service = new SubBatchesService(
      {} as Repository<SubBatchEntity>,
      { findOne: vi.fn().mockResolvedValue(null) } as unknown as Repository<BatchEntity>,
      {} as AdminScopesService,
      {} as AuditLogsService,
    );

    await expect(
      service.create({ batchId: 'missing', code: '1A', name: 'Batch 1A' }, actor),
    ).rejects.toThrow(NotFoundException);
  });

  it('maps duplicate (batch_id, code) to ConflictException (AC-04)', async () => {
    const dupErr = new QueryFailedError('INSERT INTO sub_batches', [], {
      code: 'ER_DUP_ENTRY',
      errno: 1062,
    } as unknown as Error);
    const subRepo = {
      create: vi.fn((v) => v),
      save: vi.fn().mockRejectedValue(dupErr),
    } as unknown as Repository<SubBatchEntity>;
    const batchRepo = {
      findOne: vi.fn().mockResolvedValue({ id: 'batch-1' }),
    } as unknown as Repository<BatchEntity>;

    const service = new SubBatchesService(
      subRepo,
      batchRepo,
      { assertCanManage: vi.fn().mockResolvedValue(undefined) } as unknown as AdminScopesService,
      { record: vi.fn() } as unknown as AuditLogsService,
    );

    await expect(
      service.create({ batchId: 'batch-1', code: '1A', name: 'Batch 1A' }, actor),
    ).rejects.toThrow(ConflictException);
  });

  it('deactivating a published sub-batch preserves status=PUBLISHED (AC-12, AC-13)', async () => {
    const existing: Partial<SubBatchEntity> = {
      id: 'sb-1a',
      batchId: 'batch-1',
      code: '1A',
      status: PublishStatus.PUBLISHED,
      isActive: true,
      showInActiveHome: true,
    };
    const subRepo = {
      findOne: vi.fn().mockResolvedValue(existing),
      save: vi.fn(async (v) => v),
    } as unknown as Repository<SubBatchEntity>;
    const recordMock = vi.fn().mockResolvedValue({});
    const auditLogs = {
      record: recordMock,
    } as unknown as AuditLogsService;

    const service = new SubBatchesService(
      subRepo,
      {} as Repository<BatchEntity>,
      { assertCanManage: vi.fn().mockResolvedValue(undefined) } as unknown as AdminScopesService,
      auditLogs,
    );

    const updated = await service.updateActive(
      'sb-1a',
      { isActive: false },
      actor,
    );

    expect(updated.isActive).toBe(false);
    expect(updated.showInActiveHome).toBe(false);
    expect(updated.status).toBe(PublishStatus.PUBLISHED);
    expect(recordMock).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'SUB_BATCH_ACTIVE_CHANGED', entityId: 'sb-1a' }),
    );
  });
});
