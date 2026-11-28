import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AgendaItemEntity } from '../agenda/entities/agenda-item.entity.js';
import type { BatchEntity } from '../batches/entities/batch.entity.js';
import { ContentScope, PublishStatus } from '../common/enums/domain.enums.js';
import { ContentResolutionService } from '../content-resolution/content-resolution.service.js';
import type { ActivityEntity } from '../event-content/entities/activity.entity.js';
import type { AnnouncementEntity } from '../event-content/entities/announcement.entity.js';
import type { EmergencyContactEntity } from '../event-content/entities/emergency-contact.entity.js';
import type { InformationPageEntity } from '../event-content/entities/information-page.entity.js';
import type { ParkingInformationEntity } from '../event-content/entities/parking-information.entity.js';
import type { PreparationItemEntity } from '../event-content/entities/preparation-item.entity.js';
import type { FactoryRouteEntity } from '../factory-routes/entities/factory-route.entity.js';
import type { MediaAssetEntity } from '../media/entities/media-asset.entity.js';
import type { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';
import { PublicContentService } from './public-content.service.js';

describe('PublicContentService', () => {
  function createSubBatchRepo(batchId: string, subBatchId: string) {
    const qb = {
      innerJoinAndSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      getOne: vi.fn().mockResolvedValue({
        id: subBatchId,
        batchId,
        status: PublishStatus.PUBLISHED,
        batch: { id: batchId, status: PublishStatus.PUBLISHED },
      }),
    };
    return { createQueryBuilder: vi.fn().mockReturnValue(qb) } as unknown as Repository<SubBatchEntity>;
  }

  it('keeps 1A and 1B rundowns completely separate without cross-display (Scenario #8, AC-16, AC-20)', async () => {
    const agendaItems = [
      {
        id: 'ag-1a',
        scopeType: ContentScope.SUB_BATCH,
        batchId: 'batch-1',
        subBatchId: 'sb-1a',
        title: 'Rundown Khusus 1A',
        startTime: '08:00:00',
        status: PublishStatus.PUBLISHED,
        displayOrder: 1,
      },
      {
        id: 'ag-1b',
        scopeType: ContentScope.SUB_BATCH,
        batchId: 'batch-1',
        subBatchId: 'sb-1b',
        title: 'Rundown Khusus 1B',
        startTime: '09:00:00',
        status: PublishStatus.PUBLISHED,
        displayOrder: 1,
      },
    ];

    const service = new PublicContentService(
      createSubBatchRepo('batch-1', 'sb-1a'),
      {} as Repository<BatchEntity>,
      { find: vi.fn().mockResolvedValue(agendaItems) } as unknown as Repository<AgendaItemEntity>,
      {} as Repository<FactoryRouteEntity>,
      {} as Repository<PreparationItemEntity>,
      {} as Repository<InformationPageEntity>,
      {} as Repository<ParkingInformationEntity>,
      {} as Repository<ActivityEntity>,
      {} as Repository<EmergencyContactEntity>,
      {} as Repository<AnnouncementEntity>,
      {} as Repository<MediaAssetEntity>,
      new ContentResolutionService(),
    );

    const agenda1A = await service.getSubBatchAgenda('sb-1a');
    expect(agenda1A.resolvedFrom).toBe(ContentScope.SUB_BATCH);
    expect(agenda1A.items.map((i) => i.title)).toEqual(['Rundown Khusus 1A']);
  });

  it('keeps 1A and 1B factory routes separate and emits placeholder when map is missing (Scenario #9, AC-33)', async () => {
    const routes = [
      {
        id: 'rt-1a',
        scopeType: ContentScope.SUB_BATCH,
        batchId: 'batch-1',
        subBatchId: 'sb-1a',
        title: 'Rute 1A',
        mapMediaId: null,
        isVerified: true,
        status: PublishStatus.PUBLISHED,
        displayOrder: 1,
        stops: [
          { id: 's2', title: 'Stop 2', displayOrder: 2, imageMediaId: null },
          { id: 's1', title: 'Stop 1', displayOrder: 1, imageMediaId: null },
        ],
      },
      {
        id: 'rt-1b',
        scopeType: ContentScope.SUB_BATCH,
        batchId: 'batch-1',
        subBatchId: 'sb-1b',
        title: 'Rute 1B',
        mapMediaId: null,
        isVerified: true,
        status: PublishStatus.PUBLISHED,
        displayOrder: 1,
        stops: [],
      },
    ];

    const service = new PublicContentService(
      createSubBatchRepo('batch-1', 'sb-1a'),
      {} as Repository<BatchEntity>,
      {} as Repository<AgendaItemEntity>,
      { find: vi.fn().mockResolvedValue(routes) } as unknown as Repository<FactoryRouteEntity>,
      {} as Repository<PreparationItemEntity>,
      {} as Repository<InformationPageEntity>,
      {} as Repository<ParkingInformationEntity>,
      {} as Repository<ActivityEntity>,
      {} as Repository<EmergencyContactEntity>,
      {} as Repository<AnnouncementEntity>,
      {} as Repository<MediaAssetEntity>,
      new ContentResolutionService(),
    );

    const route1A = await service.getSubBatchFactoryRoute('sb-1a');
    expect(route1A.route?.title).toBe('Rute 1A');
    expect(route1A.route?.stops.map((s) => s.title)).toEqual(['Stop 1', 'Stop 2']);
    expect(route1A.mapPlaceholder).toContain('panitia');
  });

  it('Batch 2 does NOT inherit Batch 1 agenda or route when Batch 2 has none (Scenario #11, AC-21)', async () => {
    const batch1Items = [
      {
        id: 'ag-b1',
        scopeType: ContentScope.BATCH,
        batchId: 'batch-1',
        subBatchId: null,
        title: 'Agenda Batch 1',
        startTime: '08:00:00',
        status: PublishStatus.PUBLISHED,
        displayOrder: 1,
      },
    ];

    const service = new PublicContentService(
      createSubBatchRepo('batch-2', 'sb-2a'),
      {} as Repository<BatchEntity>,
      { find: vi.fn().mockResolvedValue(batch1Items) } as unknown as Repository<AgendaItemEntity>,
      {} as Repository<FactoryRouteEntity>,
      {} as Repository<PreparationItemEntity>,
      {} as Repository<InformationPageEntity>,
      {} as Repository<ParkingInformationEntity>,
      {} as Repository<ActivityEntity>,
      {} as Repository<EmergencyContactEntity>,
      {} as Repository<AnnouncementEntity>,
      {} as Repository<MediaAssetEntity>,
      new ContentResolutionService(),
    );

    const agenda2A = await service.getSubBatchAgenda('sb-2a');
    expect(agenda2A.resolvedFrom).toBe('NONE');
    expect(agenda2A.items).toEqual([]);
  });
});
