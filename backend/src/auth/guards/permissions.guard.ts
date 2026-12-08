import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  PERMISSIONS_KEY,
  ROLES_KEY,
} from '../../common/decorators/permissions.decorator.js';
import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator.js';
import type { AuthenticatedRequest } from '../../common/interfaces/authenticated-request.interface.js';

const SUPER_ADMIN_ROLE = 'superadmin';

/**
 * Enforces `@RequirePermissions()` and `@RequireRoles()` metadata.
 *
 * Unlike the Employee Day implementation, this guard never grants a bypass
 * based on a loose list of role names. Only the explicit `superadmin` role
 * bypasses permission checks. Runs after JwtAuthGuard.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const requiredPermissions =
      this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];
    const requiredRoles =
      this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    if (requiredPermissions.length === 0 && requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) {
      throw new UnauthorizedException('Authentication token is required');
    }

    if (user.role.name.toLowerCase() === SUPER_ADMIN_ROLE) {
      return true;
    }

    if (
      requiredRoles.length > 0 &&
      !requiredRoles.some(
        (role) => role.toLowerCase() === user.role.name.toLowerCase(),
      )
    ) {
      throw new ForbiddenException(
        `This action requires one of these roles: ${requiredRoles.join(', ')}`,
      );
    }

    const missingPermissions = requiredPermissions.filter(
      (permission) => !user.permissions.includes(permission),
    );
    if (missingPermissions.length > 0) {
      throw new ForbiddenException(
        `Missing permission(s): ${missingPermissions.join(', ')}`,
      );
    }

    return true;
  }
}
