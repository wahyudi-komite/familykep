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
import { PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { BatchesService } from './batches.service.js';
import { CreateBatchDto } from './dto/create-batch.dto.js';
import { UpdateBatchActiveDto } from './dto/update-batch-active.dto.js';
import { UpdateBatchDto } from './dto/update-batch.dto.js';
import { UpdatePublishStatusDto } from './dto/update-publish-status.dto.js';

@ApiTags('Admin - Batches')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.EVENT_ADMIN)
@Controller('admin/batches')
export class BatchesController {
  constructor(private readonly batchesService: BatchesService) {}

  @Post()
  @Roles(RoleCode.SUPER_ADMIN)
  create(
    @Body() dto: CreateBatchDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.batchesService.create(dto, actor);
  }

  @Get()
  findAll(
    @Query() query: PaginationQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.batchesService.findAllPaginated(query, actor);
  }

  @Get(':id')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.batchesService.findOne(id, actor);
  }

  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateBatchDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.batchesService.update(id, dto, actor);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePublishStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.batchesService.updateStatus(id, dto.status, actor);
  }

  @Patch(':id/active')
  updateActive(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateBatchActiveDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.batchesService.updateActive(id, dto, actor);
  }
}
