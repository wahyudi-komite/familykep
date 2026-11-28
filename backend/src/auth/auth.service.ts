import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { UsersService } from '../users/users.service.js';
import type { AdminLoginDto } from './dto/admin-login.dto.js';
import { PasswordHashService } from './services/password-hash.service.js';

export interface AuthLoginResponse {
  accessToken: string;
  expiresIn: string;
  user: AuthenticatedUser;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordHashService: PasswordHashService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async loginAdmin(dto: AdminLoginDto): Promise<AuthLoginResponse> {
    const found = await this.usersService.findAuthByEmail(dto.email);
    const passwordMatches = await this.passwordHashService.verify(
      dto.password,
      found?.passwordHash,
    );

    if (!found || !passwordMatches || !found.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isAdmin =
      found.user.roles.includes(RoleCode.SUPER_ADMIN) ||
      found.user.roles.includes(RoleCode.EVENT_ADMIN);

    if (!isAdmin) {
      throw new ForbiddenException('Admin access is required');
    }

    await this.usersService.updateLastLogin(found.user.id);

    const expiresIn = this.configService.get<string>('JWT_EXPIRES_IN') ?? '8h';
    const accessToken = await this.jwtService.signAsync({
      sub: found.user.id,
      subjectType: 'USER',
    });

    return {
      accessToken,
      expiresIn,
      user: found.user,
    };
  }
}
