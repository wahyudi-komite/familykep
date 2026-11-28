import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BatchesModule } from '../batches/batches.module.js';
import { ParticipantsModule } from '../participants/participants.module.js';
import { SubBatchesModule } from '../sub-batches/sub-batches.module.js';
import { AssignmentsController } from './assignments.controller.js';
import { AssignmentsService } from './assignments.service.js';
import { ParticipantAssignmentEntity } from './entities/participant-assignment.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([ParticipantAssignmentEntity]),
    ParticipantsModule,
    BatchesModule,
    SubBatchesModule,
  ],
  controllers: [AssignmentsController],
  providers: [AssignmentsService],
  exports: [AssignmentsService],
})
export class AssignmentsModule {}
