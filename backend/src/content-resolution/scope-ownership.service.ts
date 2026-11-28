import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ObjectLiteral, Repository, SelectQueryBuilder } from 'typeorm';
import {
  AdminScopesService,
  type PermittedScopeFilters,
} from '../admin-scopes/admin-scopes.service.js';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import { ContentScope } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';
import { ContentResolutionService } from './content-resolution.service.js';

export interface ScopeValidationRequest {
  scopeType: ContentScope;
  batchId?: string | null;
  subBatchId?: string | null;
  allowedScopes: ContentScope[];
}

@Injectable()
export class ScopeOwnershipService {
  constructor(
    @InjectRepository(BatchEntity)
    private readonly batchRepository: Repository<BatchEntity>,
    @InjectRepository(SubBatchEntity)
    private readonly subBatchRepository: Repository<SubBatchEntity>,
    private readonly contentResolutionService: ContentResolutionService,
    private readonly adminScopesService: AdminScopesService,
  ) {}

  async validateAndAuthorizeScope(
    actor: AuthenticatedUser,
    req: ScopeValidationRequest,
  ): Promise<{
    scopeType: ContentScope;
    batchId: string | null;
    subBatchId: string | null;
  }> {
    if (!req.allowedScopes.includes(req.scopeType)) {
      throw new BadRequestException(
        `Scope "${req.scopeType}" is not allowed for this content type`,
      );
    }

    const batchId = req.batchId ?? null;
    const subBatchId = req.subBatchId ?? null;

    let actualSubBatchParentId: string | null | undefined;

    if (batchId) {
      const batch = await this.batchRepository.findOne({ where: { id: batchId } });
      if (!batch) {
        throw new NotFoundException('Parent batch not found');
      }
    }

    if (subBatchId) {
      const subBatch = await this.subBatchRepository.findOne({
        where: { id: subBatchId },
      });
      if (!subBatch) {
        throw new NotFoundException('Sub-batch not found');
      }
      actualSubBatchParentId = subBatch.batchId;
    }

    this.contentResolutionService.validateScopeOwnership(
      req.scopeType,
      batchId,
      subBatchId,
      actualSubBatchParentId,
    );

    await this.adminScopesService.assertCanManage(actor, {
      batchId,
      subBatchId,
    });

    return { scopeType: req.scopeType, batchId, subBatchId };
  }

  applyAdminScopeFilter<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    alias: string,
    filters: PermittedScopeFilters,
  ): boolean {
    if (filters.unrestricted) {
      return true;
    }

    if (filters.fullBatchIds.length === 0 && filters.subBatchIds.length === 0) {
      return false;
    }

    const clauses: string[] = [];
    const params: Record<string, unknown> = {};
    if (filters.fullBatchIds.length > 0) {
      clauses.push(`${alias}.batchId IN (:...fullBatchIds)`);
      params['fullBatchIds'] = filters.fullBatchIds;
    }
    if (filters.subBatchIds.length > 0) {
      clauses.push(`${alias}.subBatchId IN (:...subBatchIds)`);
      params['subBatchIds'] = filters.subBatchIds;
    }
    qb.andWhere(`(${clauses.join(' OR ')})`, params);
    return true;
  }
}
