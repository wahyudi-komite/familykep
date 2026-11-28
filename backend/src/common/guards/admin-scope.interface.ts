import { RoleCode } from '../enums/domain.enums.js';

export const ADMIN_SCOPE_RESOLVER = Symbol('ADMIN_SCOPE_RESOLVER');

export interface AdminScopeTarget {
  batchId?: string | null;
  subBatchId?: string | null;
}

/**
 * Contract used by Stage 2+ scope guards to verify whether an Event Admin
 * is permitted to manage a given batch or sub-batch.
 */
export interface AdminScopeResolver {
  canManageTarget(
    userId: string,
    roles: RoleCode[],
    target: AdminScopeTarget,
  ): Promise<boolean>;
}
