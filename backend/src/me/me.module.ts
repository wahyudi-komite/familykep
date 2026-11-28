import { Module } from '@nestjs/common';
import { AssignmentsModule } from '../assignments/assignments.module.js';
import { ParticipantsModule } from '../participants/participants.module.js';
import { MeController } from './me.controller.js';

@Module({
  imports: [ParticipantsModule, AssignmentsModule],
  controllers: [MeController],
})
export class MeModule {}
