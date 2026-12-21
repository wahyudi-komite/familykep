import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomBytes } from 'node:crypto';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import type { UserEntity } from '../users/entities/user.entity.js';
import type { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';
import type { AuthSessionEntity } from './entities/auth-session.entity.js';
import type { AuthSessionsService } from './services/auth-sessions.service.js';
import { PasswordHashService } from './services/password-hash.service.js';

const ACCESS_SECRET = 'a'.repeat(48);
const REFRESH_SECRET = 'b'.repeat(48);

function createConfigService(): ConfigService {
  const values: Record<string, string> = {
    NODE_ENV: 'test',
    JWT_SECRET: ACCESS_SECRET,
    JWT_REFRESH_SECRET: REFRESH_SECRET,
    JWT_EXPIRES_IN: '8h',
    JWT_REFRESH_EXPIRES_IN: '30d',
    JWT_COOKIE_NAME: 'ed_token_data',
    JWT_REFRESH_COOKIE_NAME: 'ed_refresh_token',
    COOKIE_SECURE: 'false',
    COOKIE_SAME_SITE: 'lax',
  };

  return {
    get: (key: string, fallback?: string) => values[key] ?? fallback,
    getOrThrow: (key: string) => {
      const value = values[key];
      if (!value) {
        throw new Error(`Missing ${key}`);
      }
      return value;
    },
  } as unknown as ConfigService;
}

async function createUser(): Promise<UserEntity> {
  const passwordHashService = new PasswordHashService();
  const salt = randomBytes(8).toString('hex');
  const password = await passwordHashService.hashWithSalt('Password123!', salt);

  return {
    id: 1,
    username: 'admin',
    name: 'Admin User',
    password,
    salt,
    role: {
      id: 2,
      name: 'admin',
      description: 'Event admin',
      permissions: [
        { id: 1, name: 'users.read', description: null },
        { id: 2, name: 'profile.read', description: null },
      ],
    },
    isActive: true,
    cpasswd: 1,
    tokenVersion: 0,
    lastLoginAt: null,
    loginCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as UserEntity;
}

function createUsersServiceMock(user: UserEntity) {
  return {
    findByUsernameWithCredentials: vi.fn().mockResolvedValue(user),
    findActiveById: vi.fn().mockResolvedValue(user),
    findByIdWithCredentials: vi.fn().mockResolvedValue(user),
    recordSuccessfulLogin: vi.fn().mockResolvedValue(undefined),
    updatePassword: vi.fn().mockResolvedValue(undefined),
    toAuthenticatedUser: vi.fn(
      (entity: UserEntity): AuthenticatedUser => ({
        id: entity.id,
        username: entity.username,
        name: entity.name,
        role: {
          id: entity.role.id,
          name: entity.role.name,
          description: entity.role.description,
        },
        permissions: entity.role.permissions.map(
          (permission) => permission.name,
        ),
        isActive: entity.isActive,
        cpasswd: entity.cpasswd,
        lastLoginAt: entity.lastLoginAt,
        loginCount: entity.loginCount,
        subjectType: 'USER',
      }),
    ),
  } as unknown as UsersService & {
    findByUsernameWithCredentials: ReturnType<typeof vi.fn>;
    findActiveById: ReturnType<typeof vi.fn>;
    findByIdWithCredentials: ReturnType<typeof vi.fn>;
    recordSuccessfulLogin: ReturnType<typeof vi.fn>;
    updatePassword: ReturnType<typeof vi.fn>;
  };
}

class InMemoryAuthSessions {
  private nextId = 0;
  private readonly sessions = new Map<number, AuthSessionEntity>();

  async create(
    userId: number,
    jti: string,
    expiresAt: Date,
  ): Promise<AuthSessionEntity> {
    const session = {
      id: ++this.nextId,
      userId,
      currentJti: jti,
      expiresAt,
      revokedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as AuthSessionEntity;
    this.sessions.set(session.id, session);
    return session;
  }

  async findById(id: number): Promise<AuthSessionEntity | null> {
    return this.sessions.get(id) ?? null;
  }

  async rotate(
    id: number,
    currentJti: string,
    nextJti: string,
    expiresAt: Date,
  ): Promise<boolean> {
    const session = this.sessions.get(id);
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt.getTime() <= Date.now() ||
      session.currentJti !== currentJti
    ) {
      return false;
    }
    session.currentJti = nextJti;
    session.expiresAt = expiresAt;
    return true;
  }

  async revoke(id: number): Promise<void> {
    const session = this.sessions.get(id);
    if (session && !session.revokedAt) {
      session.revokedAt = new Date();
    }
  }

  async revokeForUser(id: number, userId: number): Promise<void> {
    const session = this.sessions.get(id);
    if (session && session.userId === userId && !session.revokedAt) {
      session.revokedAt = new Date();
    }
  }

  async revokeAllForUser(userId: number): Promise<void> {
    for (const session of this.sessions.values()) {
      if (session.userId === userId && !session.revokedAt) {
        session.revokedAt = new Date();
      }
    }
  }

  async isActive(id: number, userId: number): Promise<boolean> {
    const session = this.sessions.get(id);
    return Boolean(
      session &&
        session.userId === userId &&
        !session.revokedAt &&
        session.expiresAt.getTime() > Date.now(),
    );
  }
}

describe('AuthService', () => {
  let user: UserEntity;
  let usersService: ReturnType<typeof createUsersServiceMock>;
  let sessions: InMemoryAuthSessions;
  let service: AuthService;

  beforeEach(async () => {
    user = await createUser();
    usersService = createUsersServiceMock(user);
    sessions = new InMemoryAuthSessions();
    service = new AuthService(
      usersService,
      new PasswordHashService(),
      new JwtService(),
      createConfigService(),
      sessions as unknown as AuthSessionsService,
    );
  });

  it('logs in with valid credentials and records the login', async () => {
    const result = await service.login({
      username: 'admin',
      password: 'Password123!',
    });

    expect(result.user.username).toBe('admin');
    expect(result.user.permissions).toContain('users.read');
    expect(result.accessToken).toBeTruthy();
    expect(result.refreshToken).toBeTruthy();
    expect(usersService.recordSuccessfulLogin).toHaveBeenCalledWith(1);

    const payload = await service.verifyAccessToken(result.accessToken);
    expect(payload).toMatchObject({ sub: 1, type: 'USER' });
  });

  it('rejects an incorrect password', async () => {
    await expect(
      service.login({ username: 'admin', password: 'not-the-password' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an inactive account', async () => {
    user.isActive = false;

    await expect(
      service.login({ username: 'admin', password: 'Password123!' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rotates tokens on refresh', async () => {
    const login = await service.login({
      username: 'admin',
      password: 'Password123!',
    });

    const refreshed = await service.refresh(login.refreshToken);

    expect(refreshed.user.username).toBe('admin');
    expect(refreshed.accessToken).toBeTruthy();
    expect(refreshed.refreshToken).toBeTruthy();
    expect(refreshed.refreshToken).not.toBe(login.refreshToken);
  });

  it('invalidates the previous refresh token and revokes the session on reuse', async () => {
    const login = await service.login({
      username: 'admin',
      password: 'Password123!',
    });
    const refreshed = await service.refresh(login.refreshToken);

    await expect(service.refresh(login.refreshToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    // Reuse detection revoked the whole session, including the newest token.
    await expect(
      service.refresh(refreshed.refreshToken),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('supports concurrent sessions across multiple browsers', async () => {
    const browserA = await service.login({
      username: 'admin',
      password: 'Password123!',
    });
    const browserB = await service.login({
      username: 'admin',
      password: 'Password123!',
    });

    const payloadA = await service.verifyAccessToken(browserA.accessToken);
    const payloadB = await service.verifyAccessToken(browserB.accessToken);
    expect(payloadA.sid).not.toBe(payloadB.sid);

    // Logout in browser A must only revoke browser A's session.
    await service.revokeSessionFromTokens({
      accessToken: browserA.accessToken,
      refreshToken: browserA.refreshToken,
    });
    expect(await service.isSessionActive(payloadA.sid!, 1)).toBe(false);
    expect(await service.isSessionActive(payloadB.sid!, 1)).toBe(true);

    await expect(service.refresh(browserA.refreshToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    const refreshedB = await service.refresh(browserB.refreshToken);
    expect(refreshedB.refreshToken).not.toBe(browserB.refreshToken);
    expect(refreshedB.accessToken).toBeTruthy();
  });

  it('revokes the session when logout tokens are presented', async () => {
    const login = await service.login({
      username: 'admin',
      password: 'Password123!',
    });
    const payload = await service.verifyAccessToken(login.accessToken);
    expect(payload.sid).toBeTypeOf('number');
    expect(await service.isSessionActive(payload.sid!, 1)).toBe(true);

    await service.revokeSessionFromTokens({
      accessToken: login.accessToken,
      refreshToken: login.refreshToken,
    });

    expect(await service.isSessionActive(payload.sid!, 1)).toBe(false);
    await expect(service.refresh(login.refreshToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('revokes previous sessions when the password changes', async () => {
    const login = await service.login({
      username: 'admin',
      password: 'Password123!',
    });

    await service.changePassword(1, {
      currentPassword: 'Password123!',
      newPassword: 'NewPassword456!',
      confirmPassword: 'NewPassword456!',
    });

    await expect(service.refresh(login.refreshToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects a refresh token issued before tokenVersion incremented', async () => {
    const login = await service.login({
      username: 'admin',
      password: 'Password123!',
    });
    user.tokenVersion += 1;

    await expect(service.refresh(login.refreshToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects a missing or invalid refresh token', async () => {
    await expect(service.refresh(undefined)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(service.refresh('not-a-jwt')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('changes the password when the current password matches', async () => {
    const result = await service.changePassword(1, {
      currentPassword: 'Password123!',
      newPassword: 'NewPassword456!',
      confirmPassword: 'NewPassword456!',
    });

    expect(result.message).toContain('successfully');
    expect(result.accessToken).toBeTruthy();
    expect(result.refreshToken).toBeTruthy();
    expect(usersService.updatePassword).toHaveBeenCalledWith(
      1,
      expect.any(String),
      expect.any(String),
    );
  });

  it('rejects a password confirmation mismatch', async () => {
    await expect(
      service.changePassword(1, {
        currentPassword: 'Password123!',
        newPassword: 'NewPassword456!',
        confirmPassword: 'different',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an incorrect current password', async () => {
    await expect(
      service.changePassword(1, {
        currentPassword: 'wrong-password',
        newPassword: 'NewPassword456!',
        confirmPassword: 'NewPassword456!',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
