import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import type { PaginatedResponse } from '../common/dto/pagination.dto.js';
import { PublishStatus } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { isDuplicateEntryError } from '../common/utils/mysql-error.util.js';
import { CreateSubBatchDto } from './dto/create-sub-batch.dto.js';
import { SubBatchQueryDto } from './dto/sub-batch-query.dto.js';
import { UpdateSubBatchActiveDto } from './dto/update-sub-batch-active.dto.js';
import { UpdateSubBatchDto } from './dto/update-sub-batch.dto.js';
import { SubBatchEntity } from './entities/sub-batch.entity.js';

@Injectable()
export class SubBatchesService {
  constructor(
    @InjectRepository(SubBatchEntity)
    private readonly subBatchRepository: Repository<SubBatchEntity>,
    @InjectRepository(BatchEntity)
    private readonly batchRepository: Repository<BatchEntity>,
    private readonly adminScopesService: AdminScopesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async create(
    dto: CreateSubBatchDto,
    actor: AuthenticatedUser,
  ): Promise<SubBatchEntity> {
    const parentBatch = await this.batchRepository.findOne({
      where: { id: dto.batchId },
    });
    if (!parentBatch) {
      throw new NotFoundException('Parent batch not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: dto.batchId,
    });
    this.validateTimeRange(dto.startTime, dto.endTime);

    const entity = this.subBatchRepository.create({
      batchId: dto.batchId,
      code: dto.code.trim(),
      name: dto.name.trim(),
      description: dto.description ?? null,
      eventConceptOverride: dto.eventConceptOverride ?? null,
      eventDate: dto.eventDate ?? null,
      startTime: dto.startTime ?? null,
      endTime: dto.endTime ?? null,
      venue: dto.venue ?? null,
      capacity: dto.capacity ?? null,
      displayOrder: dto.displayOrder ?? 0,
      status: PublishStatus.DRAFT,
      isActive: false,
      showInActiveHome: false,
      createdBy: actor.id,
      updatedBy: actor.id,
    });

    try {
      const saved = await this.subBatchRepository.save(entity);
      await this.auditLogsService.record({
        actor,
        action: 'SUB_BATCH_CREATED',
        entityType: 'sub_batch',
        entityId: saved.id,
        changeSummary: {
          batchId: saved.batchId,
          code: saved.code,
          name: saved.name,
        },
      });
      return saved;
    } catch (error) {
      if (isDuplicateEntryError(error)) {
        throw new ConflictException(
          `Sub-batch code "${dto.code}" already exists in this batch`,
        );
      }
      throw error;
    }
  }

  async findAllPaginated(
    query: SubBatchQueryDto,
    actor: AuthenticatedUser,
  ): Promise<PaginatedResponse<SubBatchEntity>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const filters = await this.adminScopesService.getPermittedFilters(actor);

    if (
      !filters.unrestricted &&
      filters.fullBatchIds.length === 0 &&
      filters.subBatchIds.length === 0
    ) {
      return {
        items: [],
        meta: { page, limit, totalItems: 0, totalPages: 1 },
      };
    }

    const qb = this.subBatchRepository.createQueryBuilder('sb');

    if (query.batchId) {
      qb.andWhere('sb.batchId = :batchId', { batchId: query.batchId });
    }
    if (query.status) {
      qb.andWhere('sb.status = :status', { status: query.status });
    }
    if (query.isActive !== undefined) {
      qb.andWhere('sb.isActive = :isActive', { isActive: query.isActive });
    }

    if (!filters.unrestricted) {
      const clauses: string[] = [];
      const params: Record<string, unknown> = {};
      if (filters.fullBatchIds.length > 0) {
        clauses.push('sb.batchId IN (:...fullBatchIds)');
        params['fullBatchIds'] = filters.fullBatchIds;
      }
      if (filters.subBatchIds.length > 0) {
        clauses.push('sb.id IN (:...subBatchIds)');
        params['subBatchIds'] = filters.subBatchIds;
      }
      qb.andWhere(`(${clauses.join(' OR ')})`, params);
    }

    qb.orderBy('sb.displayOrder', 'ASC')
      .addOrderBy('sb.code', 'ASC')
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

  async findOne(id: string, actor: AuthenticatedUser): Promise<SubBatchEntity> {
    const subBatch = await this.subBatchRepository.findOne({
      where: { id },
      relations: { batch: true },
    });
    if (!subBatch) {
      throw new NotFoundException('Sub-batch not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: subBatch.batchId,
      subBatchId: subBatch.id,
    });
    return subBatch;
  }

  async update(
    id: string,
    dto: UpdateSubBatchDto,
    actor: AuthenticatedUser,
  ): Promise<SubBatchEntity> {
    const subBatch = await this.subBatchRepository.findOne({ where: { id } });
    if (!subBatch) {
      throw new NotFoundException('Sub-batch not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: subBatch.batchId,
      subBatchId: subBatch.id,
    });

    const nextStart = dto.startTime !== undefined ? dto.startTime : subBatch.startTime;
    const nextEnd = dto.endTime !== undefined ? dto.endTime : subBatch.endTime;
    this.validateTimeRange(nextStart, nextEnd);

    Object.assign(subBatch, {
      ...(dto.code !== undefined ? { code: dto.code.trim() } : {}),
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.eventConceptOverride !== undefined
        ? { eventConceptOverride: dto.eventConceptOverride }
        : {}),
      ...(dto.eventDate !== undefined ? { eventDate: dto.eventDate } : {}),
      ...(dto.startTime !== undefined ? { startTime: dto.startTime } : {}),
      ...(dto.endTime !== undefined ? { endTime: dto.endTime } : {}),
      ...(dto.venue !== undefined ? { venue: dto.venue } : {}),
      ...(dto.capacity !== undefined ? { capacity: dto.capacity } : {}),
      ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
      updatedBy: actor.id,
    });

    try {
      const saved = await this.subBatchRepository.save(subBatch);
      await this.auditLogsService.record({
        actor,
        action: 'SUB_BATCH_UPDATED',
        entityType: 'sub_batch',
        entityId: saved.id,
        changeSummary: {
          batchId: saved.batchId,
          code: saved.code,
          name: saved.name,
        },
      });
      return saved;
    } catch (error) {
      if (isDuplicateEntryError(error)) {
        throw new ConflictException(
          `Sub-batch code "${dto.code}" already exists in this batch`,
        );
      }
      throw error;
    }
  }

