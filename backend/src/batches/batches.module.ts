import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../users/entities/user.entity.js';
import { BatchDocumentsController } from './batch-documents.controller.js';
import { BatchDocumentsService } from './batch-documents.service.js';
import { BatchParticipantsService } from './batch-participants.service.js';
import { BatchesController } from './batches.controller.js';
import { BatchesService } from './batches.service.js';
import { BatchRundownEntity } from './entities/batch-rundown.entity.js';
import { BatchEntity } from './entities/batch.entity.js';
import { MeDocumentsController } from './me-documents.controller.js';
import { MeRundownController } from './me-rundown.controller.js';
import { RundownController } from './rundown.controller.js';
import { RundownService } from './rundown.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([BatchEntity, BatchRundownEntity, UserEntity]),
  ],
  controllers: [
    BatchesController,
    BatchDocumentsController,
    RundownController,
    MeRundownController,
    MeDocumentsController,
  ],
  providers: [
    BatchesService,
    BatchDocumentsService,
    RundownService,
    BatchParticipantsService,
  ],
  exports: [
    BatchesService,
    BatchDocumentsService,
    RundownService,
    BatchParticipantsService,
  ],
})
export class BatchesModule {}
