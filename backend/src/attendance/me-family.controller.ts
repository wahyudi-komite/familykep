import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { AttendanceService } from './attendance.service.js';

@Controller('me/family')
export class MeFamilyController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Get()
  @RequirePermissions('profile.read')
  getMeFamily(@CurrentUser() user: AuthenticatedUser) {
    return this.attendanceService.getMeFamily(user.id);
  }
}
