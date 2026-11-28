import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { AssignmentsService } from './assignments.service.js';
import { AssignParticipantDto } from './dto/assign-participant.dto.js';
import { AssignmentQueryDto } from './dto/assignment-query.dto.js';

@ApiTags('Admin - Assignments')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.EVENT_ADMIN)
@Controller('admin/assignments')
export class AssignmentsController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  @Get()
  findAll(
    @Query() query: AssignmentQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.assignmentsService.findAllPaginated(query, actor);
  }

  @Post()
  assign(
    @Body() dto: AssignParticipantDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.assignmentsService.assign(dto, actor);
  }

  @Get('participant/:participantId/history')
  findHistory(
    @Param('participantId', new ParseUUIDPipe()) participantId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.assignmentsService.findHistoryByParticipant(
      participantId,
      actor,
    );
  }

  @Patch(':id/cancel')
  cancel(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.assignmentsService.cancelAssignment(id, actor);
  }
}
