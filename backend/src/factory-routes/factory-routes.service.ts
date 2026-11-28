import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import type { PaginatedResponse } from '../common/dto/pagination.dto.js';
import { ContentScope, PublishStatus } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { ScopeOwnershipService } from '../content-resolution/scope-ownership.service.js';
import {
  CreateFactoryRouteDto,
  CreateFactoryRouteStopDto,
  FactoryRouteQueryDto,
  ReorderFactoryRouteStopsDto,
  UpdateFactoryRouteDto,
  UpdateFactoryRouteStopDto,
} from './dto/factory-route.dto.js';
import { FactoryRouteStopEntity } from './entities/factory-route-stop.entity.js';
import { FactoryRouteEntity } from './entities/factory-route.entity.js';

const ROUTE_ALLOWED_SCOPES = [ContentScope.BATCH, ContentScope.SUB_BATCH];

@Injectable()
export class FactoryRoutesService {
  constructor(
    @InjectRepository(FactoryRouteEntity)
    private readonly routeRepository: Repository<FactoryRouteEntity>,
    @InjectRepository(FactoryRouteStopEntity)
    private readonly stopRepository: Repository<FactoryRouteStopEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly scopeOwnershipService: ScopeOwnershipService,
    private readonly adminScopesService: AdminScopesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async create(
    dto: CreateFactoryRouteDto,
    actor: AuthenticatedUser,
  ): Promise<FactoryRouteEntity> {
    const scope = await this.scopeOwnershipService.validateAndAuthorizeScope(
      actor,
      {
        scopeType: dto.scopeType,
        batchId: dto.batchId,
        subBatchId: dto.subBatchId,
        allowedScopes: ROUTE_ALLOWED_SCOPES,
      },
    );

    const entity = this.routeRepository.create({
      scopeType: scope.scopeType,
      batchId: scope.batchId,
      subBatchId: scope.subBatchId,
      title: dto.title.trim(),
      description: dto.description ?? null,
      mapMediaId: dto.mapMediaId ?? null,
      safetyNotice: dto.safetyNotice ?? null,
      isVerified: dto.isVerified ?? false,
      displayOrder: dto.displayOrder ?? 0,
      status: PublishStatus.DRAFT,
      isPlaceholder: dto.isPlaceholder ?? false,
      createdBy: actor.id,
      updatedBy: actor.id,
    });

    const saved = await this.routeRepository.save(entity);
    await this.auditLogsService.record({
      actor,
      action: 'FACTORY_ROUTE_CREATED',
      entityType: 'factory_route',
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
    query: FactoryRouteQueryDto,
    actor: AuthenticatedUser,
  ): Promise<PaginatedResponse<FactoryRouteEntity>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const filters = await this.adminScopesService.getPermittedFilters(actor);

    const qb = this.routeRepository
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.stops', 's');

    if (query.scopeType) qb.andWhere('r.scopeType = :scopeType', { scopeType: query.scopeType });
    if (query.batchId) qb.andWhere('r.batchId = :batchId', { batchId: query.batchId });
    if (query.subBatchId) qb.andWhere('r.subBatchId = :subBatchId', { subBatchId: query.subBatchId });
    if (query.status) qb.andWhere('r.status = :status', { status: query.status });

    if (!this.scopeOwnershipService.applyAdminScopeFilter(qb, 'r', filters)) {
      return { items: [], meta: { page, limit, totalItems: 0, totalPages: 1 } };
    }

    qb.orderBy('r.displayOrder', 'ASC')
      .addOrderBy('s.displayOrder', 'ASC')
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

  async findOne(
    id: string,
    actor: AuthenticatedUser,
  ): Promise<FactoryRouteEntity> {
    const route = await this.routeRepository.findOne({
      where: { id },
      relations: { stops: true },
      order: { stops: { displayOrder: 'ASC' } },
    });
    if (!route) {
      throw new NotFoundException('Factory route not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: route.batchId,
      subBatchId: route.subBatchId,
    });
    return route;
  }

  async update(
    id: string,
    dto: UpdateFactoryRouteDto,
    actor: AuthenticatedUser,
  ): Promise<FactoryRouteEntity> {
    const route = await this.routeRepository.findOne({ where: { id } });
    if (!route) {
      throw new NotFoundException('Factory route not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: route.batchId,
      subBatchId: route.subBatchId,
    });

    Object.assign(route, {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.mapMediaId !== undefined ? { mapMediaId: dto.mapMediaId } : {}),
      ...(dto.safetyNotice !== undefined ? { safetyNotice: dto.safetyNotice } : {}),
      ...(dto.isVerified !== undefined ? { isVerified: dto.isVerified } : {}),
      ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
      ...(dto.isPlaceholder !== undefined ? { isPlaceholder: dto.isPlaceholder } : {}),
      updatedBy: actor.id,
    });

    const saved = await this.routeRepository.save(route);
    await this.auditLogsService.record({
      actor,
      action: 'FACTORY_ROUTE_UPDATED',
      entityType: 'factory_route',
      entityId: saved.id,
      changeSummary: { title: saved.title, isVerified: saved.isVerified },
    });
    return saved;
  }

  async updateStatus(
    id: string,
    status: PublishStatus,
    actor: AuthenticatedUser,
  ): Promise<FactoryRouteEntity> {
    const route = await this.routeRepository.findOne({ where: { id } });
    if (!route) {
      throw new NotFoundException('Factory route not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: route.batchId,
      subBatchId: route.subBatchId,
    });

    // Safety guardrail (PRD §6.7): unverified routes must remain in Draft/unpublished.
    if (status === PublishStatus.PUBLISHED && !route.isVerified) {
      throw new BadRequestException(
        'Factory route must be verified (isVerified=true) before publishing',
      );
    }

    const fromStatus = route.status;
    route.status = status;
    route.updatedBy = actor.id;
    const saved = await this.routeRepository.save(route);

    await this.auditLogsService.record({
      actor,
      action: 'FACTORY_ROUTE_STATUS_CHANGED',
      entityType: 'factory_route',
      entityId: saved.id,
      changeSummary: { fromStatus, toStatus: status },
    });
    return saved;
  }

  async remove(id: string, actor: AuthenticatedUser): Promise<void> {
    const route = await this.routeRepository.findOne({ where: { id } });
    if (!route) {
      throw new NotFoundException('Factory route not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: route.batchId,
      subBatchId: route.subBatchId,
    });

    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(FactoryRouteStopEntity).delete({
        factoryRouteId: id,
      });
      await manager.getRepository(FactoryRouteEntity).delete({ id });
    });

    await this.auditLogsService.record({
      actor,
      action: 'FACTORY_ROUTE_DELETED',
      entityType: 'factory_route',
      entityId: id,
      changeSummary: { title: route.title },
    });
  }

