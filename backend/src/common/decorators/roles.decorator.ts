import { SetMetadata } from '@nestjs/common';
import { RoleCode } from '../enums/domain.enums.js';

export const ROLES_KEY = 'roles';

/** Restricts route access to users possessing at least one of the listed roles. */
export const Roles = (...roles: RoleCode[]) => SetMetadata(ROLES_KEY, roles);
