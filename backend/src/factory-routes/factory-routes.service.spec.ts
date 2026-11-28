import { BadRequestException } from '@nestjs/common';
import { DataSource, type Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import type { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { PublishStatus, RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import type { ScopeOwnershipService } from '../content-resolution/scope-ownership.service.js';
import type { FactoryRouteStopEntity } from './entities/factory-route-stop.entity.js';
import type { FactoryRouteEntity } from './entities/factory-route.entity.js';
import { FactoryRoutesService } from './factory-routes.service.js';

describe('FactoryRoutesService', () => {
  const actor: AuthenticatedUser = {
    id: 'sa-1',
    email: 'sa@example.local',
    fullName: 'Super Admin',
    roles: [RoleCode.SUPER_ADMIN],
    subjectType: 'USER',
  };

  it('prevents publishing an unverified factory route (PRD §6.7)', async () => {
    const routeRepo = {
      findOne: vi.fn().mockResolvedValue({
        id: 'r-1',
        batchId: 'b-1',
        subBatchId: 'sb-1a',
        status: PublishStatus.DRAFT,
        isVerified: false,
      }),
    } as unknown as Repository<FactoryRouteEntity>;

    const service = new FactoryRoutesService(
      routeRepo,
      {} as Repository<FactoryRouteStopEntity>,
      {} as DataSource,
      {} as ScopeOwnershipService,
      { assertCanManage: vi.fn().mockResolvedValue(undefined) } as unknown as AdminScopesService,
      { record: vi.fn() } as unknown as AuditLogsService,
    );

    await expect(
      service.updateStatus('r-1', PublishStatus.PUBLISHED, actor),
    ).rejects.toThrow(BadRequestException);
  });

  it('publishes a verified factory route and validates stop reorder completeness', async () => {
    const saveMock = vi.fn(async (v) => v);
    const routeRepo = {
      findOne: vi.fn().mockResolvedValue({
        id: 'r-1',
        batchId: 'b-1',
        subBatchId: 'sb-1a',
        status: PublishStatus.DRAFT,
        isVerified: true,
      }),
      save: saveMock,
    } as unknown as Repository<FactoryRouteEntity>;

    const stopRepo = {
      find: vi.fn().mockResolvedValue([{ id: 's-1' }, { id: 's-2' }]),
    } as unknown as Repository<FactoryRouteStopEntity>;

    const service = new FactoryRoutesService(
      routeRepo,
      stopRepo,
      {} as DataSource,
      {} as ScopeOwnershipService,
      { assertCanManage: vi.fn().mockResolvedValue(undefined) } as unknown as AdminScopesService,
      { record: vi.fn().mockResolvedValue({}) } as unknown as AuditLogsService,
    );

    const published = await service.updateStatus(
      'r-1',
      PublishStatus.PUBLISHED,
      actor,
    );
    expect(published.status).toBe(PublishStatus.PUBLISHED);
    expect(saveMock).toHaveBeenCalled();

    await expect(
      service.reorderStops('r-1', { stopIds: ['s-1'] }, actor),
    ).rejects.toThrow(BadRequestException);
  });
});
