import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi } from 'vitest';
import { RoleCode } from '../common/enums/domain.enums.js';
import type { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';
import type { PasswordHashService } from './services/password-hash.service.js';

describe('AuthService', () => {
  function createSut(overrides?: {
    findAuthByEmail?: ReturnType<typeof vi.fn>;
    verify?: ReturnType<typeof vi.fn>;
    signAsync?: ReturnType<typeof vi.fn>;
    updateLastLogin?: ReturnType<typeof vi.fn>;
  }) {
    const usersService = {
      findAuthByEmail: overrides?.findAuthByEmail ?? vi.fn(),
      updateLastLogin: overrides?.updateLastLogin ?? vi.fn().mockResolvedValue(undefined),
    } as unknown as UsersService;

    const passwordHashService = {
      verify: overrides?.verify ?? vi.fn(),
    } as unknown as PasswordHashService;

    const jwtService = {
      signAsync: overrides?.signAsync ?? vi.fn().mockResolvedValue('signed.jwt.token'),
    } as unknown as JwtService;

    const configService = {
      get: vi.fn().mockReturnValue('8h'),
    } as unknown as ConfigService;

    return {
      service: new AuthService(
        usersService,
        passwordHashService,
        jwtService,
        configService,
      ),
      usersService,
      passwordHashService,
      jwtService,
    };
  }

  it('issues JWT for active SUPER_ADMIN or EVENT_ADMIN', async () => {
    const updateLastLogin = vi.fn().mockResolvedValue(undefined);
    const signAsync = vi.fn().mockResolvedValue('jwt-token-123');
    const { service } = createSut({
      findAuthByEmail: vi.fn().mockResolvedValue({
        user: {
          id: 'u-1',
          email: 'admin@example.local',
          fullName: 'Admin Satu',
          roles: [RoleCode.EVENT_ADMIN],
          subjectType: 'USER',
        },
        passwordHash: 'hashed',
        isActive: true,
      }),
      verify: vi.fn().mockResolvedValue(true),
      signAsync,
      updateLastLogin,
    });

    const res = await service.loginAdmin({
      email: 'admin@example.local',
      password: 'Password!123',
    });

    expect(res.accessToken).toBe('jwt-token-123');
    expect(res.expiresIn).toBe('8h');
    expect(res.user.roles).toEqual([RoleCode.EVENT_ADMIN]);
    expect(signAsync).toHaveBeenCalledWith({ sub: 'u-1', subjectType: 'USER' });
    expect(updateLastLogin).toHaveBeenCalledWith('u-1');
  });

  it('rejects wrong password or inactive account with UnauthorizedException', async () => {
    const { service } = createSut({
      findAuthByEmail: vi.fn().mockResolvedValue({
        user: {
          id: 'u-1',
          email: 'admin@example.local',
          fullName: 'Admin',
          roles: [RoleCode.SUPER_ADMIN],
          subjectType: 'USER',
        },
        passwordHash: 'hashed',
        isActive: false,
      }),
      verify: vi.fn().mockResolvedValue(true),
    });

    await expect(
      service.loginAdmin({ email: 'admin@example.local', password: 'Password!123' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('blocks PARTICIPANT user from admin login with ForbiddenException', async () => {
    const { service } = createSut({
      findAuthByEmail: vi.fn().mockResolvedValue({
        user: {
          id: 'u-2',
          email: 'participant@example.local',
          fullName: 'Peserta',
          roles: [RoleCode.PARTICIPANT],
          subjectType: 'USER',
        },
        passwordHash: 'hashed',
        isActive: true,
      }),
      verify: vi.fn().mockResolvedValue(true),
    });

    await expect(
      service.loginAdmin({ email: 'participant@example.local', password: 'Password!123' }),
    ).rejects.toThrow(ForbiddenException);
  });
});
