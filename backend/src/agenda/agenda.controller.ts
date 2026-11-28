import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UpdatePublishStatusDto } from '../batches/dto/update-publish-status.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { AgendaService } from './agenda.service.js';
import {
  AgendaQueryDto,
  CreateAgendaItemDto,
  UpdateAgendaItemDto,
} from './dto/agenda.dto.js';

@ApiTags('Admin - Agenda')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.EVENT_ADMIN)
@Controller('admin/agenda')
export class AgendaController {
  constructor(private readonly agendaService: AgendaService) {}

  @Get()
  findAll(
    @Query() query: AgendaQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.agendaService.findAllPaginated(query, actor);
  }

  @Post()
  create(
    @Body() dto: CreateAgendaItemDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.agendaService.create(dto, actor);
  }

  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateAgendaItemDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.agendaService.update(id, dto, actor);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePublishStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.agendaService.updateStatus(id, dto.status, actor);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.agendaService.remove(id, actor);
  }
}
