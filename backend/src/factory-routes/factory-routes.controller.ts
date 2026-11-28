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
import {
  CreateFactoryRouteDto,
  CreateFactoryRouteStopDto,
  FactoryRouteQueryDto,
  ReorderFactoryRouteStopsDto,
  UpdateFactoryRouteDto,
  UpdateFactoryRouteStopDto,
} from './dto/factory-route.dto.js';
import { FactoryRoutesService } from './factory-routes.service.js';

@ApiTags('Admin - Factory Routes')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.EVENT_ADMIN)
@Controller('admin/factory-routes')
export class FactoryRoutesController {
  constructor(private readonly factoryRoutesService: FactoryRoutesService) {}

  @Get()
  findAll(
    @Query() query: FactoryRouteQueryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.factoryRoutesService.findAllPaginated(query, actor);
  }

  @Get(':id')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.factoryRoutesService.findOne(id, actor);
  }

  @Post()
  create(
    @Body() dto: CreateFactoryRouteDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.factoryRoutesService.create(dto, actor);
  }

  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateFactoryRouteDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.factoryRoutesService.update(id, dto, actor);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePublishStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.factoryRoutesService.updateStatus(id, dto.status, actor);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.factoryRoutesService.remove(id, actor);
  }

  @Post(':id/stops')
  addStop(
    @Param('id', new ParseUUIDPipe()) routeId: string,
    @Body() dto: CreateFactoryRouteStopDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.factoryRoutesService.addStop(routeId, dto, actor);
  }

  @Patch(':id/stops/reorder')
  reorderStops(
    @Param('id', new ParseUUIDPipe()) routeId: string,
    @Body() dto: ReorderFactoryRouteStopsDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.factoryRoutesService.reorderStops(routeId, dto, actor);
  }

  @Patch(':id/stops/:stopId')
  updateStop(
    @Param('id', new ParseUUIDPipe()) routeId: string,
    @Param('stopId', new ParseUUIDPipe()) stopId: string,
    @Body() dto: UpdateFactoryRouteStopDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.factoryRoutesService.updateStop(routeId, stopId, dto, actor);
  }

  @Delete(':id/stops/:stopId')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeStop(
    @Param('id', new ParseUUIDPipe()) routeId: string,
    @Param('stopId', new ParseUUIDPipe()) stopId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.factoryRoutesService.removeStop(routeId, stopId, actor);
  }
}
