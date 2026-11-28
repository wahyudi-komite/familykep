import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { BatchEntity } from '../batches/entities/batch.entity.js';
import { PublishStatus } from '../common/enums/domain.enums.js';
import type { PlatformSettingsService } from '../platform-settings/platform-settings.service.js';
import type { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';
import { PublicEventsService } from './public-events.service.js';

describe('PublicEventsService', () => {
  function createQueryBuilderMock(result: unknown) {
    const qb = {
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
    return qb;
  }

  it('returns multiple simultaneous active sub-batches and configured empty state fallback (AC-10, AC-11)', async () => {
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

    const service = new PublicEventsService(
      batchRepo,
      subBatchRepo,
      settingsService,
    );

    const home = await service.getHome();
    expect(home.hasActiveEvents).toBe(true);
    expect(home.activeSubBatches.map((s) => s.code)).toEqual(['1A', '1B']);
    expect(home.activeSubBatches[0].eventConcept).toBe('Konsep 1');
    expect(home.activeSubBatches[1].eventConcept).toBe('Konsep 1B');
  });

  it('returns hasActiveEvents=false and empty state message when nothing is active (AC-15)', async () => {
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
    );

    const home = await service.getHome();
    expect(home.hasActiveEvents).toBe(false);
    expect(home.emptyState.title).toBe('Kosong');
  });
});
