import type { DataSourceOptions } from 'typeorm';
import { AdminScopeEntity } from '../admin-scopes/entities/admin-scope.entity.js';
import { ParticipantAssignmentEntity } from '../assignments/entities/participant-assignment.entity.js';
import { AuditLogEntity } from '../audit-logs/entities/audit-log.entity.js';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import { ParticipantEntity } from '../participants/entities/participant.entity.js';
import { PlatformSettingEntity } from '../platform-settings/entities/platform-setting.entity.js';
import { RoleEntity } from '../roles/entities/role.entity.js';
import { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';
import { UserRoleEntity } from '../users/entities/user-role.entity.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { InitialAuthAndRoles1732770000000 } from './migrations/1732770000000-InitialAuthAndRoles.js';
import { CreateDomainFoundation1732780000000 } from './migrations/1732780000000-CreateDomainFoundation.js';
import { CreateParticipantsAndAssignments1732790000000 } from './migrations/1732790000000-CreateParticipantsAndAssignments.js';

export const REGISTERED_ENTITIES = [
  RoleEntity,
  UserEntity,
  UserRoleEntity,
  BatchEntity,
  SubBatchEntity,
  AdminScopeEntity,
  PlatformSettingEntity,
  AuditLogEntity,
  ParticipantEntity,
  ParticipantAssignmentEntity,
];

export const REGISTERED_MIGRATIONS = [
  InitialAuthAndRoles1732770000000,
  CreateDomainFoundation1732780000000,
  CreateParticipantsAndAssignments1732790000000,
];

export function buildDatabaseOptions(
  env: Record<string, string | undefined>,
): DataSourceOptions {
  const port = Number(env['DB_PORT'] ?? 3306);
  return {
    type: 'mysql',
    host: env['DB_HOST'] ?? 'localhost',
    port: Number.isFinite(port) && port > 0 ? port : 3306,
    username: env['DB_USERNAME'] ?? 'root',
    password: env['DB_PASSWORD'] ?? '',
    database: env['DB_NAME'] ?? 'familykep',
    charset: 'utf8mb4',
    timezone: 'Z',
    synchronize: false,
    migrationsRun: false,
    logging: env['NODE_ENV'] === 'development' ? ['error', 'warn'] : ['error'],
    entities: REGISTERED_ENTITIES,
    migrations: REGISTERED_MIGRATIONS,
  };
}
