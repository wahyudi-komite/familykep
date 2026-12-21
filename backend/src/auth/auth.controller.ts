import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { AuthService } from './auth.service.js';
import {
  getAccessTokenCookieOptions,
  getAuthRuntimeConfig,
  getClearCookieOptions,
  getClearRefreshCookieOptions,
  getRefreshTokenCookieOptions,
} from './auth.config.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { LoginDto } from './dto/login.dto.js';

@UseInterceptors(ClassSerializerInterceptor)
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthenticatedUser> {
    const result = await this.authService.login(dto);
    this.writeAuthCookies(response, result.accessToken, result.refreshToken);
    return result.user;
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthenticatedUser> {
    const runtime = getAuthRuntimeConfig(this.configService);
    const refreshToken = request.cookies?.[runtime.cookieRefreshToken];
    if (typeof refreshToken !== 'string' || refreshToken.length === 0) {
      throw new UnauthorizedException('Refresh token missing');
    }

    const result = await this.authService.refresh(refreshToken);
    this.writeAuthCookies(response, result.accessToken, result.refreshToken);
    return result.user;
  }

  @Public()
  @Get('forgot-password-config')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  getForgotPasswordConfig(): { adminWa: string } {
    const raw =
      this.configService.get<string>('FORGOT_PASSWORD_ADMIN_WA') ??
      '6282298227670';
    const normalized = raw.replace(/\D/g, '') || '6282298227670';
    return { adminWa: normalized };
  }

  @Get('me')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  getMe(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ message: string }> {
    const runtime = getAuthRuntimeConfig(this.configService);
    const refreshToken = request.cookies?.[runtime.cookieRefreshToken];
    const accessToken = request.cookies?.[runtime.cookieAccessToken];
    await this.authService.revokeSessionFromTokens({
      refreshToken: typeof refreshToken === 'string' ? refreshToken : undefined,
      accessToken: typeof accessToken === 'string' ? accessToken : undefined,
    });

    response.clearCookie(
      runtime.cookieAccessToken,
      getClearCookieOptions(runtime),
    );
    response.clearCookie(
      runtime.cookieRefreshToken,
      getClearRefreshCookieOptions(runtime),
    );
    return { message: 'Logged out successfully' };
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async changePassword(
    @CurrentUser('id') userId: number,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ message: string }> {
    const result = await this.authService.changePassword(userId, dto);
    this.writeAuthCookies(response, result.accessToken, result.refreshToken);
    return { message: result.message };
  }

  private writeAuthCookies(
    response: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    const runtime = getAuthRuntimeConfig(this.configService);
    response.cookie(
      runtime.cookieAccessToken,
      accessToken,
      getAccessTokenCookieOptions(runtime),
    );
    response.cookie(
      runtime.cookieRefreshToken,
      refreshToken,
      getRefreshTokenCookieOptions(runtime),
    );
  }
}
