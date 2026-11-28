import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { DEFAULT_TIMEZONE } from '../common/constants/timezone.constant.js';
import type { PaginatedResponse } from '../common/dto/pagination.dto.js';
import { PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { PublishStatus } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { isDuplicateEntryError } from '../common/utils/mysql-error.util.js';
import { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';
import { CreateBatchDto } from './dto/create-batch.dto.js';
import { UpdateBatchActiveDto } from './dto/update-batch-active.dto.js';
import { UpdateBatchDto } from './dto/update-batch.dto.js';
import { BatchEntity } from './entities/batch.entity.js';

@Injectable()
export class BatchesService {
  constructor(
    @InjectRepository(BatchEntity)
    private readonly batchRepository: Repository<BatchEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly adminScopesService: AdminScopesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async create(
    dto: CreateBatchDto,
    actor: AuthenticatedUser,
  ): Promise<BatchEntity> {
    this.validateDateRange(dto.dateStart, dto.dateEnd);

    const entity = this.batchRepository.create({
      code: dto.code.trim(),
      name: dto.name.trim(),
      description: dto.description ?? null,
      eventConcept: dto.eventConcept ?? null,
      coverMediaId: dto.coverMediaId ?? null,
      dateStart: dto.dateStart ?? null,
      dateEnd: dto.dateEnd ?? null,
      timezone: dto.timezone?.trim() || DEFAULT_TIMEZONE,
      status: PublishStatus.DRAFT,
      isActive: false,
      showInActiveHome: false,
      isPublicArchive: dto.isPublicArchive ?? false,
      createdBy: actor.id,
      updatedBy: actor.id,
    });

    try {
      const saved = await this.batchRepository.save(entity);
      await this.auditLogsService.record({
        actor,
        action: 'BATCH_CREATED',
        entityType: 'batch',
        entityId: saved.id,
        changeSummary: { code: saved.code, name: saved.name, status: saved.status },
      });
      return saved;
    } catch (error) {
      if (isDuplicateEntryError(error)) {
        throw new ConflictException(`Batch code "${dto.code}" already exists`);
      }
      throw error;
    }
  }

  async findAllPaginated(
    query: PaginationQueryDto,
    actor: AuthenticatedUser,
  ): Promise<PaginatedResponse<BatchEntity>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const filters = await this.adminScopesService.getPermittedFilters(actor);

    if (!filters.unrestricted && filters.visibleBatchIds.length === 0) {
      return {
        items: [],
        meta: { page, limit, totalItems: 0, totalPages: 1 },
      };
    }

    const [items, totalItems] = await this.batchRepository.findAndCount({
      where: filters.unrestricted ? {} : { id: In(filters.visibleBatchIds) },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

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

  async findOne(id: string, actor: AuthenticatedUser): Promise<BatchEntity> {
    const filters = await this.adminScopesService.getPermittedFilters(actor);
    if (!filters.unrestricted && !filters.visibleBatchIds.includes(id)) {
      throw new ForbiddenException(
        'You do not have permission to view this batch',
      );
    }

    const batch = await this.batchRepository.findOne({
      where: { id },
      relations: { subBatches: true },
      order: { subBatches: { displayOrder: 'ASC', code: 'ASC' } },
    });
    if (!batch) {
      throw new NotFoundException('Batch not found');
    }

    if (!filters.unrestricted && !filters.fullBatchIds.includes(id)) {
      batch.subBatches = (batch.subBatches ?? []).filter((sb) =>
        filters.subBatchIds.includes(sb.id),
      );
    }

    return batch;
  }

  async update(
    id: string,
    dto: UpdateBatchDto,
    actor: AuthenticatedUser,
  ): Promise<BatchEntity> {
    await this.adminScopesService.assertCanManage(actor, { batchId: id });
    const batch = await this.batchRepository.findOne({ where: { id } });
    if (!batch) {
      throw new NotFoundException('Batch not found');
    }

    const nextStart = dto.dateStart !== undefined ? dto.dateStart : batch.dateStart;
    const nextEnd = dto.dateEnd !== undefined ? dto.dateEnd : batch.dateEnd;
    this.validateDateRange(nextStart, nextEnd);

    Object.assign(batch, {
      ...(dto.code !== undefined ? { code: dto.code.trim() } : {}),
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.eventConcept !== undefined ? { eventConcept: dto.eventConcept } : {}),
      ...(dto.coverMediaId !== undefined ? { coverMediaId: dto.coverMediaId } : {}),
      ...(dto.dateStart !== undefined ? { dateStart: dto.dateStart } : {}),
      ...(dto.dateEnd !== undefined ? { dateEnd: dto.dateEnd } : {}),
      ...(dto.timezone !== undefined
        ? { timezone: dto.timezone.trim() || DEFAULT_TIMEZONE }
        : {}),
      ...(dto.isPublicArchive !== undefined
        ? { isPublicArchive: dto.isPublicArchive }
        : {}),
      updatedBy: actor.id,
    });

    try {
      const saved = await this.batchRepository.save(batch);
      await this.auditLogsService.record({
        actor,
        action: 'BATCH_UPDATED',
        entityType: 'batch',
        entityId: saved.id,
        changeSummary: { code: saved.code, name: saved.name },
      });
      return saved;
    } catch (error) {
      if (isDuplicateEntryError(error)) {
        throw new ConflictException(`Batch code "${dto.code}" already exists`);
      }
      throw error;
    }
  }

  async updateStatus(
    id: string,
    status: PublishStatus,
    actor: AuthenticatedUser,
  ): Promise<BatchEntity> {
    await this.adminScopesService.assertCanManage(actor, { batchId: id });
    const batch = await this.batchRepository.findOne({ where: { id } });
    if (!batch) {
      throw new NotFoundException('Batch not found');
    }

    const previousStatus = batch.status;
    batch.status = status;
    batch.updatedBy = actor.id;

    const saved = await this.batchRepository.save(batch);
    await this.auditLogsService.record({
      actor,
      action: 'BATCH_STATUS_CHANGED',
      entityType: 'batch',
      entityId: saved.id,
      changeSummary: { fromStatus: previousStatus, toStatus: status },
    });
    return saved;
  }

  async updateActive(
    id: string,
    dto: UpdateBatchActiveDto,
    actor: AuthenticatedUser,
  ): Promise<BatchEntity> {
    await this.adminScopesService.assertCanManage(actor, { batchId: id });
    const batch = await this.batchRepository.findOne({ where: { id } });
    if (!batch) {
      throw new NotFoundException('Batch not found');
    }

    const subBatchMode = dto.subBatchMode ?? 'NONE';
    const showInActiveHome = dto.showInActiveHome ?? dto.isActive;
    const now = new Date();

    if (subBatchMode === 'SELECTED' && (!dto.subBatchIds || dto.subBatchIds.length === 0)) {
      throw new BadRequestException(
        'subBatchIds must be provided when subBatchMode is SELECTED',
      );
    }

    const updatedBatch = await this.dataSource.transaction(async (manager) => {
      const batchRepo = manager.getRepository(BatchEntity);
      const subBatchRepo = manager.getRepository(SubBatchEntity);

      if (subBatchMode === 'SELECTED') {
        const requestedIds = Array.from(new Set(dto.subBatchIds ?? []));
        const matchingSubBatches = await subBatchRepo.find({
          where: { id: In(requestedIds), batchId: id },
        });
        if (matchingSubBatches.length !== requestedIds.length) {
          throw new BadRequestException(
            'One or more selected sub-batches do not belong to this batch',
          );
        }
        await subBatchRepo.update(
          { id: In(requestedIds), batchId: id },
          {
            isActive: dto.isActive,
            showInActiveHome,
            activeChangedAt: now,
            activeChangedBy: actor.id,
            updatedBy: actor.id,
          },
        );
      } else if (subBatchMode === 'ALL') {
        await subBatchRepo.update(
          { batchId: id },
          {
            isActive: dto.isActive,
            showInActiveHome,
            activeChangedAt: now,
            activeChangedBy: actor.id,
            updatedBy: actor.id,
          },
        );
      }

      batch.isActive = dto.isActive;
      batch.showInActiveHome = showInActiveHome;
      batch.activeChangedAt = now;
      batch.activeChangedBy = actor.id;
      batch.updatedBy = actor.id;
      return batchRepo.save(batch);
    });

    await this.auditLogsService.record({
      actor,
      action: 'BATCH_ACTIVE_CHANGED',
      entityType: 'batch',
      entityId: id,
      changeSummary: {
        isActive: dto.isActive,
        showInActiveHome,
        subBatchMode,
        subBatchIds: dto.subBatchIds ?? [],
      },
    });

    return updatedBatch;
  }

  private validateDateRange(
    dateStart?: string | null,
    dateEnd?: string | null,
  ): void {
    if (dateStart && dateEnd && dateEnd < dateStart) {
      throw new BadRequestException('dateEnd cannot be earlier than dateStart');
    }
  }
}