  async updateStatus(
    id: string,
    status: PublishStatus,
    actor: AuthenticatedUser,
  ): Promise<SubBatchEntity> {
    const subBatch = await this.subBatchRepository.findOne({ where: { id } });
    if (!subBatch) {
      throw new NotFoundException('Sub-batch not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: subBatch.batchId,
      subBatchId: subBatch.id,
    });

    const previousStatus = subBatch.status;
    subBatch.status = status;
    subBatch.updatedBy = actor.id;

    const saved = await this.subBatchRepository.save(subBatch);
    await this.auditLogsService.record({
      actor,
      action: 'SUB_BATCH_STATUS_CHANGED',
      entityType: 'sub_batch',
      entityId: saved.id,
      changeSummary: {
        batchId: saved.batchId,
        fromStatus: previousStatus,
        toStatus: status,
      },
    });
    return saved;
  }

  async updateActive(
    id: string,
    dto: UpdateSubBatchActiveDto,
    actor: AuthenticatedUser,
  ): Promise<SubBatchEntity> {
    const subBatch = await this.subBatchRepository.findOne({ where: { id } });
    if (!subBatch) {
      throw new NotFoundException('Sub-batch not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: subBatch.batchId,
      subBatchId: subBatch.id,
    });

    const showInActiveHome = dto.showInActiveHome ?? dto.isActive;
    subBatch.isActive = dto.isActive;
    subBatch.showInActiveHome = showInActiveHome;
    subBatch.activeChangedAt = new Date();
    subBatch.activeChangedBy = actor.id;
    subBatch.updatedBy = actor.id;

    const saved = await this.subBatchRepository.save(subBatch);
    await this.auditLogsService.record({
      actor,
      action: 'SUB_BATCH_ACTIVE_CHANGED',
      entityType: 'sub_batch',
      entityId: saved.id,
      changeSummary: {
        batchId: saved.batchId,
        isActive: dto.isActive,
        showInActiveHome,
      },
    });
    return saved;
  }

  private validateTimeRange(
    startTime?: string | null,
    endTime?: string | null,
  ): void {
    if (startTime && endTime && endTime <= startTime) {
      throw new BadRequestException('endTime must be later than startTime');
    }
  }
}
