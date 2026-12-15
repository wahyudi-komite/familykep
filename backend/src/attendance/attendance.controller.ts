import {
  Body,
  Controller,
  Get,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { IsIn, IsNotEmpty, IsString } from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { AttendanceService } from './attendance.service.js';
import type { AttendanceCheckpoint } from './entities/attendance-scan.entity.js';

class PreviewAttendanceDto {
  @IsString()
  @IsNotEmpty()
  code!: string;
}

class ScanAttendanceDto {
  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsIn(['registrasi', 'lunch'])
  checkpoint!: AttendanceCheckpoint;
}

@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('preview')
  @RequirePermissions('users.read')
  preview(@Body() dto: PreviewAttendanceDto) {
    return this.attendanceService.previewByCode(dto.code);
  }

  @Post('scan')
  @RequirePermissions('users.write')
  scan(
    @Body() dto: ScanAttendanceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.attendanceService.recordScan(dto.code, dto.checkpoint, user.id);
  }

  @Get('summary')
  @RequirePermissions('users.read')
  summary(
    @Query('batchId', new ParseIntPipe({ optional: true })) batchId?: number,
  ) {
    return this.attendanceService.getSummary(batchId);
  }

  @Get('batch-report')
  @RequirePermissions('users.read')
  batchReport() {
    return this.attendanceService.getBatchReport();
  }
}
