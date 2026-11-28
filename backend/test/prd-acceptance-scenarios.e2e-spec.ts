import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { Brackets, FindOperator } from 'typeorm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminScopesService } from '../src/admin-scopes/admin-scopes.service.js';
import { AdminScopeEntity } from '../src/admin-scopes/entities/admin-scope.entity.js';
import { AgendaController } from '../src/agenda/agenda.controller.js';
import { AgendaService } from '../src/agenda/agenda.service.js';
import { AgendaItemEntity } from '../src/agenda/entities/agenda-item.entity.js';
import { AssignmentsController } from '../src/assignments/assignments.controller.js';
import { AssignmentsService } from '../src/assignments/assignments.service.js';
import { ParticipantAssignmentEntity } from '../src/assignments/entities/participant-assignment.entity.js';
import { AuditLogsService } from '../src/audit-logs/audit-logs.service.js';
import { AuditLogEntity } from '../src/audit-logs/entities/audit-log.entity.js';
import { AuthController } from '../src/auth/auth.controller.js';
import { AuthService } from '../src/auth/auth.service.js';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../src/auth/guards/roles.guard.js';
import { PasswordHashService } from '../src/auth/services/password-hash.service.js';
import { BatchesController } from '../src/batches/batches.controller.js';
import { BatchesService } from '../src/batches/batches.service.js';
import { BatchEntity } from '../src/batches/entities/batch.entity.js';
import {
  ContentScope,
  PublishStatus,
  RoleCode,
} from '../src/common/enums/domain.enums.js';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter.js';
import { ContentResolutionService } from '../src/content-resolution/content-resolution.service.js';
import { ScopeOwnershipService } from '../src/content-resolution/scope-ownership.service.js';
import { ActivityEntity } from '../src/event-content/entities/activity.entity.js';
import { AnnouncementEntity } from '../src/event-content/entities/announcement.entity.js';
import { EmergencyContactEntity } from '../src/event-content/entities/emergency-contact.entity.js';
import { InformationPageEntity } from '../src/event-content/entities/information-page.entity.js';
import { ParkingInformationEntity } from '../src/event-content/entities/parking-information.entity.js';
import { PreparationItemEntity } from '../src/event-content/entities/preparation-item.entity.js';
import { FactoryRouteStopEntity } from '../src/factory-routes/entities/factory-route-stop.entity.js';
import { FactoryRouteEntity } from '../src/factory-routes/entities/factory-route.entity.js';
import { FactoryRoutesController } from '../src/factory-routes/factory-routes.controller.js';
import { FactoryRoutesService } from '../src/factory-routes/factory-routes.service.js';
import { MeController } from '../src/me/me.controller.js';
import { MediaAssetEntity } from '../src/media/entities/media-asset.entity.js';
import { ParticipantEntity } from '../src/participants/entities/participant.entity.js';
import { ParticipantsController } from '../src/participants/participants.controller.js';
import { ParticipantsService } from '../src/participants/participants.service.js';
import { PlatformSettingEntity } from '../src/platform-settings/entities/platform-setting.entity.js';
import { PlatformSettingsService } from '../src/platform-settings/platform-settings.service.js';
import { PublicContentService } from '../src/public/public-content.service.js';
import { PublicEventsController } from '../src/public/public-events.controller.js';
import { PublicEventsService } from '../src/public/public-events.service.js';
import { SubBatchEntity } from '../src/sub-batches/entities/sub-batch.entity.js';
import { SubBatchesController } from '../src/sub-batches/sub-batches.controller.js';
import { SubBatchesService } from '../src/sub-batches/sub-batches.service.js';
import { UserEntity } from '../src/users/entities/user.entity.js';
import { UsersService } from '../src/users/users.service.js';

type Row = Record<string, any>;

/**
 * Deterministic in-memory TypeORM Repository + SelectQueryBuilder harness for exercising
 * real domain services, scope guards, and content resolution over HTTP without touching MySQL.
 */
class InMemoryStore {
  private readonly tables = new Map<Function, Row[]>();

  table(entity: Function): Row[] {
    let rows = this.tables.get(entity);
    if (!rows) {
      rows = [];
      this.tables.set(entity, rows);
    }
    return rows;
  }

  getRepository<T extends Function>(entity: T) {
    return new InMemoryRepository(this, entity);
  }

  createDataSource() {
    return {
      getRepository: <T extends Function>(entity: T) =>
        this.getRepository(entity),
      transaction: async <R>(
        callback: (manager: {
          getRepository: <T extends Function>(entity: T) => InMemoryRepository;
        }) => Promise<R>,
      ): Promise<R> => callback({ getRepository: (e) => this.getRepository(e) }),
    };
  }
}

function stripTransientRelations(entity: Function, row: Row): Row {
  const copy: Row = { ...row };
  if (entity === BatchEntity) delete copy['subBatches'];
  if (entity === SubBatchEntity) delete copy['batch'];
  if (entity === ParticipantEntity) delete copy['assignments'];
  if (entity === ParticipantAssignmentEntity) {
    delete copy['participant'];
    delete copy['batch'];
    delete copy['subBatch'];
  }
  if (entity === FactoryRouteEntity) delete copy['stops'];
  if (entity === FactoryRouteStopEntity) delete copy['factoryRoute'];
  return copy;
}

function matchesCondition(
  row: Row,
  where: Record<string, any> | undefined,
): boolean {
  if (!where) return true;
  for (const [key, expected] of Object.entries(where)) {
    const actual = row[key];
    if (expected instanceof FindOperator) {
      if (expected.type === 'in') {
        const values = Array.isArray(expected.value) ? expected.value : [];
        if (!values.includes(actual)) return false;
      } else if (expected.type === 'isNull') {
        if (actual !== null && actual !== undefined) return false;
      }
      continue;
    }
    if (actual !== expected) return false;
  }
  return true;
}

