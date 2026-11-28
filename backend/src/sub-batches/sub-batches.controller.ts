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
import { UpdatePublishStatusDto } from '../batches/dto/update-publish-status.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { CreateSubBatchDto } from './dto/create-sub-batch.dto.js';
import { SubBatchQueryDto } from './dto/sub-batch-query.dto.js';
import { UpdateSubBatchActiveDto } from './dto/update-sub-batch-active.dto.js';
import { UpdateSubBatchDto } from './dto/update-sub-batch.dto.js';
import { SubBatchesService } from './sub-batches.service.js';

@ApiTags('Admin - Sub-batches')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.EVENT_ADMIN)
@Controller('admin/sub-batches')
export class SubBatchesController {
  constructor(private readonly subBatchesService: SubBatchesService) {}

  @Post()
  create(
    @Body() dto: CreateSubBatchDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.subBatchesService.create(dto, actor);
  }

  @Get()
  findAll(
    @Query() query: SubBatchQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.subBatchesService.findAllPaginated(query, actor);
  }

  @Get(':id')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.subBatchesService.findOne(id, actor);
  }

  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateSubBatchDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.subBatchesService.update(id, dto, actor);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePublishStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.subBatchesService.updateStatus(id, dto.status, actor);
  }

  @Patch(':id/active')
  updateActive(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateSubBatchActiveDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.subBatchesService.updateActive(id, dto, actor);
  }
}
