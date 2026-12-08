import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomBytes } from 'node:crypto';
import type { StringValue } from 'ms';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { UsersService } from '../users/users.service.js';
import { getAuthRuntimeConfig } from './auth.config.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { LoginDto } from './dto/login.dto.js';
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
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordHashService: PasswordHashService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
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
      ...(await this.issueTokens(user.id, user.username, user.tokenVersion)),
    };
  }

  async refresh(refreshToken: string | undefined): Promise<LoginResult> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token missing');
    }

    const payload = await this.verifyRefreshToken(refreshToken);
    const user = await this.usersService.findActiveById(payload.sub);
    if (!user || (payload.tokenVersion ?? 0) !== user.tokenVersion) {
      throw new UnauthorizedException('User no longer exists or is inactive');
    }

    return {
      user: this.usersService.toAuthenticatedUser(user),
      ...(await this.issueTokens(user.id, user.username, user.tokenVersion)),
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

    const tokens = await this.issueTokens(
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
      if (payload.type !== 'USER' || !payload.sub) {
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
      if (payload.type !== 'USER' || !payload.sub) {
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

  private async issueTokens(
    userId: number,
    username: string,
    tokenVersion: number,
  ): Promise<AuthTokens> {
    const runtime = getAuthRuntimeConfig(this.configService);
    const payload: JwtPayload = {
      sub: userId,
      type: 'USER',
      username,
      tokenVersion,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: runtime.accessSecret,
        expiresIn: runtime.accessExpiresIn as StringValue,
      }),
      this.jwtService.signAsync(payload, {
        secret: runtime.refreshSecret,
        expiresIn: runtime.refreshExpiresIn as StringValue,
      }),
    ]);

    return { accessToken, refreshToken };
  }
}
