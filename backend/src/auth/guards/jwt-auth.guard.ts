import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { AuthenticatedRequest } from '../../common/decorators/current-user.decorator.js';
import {
  IS_OPTIONAL_AUTH_KEY,
  IS_PUBLIC_KEY,
} from '../../common/decorators/public.decorator.js';
import type { AuthSubjectType } from '../../common/interfaces/authenticated-user.interface.js';
import { ParticipantsService } from '../../participants/participants.service.js';
import { UsersService } from '../../users/users.service.js';

export interface JwtTokenPayload {
  sub: string;
  subjectType?: AuthSubjectType;
}

/**
 * Global authentication guard supporting both Admin users (USER) and
 * identified participants (PARTICIPANT).
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly participantsService: ParticipantsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const isOptional = this.reflector.getAllAndOverride<boolean>(
      IS_OPTIONAL_AUTH_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request.headers.authorization);

    if (!token) {
      if (isOptional) {
        request.user = null;
        return true;
      }
      throw new UnauthorizedException('Authentication token is required');
    }

    let payload: JwtTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtTokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired authentication token');
    }

    if (!payload?.sub) {
      throw new UnauthorizedException('Invalid authentication token payload');
    }

    const subjectType = payload.subjectType ?? 'USER';

    if (subjectType === 'PARTICIPANT') {
      const activeParticipant =
        await this.participantsService.findActiveAuthParticipantById(payload.sub);
      if (!activeParticipant) {
        throw new UnauthorizedException(
          'Participant account is inactive or no longer exists',
        );
      }
      request.user = activeParticipant;
      return true;
    }

    if (subjectType !== 'USER') {
      throw new UnauthorizedException('Unsupported authentication subject');
    }

    const activeUser = await this.usersService.findActiveAuthUserById(payload.sub);
    if (!activeUser) {
      throw new UnauthorizedException('Account is inactive or no longer exists');
    }

    request.user = activeUser;
    return true;
  }

  private extractBearerToken(authorizationHeader?: string): string | null {
    if (!authorizationHeader) {
      return null;
    }
    const [scheme, token] = authorizationHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return null;
    }
    return token.trim();
  }
}
