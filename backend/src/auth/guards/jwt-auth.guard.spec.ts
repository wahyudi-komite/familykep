import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import type { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi } from 'vitest';
import { RoleCode } from '../../common/enums/domain.enums.js';
import type { ParticipantsService } from '../../participants/participants.service.js';
import type { UsersService } from '../../users/users.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

function mockExecutionContext(authHeader?: string): {
  context: ExecutionContext;
  request: { headers: { authorization?: string }; user?: unknown };
} {
  const request: { headers: { authorization?: string }; user?: unknown } = {
    headers: authHeader ? { authorization: authHeader } : {},
  };
  const context = {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
  return { context, request };
}

describe('JwtAuthGuard', () => {
  it('allows @Public() endpoints without token', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValueOnce(true),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(
      reflector,
      {} as JwtService,
      {} as UsersService,
      {} as ParticipantsService,
    );
    const { context } = mockExecutionContext();
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('allows @OptionalAuth() guest without token and sets user = null', async () => {
    const reflector = {
      getAllAndOverride: vi
        .fn()
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(true),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(
      reflector,
      {} as JwtService,
      {} as UsersService,
      {} as ParticipantsService,
    );
    const { context, request } = mockExecutionContext();
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toBeNull();
  });

  it('rejects protected route without token', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(
      reflector,
      {} as JwtService,
      {} as UsersService,
      {} as ParticipantsService,
    );
    const { context } = mockExecutionContext();
    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('loads fresh active admin user from UsersService on valid USER token', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const jwtService = {
      verifyAsync: vi.fn().mockResolvedValue({ sub: 'u-1', subjectType: 'USER' }),
    } as unknown as JwtService;
    const usersService = {
      findActiveAuthUserById: vi.fn().mockResolvedValue({
        id: 'u-1',
        email: 'super@example.local',
        fullName: 'Super Admin',
        roles: [RoleCode.SUPER_ADMIN],
        subjectType: 'USER',
      }),
    } as unknown as UsersService;

    const guard = new JwtAuthGuard(
      reflector,
      jwtService,
      usersService,
      {} as ParticipantsService,
    );
    const { context, request } = mockExecutionContext('Bearer valid-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toMatchObject({ id: 'u-1', roles: [RoleCode.SUPER_ADMIN] });
  });

  it('loads fresh active participant from ParticipantsService on PARTICIPANT token', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const jwtService = {
      verifyAsync: vi
        .fn()
        .mockResolvedValue({ sub: 'p-1', subjectType: 'PARTICIPANT' }),
    } as unknown as JwtService;
    const participantsService = {
      findActiveAuthParticipantById: vi.fn().mockResolvedValue({
        id: 'p-1',
        email: null,
        fullName: 'Peserta A',
        roles: [RoleCode.PARTICIPANT],
        subjectType: 'PARTICIPANT',
        participantId: 'p-1',
        participantCode: 'NPK001',
      }),
    } as unknown as ParticipantsService;

    const guard = new JwtAuthGuard(
      reflector,
      jwtService,
      {} as UsersService,
      participantsService,
    );
    const { context, request } = mockExecutionContext('Bearer part-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toMatchObject({
      id: 'p-1',
      participantCode: 'NPK001',
      roles: [RoleCode.PARTICIPANT],
    });
  });
});