  async addStop(
    routeId: string,
    dto: CreateFactoryRouteStopDto,
    actor: AuthenticatedUser,
  ): Promise<FactoryRouteStopEntity> {
    const route = await this.routeRepository.findOne({ where: { id: routeId } });
    if (!route) {
      throw new NotFoundException('Factory route not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: route.batchId,
      subBatchId: route.subBatchId,
    });

    const stop = this.stopRepository.create({
      factoryRouteId: routeId,
      title: dto.title.trim(),
      description: dto.description ?? null,
      visitorInstructions: dto.visitorInstructions ?? null,
      estimatedDurationMinutes: dto.estimatedDurationMinutes ?? null,
      imageMediaId: dto.imageMediaId ?? null,
      mapCoordX: dto.mapCoordX ?? null,
      mapCoordY: dto.mapCoordY ?? null,
      displayOrder: dto.displayOrder ?? 0,
    });

    const saved = await this.stopRepository.save(stop);
    await this.auditLogsService.record({
      actor,
      action: 'FACTORY_ROUTE_STOP_ADDED',
      entityType: 'factory_route_stop',
      entityId: saved.id,
      changeSummary: { factoryRouteId: routeId, title: saved.title },
    });
    return saved;
  }

  async updateStop(
    routeId: string,
    stopId: string,
    dto: UpdateFactoryRouteStopDto,
    actor: AuthenticatedUser,
  ): Promise<FactoryRouteStopEntity> {
    const route = await this.routeRepository.findOne({ where: { id: routeId } });
    if (!route) {
      throw new NotFoundException('Factory route not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: route.batchId,
      subBatchId: route.subBatchId,
    });

    const stop = await this.stopRepository.findOne({
      where: { id: stopId, factoryRouteId: routeId },
    });
    if (!stop) {
      throw new NotFoundException('Factory route stop not found');
    }

    Object.assign(stop, {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.visitorInstructions !== undefined
        ? { visitorInstructions: dto.visitorInstructions }
        : {}),
      ...(dto.estimatedDurationMinutes !== undefined
        ? { estimatedDurationMinutes: dto.estimatedDurationMinutes }
        : {}),
      ...(dto.imageMediaId !== undefined ? { imageMediaId: dto.imageMediaId } : {}),
      ...(dto.mapCoordX !== undefined ? { mapCoordX: dto.mapCoordX } : {}),
      ...(dto.mapCoordY !== undefined ? { mapCoordY: dto.mapCoordY } : {}),
      ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
    });

