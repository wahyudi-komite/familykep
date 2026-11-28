import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import type { PaginatedResponse } from '../common/dto/pagination.dto.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { AuditLogQueryDto } from './dto/audit-log-query.dto.js';
import { AuditLogEntity } from './entities/audit-log.entity.js';

export interface RecordAuditInput {
  actor?: AuthenticatedUser | null;
  action: string;
  entityType: string;
  entityId: string;
  changeSummary?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

@Injectable()
export class AuditLogsService {
  constructor(
    @InjectRepository(AuditLogEntity)
    private readonly auditLogRepository: Repository<AuditLogEntity>,
  ) {}

  async record(input: RecordAuditInput): Promise<AuditLogEntity> {
    const entry = this.auditLogRepository.create({
      actorUserId: input.actor?.id ?? null,
      actorRole: input.actor?.roles?.[0] ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      changeSummary: input.changeSummary ?? null,
      ipAddress: input.ipAddress ?? null,
    });
    return this.auditLogRepository.save(entry);
  }

  async findAllPaginated(
    query: AuditLogQueryDto,
  ): Promise<PaginatedResponse<AuditLogEntity>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where: FindOptionsWhere<AuditLogEntity> = {};
    if (query.entityType) where.entityType = query.entityType;
    if (query.entityId) where.entityId = query.entityId;
    if (query.action) where.action = query.action;
    if (query.actorUserId) where.actorUserId = query.actorUserId;

    const [items, totalItems] = await this.auditLogRepository.findAndCount({
      where,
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
}
