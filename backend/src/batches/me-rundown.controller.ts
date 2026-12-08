import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { BatchParticipantsService } from './batch-participants.service.js';

@Controller('me/rundown')
export class MeRundownController {
  constructor(
    private readonly participantsService: BatchParticipantsService,
  ) {}

  @Get()
  @RequirePermissions('profile.read')
  getMyRundown(@CurrentUser('id') userId: number) {
    return this.participantsService.getMeRundown(userId);
  }
}
