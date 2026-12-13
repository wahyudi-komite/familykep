import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import { UserChildEntity } from '../users/entities/user-child.entity.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { AttendanceController } from './attendance.controller.js';
import { AttendanceService } from './attendance.service.js';
import { AttendanceScanEntity } from './entities/attendance-scan.entity.js';
import { MeFamilyController } from './me-family.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      UserChildEntity,
      BatchEntity,
      AttendanceScanEntity,
    ]),
  ],
  controllers: [AttendanceController, MeFamilyController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
