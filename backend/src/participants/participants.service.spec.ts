import { ConflictException, ForbiddenException } from '@nestjs/common';
import { QueryFailedError, type Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import type { ParticipantAssignmentEntity } from '../assignments/entities/participant-assignment.entity.js';
import type { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import type { PasswordHashService } from '../auth/services/password-hash.service.js';
import { ParticipantStatus, RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import type { ParticipantEntity } from './entities/participant.entity.js';
import { ParticipantsService } from './participants.service.js';

describe('ParticipantsService', () => {
  const superAdmin: AuthenticatedUser = {
    id: 'sa-1',
    email: 'sa@example.local',
    fullName: 'Super Admin',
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

  it('creates participant with hashed 6-digit PIN and never exposes pinHash in response or audit', async () => {
    const hashMock = vi.fn().mockResolvedValue('$2b$12$hashedpin');
    const recordMock = vi.fn().mockResolvedValue({});
    const participantRepo = {
      create: vi.fn((v) => ({ id: 'p-1', createdAt: new Date(), updatedAt: new Date(), ...v })),
      save: vi.fn(async (v) => v),
    } as unknown as Repository<ParticipantEntity>;

    const service = new ParticipantsService(
      participantRepo,
      {} as Repository<ParticipantAssignmentEntity>,
      { hash: hashMock } as unknown as PasswordHashService,
      {} as AdminScopesService,
      { record: recordMock } as unknown as AuditLogsService,
    );

    const res = await service.create(
      { participantCode: ' npk001 ', fullName: 'Budi Santoso' },
      superAdmin,
    );

    expect(res.issuedPin).toMatch(/^\d{6}$/);
    expect(hashMock).toHaveBeenCalledWith(res.issuedPin);
    expect(res.participant.participantCode).toBe('NPK001');
    expect(res.participant.hasPin).toBe(true);
    expect(res.participant).not.toHaveProperty('pinHash');
    expect(recordMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'PARTICIPANT_CREATED',
        changeSummary: { participantCode: 'NPK001', pinIssued: true },
      }),
    );
  });

  it('maps duplicate participantCode to ConflictException', async () => {
    const dupErr = new QueryFailedError('INSERT INTO participants', [], {
      code: 'ER_DUP_ENTRY',
      errno: 1062,
    } as unknown as Error);
    const participantRepo = {
      create: vi.fn((v) => v),
      save: vi.fn().mockRejectedValue(dupErr),
    } as unknown as Repository<ParticipantEntity>;

    const service = new ParticipantsService(
      participantRepo,
      {} as Repository<ParticipantAssignmentEntity>,
      { hash: vi.fn().mockResolvedValue('hash') } as unknown as PasswordHashService,
      {} as AdminScopesService,
      { record: vi.fn() } as unknown as AuditLogsService,
    );

    await expect(
      service.create({ participantCode: 'NPK001', fullName: 'Dup' }, superAdmin),
    ).rejects.toThrow(ConflictException);
  });

  it('resets PIN and enforces Event Admin scope on unassigned participants', async () => {
    const saveMock = vi.fn(async (v) => v);
    const participantRepo = {
      findOne: vi.fn().mockResolvedValue({
        id: 'p-1',
        participantCode: 'NPK001',
        status: ParticipantStatus.ACTIVE,
      }),
      save: saveMock,
    } as unknown as Repository<ParticipantEntity>;
    const assignmentRepo = {
      findOne: vi.fn().mockResolvedValue(null),
    } as unknown as Repository<ParticipantAssignmentEntity>;
    const recordMock = vi.fn().mockResolvedValue({});

    const service = new ParticipantsService(
      participantRepo,
      assignmentRepo,
      { hash: vi.fn().mockResolvedValue('new-hash') } as unknown as PasswordHashService,
      {} as AdminScopesService,
      { record: recordMock } as unknown as AuditLogsService,
    );

    await expect(service.resetPin('p-1', {}, eventAdmin)).rejects.toThrow(
      ForbiddenException,
    );

    const reset = await service.resetPin('p-1', { customPin: '654321' }, superAdmin);
    expect(reset.issuedPin).toBe('654321');
    expect(saveMock).toHaveBeenCalled();
    expect(recordMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'PARTICIPANT_PIN_RESET',
        changeSummary: { participantCode: 'NPK001' },
      }),
    );
  });
});
