import { BadRequestException, ConflictException } from '@nestjs/common';
import { DataSource, type Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import type { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import type { BatchEntity } from '../batches/entities/batch.entity.js';
import { AssignmentStatus, RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import type { ParticipantEntity } from '../participants/entities/participant.entity.js';
import type { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';
import { AssignmentsService } from './assignments.service.js';
import type { ParticipantAssignmentEntity } from './entities/participant-assignment.entity.js';

describe('AssignmentsService', () => {
  const actor: AuthenticatedUser = {
    id: 'sa-1',
    email: 'sa@example.local',
    fullName: 'Super Admin',
    roles: [RoleCode.SUPER_ADMIN],
    subjectType: 'USER',
  };

  it('rejects assignment when subBatch does not belong to selected batch (AC-24)', async () => {
    const service = new AssignmentsService(
      {} as Repository<ParticipantAssignmentEntity>,
      { findOne: vi.fn().mockResolvedValue({ id: 'p-1' }) } as unknown as Repository<ParticipantEntity>,
      { findOne: vi.fn().mockResolvedValue({ id: 'batch-1' }) } as unknown as Repository<BatchEntity>,
      { findOne: vi.fn().mockResolvedValue({ id: 'sb-2a', batchId: 'batch-2' }) } as unknown as Repository<SubBatchEntity>,
      {} as DataSource,
      {} as AdminScopesService,
      {} as AuditLogsService,
    );

    await expect(
      service.assign(
        { participantId: 'p-1', batchId: 'batch-1', subBatchId: 'sb-2a' },
        actor,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('marks previous assignment as REASSIGNED and creates new ACTIVE assignment in transaction', async () => {
    const prevAssignment = {
      id: 'a-old',
      participantId: 'p-1',
      batchId: 'batch-1',
      subBatchId: 'sb-1a',
      assignmentStatus: AssignmentStatus.ACTIVE,
      isCurrent: true,
    };

    const txSave = vi.fn(async (v) => ({ id: v.id ?? 'a-new', ...v }));
    const txCreate = vi.fn((v) => v);
    const dataSource = {
      transaction: vi.fn(async (cb) =>
        cb({
          getRepository: () => ({ create: txCreate, save: txSave }),
        }),
      ),
    } as unknown as DataSource;

    const recordMock = vi.fn().mockResolvedValue({});
    const service = new AssignmentsService(
      { find: vi.fn().mockResolvedValue([prevAssignment]) } as unknown as Repository<ParticipantAssignmentEntity>,
      { findOne: vi.fn().mockResolvedValue({ id: 'p-1' }) } as unknown as Repository<ParticipantEntity>,
      { findOne: vi.fn().mockResolvedValue({ id: 'batch-1' }) } as unknown as Repository<BatchEntity>,
      { findOne: vi.fn().mockResolvedValue({ id: 'sb-1b', batchId: 'batch-1' }) } as unknown as Repository<SubBatchEntity>,
      dataSource,
      { assertCanManage: vi.fn().mockResolvedValue(undefined) } as unknown as AdminScopesService,
      { record: recordMock } as unknown as AuditLogsService,
    );

    const created = await service.assign(
      { participantId: 'p-1', batchId: 'batch-1', subBatchId: 'sb-1b' },
      actor,
    );

    expect(prevAssignment.isCurrent).toBe(false);
    expect(prevAssignment.assignmentStatus).toBe(AssignmentStatus.REASSIGNED);
    expect(created.subBatchId).toBe('sb-1b');
    expect(recordMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'PARTICIPANT_REASSIGNED',
        changeSummary: expect.objectContaining({
          fromSubBatchId: 'sb-1a',
          toSubBatchId: 'sb-1b',
        }),
      }),
    );
  });

  it('rejects assigning participant again to the exact same sub-batch', async () => {
    const service = new AssignmentsService(
      {
        find: vi.fn().mockResolvedValue([
          { id: 'a-1', batchId: 'batch-1', subBatchId: 'sb-1a', isCurrent: true },
        ]),
      } as unknown as Repository<ParticipantAssignmentEntity>,
      { findOne: vi.fn().mockResolvedValue({ id: 'p-1' }) } as unknown as Repository<ParticipantEntity>,
      { findOne: vi.fn().mockResolvedValue({ id: 'batch-1' }) } as unknown as Repository<BatchEntity>,
      { findOne: vi.fn().mockResolvedValue({ id: 'sb-1a', batchId: 'batch-1' }) } as unknown as Repository<SubBatchEntity>,
      {} as DataSource,
      { assertCanManage: vi.fn().mockResolvedValue(undefined) } as unknown as AdminScopesService,
      {} as AuditLogsService,
    );

    await expect(
      service.assign(
        { participantId: 'p-1', batchId: 'batch-1', subBatchId: 'sb-1a' },
        actor,
      ),
    ).rejects.toThrow(ConflictException);
  });
});
