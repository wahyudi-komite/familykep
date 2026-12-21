import type { DataSourceOptions } from 'typeorm';
import { AttendanceScanEntity } from '../attendance/entities/attendance-scan.entity.js';
import { AuthSessionEntity } from '../auth/entities/auth-session.entity.js';
import { BatchRundownEntity } from '../batches/entities/batch-rundown.entity.js';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import { FamilyInfoPageEntity } from '../family-info/entities/family-info-page.entity.js';
import { PermissionEntity } from '../roles/entities/permission.entity.js';
import { RoleEntity } from '../roles/entities/role.entity.js';
import { UserChildEntity } from '../users/entities/user-child.entity.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { InitialAuth1733000000000 } from './migrations/1733000000000-InitialAuth.js';
import { AddUserTokenVersion1733000001000 } from './migrations/1733000001000-AddUserTokenVersion.js';
import { CreateBatchesTable1733000002000 } from './migrations/1733000002000-CreateBatchesTable.js';
import { AddRundownAndBatchAssignment1733000003000 } from './migrations/1733000003000-AddRundownAndBatchAssignment.js';
import { AddUserWaAndFamilyStatus1733000004000 } from './migrations/1733000004000-AddUserWaAndFamilyStatus.js';
import { AddBatchDispensasiFiles1733000005000 } from './migrations/1733000005000-AddBatchDispensasiFiles.js';
import { AddUserChildrenAndAttendance1733000006000 } from './migrations/1733000006000-AddUserChildrenAndAttendance.js';
import { CreateFamilyInfoPages1733000007000 } from './migrations/1733000007000-CreateFamilyInfoPages.js';
import { CreateAuthSessions1733000008000 } from './migrations/1733000008000-CreateAuthSessions.js';

export const REGISTERED_ENTITIES = [
  RoleEntity,
  PermissionEntity,
  UserEntity,
  UserChildEntity,
  BatchEntity,
  BatchRundownEntity,
  AttendanceScanEntity,
  FamilyInfoPageEntity,
  AuthSessionEntity,
];

export const REGISTERED_MIGRATIONS = [
  InitialAuth1733000000000,
  AddUserTokenVersion1733000001000,
  CreateBatchesTable1733000002000,
  AddRundownAndBatchAssignment1733000003000,
  AddUserWaAndFamilyStatus1733000004000,
  AddBatchDispensasiFiles1733000005000,
  AddUserChildrenAndAttendance1733000006000,
  CreateFamilyInfoPages1733000007000,
  CreateAuthSessions1733000008000,
];

export function buildDatabaseOptions(
  env: Record<string, string | undefined>,
): DataSourceOptions {
  const port = Number(env['DB_PORT'] ?? 3306);
  const host = env['DB_HOST'] ?? 'localhost';
  // MySQL 8 memakai caching_sha2_password. Untuk koneksi loopback tanpa TLS,
  // mysql2 perlu izin mengambil public key server; untuk DB remote tetap wajib
  // memakai TLS atau serverPublicKey.
  const isLoopbackHost =
    host === 'localhost' || host === '127.0.0.1' || host === '::1';
  return {
    type: 'mysql',
    host,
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
    extra: isLoopbackHost ? { allowPublicKeyRetrieval: true } : undefined,
  };
}
