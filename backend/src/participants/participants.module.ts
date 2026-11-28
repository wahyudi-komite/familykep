import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParticipantAssignmentEntity } from '../assignments/entities/participant-assignment.entity.js';
import { UsersModule } from '../users/users.module.js';
import { ParticipantEntity } from './entities/participant.entity.js';
import { ParticipantsController } from './participants.controller.js';
import { ParticipantsService } from './participants.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([ParticipantEntity, ParticipantAssignmentEntity]),
    UsersModule,
  ],
  controllers: [ParticipantsController],
  providers: [ParticipantsService],
  exports: [ParticipantsService, TypeOrmModule],
})
export class ParticipantsModule {}
