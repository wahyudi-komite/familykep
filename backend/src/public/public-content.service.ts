import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AgendaItemEntity } from '../agenda/entities/agenda-item.entity.js';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import {
  AnnouncementPriority,
  AnnouncementScope,
  ContentScope,
  PublishStatus,
} from '../common/enums/domain.enums.js';
import { ContentResolutionService } from '../content-resolution/content-resolution.service.js';
import { ActivityEntity } from '../event-content/entities/activity.entity.js';
import { AnnouncementEntity } from '../event-content/entities/announcement.entity.js';
import { EmergencyContactEntity } from '../event-content/entities/emergency-contact.entity.js';
import { InformationPageEntity } from '../event-content/entities/information-page.entity.js';
import { ParkingInformationEntity } from '../event-content/entities/parking-information.entity.js';
import { PreparationItemEntity } from '../event-content/entities/preparation-item.entity.js';
import { FactoryRouteEntity } from '../factory-routes/entities/factory-route.entity.js';
import { MediaAssetEntity } from '../media/entities/media-asset.entity.js';
import { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';

const PRIORITY_WEIGHT: Record<AnnouncementPriority, number> = {
  [AnnouncementPriority.URGENT]: 3,
  [AnnouncementPriority.HIGH]: 2,
  [AnnouncementPriority.NORMAL]: 1,
};

@Injectable()
export class PublicContentService {
  constructor(
    @InjectRepository(SubBatchEntity)
    private readonly subBatchRepository: Repository<SubBatchEntity>,
    @InjectRepository(BatchEntity)
    private readonly batchRepository: Repository<BatchEntity>,
    @InjectRepository(AgendaItemEntity)
    private readonly agendaRepository: Repository<AgendaItemEntity>,
    @InjectRepository(FactoryRouteEntity)
    private readonly routeRepository: Repository<FactoryRouteEntity>,
    @InjectRepository(PreparationItemEntity)
    private readonly prepRepository: Repository<PreparationItemEntity>,
    @InjectRepository(InformationPageEntity)
    private readonly infoRepository: Repository<InformationPageEntity>,
    @InjectRepository(ParkingInformationEntity)
    private readonly parkingRepository: Repository<ParkingInformationEntity>,
    @InjectRepository(ActivityEntity)
    private readonly activityRepository: Repository<ActivityEntity>,
    @InjectRepository(EmergencyContactEntity)
    private readonly emergencyRepository: Repository<EmergencyContactEntity>,
    @InjectRepository(AnnouncementEntity)
    private readonly announcementRepository: Repository<AnnouncementEntity>,
    @InjectRepository(MediaAssetEntity)
    private readonly mediaRepository: Repository<MediaAssetEntity>,
    private readonly contentResolutionService: ContentResolutionService,
  ) {}

  async getSubBatchAgenda(subBatchId: string) {
    const sb = await this.ensureVisibleSubBatch(subBatchId);
    const candidates = await this.agendaRepository.find({
      where: [
        { scopeType: ContentScope.SUB_BATCH, batchId: sb.batchId, subBatchId: sb.id, status: PublishStatus.PUBLISHED },
        { scopeType: ContentScope.BATCH, batchId: sb.batchId, status: PublishStatus.PUBLISHED },
      ],
      order: { displayOrder: 'ASC', startTime: 'ASC' },
    });

    const resolved = this.contentResolutionService.resolveCollection(candidates, {
      batchId: sb.batchId,
      subBatchId: sb.id,
      allowBatchFallback: true,
      allowGlobalFallback: false,
    });

    const items = [...resolved.items].sort((a, b) =>
      a.displayOrder !== b.displayOrder
        ? a.displayOrder - b.displayOrder
        : a.startTime.localeCompare(b.startTime),
    );

    return {
      subBatchId: sb.id,
      batchId: sb.batchId,
      resolvedFrom: resolved.resolvedFrom,
      isInherited: resolved.isInherited,
      isOverridden: resolved.isOverridden,
      items,
    };
  }

  async getSubBatchFactoryRoute(subBatchId: string) {
    const sb = await this.ensureVisibleSubBatch(subBatchId);
    const candidates = await this.routeRepository.find({
      where: [
        {
          scopeType: ContentScope.SUB_BATCH,
          batchId: sb.batchId,
          subBatchId: sb.id,
          status: PublishStatus.PUBLISHED,
          isVerified: true,
        },
        {
          scopeType: ContentScope.BATCH,
          batchId: sb.batchId,
          status: PublishStatus.PUBLISHED,
          isVerified: true,
        },
      ],
      relations: { stops: true },
      order: { displayOrder: 'ASC' },
    });

    const resolved = this.contentResolutionService.resolveSingle(candidates, {
      batchId: sb.batchId,
      subBatchId: sb.id,
      allowBatchFallback: true,
      allowGlobalFallback: false,
    });

    const route = resolved.item;
    if (!route) {
      return {
        subBatchId: sb.id,
        batchId: sb.batchId,
        resolvedFrom: resolved.resolvedFrom,
        isInherited: resolved.isInherited,
        isOverridden: resolved.isOverridden,
        route: null,
        mapUrl: null,
        mapPlaceholder: '[Peta dan rute kunjungan pabrik menunggu konfirmasi panitia]',
      };
    }

    const sortedStops = [...(route.stops ?? [])].sort(
      (a, b) => a.displayOrder - b.displayOrder,
    );
    const mediaIds = Array.from(
      new Set(
        [
          route.mapMediaId,
          ...sortedStops.map((s) => s.imageMediaId),
        ].filter((id): id is string => Boolean(id)),
      ),
    );
    const mediaMap = await this.loadMediaUrlMap(mediaIds);

    const mapUrl = route.mapMediaId ? (mediaMap.get(route.mapMediaId) ?? null) : null;

    return {
      subBatchId: sb.id,
      batchId: sb.batchId,
      resolvedFrom: resolved.resolvedFrom,
      isInherited: resolved.isInherited,
      isOverridden: resolved.isOverridden,
      route: Object.assign({}, route, {
        stops: sortedStops.map((stop) =>
          Object.assign({}, stop, {
            imageUrl: stop.imageMediaId
              ? (mediaMap.get(stop.imageMediaId) ?? null)
              : null,
          }),
        ),
      }),
      mapUrl,
      mapPlaceholder: mapUrl
        ? null
        : '[Peta rute pabrik resmi akan disediakan oleh panitia]',
    };
  }

  async getSubBatchChecklist(subBatchId: string) {
    const sb = await this.ensureVisibleSubBatch(subBatchId);
    const candidates = await this.loadAllScopeCandidates(
      this.prepRepository,
      sb.batchId,
      sb.id,
    );
    const resolved = this.contentResolutionService.resolveCollection(candidates, {
      batchId: sb.batchId,
      subBatchId: sb.id,
    });
    return {
      subBatchId: sb.id,
      batchId: sb.batchId,
      ...resolved,
    };
  }

  async getSubBatchInformation(subBatchId: string) {
    const sb = await this.ensureVisibleSubBatch(subBatchId);
    const candidates = await this.loadAllScopeCandidates(
      this.infoRepository,
      sb.batchId,
      sb.id,
    );
    const resolved = this.contentResolutionService.resolveCollection(candidates, {
      batchId: sb.batchId,
      subBatchId: sb.id,
    });
    return {
      subBatchId: sb.id,
      batchId: sb.batchId,
      ...resolved,
    };
  }

  async getSubBatchParking(subBatchId: string) {
    const sb = await this.ensureVisibleSubBatch(subBatchId);
    const candidates = await this.loadAllScopeCandidates(
      this.parkingRepository,
      sb.batchId,
      sb.id,
    );
    const resolved = this.contentResolutionService.resolveCollection(candidates, {
      batchId: sb.batchId,
      subBatchId: sb.id,
    });
    const mediaIds = resolved.items
      .map((item) => item.mapMediaId)
      .filter((id): id is string => Boolean(id));
    const mediaMap = await this.loadMediaUrlMap(mediaIds);

    return {
      subBatchId: sb.id,
      batchId: sb.batchId,
      resolvedFrom: resolved.resolvedFrom,
      isInherited: resolved.isInherited,
      isOverridden: resolved.isOverridden,
      items: resolved.items.map((item) =>
        Object.assign({}, item, {
          mapUrl: item.mapMediaId ? (mediaMap.get(item.mapMediaId) ?? null) : null,
        }),
      ),
      placeholderNotice:
        resolved.items.length === 0
          ? '[Informasi parkir dan arah kedatangan menunggu konfirmasi panitia]'
          : null,
    };
  }

  async getSubBatchActivities(subBatchId: string) {
    const sb = await this.ensureVisibleSubBatch(subBatchId);
    const candidates = await this.loadAllScopeCandidates(
      this.activityRepository,
      sb.batchId,
      sb.id,
    );
    const resolved = this.contentResolutionService.resolveCollection(candidates, {
      batchId: sb.batchId,
      subBatchId: sb.id,
    });
    const mediaIds = resolved.items
      .map((item) => item.imageMediaId)
      .filter((id): id is string => Boolean(id));
    const mediaMap = await this.loadMediaUrlMap(mediaIds);

    return {
      subBatchId: sb.id,
      batchId: sb.batchId,
      resolvedFrom: resolved.resolvedFrom,
      isInherited: resolved.isInherited,
      isOverridden: resolved.isOverridden,
      items: resolved.items.map((item) =>
        Object.assign({}, item, {
          imageUrl: item.imageMediaId
            ? (mediaMap.get(item.imageMediaId) ?? null)
            : null,
        }),
      ),
    };
  }

  async getSubBatchEmergencyContacts(subBatchId: string) {
    const sb = await this.ensureVisibleSubBatch(subBatchId);
    const candidates = await this.emergencyRepository.find({
      where: [
        {
          scopeType: ContentScope.SUB_BATCH,
          batchId: sb.batchId,
          subBatchId: sb.id,
          status: PublishStatus.PUBLISHED,
          isVerified: true,
        },
        {
          scopeType: ContentScope.BATCH,
          batchId: sb.batchId,
          status: PublishStatus.PUBLISHED,
          isVerified: true,
        },
        {
          scopeType: ContentScope.GLOBAL,
          status: PublishStatus.PUBLISHED,
          isVerified: true,
        },
      ],
      order: { displayOrder: 'ASC' },
    });

    const resolved = this.contentResolutionService.resolveCollection(candidates, {
      batchId: sb.batchId,
      subBatchId: sb.id,
    });

    return {
      subBatchId: sb.id,
      batchId: sb.batchId,
      ...resolved,
      officialNotice: 'Instruksi resmi petugas di lokasi selalu menjadi acuan utama.',
      placeholderNotice:
        resolved.items.length === 0
          ? '[Kontak darurat resmi menunggu konfirmasi panitia]'
          : null,
    };
  }

  async getSubBatchAnnouncements(subBatchId: string) {
    const sb = await this.ensureVisibleSubBatch(subBatchId);
    const candidates = await this.announcementRepository.find({
      where: [
        {
          scopeType: AnnouncementScope.SUB_BATCH,
          batchId: sb.batchId,
          subBatchId: sb.id,
          status: PublishStatus.PUBLISHED,
        },
        {
          scopeType: AnnouncementScope.BATCH,
          batchId: sb.batchId,
          status: PublishStatus.PUBLISHED,
        },
        {
          scopeType: AnnouncementScope.GLOBAL,
          status: PublishStatus.PUBLISHED,
        },
      ],
    });

    const resolved = this.contentResolutionService.resolveAnnouncements(
      candidates.map((c) =>
        Object.assign({}, c, {
          scopeType: c.scopeType as unknown as ContentScope,
        }),
      ),
      { batchId: sb.batchId, subBatchId: sb.id },
      new Date(),
    );

    return this.sortAnnouncements(resolved as unknown as AnnouncementEntity[]);
  }

  async listGlobalAnnouncements(batchId?: string, subBatchId?: string) {
    if (subBatchId) {
      return this.getSubBatchAnnouncements(subBatchId);
    }

    if (batchId) {
      await this.ensureVisibleBatch(batchId);
      const rows = await this.announcementRepository.find({
        where: [
          {
            scopeType: AnnouncementScope.BATCH,
            batchId,
            status: PublishStatus.PUBLISHED,
          },
          {
            scopeType: AnnouncementScope.GLOBAL,
            status: PublishStatus.PUBLISHED,
          },
        ],
      });
      const resolved = this.contentResolutionService.resolveAnnouncements(
        rows.map((r) =>
          Object.assign({}, r, {
            scopeType: r.scopeType as unknown as ContentScope,
          }),
        ),
        { batchId },
        new Date(),
      );
      return this.sortAnnouncements(resolved as unknown as AnnouncementEntity[]);
    }

    const now = new Date();
    const globals = await this.announcementRepository.find({
      where: {
        scopeType: AnnouncementScope.GLOBAL,
        status: PublishStatus.PUBLISHED,
      },
    });
    return this.sortAnnouncements(
      globals.filter(
        (a) =>
          (!a.publishAt || a.publishAt.getTime() <= now.getTime()) &&
          (!a.expireAt || a.expireAt.getTime() > now.getTime()),
      ),
    );
  }

  listGlobalInformation() {
    return this.infoRepository.find({
      where: {
        scopeType: ContentScope.GLOBAL,
        status: PublishStatus.PUBLISHED,
      },
      order: { displayOrder: 'ASC' },
    });
  }

  listGlobalActivities() {
    return this.activityRepository.find({
      where: {
        scopeType: ContentScope.GLOBAL,
        status: PublishStatus.PUBLISHED,
      },
      order: { displayOrder: 'ASC' },
    });
  }

  private async ensureVisibleSubBatch(
    subBatchId: string,
  ): Promise<SubBatchEntity> {
    const subBatch = await this.subBatchRepository
      .createQueryBuilder('sb')
      .innerJoinAndSelect('sb.batch', 'b')
      .where('sb.id = :subBatchId', { subBatchId })
      .andWhere('sb.status = :published', { published: PublishStatus.PUBLISHED })
      .andWhere(
        '(b.status = :published OR (b.status = :archived AND b.isPublicArchive = :publicArchive))',
        {
          published: PublishStatus.PUBLISHED,
          archived: PublishStatus.ARCHIVED,
          publicArchive: true,
        },
      )
      .getOne();

    if (!subBatch) {
      throw new NotFoundException('Published sub-batch not found');
    }
    return subBatch;
  }

  private async ensureVisibleBatch(batchId: string): Promise<BatchEntity> {
    const batch = await this.batchRepository
      .createQueryBuilder('b')
      .where('b.id = :batchId', { batchId })
      .andWhere(
        '(b.status = :published OR (b.status = :archived AND b.isPublicArchive = :publicArchive))',
        {
          published: PublishStatus.PUBLISHED,
          archived: PublishStatus.ARCHIVED,
          publicArchive: true,
        },
      )
      .getOne();

    if (!batch) {
      throw new NotFoundException('Published batch not found');
    }
    return batch;
  }

  private loadAllScopeCandidates<T extends object>(
    repo: Repository<T>,
    batchId: string,
    subBatchId: string,
  ): Promise<T[]> {
    return repo.find({
      where: [
        {
          scopeType: ContentScope.SUB_BATCH,
          batchId,
          subBatchId,
          status: PublishStatus.PUBLISHED,
        },
        {
          scopeType: ContentScope.BATCH,
          batchId,
          status: PublishStatus.PUBLISHED,
        },
        {
          scopeType: ContentScope.GLOBAL,
          status: PublishStatus.PUBLISHED,
        },
      ] as any,
      order: { displayOrder: 'ASC' } as any,
    });
  }

  private async loadMediaUrlMap(
    mediaIds: string[],
  ): Promise<Map<string, string>> {
    if (mediaIds.length === 0) {
      return new Map();
    }
    const assets = await this.mediaRepository.find({
      where: { id: In(mediaIds) },
    });
    return new Map(assets.map((asset) => [asset.id, asset.publicUrl]));
  }

  private sortAnnouncements(items: AnnouncementEntity[]): AnnouncementEntity[] {
    return [...items].sort((a, b) => {
      if (a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      const weightDiff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      if (weightDiff !== 0) {
        return weightDiff;
      }
      const aTime = (a.publishAt ?? a.createdAt).getTime();
      const bTime = (b.publishAt ?? b.createdAt).getTime();
      return bTime - aTime;
    });
  }
}
