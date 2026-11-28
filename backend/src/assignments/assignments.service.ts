import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import type { PaginatedResponse } from '../common/dto/pagination.dto.js';
import { AssignmentStatus, PublishStatus } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { ParticipantEntity } from '../participants/entities/participant.entity.js';
import { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';
import { AssignParticipantDto } from './dto/assign-participant.dto.js';
import { AssignmentQueryDto } from './dto/assignment-query.dto.js';
import { ParticipantAssignmentEntity } from './entities/participant-assignment.entity.js';

export interface MyAssignmentView {
  assignmentId: string;
  assignedAt: Date;
  batch: {
    id: string;
    code: string;
    name: string;
    status: PublishStatus;
  };
  subBatch: {
    id: string;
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
  };
}

@Injectable()
export class AssignmentsService {
  constructor(
    @InjectRepository(ParticipantAssignmentEntity)
    private readonly assignmentRepository: Repository<ParticipantAssignmentEntity>,
    @InjectRepository(ParticipantEntity)
    private readonly participantRepository: Repository<ParticipantEntity>,
    @InjectRepository(BatchEntity)
    private readonly batchRepository: Repository<BatchEntity>,
    @InjectRepository(SubBatchEntity)
    private readonly subBatchRepository: Repository<SubBatchEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly adminScopesService: AdminScopesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async assign(
    dto: AssignParticipantDto,
    actor: AuthenticatedUser,
  ): Promise<ParticipantAssignmentEntity> {
    const [participant, batch, subBatch] = await Promise.all([
      this.participantRepository.findOne({ where: { id: dto.participantId } }),
      this.batchRepository.findOne({ where: { id: dto.batchId } }),
      this.subBatchRepository.findOne({ where: { id: dto.subBatchId } }),
    ]);

    if (!participant) {
      throw new NotFoundException('Participant not found');
    }
    if (!batch) {
      throw new NotFoundException('Batch not found');
    }
    if (!subBatch) {
      throw new NotFoundException('Sub-batch not found');
    }

    if (subBatch.batchId !== dto.batchId) {
      throw new BadRequestException(
        'Selected sub-batch does not belong to the selected batch',
      );
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: dto.batchId,
      subBatchId: dto.subBatchId,
    });

    const existingCurrent = await this.assignmentRepository.find({
      where: { participantId: dto.participantId, isCurrent: true },
      order: { assignedAt: 'DESC' },
    });

    const alreadySame = existingCurrent.find(
      (a) => a.batchId === dto.batchId && a.subBatchId === dto.subBatchId,
    );
    if (alreadySame) {
      throw new ConflictException(
        'Participant is already assigned to this sub-batch',
      );
    }

    for (const prev of existingCurrent) {
      await this.adminScopesService.assertCanManage(actor, {
        batchId: prev.batchId,
        subBatchId: prev.subBatchId,
      });
    }

    const now = new Date();
    const saved = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(ParticipantAssignmentEntity);

      for (const prev of existingCurrent) {
        prev.isCurrent = false;
        prev.assignmentStatus = AssignmentStatus.REASSIGNED;
        prev.unassignedAt = now;
        await repo.save(prev);
      }

      const created = repo.create({
        participantId: dto.participantId,
        batchId: dto.batchId,
        subBatchId: dto.subBatchId,
        assignmentStatus: AssignmentStatus.ACTIVE,
        isCurrent: true,
        assignedAt: now,
        assignedBy: actor.id,
        notes: dto.notes ?? null,
      });
      return repo.save(created);
    });

    const previous = existingCurrent[0] ?? null;
    await this.auditLogsService.record({
      actor,
      action: previous ? 'PARTICIPANT_REASSIGNED' : 'PARTICIPANT_ASSIGNED',
      entityType: 'participant_assignment',
      entityId: saved.id,
      changeSummary: {
        participantId: dto.participantId,
        fromBatchId: previous?.batchId ?? null,
        fromSubBatchId: previous?.subBatchId ?? null,
        toBatchId: dto.batchId,
        toSubBatchId: dto.subBatchId,
      },
    });

    return saved;
  }

  async findAllPaginated(
    query: AssignmentQueryDto,
    actor: AuthenticatedUser,
  ): Promise<PaginatedResponse<ParticipantAssignmentEntity>> {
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

    const qb = this.assignmentRepository
      .createQueryBuilder('pa')
      .leftJoinAndSelect('pa.participant', 'p')
      .leftJoinAndSelect('pa.batch', 'b')
      .leftJoinAndSelect('pa.subBatch', 'sb');

    if (query.batchId) {
      qb.andWhere('pa.batchId = :batchId', { batchId: query.batchId });
    }
    if (query.subBatchId) {
      qb.andWhere('pa.subBatchId = :subBatchId', {
        subBatchId: query.subBatchId,
      });
    }
    if (query.participantId) {
      qb.andWhere('pa.participantId = :participantId', {
        participantId: query.participantId,
      });
    }
    if (query.isCurrent !== undefined) {
      qb.andWhere('pa.isCurrent = :isCurrent', { isCurrent: query.isCurrent });
    }
    if (query.assignmentStatus) {
      qb.andWhere('pa.assignmentStatus = :assignmentStatus', {
        assignmentStatus: query.assignmentStatus,
      });
    }

    if (!filters.unrestricted) {
      const clauses: string[] = [];
      const params: Record<string, unknown> = {};
      if (filters.fullBatchIds.length > 0) {
        clauses.push('pa.batchId IN (:...fullBatchIds)');
        params['fullBatchIds'] = filters.fullBatchIds;
      }
      if (filters.subBatchIds.length > 0) {
        clauses.push('pa.subBatchId IN (:...subBatchIds)');
        params['subBatchIds'] = filters.subBatchIds;
      }
      qb.andWhere(`(${clauses.join(' OR ')})`, params);
    }

    qb.orderBy('pa.assignedAt', 'DESC')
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

  async findHistoryByParticipant(
    participantId: string,
    actor: AuthenticatedUser,
  ): Promise<ParticipantAssignmentEntity[]> {
    const participant = await this.participantRepository.findOne({
      where: { id: participantId },
    });
    if (!participant) {
      throw new NotFoundException('Participant not found');
    }

    const history = await this.assignmentRepository.find({
      where: { participantId },
      relations: { batch: true, subBatch: true },
      order: { assignedAt: 'DESC' },
    });

    const filters = await this.adminScopesService.getPermittedFilters(actor);
    if (filters.unrestricted) {
      return history;
    }

    return history.filter(
      (a) =>
        filters.fullBatchIds.includes(a.batchId) ||
        filters.subBatchIds.includes(a.subBatchId),
    );
  }

  async cancelAssignment(
    id: string,
    actor: AuthenticatedUser,
  ): Promise<ParticipantAssignmentEntity> {
    const assignment = await this.assignmentRepository.findOne({ where: { id } });
    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: assignment.batchId,
      subBatchId: assignment.subBatchId,
    });

    if (assignment.assignmentStatus === AssignmentStatus.CANCELLED) {
      return assignment;
    }

    assignment.isCurrent = false;
    assignment.assignmentStatus = AssignmentStatus.CANCELLED;
    assignment.unassignedAt = new Date();
    const saved = await this.assignmentRepository.save(assignment);

    await this.auditLogsService.record({
      actor,
      action: 'PARTICIPANT_ASSIGNMENT_CANCELLED',
      entityType: 'participant_assignment',
      entityId: saved.id,
      changeSummary: {
        participantId: saved.participantId,
        batchId: saved.batchId,
        subBatchId: saved.subBatchId,
      },
    });

    return saved;
  }

  async findCurrentAssignmentForParticipant(
    participantId: string,
  ): Promise<MyAssignmentView | null> {
    const current = await this.assignmentRepository.findOne({
      where: {
        participantId,
        isCurrent: true,
        assignmentStatus: AssignmentStatus.ACTIVE,
      },
      relations: { batch: true, subBatch: true },
      order: { assignedAt: 'DESC' },
    });

    if (!current || !current.batch || !current.subBatch) {
      return null;
    }

    const isPublishedSession =
      current.subBatch.status === PublishStatus.PUBLISHED &&
      current.batch.status !== PublishStatus.DRAFT;

    return {
      assignmentId: current.id,
      assignedAt: current.assignedAt,
      batch: {
        id: current.batch.id,
        code: current.batch.code,
        name: current.batch.name,
        status: current.batch.status,
      },
      subBatch: {
        id: current.subBatch.id,
        code: current.subBatch.code,
        name: current.subBatch.name,
        description: isPublishedSession ? current.subBatch.description : null,
        eventConcept: isPublishedSession
          ? (current.subBatch.eventConceptOverride ?? current.batch.eventConcept)
          : null,
        eventDate: isPublishedSession ? current.subBatch.eventDate : null,
        startTime: isPublishedSession ? current.subBatch.startTime : null,
        endTime: isPublishedSession ? current.subBatch.endTime : null,
        venue: isPublishedSession ? current.subBatch.venue : null,
        status: current.subBatch.status,
        isActive: current.subBatch.isActive,
      },
    };
  }
}
