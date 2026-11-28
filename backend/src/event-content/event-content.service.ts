import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ObjectLiteral, Repository } from 'typeorm';
import { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import { AgendaItemEntity } from '../agenda/entities/agenda-item.entity.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import type { PaginatedResponse } from '../common/dto/pagination.dto.js';
import {
  AnnouncementPriority,
  AnnouncementScope,
  ContentScope,
  EmergencyContactType,
  InformationCategory,
  PreparationCategory,
  PublishStatus,
} from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { ScopeOwnershipService } from '../content-resolution/scope-ownership.service.js';
import { ParticipantEntity } from '../participants/entities/participant.entity.js';
import {
  AnnouncementQueryDto,
  CreateActivityDto,
  CreateAnnouncementDto,
  CreateEmergencyContactDto,
  CreateInformationPageDto,
  CreateParkingInfoDto,
  CreatePreparationItemDto,
  ScopedContentQueryDto,
  UpdateActivityDto,
  UpdateAnnouncementDto,
  UpdateEmergencyContactDto,
  UpdateInformationPageDto,
  UpdateParkingInfoDto,
  UpdatePreparationItemDto,
} from './dto/event-content.dto.js';
import { ActivityEntity } from './entities/activity.entity.js';
import { AnnouncementEntity } from './entities/announcement.entity.js';
import { EmergencyContactEntity } from './entities/emergency-contact.entity.js';
import { InformationPageEntity } from './entities/information-page.entity.js';
import { ParkingInformationEntity } from './entities/parking-information.entity.js';
import { PreparationItemEntity } from './entities/preparation-item.entity.js';

const ALL_CONTENT_SCOPES = [
  ContentScope.GLOBAL,
  ContentScope.BATCH,
  ContentScope.SUB_BATCH,
];

interface ScopedEntityShape extends ObjectLiteral {
  id: string;
  batchId: string | null;
  subBatchId: string | null;
  status: PublishStatus;
  displayOrder: number;
  updatedBy: string | null;
}

@Injectable()
export class EventContentService {
  constructor(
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
    @InjectRepository(AgendaItemEntity)
    private readonly agendaRepository: Repository<AgendaItemEntity>,
    @InjectRepository(ParticipantEntity)
    private readonly participantRepository: Repository<ParticipantEntity>,
    private readonly scopeOwnershipService: ScopeOwnershipService,
    private readonly adminScopesService: AdminScopesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  // ---- Preparation Checklists ----
  listChecklists(query: ScopedContentQueryDto, actor: AuthenticatedUser) {
    return this.listScoped(this.prepRepository, 'prep', query, actor);
  }

  async createChecklist(dto: CreatePreparationItemDto, actor: AuthenticatedUser) {
    const scope = await this.scopeOwnershipService.validateAndAuthorizeScope(actor, {
      scopeType: dto.scopeType,
      batchId: dto.batchId,
      subBatchId: dto.subBatchId,
      allowedScopes: ALL_CONTENT_SCOPES,
    });
    const saved = await this.prepRepository.save(
      this.prepRepository.create({
        scopeType: scope.scopeType,
        batchId: scope.batchId,
        subBatchId: scope.subBatchId,
        title: dto.title.trim(),
        explanation: dto.explanation ?? null,
        category: dto.category ?? PreparationCategory.OTHER,
        isMandatory: dto.isMandatory ?? false,
        displayOrder: dto.displayOrder ?? 0,
        status: PublishStatus.DRAFT,
        isPlaceholder: dto.isPlaceholder ?? false,
        createdBy: actor.id,
        updatedBy: actor.id,
      }),
    );
    await this.auditLogsService.record({
      actor,
      action: 'CHECKLIST_CREATED',
      entityType: 'preparation_item',
      entityId: saved.id,
      changeSummary: { scopeType: saved.scopeType, title: saved.title },
    });
    return saved;
  }

  async updateChecklist(
    id: string,
    dto: UpdatePreparationItemDto,
    actor: AuthenticatedUser,
  ) {
    const item = await this.findAndAuthorize(this.prepRepository, id, actor, 'Checklist item');
    Object.assign(item, {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.explanation !== undefined ? { explanation: dto.explanation } : {}),
      ...(dto.category !== undefined ? { category: dto.category } : {}),
      ...(dto.isMandatory !== undefined ? { isMandatory: dto.isMandatory } : {}),
      ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
      ...(dto.isPlaceholder !== undefined ? { isPlaceholder: dto.isPlaceholder } : {}),
      updatedBy: actor.id,
    });
    const saved = await this.prepRepository.save(item);
    await this.auditLogsService.record({
      actor,
      action: 'CHECKLIST_UPDATED',
      entityType: 'preparation_item',
      entityId: saved.id,
      changeSummary: { title: saved.title },
    });
    return saved;
  }

  updateChecklistStatus(id: string, status: PublishStatus, actor: AuthenticatedUser) {
    return this.updateStatusScoped(
      this.prepRepository,
      id,
      status,
      actor,
      'preparation_item',
      'CHECKLIST_STATUS_CHANGED',
    );
  }

  removeChecklist(id: string, actor: AuthenticatedUser) {
    return this.removeScoped(
      this.prepRepository,
      id,
      actor,
      'preparation_item',
      'CHECKLIST_DELETED',
    );
  }

  // ---- Information Pages / FAQ ----
  listInformationPages(query: ScopedContentQueryDto, actor: AuthenticatedUser) {
    return this.listScoped(this.infoRepository, 'info', query, actor);
  }

  async createInformationPage(dto: CreateInformationPageDto, actor: AuthenticatedUser) {
    const scope = await this.scopeOwnershipService.validateAndAuthorizeScope(actor, {
      scopeType: dto.scopeType,
      batchId: dto.batchId,
      subBatchId: dto.subBatchId,
      allowedScopes: ALL_CONTENT_SCOPES,
    });
    const saved = await this.infoRepository.save(
      this.infoRepository.create({
        scopeType: scope.scopeType,
        batchId: scope.batchId,
        subBatchId: scope.subBatchId,
        slug: dto.slug.trim().toLowerCase(),
        category: dto.category ?? InformationCategory.OVERVIEW,
        title: dto.title.trim(),
        bodyMarkdown: dto.bodyMarkdown,
        displayOrder: dto.displayOrder ?? 0,
        status: PublishStatus.DRAFT,
        isPlaceholder: dto.isPlaceholder ?? false,
        createdBy: actor.id,
        updatedBy: actor.id,
      }),
    );
    await this.auditLogsService.record({
      actor,
      action: 'INFORMATION_PAGE_CREATED',
      entityType: 'information_page',
      entityId: saved.id,
      changeSummary: { scopeType: saved.scopeType, slug: saved.slug },
    });
    return saved;
  }

  async updateInformationPage(
    id: string,
    dto: UpdateInformationPageDto,
    actor: AuthenticatedUser,
  ) {
    const item = await this.findAndAuthorize(this.infoRepository, id, actor, 'Information page');
    Object.assign(item, {
      ...(dto.slug !== undefined ? { slug: dto.slug.trim().toLowerCase() } : {}),
      ...(dto.category !== undefined ? { category: dto.category } : {}),
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.bodyMarkdown !== undefined ? { bodyMarkdown: dto.bodyMarkdown } : {}),
      ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
      ...(dto.isPlaceholder !== undefined ? { isPlaceholder: dto.isPlaceholder } : {}),
      updatedBy: actor.id,
    });
    const saved = await this.infoRepository.save(item);
    await this.auditLogsService.record({
      actor,
      action: 'INFORMATION_PAGE_UPDATED',
      entityType: 'information_page',
      entityId: saved.id,
      changeSummary: { slug: saved.slug },
    });
    return saved;
  }

  updateInformationPageStatus(
    id: string,
    status: PublishStatus,
    actor: AuthenticatedUser,
  ) {
    return this.updateStatusScoped(
      this.infoRepository,
      id,
      status,
      actor,
      'information_page',
      'INFORMATION_PAGE_STATUS_CHANGED',
    );
  }

  removeInformationPage(id: string, actor: AuthenticatedUser) {
    return this.removeScoped(
      this.infoRepository,
      id,
      actor,
      'information_page',
      'INFORMATION_PAGE_DELETED',
    );
  }

  // ---- Parking & Arrival ----
  listParking(query: ScopedContentQueryDto, actor: AuthenticatedUser) {
    return this.listScoped(this.parkingRepository, 'parking', query, actor);
  }

  async createParking(dto: CreateParkingInfoDto, actor: AuthenticatedUser) {
    const scope = await this.scopeOwnershipService.validateAndAuthorizeScope(actor, {
      scopeType: dto.scopeType,
      batchId: dto.batchId,
      subBatchId: dto.subBatchId,
      allowedScopes: ALL_CONTENT_SCOPES,
    });
    const saved = await this.parkingRepository.save(
      this.parkingRepository.create({
        scopeType: scope.scopeType,
        batchId: scope.batchId,
        subBatchId: scope.subBatchId,
        title: dto.title.trim(),
        description: dto.description ?? null,
        entryGate: dto.entryGate ?? null,
        arrivalGuidance: dto.arrivalGuidance ?? null,
        notes: dto.notes ?? null,
        mapMediaId: dto.mapMediaId ?? null,
        displayOrder: dto.displayOrder ?? 0,
        status: PublishStatus.DRAFT,
        isPlaceholder: dto.isPlaceholder ?? false,
        createdBy: actor.id,
        updatedBy: actor.id,
      }),
    );
    await this.auditLogsService.record({
      actor,
      action: 'PARKING_CREATED',
      entityType: 'parking_information',
      entityId: saved.id,
      changeSummary: { scopeType: saved.scopeType, title: saved.title },
    });
    return saved;
  }

  async updateParking(
    id: string,
    dto: UpdateParkingInfoDto,
    actor: AuthenticatedUser,
  ) {
    const item = await this.findAndAuthorize(this.parkingRepository, id, actor, 'Parking information');
    Object.assign(item, {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.entryGate !== undefined ? { entryGate: dto.entryGate } : {}),
      ...(dto.arrivalGuidance !== undefined ? { arrivalGuidance: dto.arrivalGuidance } : {}),
      ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      ...(dto.mapMediaId !== undefined ? { mapMediaId: dto.mapMediaId } : {}),
      ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
      ...(dto.isPlaceholder !== undefined ? { isPlaceholder: dto.isPlaceholder } : {}),
      updatedBy: actor.id,
    });
    const saved = await this.parkingRepository.save(item);
    await this.auditLogsService.record({
      actor,
      action: 'PARKING_UPDATED',
      entityType: 'parking_information',
      entityId: saved.id,
      changeSummary: { title: saved.title },
    });
    return saved;
  }

  updateParkingStatus(id: string, status: PublishStatus, actor: AuthenticatedUser) {
    return this.updateStatusScoped(
      this.parkingRepository,
      id,
      status,
      actor,
      'parking_information',
      'PARKING_STATUS_CHANGED',
    );
  }

  removeParking(id: string, actor: AuthenticatedUser) {
    return this.removeScoped(
      this.parkingRepository,
      id,
      actor,
      'parking_information',
      'PARKING_DELETED',
    );
  }

  // ---- Activities ----
  listActivities(query: ScopedContentQueryDto, actor: AuthenticatedUser) {
    return this.listScoped(this.activityRepository, 'act', query, actor);
  }

  async createActivity(dto: CreateActivityDto, actor: AuthenticatedUser) {
    const scope = await this.scopeOwnershipService.validateAndAuthorizeScope(actor, {
      scopeType: dto.scopeType,
      batchId: dto.batchId,
      subBatchId: dto.subBatchId,
      allowedScopes: ALL_CONTENT_SCOPES,
    });
    if (dto.linkedAgendaItemId) {
      const linked = await this.agendaRepository.findOne({
        where: { id: dto.linkedAgendaItemId },
      });
      if (!linked) {
        throw new NotFoundException('Linked agenda item not found');
      }
    }
    const saved = await this.activityRepository.save(
      this.activityRepository.create({
        scopeType: scope.scopeType,
        batchId: scope.batchId,
        subBatchId: scope.subBatchId,
        title: dto.title.trim(),
        description: dto.description ?? null,
        scheduleText: dto.scheduleText ?? null,
        location: dto.location ?? null,
        targetAudience: dto.targetAudience ?? null,
        imageMediaId: dto.imageMediaId ?? null,
        linkedAgendaItemId: dto.linkedAgendaItemId ?? null,
        displayOrder: dto.displayOrder ?? 0,
        status: PublishStatus.DRAFT,
        isPlaceholder: dto.isPlaceholder ?? false,
        createdBy: actor.id,
        updatedBy: actor.id,
      }),
    );
    await this.auditLogsService.record({
      actor,
      action: 'ACTIVITY_CREATED',
      entityType: 'activity',
      entityId: saved.id,
      changeSummary: { scopeType: saved.scopeType, title: saved.title },
    });
    return saved;
  }

  async updateActivity(id: string, dto: UpdateActivityDto, actor: AuthenticatedUser) {
    const item = await this.findAndAuthorize(this.activityRepository, id, actor, 'Activity');
    if (dto.linkedAgendaItemId) {
      const linked = await this.agendaRepository.findOne({
        where: { id: dto.linkedAgendaItemId },
      });
      if (!linked) {
        throw new NotFoundException('Linked agenda item not found');
      }
    }
    Object.assign(item, {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.scheduleText !== undefined ? { scheduleText: dto.scheduleText } : {}),
      ...(dto.location !== undefined ? { location: dto.location } : {}),
      ...(dto.targetAudience !== undefined ? { targetAudience: dto.targetAudience } : {}),
      ...(dto.imageMediaId !== undefined ? { imageMediaId: dto.imageMediaId } : {}),
      ...(dto.linkedAgendaItemId !== undefined
        ? { linkedAgendaItemId: dto.linkedAgendaItemId }
        : {}),
      ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
      ...(dto.isPlaceholder !== undefined ? { isPlaceholder: dto.isPlaceholder } : {}),
      updatedBy: actor.id,
    });
    const saved = await this.activityRepository.save(item);
    await this.auditLogsService.record({
      actor,
      action: 'ACTIVITY_UPDATED',
      entityType: 'activity',
      entityId: saved.id,
      changeSummary: { title: saved.title },
    });
    return saved;
  }

  updateActivityStatus(id: string, status: PublishStatus, actor: AuthenticatedUser) {
    return this.updateStatusScoped(
      this.activityRepository,
      id,
      status,
      actor,
      'activity',
      'ACTIVITY_STATUS_CHANGED',
    );
  }

  removeActivity(id: string, actor: AuthenticatedUser) {
    return this.removeScoped(
      this.activityRepository,
      id,
      actor,
      'activity',
      'ACTIVITY_DELETED',
    );
  }

  // ---- Emergency Contacts ----
  listEmergencyContacts(query: ScopedContentQueryDto, actor: AuthenticatedUser) {
    return this.listScoped(this.emergencyRepository, 'ec', query, actor);
  }

  async createEmergencyContact(
    dto: CreateEmergencyContactDto,
    actor: AuthenticatedUser,
  ) {
    const scope = await this.scopeOwnershipService.validateAndAuthorizeScope(actor, {
      scopeType: dto.scopeType,
      batchId: dto.batchId,
      subBatchId: dto.subBatchId,
      allowedScopes: ALL_CONTENT_SCOPES,
    });
    const saved = await this.emergencyRepository.save(
      this.emergencyRepository.create({
        scopeType: scope.scopeType,
        batchId: scope.batchId,
        subBatchId: scope.subBatchId,
        label: dto.label.trim(),
        contactType: dto.contactType ?? EmergencyContactType.EMERGENCY,
        phoneNumber: dto.phoneNumber.trim(),
        instructions: dto.instructions ?? null,
        isVerified: dto.isVerified ?? false,
        displayOrder: dto.displayOrder ?? 0,
        status: PublishStatus.DRAFT,
        isPlaceholder: dto.isPlaceholder ?? false,
        createdBy: actor.id,
        updatedBy: actor.id,
      }),
    );
    await this.auditLogsService.record({
      actor,
      action: 'EMERGENCY_CONTACT_CREATED',
      entityType: 'emergency_contact',
      entityId: saved.id,
      changeSummary: {
        scopeType: saved.scopeType,
        label: saved.label,
        isVerified: saved.isVerified,
      },
    });
    return saved;
  }

  async updateEmergencyContact(
    id: string,
    dto: UpdateEmergencyContactDto,
    actor: AuthenticatedUser,
  ) {
    const item = await this.findAndAuthorize(
      this.emergencyRepository,
      id,
      actor,
      'Emergency contact',
    );
    Object.assign(item, {
      ...(dto.label !== undefined ? { label: dto.label.trim() } : {}),
      ...(dto.contactType !== undefined ? { contactType: dto.contactType } : {}),
      ...(dto.phoneNumber !== undefined ? { phoneNumber: dto.phoneNumber.trim() } : {}),
      ...(dto.instructions !== undefined ? { instructions: dto.instructions } : {}),
      ...(dto.isVerified !== undefined ? { isVerified: dto.isVerified } : {}),
      ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
      ...(dto.isPlaceholder !== undefined ? { isPlaceholder: dto.isPlaceholder } : {}),
      updatedBy: actor.id,
    });
    const saved = await this.emergencyRepository.save(item);
    await this.auditLogsService.record({
      actor,
      action: 'EMERGENCY_CONTACT_UPDATED',
      entityType: 'emergency_contact',
      entityId: saved.id,
      changeSummary: { label: saved.label, isVerified: saved.isVerified },
    });
    return saved;
  }

  async updateEmergencyContactStatus(
    id: string,
    status: PublishStatus,
    actor: AuthenticatedUser,
  ) {
    const item = await this.findAndAuthorize(
      this.emergencyRepository,
      id,
      actor,
      'Emergency contact',
    );
    if (status === PublishStatus.PUBLISHED && !item.isVerified) {
      throw new BadRequestException(
        'Emergency contact must be verified (isVerified=true) before publishing',
      );
    }
    const fromStatus = item.status;
    item.status = status;
    item.updatedBy = actor.id;
    const saved = await this.emergencyRepository.save(item);
    await this.auditLogsService.record({
      actor,
      action: 'EMERGENCY_CONTACT_STATUS_CHANGED',
      entityType: 'emergency_contact',
      entityId: saved.id,
      changeSummary: { fromStatus, toStatus: status },
    });
    return saved;
  }

  removeEmergencyContact(id: string, actor: AuthenticatedUser) {
    return this.removeScoped(
      this.emergencyRepository,
      id,
      actor,
      'emergency_contact',
      'EMERGENCY_CONTACT_DELETED',
    );
  }

  // ---- Announcements ----
  async listAnnouncements(
    query: AnnouncementQueryDto,
    actor: AuthenticatedUser,
  ): Promise<PaginatedResponse<AnnouncementEntity>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const filters = await this.adminScopesService.getPermittedFilters(actor);

    const qb = this.announcementRepository.createQueryBuilder('ann');
    if (query.scopeType) qb.andWhere('ann.scopeType = :scopeType', { scopeType: query.scopeType });
    if (query.batchId) qb.andWhere('ann.batchId = :batchId', { batchId: query.batchId });
    if (query.subBatchId) qb.andWhere('ann.subBatchId = :subBatchId', { subBatchId: query.subBatchId });
    if (query.status) qb.andWhere('ann.status = :status', { status: query.status });

    if (!this.scopeOwnershipService.applyAdminScopeFilter(qb, 'ann', filters)) {
      return { items: [], meta: { page, limit, totalItems: 0, totalPages: 1 } };
    }

    qb.orderBy('ann.isPinned', 'DESC')
      .addOrderBy('ann.displayOrder', 'ASC')
      .addOrderBy('ann.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return {
      items,
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  async createAnnouncement(dto: CreateAnnouncementDto, actor: AuthenticatedUser) {
    const publishAt = dto.publishAt ? new Date(dto.publishAt) : null;
    const expireAt = dto.expireAt ? new Date(dto.expireAt) : null;
    if (publishAt && expireAt && expireAt <= publishAt) {
      throw new BadRequestException('expireAt must be later than publishAt');
    }

    let batchId: string | null = dto.batchId ?? null;
    let subBatchId: string | null = dto.subBatchId ?? null;

    if (dto.scopeType === AnnouncementScope.PARTICIPANT) {
      if (!dto.targetParticipantId) {
        throw new BadRequestException(
          'PARTICIPANT announcement requires targetParticipantId',
        );
      }
      const participant = await this.participantRepository.findOne({
        where: { id: dto.targetParticipantId },
      });
      if (!participant) {
        throw new NotFoundException('Target participant not found');
      }
      await this.adminScopesService.assertCanManage(actor, { batchId, subBatchId });
    } else {
      if (dto.targetParticipantId) {
        throw new BadRequestException(
          'targetParticipantId is only allowed when scopeType is PARTICIPANT',
        );
      }
      const validated = await this.scopeOwnershipService.validateAndAuthorizeScope(
        actor,
        {
          scopeType: dto.scopeType as unknown as ContentScope,
          batchId,
          subBatchId,
          allowedScopes: ALL_CONTENT_SCOPES,
        },
      );
      batchId = validated.batchId;
      subBatchId = validated.subBatchId;
    }

    const saved = await this.announcementRepository.save(
      this.announcementRepository.create({
        scopeType: dto.scopeType,
        batchId,
        subBatchId,
        targetParticipantId: dto.targetParticipantId ?? null,
        title: dto.title.trim(),
        message: dto.message,
        priority: dto.priority ?? AnnouncementPriority.NORMAL,
        isPinned: dto.isPinned ?? false,
        publishAt,
        expireAt,
        attachmentMediaId: dto.attachmentMediaId ?? null,
        displayOrder: dto.displayOrder ?? 0,
        status: PublishStatus.DRAFT,
        createdBy: actor.id,
        updatedBy: actor.id,
      }),
    );

    await this.auditLogsService.record({
      actor,
      action: 'ANNOUNCEMENT_CREATED',
      entityType: 'announcement',
      entityId: saved.id,
      changeSummary: { scopeType: saved.scopeType, title: saved.title },
    });
    return saved;
  }

  async updateAnnouncement(
    id: string,
    dto: UpdateAnnouncementDto,
    actor: AuthenticatedUser,
  ) {
    const item = await this.findAndAuthorize(
      this.announcementRepository,
      id,
      actor,
      'Announcement',
    );

    const nextPublish =
      dto.publishAt !== undefined
        ? dto.publishAt
          ? new Date(dto.publishAt)
          : null
        : item.publishAt;
    const nextExpire =
      dto.expireAt !== undefined
        ? dto.expireAt
          ? new Date(dto.expireAt)
          : null
        : item.expireAt;

    if (nextPublish && nextExpire && nextExpire <= nextPublish) {
      throw new BadRequestException('expireAt must be later than publishAt');
    }

    Object.assign(item, {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.message !== undefined ? { message: dto.message } : {}),
      ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
      ...(dto.isPinned !== undefined ? { isPinned: dto.isPinned } : {}),
      ...(dto.publishAt !== undefined ? { publishAt: nextPublish } : {}),
      ...(dto.expireAt !== undefined ? { expireAt: nextExpire } : {}),
      ...(dto.attachmentMediaId !== undefined
        ? { attachmentMediaId: dto.attachmentMediaId }
        : {}),
      ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
      updatedBy: actor.id,
    });

    const saved = await this.announcementRepository.save(item);
    await this.auditLogsService.record({
      actor,
      action: 'ANNOUNCEMENT_UPDATED',
      entityType: 'announcement',
      entityId: saved.id,
      changeSummary: { title: saved.title },
    });
    return saved;
  }

  updateAnnouncementStatus(
    id: string,
    status: PublishStatus,
    actor: AuthenticatedUser,
  ) {
    return this.updateStatusScoped(
      this.announcementRepository,
      id,
      status,
      actor,
      'announcement',
      'ANNOUNCEMENT_STATUS_CHANGED',
    );
  }

  removeAnnouncement(id: string, actor: AuthenticatedUser) {
    return this.removeScoped(
      this.announcementRepository,
      id,
      actor,
      'announcement',
      'ANNOUNCEMENT_DELETED',
    );
  }

  // ---- Shared Scoped Helpers ----
  private async listScoped<T extends ScopedEntityShape>(
    repo: Repository<T>,
    alias: string,
    query: ScopedContentQueryDto,
    actor: AuthenticatedUser,
  ): Promise<PaginatedResponse<T>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const filters = await this.adminScopesService.getPermittedFilters(actor);

    const qb = repo.createQueryBuilder(alias);
    if (query.scopeType) {
      qb.andWhere(`${alias}.scopeType = :scopeType`, { scopeType: query.scopeType });
    }
    if (query.batchId) {
      qb.andWhere(`${alias}.batchId = :batchId`, { batchId: query.batchId });
    }
    if (query.subBatchId) {
      qb.andWhere(`${alias}.subBatchId = :subBatchId`, { subBatchId: query.subBatchId });
    }
    if (query.status) {
      qb.andWhere(`${alias}.status = :status`, { status: query.status });
    }

    if (!this.scopeOwnershipService.applyAdminScopeFilter(qb, alias, filters)) {
      return { items: [], meta: { page, limit, totalItems: 0, totalPages: 1 } };
    }

    qb.orderBy(`${alias}.displayOrder`, 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return {
      items,
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  private async findAndAuthorize<T extends ScopedEntityShape>(
    repo: Repository<T>,
    id: string,
    actor: AuthenticatedUser,
    label: string,
  ): Promise<T> {
    const item = await repo.findOne({ where: { id } as any });
    if (!item) {
      throw new NotFoundException(`${label} not found`);
    }
    await this.adminScopesService.assertCanManage(actor, {
      batchId: item.batchId,
      subBatchId: item.subBatchId,
    });
    return item;
  }

  private async updateStatusScoped<T extends ScopedEntityShape>(
    repo: Repository<T>,
    id: string,
    status: PublishStatus,
    actor: AuthenticatedUser,
    entityType: string,
    action: string,
  ): Promise<T> {
    const item = await this.findAndAuthorize(repo, id, actor, entityType);
    const fromStatus = item.status;
    item.status = status;
    item.updatedBy = actor.id;
    const saved = await repo.save(item);
    await this.auditLogsService.record({
      actor,
      action,
      entityType,
      entityId: saved.id,
      changeSummary: { fromStatus, toStatus: status },
    });
    return saved;
  }

  private async removeScoped<T extends ScopedEntityShape>(
    repo: Repository<T>,
    id: string,
    actor: AuthenticatedUser,
    entityType: string,
    action: string,
  ): Promise<void> {
    await this.findAndAuthorize(repo, id, actor, entityType);
    await repo.delete({ id } as any);
    await this.auditLogsService.record({
      actor,
      action,
      entityType,
      entityId: id,
    });
  }
}
