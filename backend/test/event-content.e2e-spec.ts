import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AgendaController } from '../src/agenda/agenda.controller.js';
import { AgendaService } from '../src/agenda/agenda.service.js';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../src/auth/guards/roles.guard.js';
import { ContentScope, RoleCode } from '../src/common/enums/domain.enums.js';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter.js';
import { EmergencyContactsController } from '../src/event-content/event-content.controllers.js';
import { EventContentService } from '../src/event-content/event-content.service.js';
import { FactoryRoutesController } from '../src/factory-routes/factory-routes.controller.js';
import { FactoryRoutesService } from '../src/factory-routes/factory-routes.service.js';
import { ParticipantsService } from '../src/participants/participants.service.js';
import { PublicContentService } from '../src/public/public-content.service.js';
import { PublicEventsController } from '../src/public/public-events.controller.js';
import { PublicEventsService } from '../src/public/public-events.service.js';
import { UsersService } from '../src/users/users.service.js';

describe('Stage 4 Event Content & Public Scoped APIs (e2e)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;

  beforeEach(async () => {
    const mockPublicContentService = {
      getSubBatchAgenda: vi.fn().mockResolvedValue({
        subBatchId: '11111111-1111-4111-8111-11111111111a',
        batchId: 'batch-1',
        resolvedFrom: ContentScope.SUB_BATCH,
        isInherited: false,
        isOverridden: true,
        items: [{ id: 'ag-1', title: 'Sesi 1A' }],
      }),
      getSubBatchFactoryRoute: vi.fn().mockResolvedValue({
        subBatchId: '11111111-1111-4111-8111-11111111111a',
        batchId: 'batch-1',
        resolvedFrom: ContentScope.SUB_BATCH,
        route: null,
        mapUrl: null,
        mapPlaceholder: '[Peta rute pabrik resmi akan disediakan oleh panitia]',
      }),
      getSubBatchEmergencyContacts: vi.fn().mockResolvedValue({
        items: [],
        officialNotice: 'Instruksi resmi petugas di lokasi selalu menjadi acuan utama.',
        placeholderNotice: '[Kontak darurat resmi menunggu konfirmasi panitia]',
      }),
      listGlobalAnnouncements: vi.fn().mockResolvedValue([]),
    };

    const mockParticipantsService = {
      findActiveAuthParticipantById: vi.fn().mockResolvedValue({
        id: 'p-1',
        email: null,
        fullName: 'Peserta',
        roles: [RoleCode.PARTICIPANT],
        subjectType: 'PARTICIPANT',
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
        PublicEventsController,
        AgendaController,
        FactoryRoutesController,
        EmergencyContactsController,
      ],
      providers: [
        { provide: UsersService, useValue: { findActiveAuthUserById: vi.fn() } },
        { provide: ParticipantsService, useValue: mockParticipantsService },
        { provide: PublicEventsService, useValue: {} },
        { provide: PublicContentService, useValue: mockPublicContentService },
        { provide: AgendaService, useValue: { findAllPaginated: vi.fn() } },
        { provide: FactoryRoutesService, useValue: { findAllPaginated: vi.fn() } },
        {
          provide: EventContentService,
          useValue: { listEmergencyContacts: vi.fn() },
        },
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

  it('allows Guest access to sub-batch agenda, factory route (with placeholder), and emergency contacts', async () => {
    const id = '11111111-1111-4111-8111-11111111111a';
    const agendaRes = await request(app.getHttpServer())
      .get(`/api/v1/public/sub-batches/${id}/agenda`)
      .expect(200);
    expect(agendaRes.body.items).toHaveLength(1);

    const routeRes = await request(app.getHttpServer())
      .get(`/api/v1/public/sub-batches/${id}/factory-route`)
      .expect(200);
    expect(routeRes.body.mapPlaceholder).toContain('panitia');

    const ecRes = await request(app.getHttpServer())
      .get(`/api/v1/public/sub-batches/${id}/emergency-contacts`)
      .expect(200);
    expect(ecRes.body.officialNotice).toBeTruthy();

    await request(app.getHttpServer())
      .get('/api/v1/public/announcements')
      .expect(200);
  });

  it('rejects unauthenticated and PARTICIPANT access to admin content CMS routes', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/agenda').expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/admin/factory-routes')
      .expect(401);

    const participantToken = await jwtService.signAsync({
      sub: 'p-1',
      subjectType: 'PARTICIPANT',
    });

    await request(app.getHttpServer())
      .get('/api/v1/admin/agenda')
      .set('Authorization', `Bearer ${participantToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/admin/emergency-contacts')
      .set('Authorization', `Bearer ${participantToken}`)
      .expect(403);
  });

  afterEach(async () => {
    await app.close();
  });
});
