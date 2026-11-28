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
import { CreateParticipantDto } from './dto/create-participant.dto.js';
import { ParticipantQueryDto } from './dto/participant-query.dto.js';
import { ResetParticipantPinDto } from './dto/reset-participant-pin.dto.js';
import { UpdateParticipantDto } from './dto/update-participant.dto.js';
import { ParticipantsService } from './participants.service.js';

@ApiTags('Admin - Participants')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.EVENT_ADMIN)
@Controller('admin/participants')
export class ParticipantsController {
  constructor(private readonly participantsService: ParticipantsService) {}

  @Get()
  findAll(
    @Query() query: ParticipantQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.participantsService.findAllPaginated(query, actor);
  }

  @Get(':id')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.participantsService.findOne(id, actor);
  }

  @Post()
  create(
    @Body() dto: CreateParticipantDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.participantsService.create(dto, actor);
  }

  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateParticipantDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.participantsService.update(id, dto, actor);
  }

  @Post(':id/reset-pin')
  resetPin(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ResetParticipantPinDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.participantsService.resetPin(id, dto, actor);
  }
}
