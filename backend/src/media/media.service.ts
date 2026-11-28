import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import type { PaginatedResponse } from '../common/dto/pagination.dto.js';
import { ContentScope } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { ScopeOwnershipService } from '../content-resolution/scope-ownership.service.js';
import {
  STORAGE_PROVIDER,
  type StorageProvider,
} from '../storage/storage.interface.js';
import {
  MediaQueryDto,
  UploadMediaDto,
  type UploadedMediaFile,
} from './dto/media.dto.js';
import { MediaAssetEntity } from './entities/media-asset.entity.js';

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(MediaAssetEntity)
    private readonly mediaRepository: Repository<MediaAssetEntity>,
    @Inject(STORAGE_PROVIDER)
    private readonly storageProvider: StorageProvider,
    private readonly scopeOwnershipService: ScopeOwnershipService,
    private readonly adminScopesService: AdminScopesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async upload(
    file: UploadedMediaFile | undefined,
    dto: UploadMediaDto,
    actor: AuthenticatedUser,
  ): Promise<MediaAssetEntity> {
    if (!file) {
      throw new BadRequestException('File upload is required');
    }

    const scope = await this.scopeOwnershipService.validateAndAuthorizeScope(
      actor,
      {
        scopeType: dto.scopeType ?? ContentScope.GLOBAL,
        batchId: dto.batchId,
        subBatchId: dto.subBatchId,
        allowedScopes: [
          ContentScope.GLOBAL,
          ContentScope.BATCH,
          ContentScope.SUB_BATCH,
        ],
      },
    );

    const stored = await this.storageProvider.upload({
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      folder: dto.folder,
    });

    const entity = this.mediaRepository.create({
      storageKey: stored.storageKey,
      originalName: stored.originalName,
      mimeType: stored.mimeType,
      sizeBytes: stored.sizeBytes,
      publicUrl: stored.publicUrl,
      altText: dto.altText ?? null,
      scopeType: scope.scopeType,
      batchId: scope.batchId,
      subBatchId: scope.subBatchId,
      uploadedBy: actor.id,
    });

    const saved = await this.mediaRepository.save(entity);
    await this.auditLogsService.record({
      actor,
      action: 'MEDIA_UPLOADED',
      entityType: 'media_asset',
      entityId: saved.id,
      changeSummary: {
        scopeType: saved.scopeType,
        batchId: saved.batchId,
        subBatchId: saved.subBatchId,
        mimeType: saved.mimeType,
      },
    });
    return saved;
  }

  async findAllPaginated(
    query: MediaQueryDto,
    actor: AuthenticatedUser,
  ): Promise<PaginatedResponse<MediaAssetEntity>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const filters = await this.adminScopesService.getPermittedFilters(actor);

    const qb = this.mediaRepository.createQueryBuilder('m');
    if (query.scopeType) {
      qb.andWhere('m.scopeType = :scopeType', { scopeType: query.scopeType });
    }
    if (query.batchId) {
      qb.andWhere('m.batchId = :batchId', { batchId: query.batchId });
    }
    if (query.subBatchId) {
      qb.andWhere('m.subBatchId = :subBatchId', { subBatchId: query.subBatchId });
    }

    if (!this.scopeOwnershipService.applyAdminScopeFilter(qb, 'm', filters)) {
      return {
        items: [],
        meta: { page, limit, totalItems: 0, totalPages: 1 },
      };
    }

    qb.orderBy('m.createdAt', 'DESC')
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

  async remove(id: string, actor: AuthenticatedUser): Promise<void> {
    const media = await this.mediaRepository.findOne({ where: { id } });
    if (!media) {
      throw new NotFoundException('Media asset not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: media.batchId,
      subBatchId: media.subBatchId,
    });

    await this.storageProvider.delete(media.storageKey);
    await this.mediaRepository.delete({ id });

    await this.auditLogsService.record({
      actor,
      action: 'MEDIA_DELETED',
      entityType: 'media_asset',
      entityId: id,
      changeSummary: {
        scopeType: media.scopeType,
        batchId: media.batchId,
        subBatchId: media.subBatchId,
      },
    });
  }
}
