import { BadRequestException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AdminScopesService } from '../admin-scopes/admin-scopes.service.js';
import type { AgendaItemEntity } from '../agenda/entities/agenda-item.entity.js';
import type { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import {
  AnnouncementScope,
  PublishStatus,
  RoleCode,
} from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import type { ScopeOwnershipService } from '../content-resolution/scope-ownership.service.js';
import type { ParticipantEntity } from '../participants/entities/participant.entity.js';
import type { ActivityEntity } from './entities/activity.entity.js';
import type { AnnouncementEntity } from './entities/announcement.entity.js';
import type { EmergencyContactEntity } from './entities/emergency-contact.entity.js';
import type { InformationPageEntity } from './entities/information-page.entity.js';
import type { ParkingInformationEntity } from './entities/parking-information.entity.js';
import type { PreparationItemEntity } from './entities/preparation-item.entity.js';
import { EventContentService } from './event-content.service.js';

describe('EventContentService', () => {
  const actor: AuthenticatedUser = {
    id: 'sa-1',
    email: 'sa@example.local',
    fullName: 'Super Admin',
    roles: [RoleCode.SUPER_ADMIN],
    subjectType: 'USER',
  };

  it('rejects publishing unverified emergency contact (AC-33)', async () => {
    const emergencyRepo = {
      findOne: vi.fn().mockResolvedValue({
        id: 'ec-1',
        batchId: null,
        subBatchId: null,
        status: PublishStatus.DRAFT,
        isVerified: false,
      }),
    } as unknown as Repository<EmergencyContactEntity>;

    const service = new EventContentService(
      {} as Repository<PreparationItemEntity>,
      {} as Repository<InformationPageEntity>,
      {} as Repository<ParkingInformationEntity>,
      {} as Repository<ActivityEntity>,
      emergencyRepo,
      {} as Repository<AnnouncementEntity>,
      {} as Repository<AgendaItemEntity>,
      {} as Repository<ParticipantEntity>,
      {} as ScopeOwnershipService,
      { assertCanManage: vi.fn().mockResolvedValue(undefined) } as unknown as AdminScopesService,
      { record: vi.fn() } as unknown as AuditLogsService,
    );

    await expect(
      service.updateEmergencyContactStatus(
        'ec-1',
        PublishStatus.PUBLISHED,
        actor,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects announcement when expireAt is earlier than publishAt', async () => {
    const service = new EventContentService(
      {} as Repository<PreparationItemEntity>,
      {} as Repository<InformationPageEntity>,
      {} as Repository<ParkingInformationEntity>,
      {} as Repository<ActivityEntity>,
      {} as Repository<EmergencyContactEntity>,
      {} as Repository<AnnouncementEntity>,
      {} as Repository<AgendaItemEntity>,
      {} as Repository<ParticipantEntity>,
      {} as ScopeOwnershipService,
      {} as AdminScopesService,
      { record: vi.fn() } as unknown as AuditLogsService,
    );

    await expect(
      service.createAnnouncement(
        {
          scopeType: AnnouncementScope.GLOBAL,
          title: 'Pengumuman',
          message: 'Isi pesan',
          publishAt: '2026-12-10T10:00:00Z',
          expireAt: '2026-12-09T10:00:00Z',
        },
        actor,
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