function matchesWhere(row: Row, where: any): boolean {
  if (!where) return true;
  if (Array.isArray(where)) {
    return where.some((clause) => matchesCondition(row, clause));
  }
  return matchesCondition(row, where);
}

function compareValues(a: any, b: any, dir: 'ASC' | 'DESC'): number {
  const factor = dir === 'DESC' ? -1 : 1;
  if (a === b) return 0;
  if (a === null || a === undefined) return 1 * factor;
  if (b === null || b === undefined) return -1 * factor;
  if (a instanceof Date && b instanceof Date) {
    return (a.getTime() - b.getTime()) * factor;
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return (a - b) * factor;
  }
  return String(a).localeCompare(String(b)) * factor;
}

function applyOrder(rows: Row[], order: Record<string, any> | undefined): Row[] {
  if (!order) return rows;
  const entries = Object.entries(order).filter(
    ([, val]) => val === 'ASC' || val === 'DESC',
  );
  if (entries.length === 0) return rows;
  return [...rows].sort((a, b) => {
    for (const [field, dir] of entries) {
      const cmp = compareValues(a[field], b[field], dir);
      if (cmp !== 0) return cmp;
    }
    return 0;
  });
}

function hydrateRelations(
  store: InMemoryStore,
  entity: Function,
  row: Row,
  relations?: Record<string, any>,
): Row {
  const hydrated: Row = { ...row };
  if (!relations) return hydrated;

  if (entity === BatchEntity && relations['subBatches']) {
    hydrated['subBatches'] = store
      .table(SubBatchEntity)
      .filter((sb) => sb['batchId'] === row['id'])
      .map((sb) => ({ ...sb }));
  }
  if (entity === SubBatchEntity && relations['batch']) {
    const batch = store
      .table(BatchEntity)
      .find((b) => b['id'] === row['batchId']);
    hydrated['batch'] = batch ? { ...batch } : null;
  }
  if (entity === ParticipantAssignmentEntity) {
    if (relations['participant']) {
      const p = store
        .table(ParticipantEntity)
        .find((x) => x['id'] === row['participantId']);
      hydrated['participant'] = p ? { ...p } : null;
    }
    if (relations['batch']) {
      const b = store
        .table(BatchEntity)
        .find((x) => x['id'] === row['batchId']);
      hydrated['batch'] = b ? { ...b } : null;
    }
    if (relations['subBatch']) {
      const sb = store
        .table(SubBatchEntity)
        .find((x) => x['id'] === row['subBatchId']);
      hydrated['subBatch'] = sb ? { ...sb } : null;
    }
  }
  if (entity === FactoryRouteEntity && relations['stops']) {
    hydrated['stops'] = store
      .table(FactoryRouteStopEntity)
      .filter((s) => s['factoryRouteId'] === row['id'])
      .map((s) => ({ ...s }));
  }

  return hydrated;
}

function snakeToCamel(field: string): string {
  return field.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase());
}

function resolveAliasPath(
  context: Record<string, Row | null | undefined>,
  path: string,
): any {
  const parts = path.split('.');
  if (parts.length !== 2) return undefined;
  const [alias, prop] = parts;
  const target = context[alias];
  if (!target) return undefined;
  if (prop in target) return target[prop];
  const camel = snakeToCamel(prop);
  return target[camel];
}

function evaluateSqlPredicate(
  expr: string,
  params: Record<string, any>,
  context: Record<string, Row | null | undefined>,
): boolean {
  const trimmed = expr.trim();
  if (!trimmed) return true;

  // Strip outer balanced parentheses
  if (trimmed.startsWith('(') && trimmed.endsWith(')')) {
    let depth = 0;
    let balanced = true;
    for (let i = 0; i < trimmed.length; i++) {
      if (trimmed[i] === '(') depth++;
      else if (trimmed[i] === ')') depth--;
      if (depth === 0 && i < trimmed.length - 1) {
        balanced = false;
        break;
      }
    }
    if (balanced) {
      return evaluateSqlPredicate(trimmed.slice(1, -1), params, context);
    }
  }

  // Split top-level OR
  const orParts = splitTopLevelKeyword(trimmed, 'OR');
  if (orParts.length > 1) {
    return orParts.some((part) => evaluateSqlPredicate(part, params, context));
  }

  // Split top-level AND
  const andParts = splitTopLevelKeyword(trimmed, 'AND');
  if (andParts.length > 1) {
    return andParts.every((part) => evaluateSqlPredicate(part, params, context));
  }

  // UPPER(a.prop) = :param
  const upperEq = /^UPPER\(([^)]+)\)\s*=\s*:([a-zA-Z0-9_]+)$/i.exec(trimmed);
  if (upperEq) {
    const val = resolveAliasPath(context, upperEq[1].trim());
    const expected = params[upperEq[2]];
    return String(val ?? '').toUpperCase() === String(expected ?? '');
  }

  // LOWER(a.prop) LIKE :param
  const lowerLike = /^LOWER\(([^)]+)\)\s+LIKE\s+:([a-zA-Z0-9_]+)$/i.exec(
    trimmed,
  );
  if (lowerLike) {
    const val = String(
      resolveAliasPath(context, lowerLike[1].trim()) ?? '',
    ).toLowerCase();
    const pattern = String(params[lowerLike[2]] ?? '').toLowerCase();
    const needle = pattern.replace(/^%|%$/g, '');
    return val.includes(needle);
  }

  // a.prop IN (:...param)
  const inMatch = /^([a-zA-Z0-9_.]+)\s+IN\s*\(\s*:\.\.\.([a-zA-Z0-9_]+)\s*\)$/i.exec(
    trimmed,
  );
  if (inMatch) {
    const val = resolveAliasPath(context, inMatch[1].trim());
    const list = params[inMatch[2]];
    return Array.isArray(list) && list.includes(val);
  }

  // a.prop = :param
  const eqMatch = /^([a-zA-Z0-9_.]+)\s*=\s*:([a-zA-Z0-9_]+)$/.exec(trimmed);
  if (eqMatch) {
    const val = resolveAliasPath(context, eqMatch[1].trim());
    const expected = params[eqMatch[2]];
    return val === expected;
  }

  throw new Error(`Unsupported test SQL predicate: ${trimmed}`);
}

