import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import type { PaginatedResponse } from '../common/dto/pagination.dto.js';
import { ContentScope, PublishStatus } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { ScopeOwnershipService } from '../content-resolution/scope-ownership.service.js';
import {
  AgendaQueryDto,
  CreateAgendaItemDto,
  UpdateAgendaItemDto,
} from './dto/agenda.dto.js';
import { AgendaItemEntity } from './entities/agenda-item.entity.js';

const AGENDA_ALLOWED_SCOPES = [ContentScope.BATCH, ContentScope.SUB_BATCH];

@Injectable()
export class AgendaService {
  constructor(
    @InjectRepository(AgendaItemEntity)
    private readonly agendaRepository: Repository<AgendaItemEntity>,
    private readonly scopeOwnershipService: ScopeOwnershipService,
    private readonly adminScopesService: AdminScopesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async create(
    dto: CreateAgendaItemDto,
    actor: AuthenticatedUser,
  ): Promise<AgendaItemEntity> {
    const scope = await this.scopeOwnershipService.validateAndAuthorizeScope(
      actor,
      {
        scopeType: dto.scopeType,
        batchId: dto.batchId,
        subBatchId: dto.subBatchId,
        allowedScopes: AGENDA_ALLOWED_SCOPES,
      },
    );
    this.validateTimeRange(dto.startTime, dto.endTime);

    const entity = this.agendaRepository.create({
      scopeType: scope.scopeType,
      batchId: scope.batchId,
      subBatchId: scope.subBatchId,
      title: dto.title.trim(),
      description: dto.description ?? null,
      startTime: dto.startTime,
      endTime: dto.endTime ?? null,
      location: dto.location ?? null,
      phaseCategory: dto.phaseCategory ?? null,
      iconOrMediaId: dto.iconOrMediaId ?? null,
      displayOrder: dto.displayOrder ?? 0,
      status: PublishStatus.DRAFT,
      isPlaceholder: dto.isPlaceholder ?? false,
      createdBy: actor.id,
      updatedBy: actor.id,
    });

    const saved = await this.agendaRepository.save(entity);
    await this.auditLogsService.record({
      actor,
      action: 'AGENDA_ITEM_CREATED',
      entityType: 'agenda_item',
      entityId: saved.id,
      changeSummary: {
        scopeType: saved.scopeType,
        batchId: saved.batchId,
        subBatchId: saved.subBatchId,
        title: saved.title,
      },
    });
    return saved;
  }

  async findAllPaginated(
    query: AgendaQueryDto,
    actor: AuthenticatedUser,
  ): Promise<PaginatedResponse<AgendaItemEntity>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const filters = await this.adminScopesService.getPermittedFilters(actor);

    const qb = this.agendaRepository.createQueryBuilder('a');
    if (query.scopeType) qb.andWhere('a.scopeType = :scopeType', { scopeType: query.scopeType });
    if (query.batchId) qb.andWhere('a.batchId = :batchId', { batchId: query.batchId });
    if (query.subBatchId) qb.andWhere('a.subBatchId = :subBatchId', { subBatchId: query.subBatchId });
    if (query.status) qb.andWhere('a.status = :status', { status: query.status });

    if (!this.scopeOwnershipService.applyAdminScopeFilter(qb, 'a', filters)) {
      return { items: [], meta: { page, limit, totalItems: 0, totalPages: 1 } };
    }

    qb.orderBy('a.displayOrder', 'ASC')
      .addOrderBy('a.startTime', 'ASC')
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

  async update(
    id: string,
    dto: UpdateAgendaItemDto,
    actor: AuthenticatedUser,
  ): Promise<AgendaItemEntity> {
    const item = await this.agendaRepository.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException('Agenda item not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: item.batchId,
      subBatchId: item.subBatchId,
    });

    const nextStart = dto.startTime ?? item.startTime;
    const nextEnd = dto.endTime !== undefined ? dto.endTime : item.endTime;
    this.validateTimeRange(nextStart, nextEnd);

    Object.assign(item, {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.startTime !== undefined ? { startTime: dto.startTime } : {}),
      ...(dto.endTime !== undefined ? { endTime: dto.endTime } : {}),
      ...(dto.location !== undefined ? { location: dto.location } : {}),
      ...(dto.phaseCategory !== undefined ? { phaseCategory: dto.phaseCategory } : {}),
      ...(dto.iconOrMediaId !== undefined ? { iconOrMediaId: dto.iconOrMediaId } : {}),
      ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
      ...(dto.isPlaceholder !== undefined ? { isPlaceholder: dto.isPlaceholder } : {}),
      updatedBy: actor.id,
    });

    const saved = await this.agendaRepository.save(item);
    await this.auditLogsService.record({
      actor,
      action: 'AGENDA_ITEM_UPDATED',
      entityType: 'agenda_item',
      entityId: saved.id,
      changeSummary: { title: saved.title },
    });
    return saved;
  }

  async updateStatus(
    id: string,
    status: PublishStatus,
    actor: AuthenticatedUser,
  ): Promise<AgendaItemEntity> {
    const item = await this.agendaRepository.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException('Agenda item not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: item.batchId,
      subBatchId: item.subBatchId,
    });

    const fromStatus = item.status;
    item.status = status;
    item.updatedBy = actor.id;
    const saved = await this.agendaRepository.save(item);

    await this.auditLogsService.record({
      actor,
      action: 'AGENDA_ITEM_STATUS_CHANGED',
      entityType: 'agenda_item',
      entityId: saved.id,
      changeSummary: { fromStatus, toStatus: status },
    });
    return saved;
  }

  async remove(id: string, actor: AuthenticatedUser): Promise<void> {
    const item = await this.agendaRepository.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException('Agenda item not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: item.batchId,
      subBatchId: item.subBatchId,
    });

    await this.agendaRepository.delete({ id });
    await this.auditLogsService.record({
      actor,
      action: 'AGENDA_ITEM_DELETED',
      entityType: 'agenda_item',
      entityId: id,
      changeSummary: { title: item.title },
    });
  }

  private validateTimeRange(startTime: string, endTime?: string | null): void {
    if (startTime && endTime && endTime <= startTime) {
      throw new BadRequestException('endTime must be later than startTime');
    }
  }
}