    const saved = await this.stopRepository.save(stop);
    await this.auditLogsService.record({
      actor,
      action: 'FACTORY_ROUTE_STOP_UPDATED',
      entityType: 'factory_route_stop',
      entityId: saved.id,
      changeSummary: { factoryRouteId: routeId, title: saved.title },
    });
    return saved;
  }

  async removeStop(
    routeId: string,
    stopId: string,
    actor: AuthenticatedUser,
  ): Promise<void> {
    const route = await this.routeRepository.findOne({ where: { id: routeId } });
    if (!route) {
      throw new NotFoundException('Factory route not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: route.batchId,
      subBatchId: route.subBatchId,
    });

    const stop = await this.stopRepository.findOne({
      where: { id: stopId, factoryRouteId: routeId },
    });
    if (!stop) {
      throw new NotFoundException('Factory route stop not found');
    }

    await this.stopRepository.delete({ id: stopId, factoryRouteId: routeId });
    await this.auditLogsService.record({
      actor,
      action: 'FACTORY_ROUTE_STOP_DELETED',
      entityType: 'factory_route_stop',
      entityId: stopId,
      changeSummary: { factoryRouteId: routeId, title: stop.title },
    });
  }

  async reorderStops(
    routeId: string,
    dto: ReorderFactoryRouteStopsDto,
    actor: AuthenticatedUser,
  ): Promise<FactoryRouteStopEntity[]> {
    const route = await this.routeRepository.findOne({ where: { id: routeId } });
    if (!route) {
      throw new NotFoundException('Factory route not found');
    }

    await this.adminScopesService.assertCanManage(actor, {
      batchId: route.batchId,
      subBatchId: route.subBatchId,
    });

    const existingStops = await this.stopRepository.find({
      where: { factoryRouteId: routeId },
    });
    const existingIds = new Set(existingStops.map((s) => s.id));
    const requestedUnique = Array.from(new Set(dto.stopIds));

    if (
      requestedUnique.length !== dto.stopIds.length ||
      requestedUnique.length !== existingIds.size ||
      requestedUnique.some((id) => !existingIds.has(id))
    ) {
      throw new BadRequestException(
        'stopIds must contain each stop belonging to this factory route exactly once',
      );
    }

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(FactoryRouteStopEntity);
      for (let i = 0; i < dto.stopIds.length; i++) {
        await repo.update(
          { id: dto.stopIds[i], factoryRouteId: routeId },
          { displayOrder: i + 1 },
        );
      }
    });

    await this.auditLogsService.record({
      actor,
      action: 'FACTORY_ROUTE_STOPS_REORDERED',
      entityType: 'factory_route',
      entityId: routeId,
      changeSummary: { stopCount: dto.stopIds.length },
    });

    return this.stopRepository.find({
      where: { factoryRouteId: routeId },
      order: { displayOrder: 'ASC' },
    });
  }
}
