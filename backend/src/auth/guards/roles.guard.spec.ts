import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { RoleCode } from '../../common/enums/domain.enums.js';
import { RolesGuard } from './roles.guard.js';

function createContext(roles?: RoleCode[]): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({
        user: roles ? { id: 'u-1', roles } : undefined,
      }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('allows route when no roles metadata is defined', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(createContext())).toBe(true);
  });

  it('allows user possessing at least one required role', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue([RoleCode.SUPER_ADMIN]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(createContext([RoleCode.SUPER_ADMIN]))).toBe(true);
  });

  it('throws ForbiddenException when user lacks required role', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue([RoleCode.SUPER_ADMIN]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(() =>
      guard.canActivate(createContext([RoleCode.EVENT_ADMIN])),
    ).toThrow(ForbiddenException);
  });
});