function splitTopLevelKeyword(input: string, keyword: 'AND' | 'OR'): string[] {
  const parts: string[] = [];
  let depth = 0;
  let lastIndex = 0;
  const regex = new RegExp(`\\s+${keyword}\\s+`, 'gi');
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (depth === 0) {
      regex.lastIndex = i;
      const match = regex.exec(input);
      if (match && match.index === i) {
        parts.push(input.slice(lastIndex, i));
        lastIndex = i + match[0].length;
        i = lastIndex - 1;
      }
    }
  }
  parts.push(input.slice(lastIndex));
  return parts;
}

class InMemoryQueryBuilder {
  private readonly joins: Array<{
    type: 'inner' | 'left';
    target: string;
    alias: string;
    condition?: string;
    params?: Record<string, any>;
    select: boolean;
  }> = [];
  private readonly whereClauses: Array<{
    op: 'AND' | 'OR';
    condition: string | Brackets;
    params?: Record<string, any>;
  }> = [];
  private readonly orderBys: Array<{ path: string; dir: 'ASC' | 'DESC' }> = [];
  private skipCount?: number;
  private takeCount?: number;

  constructor(
    private readonly store: InMemoryStore,
    private readonly entity: Function,
    private readonly rootAlias: string,
  ) {}

  addSelect(_col: string): this {
    return this;
  }

  distinct(_val?: boolean): this {
    return this;
  }

  innerJoin(
    target: string,
    alias: string,
    condition?: string,
    params?: Record<string, any>,
  ): this {
    this.joins.push({ type: 'inner', target, alias, condition, params, select: false });
    return this;
  }

  innerJoinAndSelect(
    target: string,
    alias: string,
    condition?: string,
    params?: Record<string, any>,
  ): this {
    this.joins.push({ type: 'inner', target, alias, condition, params, select: true });
    return this;
  }

  leftJoinAndSelect(
    target: string,
    alias: string,
    condition?: string,
    params?: Record<string, any>,
  ): this {
    this.joins.push({ type: 'left', target, alias, condition, params, select: true });
    return this;
  }

  where(condition: string | Brackets, params?: Record<string, any>): this {
    this.whereClauses.length = 0;
    this.whereClauses.push({ op: 'AND', condition, params });
    return this;
  }

  andWhere(condition: string | Brackets, params?: Record<string, any>): this {
    this.whereClauses.push({ op: 'AND', condition, params });
    return this;
  }

  orWhere(condition: string | Brackets, params?: Record<string, any>): this {
    this.whereClauses.push({ op: 'OR', condition, params });
    return this;
  }

  orderBy(path: string, dir: 'ASC' | 'DESC' = 'ASC'): this {
    this.orderBys.length = 0;
    this.orderBys.push({ path, dir });
    return this;
  }

  addOrderBy(path: string, dir: 'ASC' | 'DESC' = 'ASC'): this {
    this.orderBys.push({ path, dir });
    return this;
  }

  skip(n: number): this {
    this.skipCount = n;
    return this;
  }

  take(n: number): this {
    this.takeCount = n;
    return this;
  }

  async getMany(): Promise<Row[]> {
    return this.execute();
  }

  async getOne(): Promise<Row | null> {
    const rows = await this.execute();
    return rows[0] ?? null;
  }

  async getManyAndCount(): Promise<[Row[], number]> {
    const all = await this.execute(false);
    const total = all.length;
    const start = this.skipCount ?? 0;
    const end = this.takeCount !== undefined ? start + this.takeCount : undefined;
    return [all.slice(start, end), total];
  }

  private evaluateClauses(
    context: Record<string, Row | null | undefined>,
  ): boolean {
    if (this.whereClauses.length === 0) return true;
    let result = this.evaluateSingleClause(this.whereClauses[0].condition, this.whereClauses[0].params ?? {}, context);
    for (let i = 1; i < this.whereClauses.length; i++) {
      const clause = this.whereClauses[i];
      const nextVal = this.evaluateSingleClause(
        clause.condition,
        clause.params ?? {},
        context,
      );
      result = clause.op === 'OR' ? result || nextVal : result && nextVal;
    }
    return result;
  }

  private evaluateSingleClause(
    condition: string | Brackets,
    params: Record<string, any>,
    context: Record<string, Row | null | undefined>,
  ): boolean {
    if (typeof condition === 'string') {
      return evaluateSqlPredicate(condition, params, context);
    }
    const nested = new InMemoryQueryBuilder(
      this.store,
      this.entity,
      this.rootAlias,
    );
    condition.whereFactory(nested as any);
    return nested.evaluateClauses(context);
  }

