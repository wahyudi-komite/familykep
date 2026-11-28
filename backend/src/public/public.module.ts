import { Module } from '@nestjs/common';
import { AgendaModule } from '../agenda/agenda.module.js';
import { AssignmentsModule } from '../assignments/assignments.module.js';
import { BatchesModule } from '../batches/batches.module.js';
import { EventContentModule } from '../event-content/event-content.module.js';
import { FactoryRoutesModule } from '../factory-routes/factory-routes.module.js';
import { MediaModule } from '../media/media.module.js';
import { PlatformSettingsModule } from '../platform-settings/platform-settings.module.js';
import { SubBatchesModule } from '../sub-batches/sub-batches.module.js';
import { PublicContentService } from './public-content.service.js';
import { PublicEventsController } from './public-events.controller.js';
import { PublicEventsService } from './public-events.service.js';

@Module({
  imports: [
    BatchesModule,
    SubBatchesModule,
    PlatformSettingsModule,
    AssignmentsModule,
    MediaModule,
    AgendaModule,
    FactoryRoutesModule,
    EventContentModule,
  ],
  controllers: [PublicEventsController],
  providers: [PublicEventsService, PublicContentService],
  exports: [PublicEventsService, PublicContentService],
})
export class PublicModule {}
