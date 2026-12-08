import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../users/entities/user.entity.js';
import { BatchParticipantsService } from './batch-participants.service.js';
import { BatchesController } from './batches.controller.js';
import { BatchesService } from './batches.service.js';
import { BatchRundownEntity } from './entities/batch-rundown.entity.js';
import { BatchEntity } from './entities/batch.entity.js';
import { MeRundownController } from './me-rundown.controller.js';
import { RundownController } from './rundown.controller.js';
import { RundownService } from './rundown.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([BatchEntity, BatchRundownEntity, UserEntity]),
  ],
  controllers: [BatchesController, RundownController, MeRundownController],
  providers: [BatchesService, RundownService, BatchParticipantsService],
  exports: [BatchesService, RundownService, BatchParticipantsService],
})
export class BatchesModule {}