  private async execute(applySlice = true): Promise<Row[]> {
    const baseRows = this.store.table(this.entity);
    const candidates: Array<{
      row: Row;
      context: Record<string, Row | null | undefined>;
    }> = [];

    for (const raw of baseRows) {
      const row: Row = { ...raw };
      const context: Record<string, Row | null | undefined> = {
        [this.rootAlias]: row,
      };
      let include = true;

      for (const join of this.joins) {
        if (join.target === 'sb.batch') {
          const batch = this.store
            .table(BatchEntity)
            .find((b) => b['id'] === row['batchId']);
          if (!batch && join.type === 'inner') {
            include = false;
            break;
          }
          context[join.alias] = batch ? { ...batch } : null;
          if (join.select) row['batch'] = context[join.alias];
        } else if (join.target === 'b.subBatches') {
          let subBatches = this.store
            .table(SubBatchEntity)
            .filter((sb) => sb['batchId'] === row['id'])
            .map((sb) => ({ ...sb }));
          if (join.condition) {
            subBatches = subBatches.filter((sb) =>
              evaluateSqlPredicate(join.condition!, join.params ?? {}, {
                ...context,
                [join.alias]: sb,
              }),
            );
          }
          if (join.select) row['subBatches'] = subBatches;
        } else if (join.target === 'r.stops') {
          const stops = this.store
            .table(FactoryRouteStopEntity)
            .filter((s) => s['factoryRouteId'] === row['id'])
            .map((s) => ({ ...s }));
          if (join.select) row['stops'] = stops;
        } else if (join.target === 'pa.participant') {
          const p = this.store
            .table(ParticipantEntity)
            .find((x) => x['id'] === row['participantId']);
          context[join.alias] = p ? { ...p } : null;
          if (join.select) row['participant'] = context[join.alias];
        } else if (join.target === 'pa.batch') {
          const b = this.store
            .table(BatchEntity)
            .find((x) => x['id'] === row['batchId']);
          context[join.alias] = b ? { ...b } : null;
          if (join.select) row['batch'] = context[join.alias];
        } else if (join.target === 'pa.subBatch') {
          const sb = this.store
            .table(SubBatchEntity)
            .find((x) => x['id'] === row['subBatchId']);
          context[join.alias] = sb ? { ...sb } : null;
          if (join.select) row['subBatch'] = context[join.alias];
        } else if (join.target === 'participant_assignments') {
          const matching = this.store
            .table(ParticipantAssignmentEntity)
            .filter((pa) =>
              join.condition
                ? evaluateSqlPredicate(join.condition, join.params ?? {}, {
                    ...context,
                    [join.alias]: pa,
                  })
                : pa['participantId'] === row['id'],
            );
          if (matching.length === 0 && join.type === 'inner') {
            include = false;
            break;
          }
          context[join.alias] = matching[0] ? { ...matching[0] } : null;
        }
      }

      if (!include) continue;
      if (this.evaluateClauses(context)) {
        candidates.push({ row, context });
      }
    }

    if (this.orderBys.length > 0) {
      candidates.sort((a, b) => {
        for (const ob of this.orderBys) {
          const valA = resolveAliasPath(a.context, ob.path);
          const valB = resolveAliasPath(b.context, ob.path);
          const cmp = compareValues(valA, valB, ob.dir);
          if (cmp !== 0) return cmp;
        }
        return 0;
      });
    }

    const resultRows = candidates.map((c) => c.row);
    if (!applySlice) return resultRows;
    const start = this.skipCount ?? 0;
    const end = this.takeCount !== undefined ? start + this.takeCount : undefined;
    return resultRows.slice(start, end);
  }
}

class InMemoryRepository {
  constructor(
    private readonly store: InMemoryStore,
    private readonly entity: Function,
  ) {}

  create(partial: Row): Row {
    const now = new Date();
    return {
      ...partial,
      createdAt: partial['createdAt'] ?? now,
      updatedAt: partial['updatedAt'] ?? now,
    };
  }

  async save(entityOrEntities: Row | Row[]): Promise<any> {
    if (Array.isArray(entityOrEntities)) {
      const saved: Row[] = [];
      for (const item of entityOrEntities) {
        saved.push(await this.save(item));
      }
      return saved;
    }

    const table = this.store.table(this.entity);
    const now = new Date();
    const record = stripTransientRelations(this.entity, entityOrEntities);
    if (!record['id']) {
      record['id'] = randomUUID();
    }
    record['createdAt'] = record['createdAt'] ?? now;
    record['updatedAt'] = now;

    const existingIdx = table.findIndex((r) => r['id'] === record['id']);
    if (existingIdx >= 0) {
      table[existingIdx] = record;
    } else {
      table.push(record);
    }
    return { ...record };
  }

  async findOne(options: {
    where?: any;
    relations?: Record<string, any>;
    order?: Record<string, any>;
  }): Promise<Row | null> {
    const rows = await this.find(options);
    return rows[0] ?? null;
  }

  async find(options?: {
    where?: any;
    relations?: Record<string, any>;
    order?: Record<string, any>;
  }): Promise<Row[]> {
    const table = this.store.table(this.entity);
    const filtered = table.filter((r) => matchesWhere(r, options?.where));
    const sorted = applyOrder(filtered, options?.order);
    return sorted.map((r) =>
      hydrateRelations(this.store, this.entity, r, options?.relations),
    );
  }

  async findAndCount(options?: {
    where?: any;
    order?: Record<string, any>;
    skip?: number;
    take?: number;
  }): Promise<[Row[], number]> {
    const all = await this.find({
      where: options?.where,
      order: options?.order,
    });
    const start = options?.skip ?? 0;
    const end = options?.take !== undefined ? start + options.take : undefined;
    return [all.slice(start, end), all.length];
  }

  async update(criteria: Record<string, any>, partial: Row): Promise<void> {
    const table = this.store.table(this.entity);
    const now = new Date();
    for (const row of table) {
      if (matchesCondition(row, criteria)) {
        Object.assign(row, partial, { updatedAt: now });
      }
    }
  }

  async delete(criteria: Record<string, any>): Promise<void> {
    const table = this.store.table(this.entity);
    for (let i = table.length - 1; i >= 0; i--) {
      if (matchesCondition(table[i], criteria)) {
        table.splice(i, 1);
      }
    }
  }

  createQueryBuilder(alias: string): InMemoryQueryBuilder {
    return new InMemoryQueryBuilder(this.store, this.entity, alias);
  }
}

