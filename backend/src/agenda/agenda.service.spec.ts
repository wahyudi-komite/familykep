import { BadRequestException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import type { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { ContentScope, PublishStatus, RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import type { ScopeOwnershipService } from '../content-resolution/scope-ownership.service.js';
import { AgendaService } from './agenda.service.js';
import type { AgendaItemEntity } from './entities/agenda-item.entity.js';

describe('AgendaService', () => {
  const actor: AuthenticatedUser = {
    id: 'sa-1',
    email: 'sa@example.local',
    fullName: 'Super Admin',
    roles: [RoleCode.SUPER_ADMIN],
    subjectType: 'USER',
  };

  it('creates agenda item in DRAFT and validates time range', async () => {
    const recordMock = vi.fn().mockResolvedValue({});
    const agendaRepo = {
      create: vi.fn((v) => ({ id: 'ag-1', ...v })),
      save: vi.fn(async (v) => v),
    } as unknown as Repository<AgendaItemEntity>;
    const scopeOwnership = {
      validateAndAuthorizeScope: vi.fn().mockResolvedValue({
        scopeType: ContentScope.SUB_BATCH,
        batchId: 'b-1',
        subBatchId: 'sb-1a',
      }),
    } as unknown as ScopeOwnershipService;

    const service = new AgendaService(
      agendaRepo,
      scopeOwnership,
      {} as AdminScopesService,
      { record: recordMock } as unknown as AuditLogsService,
    );

    await expect(
      service.create(
        {
          scopeType: ContentScope.SUB_BATCH,
          batchId: 'b-1',
          subBatchId: 'sb-1a',
          title: 'Invalid Time',
          startTime: '10:00',
          endTime: '09:00',
        },
        actor,
      ),
    ).rejects.toThrow(BadRequestException);

    const created = await service.create(
      {
        scopeType: ContentScope.SUB_BATCH,
        batchId: 'b-1',
        subBatchId: 'sb-1a',
        title: 'Registrasi Sesi 1A',
        startTime: '08:00',
        endTime: '08:30',
      },
      actor,
    );

    expect(created.status).toBe(PublishStatus.DRAFT);
    expect(recordMock).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'AGENDA_ITEM_CREATED', entityId: 'ag-1' }),
    );
  });
});
