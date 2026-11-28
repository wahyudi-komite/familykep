import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AssignmentsService,
  type MyAssignmentView,
} from '../assignments/assignments.service.js';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import { DEFAULT_TIMEZONE } from '../common/constants/timezone.constant.js';
import { PublishStatus } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import type { AnnouncementEntity } from '../event-content/entities/announcement.entity.js';
import { PlatformSettingsService } from '../platform-settings/platform-settings.service.js';
import { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';
import { PublicContentService } from './public-content.service.js';

export type InformationalDateStatus =
  | 'Upcoming'
  | 'Ongoing'
  | 'Previous'
  | 'Archived';

export interface PublicSubBatchSummary {
  id: string;
  batchId: string;
  batchCode: string;
  batchName: string;
  code: string;
  name: string;
  description: string | null;
  eventConcept: string | null;
  eventDate: string | null;
  startTime: string | null;
  endTime: string | null;
  venue: string | null;
  status: PublishStatus;
  isActive: boolean;
  displayOrder: number;
}

export interface PublicBatchView {
  id: string;
  code: string;
  name: string;
  description: string | null;
  eventConcept: string | null;
  coverMediaId: string | null;
  dateStart: string | null;
  dateEnd: string | null;
  timezone: string;
  status: PublishStatus;
  isActive: boolean;
  isPublicArchive: boolean;
  dateStatusLabel: InformationalDateStatus;
  subBatches: PublicSubBatchSummary[];
}

export interface PublicHomeResponse {
  mySubBatch: MyAssignmentView | null;
  activeBatches: PublicBatchView[];
  activeSubBatches: PublicSubBatchSummary[];
  announcements: AnnouncementEntity[];
  hasActiveEvents: boolean;
  emptyState: {
    title: string;
    message: string;
  };
  defaultTimezone: string;
}

@Injectable()
export class PublicEventsService {
  constructor(
    @InjectRepository(BatchEntity)
    private readonly batchRepository: Repository<BatchEntity>,
    @InjectRepository(SubBatchEntity)
    private readonly subBatchRepository: Repository<SubBatchEntity>,
    private readonly platformSettingsService: PlatformSettingsService,
    private readonly assignmentsService: AssignmentsService,
    private readonly publicContentService: PublicContentService,
  ) {}

  async getHome(user?: AuthenticatedUser | null): Promise<PublicHomeResponse> {
    const mySubBatchPromise =
      user?.subjectType === 'PARTICIPANT' && user.participantId
        ? this.assignmentsService.findCurrentAssignmentForParticipant(
            user.participantId,
          )
        : Promise.resolve(null);

    const [
      mySubBatch,
      activeBatchRows,
      activeSubBatchRows,
      announcements,
      emptySetting,
      tzSetting,
    ] = await Promise.all([
      mySubBatchPromise,
      this.batchRepository.find({
        where: {
          status: PublishStatus.PUBLISHED,
          isActive: true,
          showInActiveHome: true,
        },
        relations: { subBatches: true },
        order: { dateStart: 'ASC', createdAt: 'DESC' },
      }),
      this.subBatchRepository
        .createQueryBuilder('sb')
        .innerJoinAndSelect('sb.batch', 'b')
        .where('sb.status = :published', { published: PublishStatus.PUBLISHED })
        .andWhere('sb.isActive = :active', { active: true })
        .andWhere('sb.showInActiveHome = :show', { show: true })
        .andWhere('b.status = :published', { published: PublishStatus.PUBLISHED })
        .orderBy('b.dateStart', 'ASC')
        .addOrderBy('sb.displayOrder', 'ASC')
        .addOrderBy('sb.code', 'ASC')
        .getMany(),
      this.publicContentService.listGlobalAnnouncements(),
      this.platformSettingsService.getSetting('home_empty_state'),
      this.platformSettingsService.getSetting('default_timezone'),
    ]);

    const defaultTimezone =
      (tzSetting?.valueJson?.['timezone'] as string | undefined) ??
      DEFAULT_TIMEZONE;
    const todayInTz = this.formatDateInTimezone(new Date(), defaultTimezone);

    const activeBatches = activeBatchRows.map((batch) =>
      this.toPublicBatchView(batch, todayInTz),
    );
    const activeSubBatches = activeSubBatchRows.map((sb) =>
      this.toPublicSubBatchSummary(sb, sb.batch),
    );

    const emptyState = {
      title:
        (emptySetting?.valueJson?.['title'] as string | undefined) ??
        'Belum ada sesi acara aktif saat ini',
      message:
        (emptySetting?.valueJson?.['message'] as string | undefined) ??
        'Silakan lihat katalog All Batches untuk melihat daftar batch yang telah dipublikasikan.',
    };

    return {
      mySubBatch,
      activeBatches,
      activeSubBatches,
      announcements: announcements.slice(0, 10),
      hasActiveEvents: activeBatches.length > 0 || activeSubBatches.length > 0,
      emptyState,
      defaultTimezone,
    };
  }

  async listPublicBatches(): Promise<PublicBatchView[]> {
    const batches = await this.batchRepository
      .createQueryBuilder('b')
      .leftJoinAndSelect(
        'b.subBatches',
        'sb',
        'sb.status = :published',
        { published: PublishStatus.PUBLISHED },
      )
      .where('b.status = :published', { published: PublishStatus.PUBLISHED })
      .orWhere('(b.status = :archived AND b.isPublicArchive = :publicArchive)', {
        archived: PublishStatus.ARCHIVED,
        publicArchive: true,
      })
      .orderBy('b.dateStart', 'DESC')
      .addOrderBy('b.createdAt', 'DESC')
      .addOrderBy('sb.displayOrder', 'ASC')
      .addOrderBy('sb.code', 'ASC')
      .getMany();

    const todayInDefaultTz = this.formatDateInTimezone(
      new Date(),
      DEFAULT_TIMEZONE,
    );
    return batches.map((batch) =>
      this.toPublicBatchView(batch, todayInDefaultTz),
    );
  }

  async getPublicBatch(batchId: string): Promise<PublicBatchView> {
    const batch = await this.batchRepository
      .createQueryBuilder('b')
      .leftJoinAndSelect(
        'b.subBatches',
        'sb',
        'sb.status = :published',
        { published: PublishStatus.PUBLISHED },
      )
      .where('b.id = :batchId', { batchId })
      .andWhere(
        '(b.status = :published OR (b.status = :archived AND b.isPublicArchive = :publicArchive))',
        {
          published: PublishStatus.PUBLISHED,
          archived: PublishStatus.ARCHIVED,
          publicArchive: true,
        },
      )
      .orderBy('sb.displayOrder', 'ASC')
      .addOrderBy('sb.code', 'ASC')
      .getOne();

    if (!batch) {
      throw new NotFoundException('Published batch not found');
    }

    const todayInTz = this.formatDateInTimezone(
      new Date(),
      batch.timezone || DEFAULT_TIMEZONE,
    );
    return this.toPublicBatchView(batch, todayInTz);
  }

  async getPublicSubBatchesForBatch(
    batchId: string,
  ): Promise<PublicSubBatchSummary[]> {
    const batch = await this.getPublicBatch(batchId);
    return batch.subBatches;
  }

  async getPublicSubBatch(subBatchId: string): Promise<PublicSubBatchSummary> {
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

    return this.toPublicSubBatchSummary(subBatch, subBatch.batch);
  }

  private toPublicBatchView(
    batch: BatchEntity,
    todayIsoDate: string,
  ): PublicBatchView {
    const publishedSubBatches = (batch.subBatches ?? [])
      .filter((sb) => sb.status === PublishStatus.PUBLISHED)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((sb) => this.toPublicSubBatchSummary(sb, batch));

    return {
      id: batch.id,
      code: batch.code,
      name: batch.name,
      description: batch.description,
      eventConcept: batch.eventConcept,
      coverMediaId: batch.coverMediaId,
      dateStart: batch.dateStart,
      dateEnd: batch.dateEnd,
      timezone: batch.timezone,
      status: batch.status,
      isActive: batch.isActive,
      isPublicArchive: batch.isPublicArchive,
      dateStatusLabel: this.computeDateStatusLabel(batch, todayIsoDate),
      subBatches: publishedSubBatches,
    };
  }

  private toPublicSubBatchSummary(
    sb: SubBatchEntity,
    batch: BatchEntity,
  ): PublicSubBatchSummary {
    return {
      id: sb.id,
      batchId: batch.id,
      batchCode: batch.code,
      batchName: batch.name,
      code: sb.code,
      name: sb.name,
      description: sb.description,
      eventConcept: sb.eventConceptOverride ?? batch.eventConcept,
      eventDate: sb.eventDate,
      startTime: sb.startTime,
      endTime: sb.endTime,
      venue: sb.venue,
      status: sb.status,
      isActive: sb.isActive,
      displayOrder: sb.displayOrder,
    };
  }

  private computeDateStatusLabel(
    batch: BatchEntity,
    todayIsoDate: string,
  ): InformationalDateStatus {
    if (batch.status === PublishStatus.ARCHIVED) {
      return 'Archived';
    }
    const endDate = batch.dateEnd ?? batch.dateStart;
    if (endDate && endDate < todayIsoDate) {
      return 'Previous';
    }
    if (batch.dateStart && batch.dateStart > todayIsoDate) {
      return 'Upcoming';
    }
    if (batch.dateStart && batch.dateStart <= todayIsoDate) {
      return 'Ongoing';
    }
    return 'Upcoming';
  }

  private formatDateInTimezone(date: Date, timeZone: string): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  }
}
