import { BadRequestException, ConflictException } from '@nestjs/common';
import { DataSource, QueryFailedError, type Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import type { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { PublishStatus, RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { BatchesService } from './batches.service.js';
import type { BatchEntity } from './entities/batch.entity.js';

describe('BatchesService', () => {
  const actor: AuthenticatedUser = {
    id: 'sa-1',
    email: 'sa@example.local',
    fullName: 'Super Admin',
    roles: [RoleCode.SUPER_ADMIN],
    subjectType: 'USER',
  };

  it('creates new batch in DRAFT with isActive=false and records audit log', async () => {
    const batchRepo = {
      create: vi.fn((v) => ({ id: 'b-1', ...v })),
      save: vi.fn(async (v) => v),
    } as unknown as Repository<BatchEntity>;
    const recordMock = vi.fn().mockResolvedValue({});
    const auditLogs = {
      record: recordMock,
    } as unknown as AuditLogsService;
    const adminScopes = {
      assertCanManage: vi.fn().mockResolvedValue(undefined),
    } as unknown as AdminScopesService;

    const service = new BatchesService(
      batchRepo,
      {} as DataSource,
      adminScopes,
      auditLogs,
    );

    const created = await service.create(
      { code: 'BATCH-02', name: 'Batch 2', eventConcept: 'Konsep Baru' },
      actor,
    );

    expect(created.status).toBe(PublishStatus.DRAFT);
    expect(created.isActive).toBe(false);
    expect(recordMock).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'BATCH_CREATED', entityId: 'b-1' }),
    );
  });

  it('maps duplicate batch code to ConflictException', async () => {
    const dupErr = new QueryFailedError('INSERT INTO batches', [], {
      code: 'ER_DUP_ENTRY',
      errno: 1062,
    } as unknown as Error);
    const batchRepo = {
      create: vi.fn((v) => v),
      save: vi.fn().mockRejectedValue(dupErr),
    } as unknown as Repository<BatchEntity>;

    const service = new BatchesService(
      batchRepo,
      {} as DataSource,
      {} as AdminScopesService,
      { record: vi.fn() } as unknown as AuditLogsService,
    );

    await expect(
      service.create({ code: 'BATCH-01', name: 'Batch 1' }, actor),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects SELECTED subBatchIds not belonging to target batch during activation', async () => {
    const batchRepo = {
      findOne: vi.fn().mockResolvedValue({ id: 'batch-1', status: PublishStatus.PUBLISHED }),
    } as unknown as Repository<BatchEntity>;

    const mockSubRepo = {
      find: vi.fn().mockResolvedValue([]), // 0 found for requested sub-batch
    };
    const dataSource = {
      transaction: vi.fn(async (cb) =>
        cb({
          getRepository: (ent: { name?: string }) =>
            ent.name === 'SubBatchEntity' ? mockSubRepo : batchRepo,
        }),
      ),
    } as unknown as DataSource;

    const service = new BatchesService(
      batchRepo,
      dataSource,
      { assertCanManage: vi.fn().mockResolvedValue(undefined) } as unknown as AdminScopesService,
      { record: vi.fn() } as unknown as AuditLogsService,
    );

    await expect(
      service.updateActive(
        'batch-1',
        { isActive: true, subBatchMode: 'SELECTED', subBatchIds: ['foreign-sb'] },
        actor,
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
