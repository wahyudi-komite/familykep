import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator.js';
import type { AuthenticatedRequest } from '../../common/interfaces/authenticated-request.interface.js';
import { UsersService } from '../../users/users.service.js';
import { getAuthRuntimeConfig } from '../auth.config.js';
import { AuthService } from '../auth.service.js';

/**
 * Global guard for cookie-based (and Bearer-compatible) JWT authentication.
 *
 * The access token is read from the `ed_token_data` cookie set at login. A
 * standard `Authorization: Bearer <token>` header is also accepted so the API
 * remains usable by non-browser clients and automated tests.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest & Request>();
    const token = this.extractToken(request);
    if (!token) {
      throw new UnauthorizedException('Authentication token is required');
    }

    const payload = await this.authService.verifyAccessToken(token);
    const user = await this.usersService.findActiveById(payload.sub);
    if (!user || (payload.tokenVersion ?? 0) !== user.tokenVersion) {
      throw new UnauthorizedException('Account is inactive or no longer exists');
    }

    if (
      typeof payload.sid !== 'number' ||
      !(await this.authService.isSessionActive(payload.sid, user.id))
    ) {
      throw new UnauthorizedException('Session has expired or been revoked');
    }

    request.user = this.usersService.toAuthenticatedUser(user);
    return true;
  }

  private extractToken(request: Request): string | null {
    const runtime = getAuthRuntimeConfig(this.configService);
    const cookieToken = request.cookies?.[runtime.cookieAccessToken];
    if (typeof cookieToken === 'string' && cookieToken.length > 0) {
      return cookieToken;
    }

    const authorization = request.headers.authorization;
    if (!authorization) {
      return null;
    }

    const [scheme, token] = authorization.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      return null;
    }

    return token.trim() || null;
  }
}
