import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomInt } from 'node:crypto';
import { Brackets, Repository } from 'typeorm';
import { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import { ParticipantAssignmentEntity } from '../assignments/entities/participant-assignment.entity.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { PasswordHashService } from '../auth/services/password-hash.service.js';
import type { PaginatedResponse } from '../common/dto/pagination.dto.js';
import { ParticipantStatus, RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { isDuplicateEntryError } from '../common/utils/mysql-error.util.js';
import { CreateParticipantDto } from './dto/create-participant.dto.js';
import { ParticipantQueryDto } from './dto/participant-query.dto.js';
import type {
  CreateParticipantResultDto,
  ParticipantProfileDto,
  ParticipantResponseDto,
  ResetParticipantPinResultDto,
} from './dto/participant-response.dto.js';
import { ResetParticipantPinDto } from './dto/reset-participant-pin.dto.js';
import { UpdateParticipantDto } from './dto/update-participant.dto.js';
import { ParticipantEntity } from './entities/participant.entity.js';

export interface AuthParticipantCredentials {
  user: AuthenticatedUser;
  pinHash: string | null;
  isActive: boolean;
}

@Injectable()
export class ParticipantsService {
  constructor(
    @InjectRepository(ParticipantEntity)
    private readonly participantRepository: Repository<ParticipantEntity>,
    @InjectRepository(ParticipantAssignmentEntity)
    private readonly assignmentRepository: Repository<ParticipantAssignmentEntity>,
    private readonly passwordHashService: PasswordHashService,
    private readonly adminScopesService: AdminScopesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAuthByCode(
    participantCode: string,
  ): Promise<AuthParticipantCredentials | null> {
    const normalizedCode = participantCode.trim().toUpperCase();
    const participant = await this.participantRepository
      .createQueryBuilder('participant')
      .addSelect('participant.pinHash')
      .where('UPPER(participant.participantCode) = :code', {
        code: normalizedCode,
      })
      .getOne();

    if (!participant) {
      return null;
    }

    return {
      user: this.toAuthenticatedUser(participant),
      pinHash: participant.pinHash,
      isActive: participant.status === ParticipantStatus.ACTIVE,
    };
  }

  async findActiveAuthParticipantById(
    id: string,
  ): Promise<AuthenticatedUser | null> {
    const participant = await this.participantRepository.findOne({
      where: { id, status: ParticipantStatus.ACTIVE },
    });
    if (!participant) {
      return null;
    }
    return this.toAuthenticatedUser(participant);
  }

  async findOwnProfile(participantId: string): Promise<ParticipantProfileDto> {
    const participant = await this.participantRepository.findOne({
      where: { id: participantId },
    });
    if (!participant) {
      throw new NotFoundException('Participant profile not found');
    }

    return {
      id: participant.id,
      participantCode: participant.participantCode,
      fullName: participant.fullName,
      email: participant.email,
      department: participant.department,
      status: participant.status,
      lastLoginAt: participant.lastLoginAt,
    };
  }

  async updateLastLogin(participantId: string): Promise<void> {
    await this.participantRepository.update(
      { id: participantId },
      { lastLoginAt: new Date() },
    );
  }

  async create(
    dto: CreateParticipantDto,
    actor: AuthenticatedUser,
  ): Promise<CreateParticipantResultDto> {
    const normalizedCode = dto.participantCode.trim().toUpperCase();
    const shouldIssuePin = dto.issuePin !== false || Boolean(dto.customPin);
    const issuedPin = shouldIssuePin
      ? (dto.customPin ?? this.generateRandomPin())
      : null;
    const pinHash = issuedPin
      ? await this.passwordHashService.hash(issuedPin)
      : null;
    const now = new Date();

    const entity = this.participantRepository.create({
      participantCode: normalizedCode,
      fullName: dto.fullName.trim(),
      email: dto.email?.trim().toLowerCase() ?? null,
      phone: dto.phone?.trim() ?? null,
      department: dto.department?.trim() ?? null,
      pinHash,
      pinIssuedAt: issuedPin ? now : null,
      pinIssuedBy: issuedPin ? actor.id : null,
      status: ParticipantStatus.ACTIVE,
      createdBy: actor.id,
      updatedBy: actor.id,
    });

    try {
      const saved = await this.participantRepository.save(entity);
      await this.auditLogsService.record({
        actor,
        action: 'PARTICIPANT_CREATED',
        entityType: 'participant',
        entityId: saved.id,
        changeSummary: {
          participantCode: saved.participantCode,
          pinIssued: Boolean(issuedPin),
        },
      });
      return {
        participant: this.toResponseDto(saved),
        issuedPin,
      };
    } catch (error) {
      if (isDuplicateEntryError(error)) {
        throw new ConflictException(
          `Participant code "${normalizedCode}" already exists`,
        );
      }
      throw error;
    }
  }

  async findAllPaginated(
    query: ParticipantQueryDto,
    actor: AuthenticatedUser,
  ): Promise<PaginatedResponse<ParticipantResponseDto>> {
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

    const qb = this.participantRepository.createQueryBuilder('p');
    const needsAssignmentJoin =
      !filters.unrestricted || Boolean(query.batchId) || Boolean(query.subBatchId);

    if (needsAssignmentJoin) {
      qb.innerJoin(
        'participant_assignments',
        'pa',
        'pa.participant_id = p.id AND pa.is_current = :isCurrent',
        { isCurrent: true },
      );
    }

    if (query.status) {
      qb.andWhere('p.status = :status', { status: query.status });
    }
    if (query.search?.trim()) {
      const term = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        new Brackets((sub) => {
          sub
            .where('LOWER(p.participantCode) LIKE :term', { term })
            .orWhere('LOWER(p.fullName) LIKE :term', { term })
            .orWhere('LOWER(p.department) LIKE :term', { term });
        }),
      );
    }
    if (query.batchId) {
      qb.andWhere('pa.batch_id = :batchId', { batchId: query.batchId });
    }
    if (query.subBatchId) {
      qb.andWhere('pa.sub_batch_id = :subBatchId', {
        subBatchId: query.subBatchId,
      });
    }

    if (!filters.unrestricted) {
      const clauses: string[] = [];
      const params: Record<string, unknown> = {};
      if (filters.fullBatchIds.length > 0) {
        clauses.push('pa.batch_id IN (:...fullBatchIds)');
        params['fullBatchIds'] = filters.fullBatchIds;
      }
      if (filters.subBatchIds.length > 0) {
        clauses.push('pa.sub_batch_id IN (:...subBatchIds)');
        params['subBatchIds'] = filters.subBatchIds;
      }
      qb.andWhere(`(${clauses.join(' OR ')})`, params);
    }

    qb.distinct(true)
      .orderBy('p.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, totalItems] = await qb.getManyAndCount();
    return {
      items: items.map((p) => this.toResponseDto(p)),
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  async findOne(
    id: string,
    actor: AuthenticatedUser,
  ): Promise<ParticipantResponseDto> {
    const participant = await this.participantRepository.findOne({
      where: { id },
    });
    if (!participant) {
      throw new NotFoundException('Participant not found');
    }

    await this.assertCanAccessParticipant(participant.id, actor);
    return this.toResponseDto(participant);
  }

  async update(
    id: string,
    dto: UpdateParticipantDto,
    actor: AuthenticatedUser,
  ): Promise<ParticipantResponseDto> {
    const participant = await this.participantRepository.findOne({
      where: { id },
    });
    if (!participant) {
      throw new NotFoundException('Participant not found');
    }

    await this.assertCanAccessParticipant(participant.id, actor);

    Object.assign(participant, {
      ...(dto.participantCode !== undefined
        ? { participantCode: dto.participantCode.trim().toUpperCase() }
        : {}),
      ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
      ...(dto.email !== undefined
        ? { email: dto.email?.trim().toLowerCase() ?? null }
        : {}),
      ...(dto.phone !== undefined ? { phone: dto.phone?.trim() ?? null } : {}),
      ...(dto.department !== undefined
        ? { department: dto.department?.trim() ?? null }
        : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      updatedBy: actor.id,
    });

    try {
      const saved = await this.participantRepository.save(participant);
      await this.auditLogsService.record({
        actor,
        action: 'PARTICIPANT_UPDATED',
        entityType: 'participant',
        entityId: saved.id,
        changeSummary: {
          participantCode: saved.participantCode,
          status: saved.status,
        },
      });
      return this.toResponseDto(saved);
    } catch (error) {
      if (isDuplicateEntryError(error)) {
        throw new ConflictException(
          `Participant code "${dto.participantCode}" already exists`,
        );
      }
      throw error;
    }
  }

  async resetPin(
    id: string,
    dto: ResetParticipantPinDto,
    actor: AuthenticatedUser,
  ): Promise<ResetParticipantPinResultDto> {
    const participant = await this.participantRepository.findOne({
      where: { id },
    });
    if (!participant) {
      throw new NotFoundException('Participant not found');
    }

    await this.assertCanAccessParticipant(participant.id, actor);

    const issuedPin = dto.customPin ?? this.generateRandomPin();
    const pinHash = await this.passwordHashService.hash(issuedPin);
    const now = new Date();

    participant.pinHash = pinHash;
    participant.pinIssuedAt = now;
    participant.pinIssuedBy = actor.id;
    participant.updatedBy = actor.id;
    await this.participantRepository.save(participant);

    await this.auditLogsService.record({
      actor,
      action: 'PARTICIPANT_PIN_RESET',
      entityType: 'participant',
      entityId: participant.id,
      changeSummary: { participantCode: participant.participantCode },
    });

    return {
      participantId: participant.id,
      participantCode: participant.participantCode,
      issuedPin,
      pinIssuedAt: now,
    };
  }

  private async assertCanAccessParticipant(
    participantId: string,
    actor: AuthenticatedUser,
  ): Promise<void> {
    if (actor.roles.includes(RoleCode.SUPER_ADMIN)) {
      return;
    }

    const currentAssignment = await this.assignmentRepository.findOne({
      where: { participantId, isCurrent: true },
    });

    if (!currentAssignment) {
      throw new ForbiddenException(
        'Event Admin can only manage participants assigned to their permitted scope',
      );
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: currentAssignment.batchId,
      subBatchId: currentAssignment.subBatchId,
    });
  }

  private generateRandomPin(): string {
    return randomInt(100000, 1000000).toString();
  }

  private toAuthenticatedUser(participant: ParticipantEntity): AuthenticatedUser {
    return {
      id: participant.id,
      email: participant.email,
      fullName: participant.fullName,
      roles: [RoleCode.PARTICIPANT],
      subjectType: 'PARTICIPANT',
      participantId: participant.id,
      participantCode: participant.participantCode,
    };
  }

  private toResponseDto(p: ParticipantEntity): ParticipantResponseDto {
    return {
      id: p.id,
      participantCode: p.participantCode,
      fullName: p.fullName,
      email: p.email,
      phone: p.phone,
      department: p.department,
      status: p.status,
      hasPin: Boolean(p.pinIssuedAt || p.pinHash),
      pinIssuedAt: p.pinIssuedAt,
      lastLoginAt: p.lastLoginAt,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  }
}
