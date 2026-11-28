import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, it, vi } from 'vitest';
import { AppController } from '../src/app.controller.js';
import { AppService } from '../src/app.service.js';
import { AuthController } from '../src/auth/auth.controller.js';
import { AuthService } from '../src/auth/auth.service.js';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../src/auth/guards/roles.guard.js';
import { PasswordHashService } from '../src/auth/services/password-hash.service.js';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter.js';
import { ParticipantsService } from '../src/participants/participants.service.js';
import { UsersController } from '../src/users/users.controller.js';
import { UsersService } from '../src/users/users.service.js';

describe('Stage 1 API Foundation (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const mockUsersService = {
      findAuthByEmail: vi.fn().mockResolvedValue(null),
      findActiveAuthUserById: vi.fn().mockResolvedValue(null),
      findAllPaginated: vi.fn().mockResolvedValue({
        items: [],
        meta: { page: 1, limit: 20, totalItems: 0, totalPages: 1 },
      }),
      updateLastLogin: vi.fn().mockResolvedValue(undefined),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        JwtModule.register({
          secret: 'test-jwt-secret-at-least-32-characters-long',
          signOptions: { expiresIn: '1h' },
        }),
      ],
      controllers: [AppController, AuthController, UsersController],
      providers: [
        AppService,
        AuthService,
        PasswordHashService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: ParticipantsService, useValue: { findAuthByCode: vi.fn().mockResolvedValue(null), findActiveAuthParticipantById: vi.fn().mockResolvedValue(null) } },
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  it('GET /api/v1/health is public and returns ok', () => {
    return request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect((res) => {
        if (res.body.status !== 'ok' || res.body.timezone !== 'Asia/Jakarta') {
          throw new Error('Unexpected health response');
        }
      });
  });

  it('GET /api/v1/admin/users rejects unauthenticated requests with 401', () => {
    return request(app.getHttpServer())
      .get('/api/v1/admin/users')
      .expect(401);
  });

  it('POST /api/v1/auth/admin/login validates DTO payload and rejects invalid credentials', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/admin/login')
      .send({ email: 'not-an-email', password: '' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/auth/admin/login')
      .send({ email: 'unknown@example.local', password: 'WrongPassword!123' })
      .expect(401);
  });

  afterEach(async () => {
    await app.close();
  });
});
