import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AssignmentsController } from '../src/assignments/assignments.controller.js';
import { AssignmentsService } from '../src/assignments/assignments.service.js';
import { AuthController } from '../src/auth/auth.controller.js';
import { AuthService } from '../src/auth/auth.service.js';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../src/auth/guards/roles.guard.js';
import { PasswordHashService } from '../src/auth/services/password-hash.service.js';
import { PublishStatus, RoleCode } from '../src/common/enums/domain.enums.js';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter.js';
import { MeController } from '../src/me/me.controller.js';
import { ParticipantsController } from '../src/participants/participants.controller.js';
import { ParticipantsService } from '../src/participants/participants.service.js';
import { PublicContentService } from '../src/public/public-content.service.js';
import { PublicEventsController } from '../src/public/public-events.controller.js';
import { PublicEventsService } from '../src/public/public-events.service.js';
import { UsersService } from '../src/users/users.service.js';

describe('Stage 3 Participants & Assignments (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const hashService = new PasswordHashService();
    const pinHash = await hashService.hash('246810');

    const participantA = {
      id: 'p-1a',
      email: null,
      fullName: 'Peserta 1A',
      roles: [RoleCode.PARTICIPANT],
      subjectType: 'PARTICIPANT' as const,
      participantId: 'p-1a',
      participantCode: 'NPK1001',
    };

    const assignment1A = {
      assignmentId: 'assign-1',
      assignedAt: new Date('2026-11-28T06:00:00Z'),
      batch: {
        id: 'batch-1',
        code: 'BATCH-01',
        name: 'Batch 1',
        status: PublishStatus.PUBLISHED,
      },
      subBatch: {
        id: 'sb-1a',
        code: '1A',
        name: 'Batch 1A',
        description: null,
        eventConcept: 'Konsep 1',
        eventDate: '2026-12-05',
        startTime: '08:00:00',
        endTime: '12:00:00',
        venue: 'Engine Plant',
        status: PublishStatus.PUBLISHED,
        isActive: true,
      },
    };

    const mockParticipantsService = {
      findAuthByCode: vi.fn(async (code: string) =>
        code.toUpperCase() === 'NPK1001'
          ? { user: participantA, pinHash, isActive: true }
          : null,
      ),
      findActiveAuthParticipantById: vi.fn(async (id: string) =>
        id === 'p-1a' ? participantA : null,
      ),
      updateLastLogin: vi.fn().mockResolvedValue(undefined),
      findOwnProfile: vi.fn().mockResolvedValue({
        id: 'p-1a',
        participantCode: 'NPK1001',
        fullName: 'Peserta 1A',
        email: null,
        department: 'Engineering',
        status: 'ACTIVE',
        lastLoginAt: null,
      }),
      findAllPaginated: vi.fn(),
    };

    const mockAssignmentsService = {
      findCurrentAssignmentForParticipant: vi
        .fn()
        .mockResolvedValue(assignment1A),
    };

    const mockPublicService = {
      getHome: vi.fn(async (user) => ({
        mySubBatch: user?.participantId === 'p-1a' ? assignment1A : null,
        activeBatches: [],
        activeSubBatches: [
          { id: 'sb-1a', code: '1A', name: 'Batch 1A' },
          { id: 'sb-1b', code: '1B', name: 'Batch 1B' },
        ],
        hasActiveEvents: true,
        emptyState: { title: 'Kosong', message: 'Kosong' },
        defaultTimezone: 'Asia/Jakarta',
      })),
      listPublicBatches: vi.fn().mockResolvedValue([]),
      getPublicBatch: vi.fn(),
      getPublicSubBatchesForBatch: vi.fn(),
      getPublicSubBatch: vi.fn().mockResolvedValue({
        id: 'sb-1b',
        code: '1B',
        name: 'Batch 1B',
        status: PublishStatus.PUBLISHED,
      }),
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
        AuthController,
        MeController,
        ParticipantsController,
        AssignmentsController,
        PublicEventsController,
      ],
      providers: [
        AuthService,
        PasswordHashService,
        {
          provide: UsersService,
          useValue: {
            findAuthByEmail: vi.fn().mockResolvedValue(null),
            findActiveAuthUserById: vi.fn().mockResolvedValue(null),
            updateLastLogin: vi.fn(),
          },
        },
        { provide: ParticipantsService, useValue: mockParticipantsService },
        { provide: AssignmentsService, useValue: mockAssignmentsService },
        { provide: PublicEventsService, useValue: mockPublicService },
        { provide: PublicContentService, useValue: {} },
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

  it('rejects Guest on /api/v1/me* and /api/v1/admin/participants with 401', async () => {
    await request(app.getHttpServer()).get('/api/v1/me').expect(401);
    await request(app.getHttpServer()).get('/api/v1/me/assignment').expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/admin/participants')
      .expect(401);
  });

  it('authenticates Participant via Code+PIN, shows My Sub-batch, allows browsing 1B, and blocks admin APIs (AC-08, AC-09, AC-25)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/participant/login')
      .send({ participantCode: 'NPK1001', pin: '000000' })
      .expect(401);

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/participant/login')
      .send({ participantCode: 'NPK1001', pin: '246810' })
      .expect(200);

    const token = loginRes.body.accessToken as string;
    expect(token).toBeTruthy();

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(meRes.body.participantCode).toBe('NPK1001');

    const assignRes = await request(app.getHttpServer())
      .get('/api/v1/me/assignment')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(assignRes.body.assignment.subBatch.code).toBe('1A');

    const homeRes = await request(app.getHttpServer())
      .get('/api/v1/public/home')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(homeRes.body.mySubBatch.subBatch.code).toBe('1A');
    expect(homeRes.body.activeSubBatches).toHaveLength(2);

    // Participant A can still browse sub-batch 1B
    await request(app.getHttpServer())
      .get('/api/v1/public/sub-batches/11111111-1111-4111-8111-11111111111b')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    // Participant A cannot access admin participant lists
    await request(app.getHttpServer())
      .get('/api/v1/admin/participants')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  afterEach(async () => {
    await app.close();
  });
});
