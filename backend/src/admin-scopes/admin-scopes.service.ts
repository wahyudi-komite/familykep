import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import { RoleCode } from '../common/enums/domain.enums.js';
import type {
  AdminScopeResolver,
  AdminScopeTarget,
} from '../common/guards/admin-scope.interface.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { GrantAdminScopeDto } from './dto/grant-admin-scope.dto.js';
import { AdminScopeEntity } from './entities/admin-scope.entity.js';

export interface PermittedScopeFilters {
  unrestricted: boolean;
  fullBatchIds: string[];
  subBatchIds: string[];
  visibleBatchIds: string[];
}

@Injectable()
export class AdminScopesService implements AdminScopeResolver {
  constructor(
    @InjectRepository(AdminScopeEntity)
    private readonly scopeRepository: Repository<AdminScopeEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(BatchEntity)
    private readonly batchRepository: Repository<BatchEntity>,
    @InjectRepository(SubBatchEntity)
    private readonly subBatchRepository: Repository<SubBatchEntity>,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async canManageTarget(
    userId: string,
    roles: RoleCode[],
    target: AdminScopeTarget,
  ): Promise<boolean> {
    if (roles.includes(RoleCode.SUPER_ADMIN)) {
      return true;
    }

    if (!roles.includes(RoleCode.EVENT_ADMIN)) {
      return false;
    }

    // Event Admins cannot manage global-scoped resources (no batchId).
    if (!target.batchId) {
      return false;
    }

    const scopes = await this.scopeRepository.find({
      where: { userId, batchId: target.batchId },
    });

    if (scopes.length === 0) {
      return false;
    }

    // Batch-wide scope (subBatchId is null) grants access to the batch and all its sub-batches.
    const hasBatchWideScope = scopes.some((scope) => scope.subBatchId === null);
    if (hasBatchWideScope) {
      return true;
    }

    if (target.subBatchId) {
      return scopes.some((scope) => scope.subBatchId === target.subBatchId);
    }

    return false;
  }

  async assertCanManage(
    user: AuthenticatedUser,
    target: AdminScopeTarget,
  ): Promise<void> {
    const allowed = await this.canManageTarget(user.id, user.roles, target);
    if (!allowed) {
      throw new ForbiddenException(
        'You do not have permission to manage this batch or sub-batch scope',
      );
    }
  }

  async getPermittedFilters(
    user: AuthenticatedUser,
  ): Promise<PermittedScopeFilters> {
    if (user.roles.includes(RoleCode.SUPER_ADMIN)) {
      return {
        unrestricted: true,
        fullBatchIds: [],
        subBatchIds: [],
        visibleBatchIds: [],
      };
    }

    const scopes = await this.scopeRepository.find({
      where: { userId: user.id },
    });

    const fullBatchIds = Array.from(
      new Set(scopes.filter((s) => s.subBatchId === null).map((s) => s.batchId)),
    );
    const subBatchIds = Array.from(
      new Set(
        scopes
          .filter((s) => s.subBatchId !== null)
          .map((s) => s.subBatchId as string),
      ),
    );
    const visibleBatchIds = Array.from(
      new Set(scopes.map((s) => s.batchId)),
    );

    return {
      unrestricted: false,
      fullBatchIds,
      subBatchIds,
      visibleBatchIds,
    };
  }

  findAll(userId?: string): Promise<AdminScopeEntity[]> {
    return this.scopeRepository.find({
      where: userId ? { userId } : {},
      order: { createdAt: 'DESC' },
    });
  }

  async grantScope(
    dto: GrantAdminScopeDto,
    actor: AuthenticatedUser,
  ): Promise<AdminScopeEntity> {
    const targetUser = await this.userRepository.findOne({
      where: { id: dto.userId },
      relations: { userRoles: { role: true } },
    });
    if (!targetUser) {
      throw new NotFoundException('Target admin user not found');
    }

    const userRoles = (targetUser.userRoles ?? [])
      .map((ur) => ur.role?.code)
      .filter((code): code is RoleCode => Boolean(code));

    if (!userRoles.includes(RoleCode.EVENT_ADMIN)) {
      throw new BadRequestException(
        'Admin scopes can only be assigned to EVENT_ADMIN users',
      );
    }

    const batch = await this.batchRepository.findOne({
      where: { id: dto.batchId },
    });
    if (!batch) {
      throw new NotFoundException('Batch not found');
    }

    const subBatchId = dto.subBatchId ?? null;
    if (subBatchId) {
      const subBatch = await this.subBatchRepository.findOne({
        where: { id: subBatchId },
      });
      if (!subBatch) {
        throw new NotFoundException('Sub-batch not found');
      }
      if (subBatch.batchId !== dto.batchId) {
        throw new BadRequestException(
          'Selected sub-batch does not belong to the selected batch',
        );
      }
    }

    const existing = await this.scopeRepository.findOne({
      where: {
        userId: dto.userId,
        batchId: dto.batchId,
        subBatchId: subBatchId ?? IsNull(),
      },
    });
    if (existing) {
      throw new ConflictException('Admin scope assignment already exists');
    }

    const created = this.scopeRepository.create({
      userId: dto.userId,
      batchId: dto.batchId,
      subBatchId,
      createdBy: actor.id,
    });
    const saved = await this.scopeRepository.save(created);

    await this.auditLogsService.record({
      actor,
      action: 'ADMIN_SCOPE_GRANTED',
      entityType: 'admin_scope',
      entityId: saved.id,
      changeSummary: {
        targetUserId: dto.userId,
        batchId: dto.batchId,
        subBatchId,
      },
    });

    return saved;
  }

  async revokeScope(id: string, actor: AuthenticatedUser): Promise<void> {
    const scope = await this.scopeRepository.findOne({ where: { id } });
    if (!scope) {
      throw new NotFoundException('Admin scope not found');
    }

    await this.scopeRepository.delete({ id });

    await this.auditLogsService.record({
      actor,
      action: 'ADMIN_SCOPE_REVOKED',
      entityType: 'admin_scope',
      entityId: id,
      changeSummary: {
        targetUserId: scope.userId,
        batchId: scope.batchId,
        subBatchId: scope.subBatchId,
      },
    });
  }
}
