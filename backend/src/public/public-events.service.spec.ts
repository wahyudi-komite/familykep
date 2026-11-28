import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AssignmentsService } from '../assignments/assignments.service.js';
import type { BatchEntity } from '../batches/entities/batch.entity.js';
import { PublishStatus, RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import type { PlatformSettingsService } from '../platform-settings/platform-settings.service.js';
import type { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';
import type { PublicContentService } from './public-content.service.js';
import { PublicEventsService } from './public-events.service.js';

describe('PublicEventsService', () => {
  function createQueryBuilderMock(result: unknown) {
    return {
      innerJoinAndSelect: vi.fn().mockReturnThis(),
      leftJoinAndSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      orWhere: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      addOrderBy: vi.fn().mockReturnThis(),
      getMany: vi.fn().mockResolvedValue(result),
      getOne: vi.fn().mockResolvedValue(result),
    };
  }

  it('returns mySubBatch for participant A while showing both 1A and 1B in activeSubBatches (AC-08, AC-09, AC-10, AC-11)', async () => {
    const batchRepo = {
      find: vi.fn().mockResolvedValue([]),
    } as unknown as Repository<BatchEntity>;

    const sbQb = createQueryBuilderMock([
      {
        id: 'sb-1a',
        batchId: 'b-1',
        code: '1A',
        name: 'Batch 1A',
        description: null,
        eventConceptOverride: null,
        eventDate: '2026-12-05',
        startTime: '08:00:00',
        endTime: '12:00:00',
        venue: 'Engine Plant',
        status: PublishStatus.PUBLISHED,
        isActive: true,
        displayOrder: 1,
        batch: {
          id: 'b-1',
          code: 'BATCH-01',
          name: 'Batch 1',
          eventConcept: 'Konsep 1',
        },
      },
      {
        id: 'sb-1b',
        batchId: 'b-1',
        code: '1B',
        name: 'Batch 1B',
        description: null,
        eventConceptOverride: 'Konsep 1B',
        eventDate: '2026-12-12',
        startTime: '08:00:00',
        endTime: '12:00:00',
        venue: 'Engine Plant',
        status: PublishStatus.PUBLISHED,
        isActive: true,
        displayOrder: 2,
        batch: {
          id: 'b-1',
          code: 'BATCH-01',
          name: 'Batch 1',
          eventConcept: 'Konsep 1',
        },
      },
    ]);

    const subBatchRepo = {
      createQueryBuilder: vi.fn().mockReturnValue(sbQb),
    } as unknown as Repository<SubBatchEntity>;

    const settingsService = {
      getSetting: vi.fn().mockResolvedValue(null),
    } as unknown as PlatformSettingsService;

    const assignmentsService = {
      findCurrentAssignmentForParticipant: vi.fn().mockResolvedValue({
        assignmentId: 'a-1',
        assignedAt: new Date(),
        batch: { id: 'b-1', code: 'BATCH-01', name: 'Batch 1', status: PublishStatus.PUBLISHED },
        subBatch: { id: 'sb-1a', code: '1A', name: 'Batch 1A', status: PublishStatus.PUBLISHED, isActive: true },
      }),
    } as unknown as AssignmentsService;

    const publicContentService = {
      listGlobalAnnouncements: vi.fn().mockResolvedValue([]),
    } as unknown as PublicContentService;

    const service = new PublicEventsService(
      batchRepo,
      subBatchRepo,
      settingsService,
      assignmentsService,
      publicContentService,
    );

    const participantA: AuthenticatedUser = {
      id: 'p-1',
      email: null,
      fullName: 'Peserta A',
      roles: [RoleCode.PARTICIPANT],
      subjectType: 'PARTICIPANT',
      participantId: 'p-1',
      participantCode: 'NPK001',
    };

    const home = await service.getHome(participantA);
    expect(home.hasActiveEvents).toBe(true);
    expect(home.mySubBatch?.subBatch.code).toBe('1A');
    expect(home.activeSubBatches.map((s) => s.code)).toEqual(['1A', '1B']);
  });

  it('returns hasActiveEvents=false and empty state message for guest when nothing is active (AC-15)', async () => {
    const batchRepo = {
      find: vi.fn().mockResolvedValue([]),
    } as unknown as Repository<BatchEntity>;
    const subBatchRepo = {
      createQueryBuilder: vi.fn().mockReturnValue(createQueryBuilderMock([])),
    } as unknown as Repository<SubBatchEntity>;
    const settingsService = {
      getSetting: vi.fn().mockResolvedValue({
        valueJson: { title: 'Kosong', message: 'Lihat All Batches' },
      }),
    } as unknown as PlatformSettingsService;

    const service = new PublicEventsService(
      batchRepo,
      subBatchRepo,
      settingsService,
      {} as AssignmentsService,
      { listGlobalAnnouncements: vi.fn().mockResolvedValue([]) } as unknown as PublicContentService,
    );

    const home = await service.getHome(null);
    expect(home.mySubBatch).toBeNull();
    expect(home.hasActiveEvents).toBe(false);
    expect(home.emptyState.title).toBe('Kosong');
  });
});
