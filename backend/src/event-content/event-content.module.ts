import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgendaItemEntity } from '../agenda/entities/agenda-item.entity.js';
import { ParticipantEntity } from '../participants/entities/participant.entity.js';
import { ActivityEntity } from './entities/activity.entity.js';
import { AnnouncementEntity } from './entities/announcement.entity.js';
import { EmergencyContactEntity } from './entities/emergency-contact.entity.js';
import { InformationPageEntity } from './entities/information-page.entity.js';
import { ParkingInformationEntity } from './entities/parking-information.entity.js';
import { PreparationItemEntity } from './entities/preparation-item.entity.js';
import {
  ActivitiesController,
  AnnouncementsController,
  ChecklistsController,
  EmergencyContactsController,
  InformationPagesController,
  ParkingController,
} from './event-content.controllers.js';
import { EventContentService } from './event-content.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PreparationItemEntity,
      InformationPageEntity,
      ParkingInformationEntity,
      ActivityEntity,
      EmergencyContactEntity,
      AnnouncementEntity,
      AgendaItemEntity,
      ParticipantEntity,
    ]),
  ],
  controllers: [
    ChecklistsController,
    InformationPagesController,
    ParkingController,
    ActivitiesController,
    EmergencyContactsController,
    AnnouncementsController,
  ],
  providers: [EventContentService],
  exports: [EventContentService, TypeOrmModule],
})
export class EventContentModule {}
