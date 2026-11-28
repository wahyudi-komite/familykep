import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminScopesService } from '../src/admin-scopes/admin-scopes.service.js';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../src/auth/guards/roles.guard.js';
import { BatchesController } from '../src/batches/batches.controller.js';
import { BatchesService } from '../src/batches/batches.service.js';
import { PublishStatus, RoleCode } from '../src/common/enums/domain.enums.js';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter.js';
import { PublicContentService } from '../src/public/public-content.service.js';
import { PublicEventsController } from '../src/public/public-events.controller.js';
import { PublicEventsService } from '../src/public/public-events.service.js';
import { ParticipantsService } from '../src/participants/participants.service.js';
import { SubBatchesController } from '../src/sub-batches/sub-batches.controller.js';
import { SubBatchesService } from '../src/sub-batches/sub-batches.service.js';
import { UsersService } from '../src/users/users.service.js';

describe('Stage 2 Domain Foundation (e2e)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;

  beforeEach(async () => {
    const mockUsersService = {
      findActiveAuthUserById: vi.fn(async (id: string) => {
        if (id === 'sa-1') {
          return {
            id: 'sa-1',
            email: 'sa@example.local',
            fullName: 'Super Admin',
            roles: [RoleCode.SUPER_ADMIN],
            subjectType: 'USER',
          };
        }
        if (id === 'ea-1') {
          return {
            id: 'ea-1',
            email: 'ea@example.local',
            fullName: 'Event Admin',
            roles: [RoleCode.EVENT_ADMIN],
            subjectType: 'USER',
          };
        }
        return null;
      }),
    };

    const mockPublicService = {
      getHome: vi.fn().mockResolvedValue({
        activeBatches: [],
        activeSubBatches: [],
        hasActiveEvents: false,
        emptyState: { title: 'Kosong', message: 'Lihat All Batches' },
        defaultTimezone: 'Asia/Jakarta',
      }),
      listPublicBatches: vi.fn().mockResolvedValue([
        {
          id: 'b-1',
          code: 'BATCH-01',
          name: 'Batch 1',
          status: PublishStatus.PUBLISHED,
          isActive: false,
          subBatches: [],
        },
      ]),
      getPublicBatch: vi.fn(),
      getPublicSubBatchesForBatch: vi.fn(),
      getPublicSubBatch: vi.fn(),
    };

    const mockBatchesService = {
      create: vi.fn().mockResolvedValue({ id: 'b-new', code: 'BATCH-02' }),
      findAllPaginated: vi.fn().mockResolvedValue({ items: [], meta: {} }),
      findOne: vi.fn(),
      update: vi.fn(),
      updateStatus: vi.fn(),
      updateActive: vi.fn(),
    };

    const mockSubBatchesService = {
      create: vi.fn(),
      findAllPaginated: vi.fn().mockResolvedValue({ items: [], meta: {} }),
      findOne: vi.fn(),
      update: vi.fn(),
      updateStatus: vi.fn(),
      updateActive: vi.fn(),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        JwtModule.register({
          secret: 'test-jwt-secret-at-least-32-characters-long',
          signOptions: { expiresIn: '1h' },
        }),
      ],
      controllers: [
        PublicEventsController,
        BatchesController,
        SubBatchesController,
      ],
      providers: [
        { provide: UsersService, useValue: mockUsersService },
        { provide: ParticipantsService, useValue: { findActiveAuthParticipantById: vi.fn().mockResolvedValue(null) } },
        { provide: PublicEventsService, useValue: mockPublicService },
        { provide: PublicContentService, useValue: {} },
        { provide: BatchesService, useValue: mockBatchesService },
        { provide: SubBatchesService, useValue: mockSubBatchesService },
        { provide: AdminScopesService, useValue: {} },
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
    jwtService = moduleFixture.get(JwtService);
  });

  it('allows Guest access to GET /api/v1/public/home and GET /api/v1/public/batches (AC-28)', async () => {
    const homeRes = await request(app.getHttpServer())
      .get('/api/v1/public/home')
      .expect(200);
    expect(homeRes.body.defaultTimezone).toBe('Asia/Jakarta');

    const batchesRes = await request(app.getHttpServer())
      .get('/api/v1/public/batches')
      .expect(200);
    expect(batchesRes.body).toHaveLength(1);
  });

  it('rejects Guest on admin batch endpoints with 401 and EVENT_ADMIN on POST /admin/batches with 403', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/batches').expect(401);

    const eaToken = await jwtService.signAsync({
      sub: 'ea-1',
      subjectType: 'USER',
    });
    await request(app.getHttpServer())
      .post('/api/v1/admin/batches')
      .set('Authorization', `Bearer ${eaToken}`)
      .send({ code: 'BATCH-02', name: 'Batch 2' })
      .expect(403);

    const saToken = await jwtService.signAsync({
      sub: 'sa-1',
      subjectType: 'USER',
    });
    await request(app.getHttpServer())
      .post('/api/v1/admin/batches')
      .set('Authorization', `Bearer ${saToken}`)
      .send({ code: 'BATCH-02', name: 'Batch 2' })
      .expect(201);
  });

  afterEach(async () => {
    await app.close();
  });
});
