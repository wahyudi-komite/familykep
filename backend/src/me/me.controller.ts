import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AssignmentsService } from '../assignments/assignments.service.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { ParticipantsService } from '../participants/participants.service.js';

@ApiTags('Participant - Self Service')
@ApiBearerAuth()
@Roles(RoleCode.PARTICIPANT)
@Controller('me')
export class MeController {
  constructor(
    private readonly participantsService: ParticipantsService,
    private readonly assignmentsService: AssignmentsService,
  ) {}

  @Get()
  getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.participantsService.findOwnProfile(user.id);
  }

  @Get('assignment')
  async getAssignment(@CurrentUser() user: AuthenticatedUser) {
    const assignment =
      await this.assignmentsService.findCurrentAssignmentForParticipant(user.id);
    return { assignment };
  }

  @Get('notifications')
  getNotifications() {
    // Full in-app notifications are scheduled for P1; returning stable empty P0 contract.
    return {
      items: [],
      meta: {
        page: 1,
        limit: 20,
        totalItems: 0,
        totalPages: 1,
      },
    };
  }
}
