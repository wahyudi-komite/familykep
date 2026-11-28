import { Module } from '@nestjs/common';
import { BatchesModule } from '../batches/batches.module.js';
import { PlatformSettingsModule } from '../platform-settings/platform-settings.module.js';
import { SubBatchesModule } from '../sub-batches/sub-batches.module.js';
import { PublicEventsController } from './public-events.controller.js';
import { PublicEventsService } from './public-events.service.js';

@Module({
  imports: [BatchesModule, SubBatchesModule, PlatformSettingsModule],
  controllers: [PublicEventsController],
  providers: [PublicEventsService],
  exports: [PublicEventsService],
})
export class PublicModule {}
