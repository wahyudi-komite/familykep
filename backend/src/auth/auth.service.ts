import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomBytes, randomUUID } from 'node:crypto';
import type { StringValue } from 'ms';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { UsersService } from '../users/users.service.js';
import { getAuthRuntimeConfig, parseDurationToMs } from './auth.config.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import { AuthSessionsService } from './services/auth-sessions.service.js';
import { PasswordHashService } from './services/password-hash.service.js';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResult extends AuthTokens {
  user: AuthenticatedUser;
}

interface JwtPayload {
  sub: number;
  type: 'USER';
  username?: string;
  tokenVersion?: number;
  sid?: number;
  jti?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordHashService: PasswordHashService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly authSessions: AuthSessionsService,
  ) {}

  async login(dto: LoginDto): Promise<LoginResult> {
    const user = await this.usersService.findByUsernameWithCredentials(
      dto.username.trim(),
    );

    const passwordMatches = await this.passwordHashService.verify(
      dto.password,
      user?.salt,
      user?.password,
    );

    if (!user || !passwordMatches || !user.isActive) {
      throw new UnauthorizedException('Username or password is incorrect');
    }

    await this.usersService.recordSuccessfulLogin(user.id);
    user.lastLoginAt = new Date();
    user.loginCount += 1;

    return {
      user: this.usersService.toAuthenticatedUser(user),
      ...(await this.startSession(
        user.id,
        user.username,
        user.tokenVersion,
      )),
    };
  }

  async refresh(refreshToken: string | undefined): Promise<LoginResult> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token missing');
    }

    const payload = await this.verifyRefreshToken(refreshToken);
    if (payload.sid === undefined || !payload.jti) {
      throw new UnauthorizedException('Refresh token is not bound to a session');
    }

    const user = await this.usersService.findActiveById(payload.sub);
    if (!user || (payload.tokenVersion ?? 0) !== user.tokenVersion) {
      throw new UnauthorizedException('User no longer exists or is inactive');
    }

    const session = await this.authSessions.findById(payload.sid);
    if (!session || session.userId !== user.id) {
      throw new UnauthorizedException('Session is invalid or no longer exists');
    }
    if (session.revokedAt) {
      throw new UnauthorizedException('Session has been revoked');
    }
    if (session.expiresAt.getTime() <= Date.now()) {
      await this.authSessions.revoke(session.id);
      throw new UnauthorizedException('Session has expired');
    }
    if (session.currentJti !== payload.jti) {
      // A previously rotated refresh token is being replayed. Revoke the whole
      // session so neither the attacker nor the legitimate client can use it.
      await this.authSessions.revoke(session.id);
      throw new UnauthorizedException(
        'Refresh token reuse detected; session has been revoked',
      );
    }

    const runtime = getAuthRuntimeConfig(this.configService);
    const nextJti = randomUUID();
    const nextExpiresAt = this.computeRefreshExpiry(runtime.refreshExpiresIn);
    const rotated = await this.authSessions.rotate(
      session.id,
      payload.jti,
      nextJti,
      nextExpiresAt,
    );
    if (!rotated) {
      throw new UnauthorizedException('Session is no longer active');
    }

    const tokens = await this.issueTokens(
      user.id,
      user.username,
      user.tokenVersion,
      session.id,
      nextJti,
    );

    return {
      user: this.usersService.toAuthenticatedUser(user),
      ...tokens,
    };
  }

  async changePassword(
    userId: number,
    dto: ChangePasswordDto,
  ): Promise<{ message: string } & AuthTokens> {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Password confirmation does not match');
    }

    const user = await this.usersService.findByIdWithCredentials(userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User no longer exists or is inactive');
    }

    const currentPasswordMatches = await this.passwordHashService.verify(
      dto.currentPassword,
      user.salt,
      user.password,
    );
    if (!currentPasswordMatches) {
      throw new BadRequestException('Current password is incorrect');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must be different from the current password',
      );
    }

    const salt = randomBytes(8).toString('hex');
    const passwordHash = await this.passwordHashService.hashWithSalt(
      dto.newPassword,
      salt,
    );

    await this.usersService.updatePassword(user.id, passwordHash, salt);
    await this.authSessions.revokeAllForUser(user.id);

    const tokens = await this.startSession(
      user.id,
      user.username,
      user.tokenVersion + 1,
    );

    return { message: 'Password changed successfully', ...tokens };
  }

  async verifyAccessToken(token: string): Promise<JwtPayload> {
    const runtime = getAuthRuntimeConfig(this.configService);
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: runtime.accessSecret,
      });
      if (
        payload.type !== 'USER' ||
        !payload.sub ||
        typeof payload.sid !== 'number'
      ) {
        throw new UnauthorizedException('Invalid access token payload');
      }
      return payload;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }

  async verifyRefreshToken(token: string): Promise<JwtPayload> {
    const runtime = getAuthRuntimeConfig(this.configService);
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: runtime.refreshSecret,
      });
      if (
        payload.type !== 'USER' ||
        !payload.sub ||
        typeof payload.sid !== 'number' ||
        !payload.jti
      ) {
        throw new UnauthorizedException('Invalid refresh token payload');
      }
      return payload;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  isSessionActive(sessionId: number, userId: number): Promise<boolean> {
    return this.authSessions.isActive(sessionId, userId);
  }

  /**
   * Revokes the session referenced by the presented cookies. Accepts expired
   * tokens so a logout still invalidates the server-side session.
   */
  async revokeSessionFromTokens(tokens: {
    accessToken?: string;
    refreshToken?: string;
  }): Promise<void> {
    const runtime = getAuthRuntimeConfig(this.configService);
    const candidates: Array<{ token: string; secret: string }> = [];
    if (tokens.refreshToken) {
      candidates.push({ token: tokens.refreshToken, secret: runtime.refreshSecret });
    }
    if (tokens.accessToken) {
      candidates.push({ token: tokens.accessToken, secret: runtime.accessSecret });
    }

    for (const candidate of candidates) {
      try {
        const payload = await this.jwtService.verifyAsync<JwtPayload>(
          candidate.token,
          { secret: candidate.secret, ignoreExpiration: true },
        );
        if (typeof payload.sid === 'number' && payload.sub) {
          await this.authSessions.revokeForUser(payload.sid, payload.sub);
          return;
        }
      } catch {
        // Invalid or foreign token: try the next cookie.
      }
    }
  }

  private computeRefreshExpiry(refreshExpiresIn: string): Date {
    const durationMs = parseDurationToMs(refreshExpiresIn);
    return new Date(Date.now() + durationMs);
  }

  private async startSession(
    userId: number,
    username: string,
    tokenVersion: number,
  ): Promise<AuthTokens> {
    const runtime = getAuthRuntimeConfig(this.configService);
    const jti = randomUUID();
    const expiresAt = this.computeRefreshExpiry(runtime.refreshExpiresIn);
    const session = await this.authSessions.create(userId, jti, expiresAt);
    return this.issueTokens(
      userId,
      username,
      tokenVersion,
      session.id,
      jti,
    );
  }

  private async issueTokens(
    userId: number,
    username: string,
    tokenVersion: number,
    sessionId: number,
    refreshJti: string,
  ): Promise<AuthTokens> {
    const runtime = getAuthRuntimeConfig(this.configService);
    const accessPayload: JwtPayload = {
      sub: userId,
      type: 'USER',
      username,
      tokenVersion,
      sid: sessionId,
    };
    const refreshPayload: JwtPayload = {
      ...accessPayload,
      jti: refreshJti,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: runtime.accessSecret,
        expiresIn: runtime.accessExpiresIn as StringValue,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: runtime.refreshSecret,
        expiresIn: runtime.refreshExpiresIn as StringValue,
      }),
    ]);

    return { accessToken, refreshToken };
  }
}
