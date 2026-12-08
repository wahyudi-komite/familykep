import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'auth:permissions';
export const ROLES_KEY = 'auth:roles';

/**
 * Requires every listed permission. The `superadmin` role bypasses permission
 * checks, but never authentication.
 */
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

/**
 * Requires at least one of the listed role names.
 */
export const RequireRoles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