describe('PRD §15 (20 Scenarios) & §11 Acceptance Verification (e2e)', () => {
  let app: INestApplication<App>;
  let store: InMemoryStore;
  let hashService: PasswordHashService;
  let superAdminToken: string;
  let eventAdminToken: string;

  const SUPER_ADMIN_USER = {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'superadmin@example.local',
    fullName: 'Super Admin',
    roles: [RoleCode.SUPER_ADMIN],
    subjectType: 'USER' as const,
  };

  const EVENT_ADMIN_USER = {
    id: '00000000-0000-4000-8000-000000000002',
    email: 'eventadmin@example.local',
    fullName: 'Event Admin 1A',
    roles: [RoleCode.EVENT_ADMIN],
    subjectType: 'USER' as const,
  };

  beforeEach(async () => {
    store = new InMemoryStore();
    hashService = new PasswordHashService();
    const adminPasswordHash = await hashService.hash('AdminPass!2026');

    const mockUsersService = {
      findAuthByEmail: vi.fn(async (email: string) => {
        const lower = email.trim().toLowerCase();
        if (lower === SUPER_ADMIN_USER.email) {
          return {
            user: SUPER_ADMIN_USER,
            passwordHash: adminPasswordHash,
            isActive: true,
          };
        }
        if (lower === EVENT_ADMIN_USER.email) {
          return {
            user: EVENT_ADMIN_USER,
            passwordHash: adminPasswordHash,
            isActive: true,
          };
        }
        return null;
      }),
      findActiveAuthUserById: vi.fn(async (id: string) => {
        if (id === SUPER_ADMIN_USER.id) return SUPER_ADMIN_USER;
        if (id === EVENT_ADMIN_USER.id) return EVENT_ADMIN_USER;
        return null;
      }),
      updateLastLogin: vi.fn().mockResolvedValue(undefined),
    };

    const entities = [
      BatchEntity,
      SubBatchEntity,
      AdminScopeEntity,
      UserEntity,
      ParticipantEntity,
      ParticipantAssignmentEntity,
      AgendaItemEntity,
      FactoryRouteEntity,
      FactoryRouteStopEntity,
      PreparationItemEntity,
      InformationPageEntity,
      ParkingInformationEntity,
      ActivityEntity,
      EmergencyContactEntity,
      AnnouncementEntity,
      MediaAssetEntity,
      PlatformSettingEntity,
      AuditLogEntity,
    ];

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        JwtModule.register({
          secret: 'prd-acceptance-e2e-jwt-secret-min-32-chars',
          signOptions: { expiresIn: '1h' },
        }),
      ],
      controllers: [
        AuthController,
        BatchesController,
        SubBatchesController,
        ParticipantsController,
        AssignmentsController,
        AgendaController,
        FactoryRoutesController,
        PublicEventsController,
        MeController,
      ],
      providers: [
        AuthService,
        PasswordHashService,
        AuditLogsService,
        PlatformSettingsService,
        AdminScopesService,
        ContentResolutionService,
        ScopeOwnershipService,
        BatchesService,
        SubBatchesService,
        ParticipantsService,
        AssignmentsService,
        AgendaService,
        FactoryRoutesService,
        PublicContentService,
        PublicEventsService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: getDataSourceToken(), useValue: store.createDataSource() },
        ...entities.map((entity) => ({
          provide: getRepositoryToken(entity),
          useValue: store.getRepository(entity),
        })),
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    const saLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/admin/login')
      .send({ email: SUPER_ADMIN_USER.email, password: 'AdminPass!2026' })
      .expect(200);
    superAdminToken = saLogin.body.accessToken as string;

    const eaLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/admin/login')
      .send({ email: EVENT_ADMIN_USER.email, password: 'AdminPass!2026' })
      .expect(200);
    eventAdminToken = eaLogin.body.accessToken as string;
  });

  afterEach(async () => {
    await app.close();
  });

  it('verifies all 20 PRD §15 scenarios and §11 invariants end-to-end', async () => {
    const server = app.getHttpServer();

    // Scenario 1 & 2: Create Batch 1 with Sub-batches 1A and 1B on different dates
    const batch1Res = await request(server)
      .post('/api/v1/admin/batches')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        code: 'BATCH-01',
        name: 'Batch 1 - Desember 2026',
        eventConcept: 'Konsep Family Visit Batch 1',
        dateStart: '2026-12-05',
        dateEnd: '2026-12-12',
      })
      .expect(201);
    const batch1Id = batch1Res.body.id as string;

    await request(server)
      .patch(`/api/v1/admin/batches/${batch1Id}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: PublishStatus.PUBLISHED })
      .expect(200);

    const sb1ARes = await request(server)
      .post('/api/v1/admin/sub-batches')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        batchId: batch1Id,
        code: '1A',
        name: 'Sub-batch 1A',
        eventDate: '2026-12-05',
        startTime: '08:00:00',
        endTime: '12:00:00',
        venue: 'Engine Plant',
        displayOrder: 1,
      })
      .expect(201);
    const sb1AId = sb1ARes.body.id as string;

    const sb1BRes = await request(server)
      .post('/api/v1/admin/sub-batches')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        batchId: batch1Id,
        code: '1B',
        name: 'Sub-batch 1B',
        eventDate: '2026-12-12',
        startTime: '09:00:00',
        endTime: '13:00:00',
        venue: 'Assembly Plant',
        displayOrder: 2,
      })
      .expect(201);
    const sb1BId = sb1BRes.body.id as string;

    expect(sb1ARes.body.eventDate).toBe('2026-12-05');
    expect(sb1BRes.body.eventDate).toBe('2026-12-12');

    await request(server)
      .patch(`/api/v1/admin/sub-batches/${sb1AId}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: PublishStatus.PUBLISHED })
      .expect(200);
    await request(server)
      .patch(`/api/v1/admin/sub-batches/${sb1BId}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: PublishStatus.PUBLISHED })
      .expect(200);

    // Scenario 3: Assign Participant A to 1A and Participant B to 1B
    const pARes = await request(server)
      .post('/api/v1/admin/participants')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        participantCode: 'NPK1001',
        fullName: 'Participant Alpha',
        email: 'alpha@example.local',
        customPin: '111111',
      })
      .expect(201);
    const pAId = pARes.body.participant.id as string;

    const pBRes = await request(server)
      .post('/api/v1/admin/participants')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        participantCode: 'NPK1002',
        fullName: 'Participant Beta',
        email: 'beta@example.local',
        customPin: '222222',
      })
      .expect(201);
    const pBId = pBRes.body.participant.id as string;

    await request(server)
      .post('/api/v1/admin/assignments')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ participantId: pAId, batchId: batch1Id, subBatchId: sb1AId })
      .expect(201);

    await request(server)
      .post('/api/v1/admin/assignments')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ participantId: pBId, batchId: batch1Id, subBatchId: sb1BId })
      .expect(201);

    // Scenario 4 & 5: Activate both 1A and 1B simultaneously and verify Home displays both
    await request(server)
      .patch(`/api/v1/admin/sub-batches/${sb1AId}/active`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: true, showInActiveHome: true })
      .expect(200);

    await request(server)
      .patch(`/api/v1/admin/sub-batches/${sb1BId}/active`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: true, showInActiveHome: true })
      .expect(200);

    const guestHomeRes = await request(server)
      .get('/api/v1/public/home')
      .expect(200);
    expect(guestHomeRes.body.hasActiveEvents).toBe(true);
    expect(guestHomeRes.body.mySubBatch).toBeNull();
    expect(
      guestHomeRes.body.activeSubBatches.map((s: any) => s.code),
    ).toEqual(['1A', '1B']);

    // Scenario 6 & 7: Participant A & B login, My Sub-batch isolated, cross-browsing allowed
    const pALogin = await request(server)
      .post('/api/v1/auth/participant/login')
      .send({ participantCode: 'NPK1001', pin: '111111' })
      .expect(200);
    const pAToken = pALogin.body.accessToken as string;

    const pBLogin = await request(server)
      .post('/api/v1/auth/participant/login')
      .send({ participantCode: 'NPK1002', pin: '222222' })
      .expect(200);
    const pBToken = pBLogin.body.accessToken as string;

    const pAHome = await request(server)
      .get('/api/v1/public/home')
      .set('Authorization', `Bearer ${pAToken}`)
      .expect(200);
    expect(pAHome.body.mySubBatch.subBatch.code).toBe('1A');
    expect(pAHome.body.activeSubBatches.map((s: any) => s.code)).toEqual([
      '1A',
      '1B',
    ]);

    const pBHome = await request(server)
      .get('/api/v1/public/home')
      .set('Authorization', `Bearer ${pBToken}`)
      .expect(200);
    expect(pBHome.body.mySubBatch.subBatch.code).toBe('1B');

    const pAAssign = await request(server)
      .get('/api/v1/me/assignment')
      .set('Authorization', `Bearer ${pAToken}`)
      .expect(200);
    expect(pAAssign.body.assignment.subBatch.code).toBe('1A');

    const pBAssign = await request(server)
      .get('/api/v1/me/assignment')
      .set('Authorization', `Bearer ${pBToken}`)
      .expect(200);
    expect(pBAssign.body.assignment.subBatch.code).toBe('1B');

    // Participant A can browse 1B, Participant B can browse 1A
    const browse1BByA = await request(server)
      .get(`/api/v1/public/sub-batches/${sb1BId}`)
      .set('Authorization', `Bearer ${pAToken}`)
      .expect(200);
    expect(browse1BByA.body.code).toBe('1B');

    const browse1AByB = await request(server)
      .get(`/api/v1/public/sub-batches/${sb1AId}`)
      .set('Authorization', `Bearer ${pBToken}`)
      .expect(200);
    expect(browse1AByB.body.code).toBe('1A');

    // Scenario 8: Different rundowns for 1A and 1B with zero cross-display
    const agenda1ARes = await request(server)
      .post('/api/v1/admin/agenda')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        scopeType: ContentScope.SUB_BATCH,
        batchId: batch1Id,
        subBatchId: sb1AId,
        title: 'Registrasi Sesi 1A',
        startTime: '08:00:00',
        endTime: '08:30:00',
      })
      .expect(201);
    await request(server)
      .patch(`/api/v1/admin/agenda/${agenda1ARes.body.id}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: PublishStatus.PUBLISHED })
      .expect(200);

    const agenda1BRes = await request(server)
      .post('/api/v1/admin/agenda')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        scopeType: ContentScope.SUB_BATCH,
        batchId: batch1Id,
        subBatchId: sb1BId,
        title: 'Registrasi Sesi 1B',
        startTime: '09:00:00',
        endTime: '09:30:00',
      })
      .expect(201);
    await request(server)
      .patch(`/api/v1/admin/agenda/${agenda1BRes.body.id}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: PublishStatus.PUBLISHED })
      .expect(200);

    const publicAgenda1A = await request(server)
      .get(`/api/v1/public/sub-batches/${sb1AId}/agenda`)
      .expect(200);
    expect(publicAgenda1A.body.items.map((i: any) => i.title)).toEqual([
      'Registrasi Sesi 1A',
    ]);

    const publicAgenda1B = await request(server)
      .get(`/api/v1/public/sub-batches/${sb1BId}/agenda`)
      .expect(200);
    expect(publicAgenda1B.body.items.map((i: any) => i.title)).toEqual([
      'Registrasi Sesi 1B',
    ]);

    // Scenario 9: Different factory routes for 1A and 1B (plus verification gate) with zero cross-display
    const route1ARes = await request(server)
      .post('/api/v1/admin/factory-routes')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        scopeType: ContentScope.SUB_BATCH,
        batchId: batch1Id,
        subBatchId: sb1AId,
        title: 'Rute 1A Engine Line',
        isVerified: false,
      })
      .expect(201);
    // Unverified route cannot be published
    await request(server)
      .patch(`/api/v1/admin/factory-routes/${route1ARes.body.id}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: PublishStatus.PUBLISHED })
      .expect(400);

    await request(server)
      .patch(`/api/v1/admin/factory-routes/${route1ARes.body.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isVerified: true })
      .expect(200);
    await request(server)
      .patch(`/api/v1/admin/factory-routes/${route1ARes.body.id}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: PublishStatus.PUBLISHED })
      .expect(200);
    await request(server)
      .post(`/api/v1/admin/factory-routes/${route1ARes.body.id}/stops`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ title: 'Stop 1A-1 Engine', displayOrder: 1 })
      .expect(201);

    const route1BRes = await request(server)
      .post('/api/v1/admin/factory-routes')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        scopeType: ContentScope.SUB_BATCH,
        batchId: batch1Id,
        subBatchId: sb1BId,
        title: 'Rute 1B Assembly Line',
        isVerified: true,
      })
      .expect(201);
    await request(server)
      .patch(`/api/v1/admin/factory-routes/${route1BRes.body.id}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: PublishStatus.PUBLISHED })
      .expect(200);
    await request(server)
      .post(`/api/v1/admin/factory-routes/${route1BRes.body.id}/stops`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ title: 'Stop 1B-1 Assembly', displayOrder: 1 })
      .expect(201);

    const publicRoute1A = await request(server)
      .get(`/api/v1/public/sub-batches/${sb1AId}/factory-route`)
      .expect(200);
    expect(publicRoute1A.body.route.title).toBe('Rute 1A Engine Line');
    expect(publicRoute1A.body.route.stops.map((s: any) => s.title)).toEqual([
      'Stop 1A-1 Engine',
    ]);

    const publicRoute1B = await request(server)
      .get(`/api/v1/public/sub-batches/${sb1BId}/factory-route`)
      .expect(200);
    expect(publicRoute1B.body.route.title).toBe('Rute 1B Assembly Line');
    expect(publicRoute1B.body.route.stops.map((s: any) => s.title)).toEqual([
      'Stop 1B-1 Assembly',
    ]);

    // Scenario 10, 11, 12: Create Batch 2 with different concept; verify non-inheritance & Batch 1 immutability
    const batch2Res = await request(server)
      .post('/api/v1/admin/batches')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        code: 'BATCH-02',
        name: 'Batch 2 - Januari 2027',
        eventConcept: 'Konsep Eksklusif Batch 2',
        dateStart: '2027-01-10',
        dateEnd: '2027-01-10',
        isPublicArchive: false,
      })
      .expect(201);
    const batch2Id = batch2Res.body.id as string;

    await request(server)
      .patch(`/api/v1/admin/batches/${batch2Id}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: PublishStatus.PUBLISHED })
      .expect(200);

    const sb2ARes = await request(server)
      .post('/api/v1/admin/sub-batches')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        batchId: batch2Id,
        code: '2A',
        name: 'Sub-batch 2A',
        eventDate: '2027-01-10',
      })
      .expect(201);
    const sb2AId = sb2ARes.body.id as string;

    await request(server)
      .patch(`/api/v1/admin/sub-batches/${sb2AId}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: PublishStatus.PUBLISHED })
      .expect(200);

    // Batch 2 does not inherit Batch 1 agenda or factory route
    const b2Agenda = await request(server)
      .get(`/api/v1/public/sub-batches/${sb2AId}/agenda`)
      .expect(200);
    expect(b2Agenda.body.items).toEqual([]);
    expect(b2Agenda.body.resolvedFrom).toBe('NONE');

    const b2Route = await request(server)
      .get(`/api/v1/public/sub-batches/${sb2AId}/factory-route`)
      .expect(200);
    expect(b2Route.body.route).toBeNull();
    expect(b2Route.body.resolvedFrom).toBe('NONE');

    // Batch 1 remains untouched
    const batch1AfterBatch2 = await request(server)
      .get(`/api/v1/public/batches/${batch1Id}`)
      .expect(200);
    expect(batch1AfterBatch2.body.eventConcept).toBe(
      'Konsep Family Visit Batch 1',
    );
    expect(batch1AfterBatch2.body.subBatches.map((s: any) => s.code)).toEqual([
      '1A',
      '1B',
    ]);

    // Scenario 13 & 14: Deactivate 1A while Published -> stays in All Batches, removed from Home; 1B stays on Home
    await request(server)
      .patch(`/api/v1/admin/sub-batches/${sb1AId}/active`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: false, showInActiveHome: false })
      .expect(200);

    const homeAfterDeactivate1A = await request(server)
      .get('/api/v1/public/home')
      .expect(200);
    expect(
      homeAfterDeactivate1A.body.activeSubBatches.map((s: any) => s.code),
    ).toEqual(['1B']);

    const allBatchesAfterDeactivate1A = await request(server)
      .get('/api/v1/public/batches')
      .expect(200);
    const catalogBatch1 = allBatchesAfterDeactivate1A.body.find(
      (b: any) => b.id === batch1Id,
    );
    expect(catalogBatch1).toBeDefined();
    expect(catalogBatch1.subBatches.map((s: any) => s.code)).toEqual([
      '1A',
      '1B',
    ]);

    // Scenario 15: Mark a sub-batch Active while its content is Draft -> Draft content remains hidden
    await request(server)
      .post('/api/v1/admin/agenda')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        scopeType: ContentScope.SUB_BATCH,
        batchId: batch1Id,
        subBatchId: sb1BId,
        title: 'Agenda Rahasia Draft 1B',
        startTime: '10:00:00',
        endTime: '10:30:00',
      })
      .expect(201);

    const draftSubBatchRes = await request(server)
      .post('/api/v1/admin/sub-batches')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        batchId: batch1Id,
        code: '1C',
        name: 'Sub-batch 1C Draft',
      })
      .expect(201);
    await request(server)
      .patch(`/api/v1/admin/sub-batches/${draftSubBatchRes.body.id}/active`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: true, showInActiveHome: true })
      .expect(200);

    const publicAgenda1BWithDraft = await request(server)
      .get(`/api/v1/public/sub-batches/${sb1BId}/agenda`)
      .expect(200);
    expect(publicAgenda1BWithDraft.body.items.map((i: any) => i.title)).toEqual([
      'Registrasi Sesi 1B',
    ]);
    const homeWithDraftSb = await request(server)
      .get('/api/v1/public/home')
      .expect(200);
    expect(homeWithDraftSb.body.activeSubBatches.map((s: any) => s.code)).toEqual([
      '1B',
    ]);

    // Scenario 16 & 17: Guest browses published without login; cannot access /me, /admin, or participant PII
    await request(server).get('/api/v1/public/batches').expect(200);
    await request(server).get(`/api/v1/public/sub-batches/${sb1BId}`).expect(200);
    await request(server).get('/api/v1/me').expect(401);
    await request(server).get('/api/v1/me/assignment').expect(401);
    await request(server).get('/api/v1/admin/participants').expect(401);
    await request(server).get('/api/v1/admin/assignments').expect(401);
    await request(server).get('/api/v1/admin/batches').expect(401);

    const publicPayloadSerialized = JSON.stringify({
      home: homeWithDraftSb.body,
      batches: allBatchesAfterDeactivate1A.body,
    });
    expect(publicPayloadSerialized).not.toContain('NPK1001');
    expect(publicPayloadSerialized).not.toContain('Participant Alpha');
    expect(publicPayloadSerialized).not.toContain('alpha@example.local');

    // Scenario 18: Event Admin cannot modify batches/sub-batches/content outside their assigned scope
    await store.getRepository(AdminScopeEntity).save({
      userId: EVENT_ADMIN_USER.id,
      batchId: batch1Id,
      subBatchId: sb1AId,
      createdBy: SUPER_ADMIN_USER.id,
    });

    // Allowed inside 1A
    await request(server)
      .patch(`/api/v1/admin/sub-batches/${sb1AId}`)
      .set('Authorization', `Bearer ${eventAdminToken}`)
      .send({ venue: 'Engine Plant Gate 1' })
      .expect(200);

    // Forbidden on 1B (sibling sub-batch), Batch 1 root, Batch 2, and Batch 2 agenda
    await request(server)
      .patch(`/api/v1/admin/sub-batches/${sb1BId}`)
      .set('Authorization', `Bearer ${eventAdminToken}`)
      .send({ venue: 'Unauthorized Edit' })
      .expect(403);

    await request(server)
      .patch(`/api/v1/admin/batches/${batch2Id}`)
      .set('Authorization', `Bearer ${eventAdminToken}`)
      .send({ name: 'Unauthorized Batch 2 Edit' })
      .expect(403);

    await request(server)
      .post('/api/v1/admin/agenda')
      .set('Authorization', `Bearer ${eventAdminToken}`)
      .send({
        scopeType: ContentScope.SUB_BATCH,
        batchId: batch2Id,
        subBatchId: sb2AId,
        title: 'Unauthorized Agenda',
        startTime: '08:00:00',
      })
      .expect(403);

    // Scenario 19: Invalid assignment to a sub-batch from another batch is rejected (400)
    await request(server)
      .post('/api/v1/admin/assignments')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ participantId: pAId, batchId: batch1Id, subBatchId: sb2AId })
      .expect(400);

    // Scenario 20: Archived visibility follows isPublicArchive setting
    await request(server)
      .patch(`/api/v1/admin/batches/${batch2Id}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: PublishStatus.ARCHIVED })
      .expect(200);

    // isPublicArchive === false -> hidden from catalog & detail (404)
    const catalogArchivedHidden = await request(server)
      .get('/api/v1/public/batches')
      .expect(200);
    expect(
      catalogArchivedHidden.body.some((b: any) => b.id === batch2Id),
    ).toBe(false);
    await request(server)
      .get(`/api/v1/public/batches/${batch2Id}`)
      .expect(404);
    await request(server)
      .get(`/api/v1/public/sub-batches/${sb2AId}`)
      .expect(404);

    // Enable isPublicArchive === true -> visible with 'Archived' label
    await request(server)
      .patch(`/api/v1/admin/batches/${batch2Id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isPublicArchive: true })
      .expect(200);

    const catalogArchivedVisible = await request(server)
      .get('/api/v1/public/batches')
      .expect(200);
    const archivedBatch2 = catalogArchivedVisible.body.find(
      (b: any) => b.id === batch2Id,
    );
    expect(archivedBatch2).toBeDefined();
    expect(archivedBatch2.dateStatusLabel).toBe('Archived');

    await request(server)
      .get(`/api/v1/public/batches/${batch2Id}`)
      .expect(200);
    await request(server)
      .get(`/api/v1/public/sub-batches/${sb2AId}`)
      .expect(200);

    // Audit log check (AC-27): important admin changes were recorded
    const auditLogs = store.table(AuditLogEntity);
    expect(auditLogs.some((log) => log['action'] === 'BATCH_CREATED')).toBe(true);
    expect(auditLogs.some((log) => log['action'] === 'PARTICIPANT_ASSIGNED')).toBe(
      true,
    );
    expect(auditLogs.some((log) => log['action'] === 'SUB_BATCH_ACTIVE_CHANGED')).toBe(
      true,
    );
  });
});
