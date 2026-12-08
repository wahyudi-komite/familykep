import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface.js';
import { PermissionsGuard } from './permissions.guard.js';

function createContext(user?: AuthenticatedUser): ExecutionContext {
  const request = { user };
  return {
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

function createReflector(metadata: Record<string, unknown>): Reflector {
  return {
    getAllAndOverride: (key: string) => metadata[key],
  } as unknown as Reflector;
}

describe('PermissionsGuard', () => {
  const baseUser: AuthenticatedUser = {
    id: 1,
    username: 'staff',
    name: 'Staff',
    role: { id: 2, name: 'admin', description: null },
    permissions: ['users.read'],
    isActive: true,
    cpasswd: 1,
    lastLoginAt: null,
    loginCount: 0,
    subjectType: 'USER',
  };

  it('allows public routes without a user', () => {
    const guard = new PermissionsGuard(
      createReflector({ 'auth:isPublic': true }),
    );

    expect(guard.canActivate(createContext())).toBe(true);
  });

  it('allows routes without permission or role metadata', () => {
    const guard = new PermissionsGuard(createReflector({}));

    expect(guard.canActivate(createContext())).toBe(true);
  });

  it('requires an authenticated user', () => {
    const guard = new PermissionsGuard(
      createReflector({ 'auth:permissions': ['users.read'] }),
    );

    expect(() => guard.canActivate(createContext())).toThrow(
      UnauthorizedException,
    );
  });

  it('allows superadmin through permission checks', () => {
    const guard = new PermissionsGuard(
      createReflector({ 'auth:permissions': ['roles.write'] }),
    );
    const superAdmin: AuthenticatedUser = {
      ...baseUser,
      role: { ...baseUser.role, name: 'superadmin' },
    };

    expect(guard.canActivate(createContext(superAdmin))).toBe(true);
  });

  it('allows a user that has every required permission', () => {
    const guard = new PermissionsGuard(
      createReflector({ 'auth:permissions': ['users.read'] }),
    );

    expect(guard.canActivate(createContext(baseUser))).toBe(true);
  });

  it('rejects a user missing a required permission', () => {
    const guard = new PermissionsGuard(
      createReflector({ 'auth:permissions': ['roles.write'] }),
    );

    expect(() => guard.canActivate(createContext(baseUser))).toThrow(
      ForbiddenException,
    );
  });

  it('rejects a user that does not hold a required role', () => {
    const guard = new PermissionsGuard(
      createReflector({ 'auth:roles': ['superadmin'] }),
    );

    expect(() => guard.canActivate(createContext(baseUser))).toThrow(
      ForbiddenException,
    );
  });
});
