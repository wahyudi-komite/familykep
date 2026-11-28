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
  AnnouncementQueryDto,
  CreateActivityDto,
  CreateAnnouncementDto,
  CreateEmergencyContactDto,
  CreateInformationPageDto,
  CreateParkingInfoDto,
  CreatePreparationItemDto,
  ScopedContentQueryDto,
  UpdateActivityDto,
  UpdateAnnouncementDto,
  UpdateEmergencyContactDto,
  UpdateInformationPageDto,
  UpdateParkingInfoDto,
  UpdatePreparationItemDto,
} from './dto/event-content.dto.js';
import { EventContentService } from './event-content.service.js';

@ApiTags('Admin - Checklists')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.EVENT_ADMIN)
@Controller('admin/checklists')
export class ChecklistsController {
  constructor(private readonly service: EventContentService) {}

  @Get()
  findAll(@Query() q: ScopedContentQueryDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.listChecklists(q, actor);
  }

  @Post()
  create(@Body() dto: CreatePreparationItemDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.createChecklist(dto, actor);
  }

  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePreparationItemDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateChecklist(id, dto, actor);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePublishStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateChecklistStatus(id, dto.status, actor);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.removeChecklist(id, actor);
  }
}

@ApiTags('Admin - Information Pages')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.EVENT_ADMIN)
@Controller('admin/information-pages')
export class InformationPagesController {
  constructor(private readonly service: EventContentService) {}

  @Get()
  findAll(@Query() q: ScopedContentQueryDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.listInformationPages(q, actor);
  }

  @Post()
  create(@Body() dto: CreateInformationPageDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.createInformationPage(dto, actor);
  }

  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateInformationPageDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateInformationPage(id, dto, actor);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePublishStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateInformationPageStatus(id, dto.status, actor);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.removeInformationPage(id, actor);
  }
}

@ApiTags('Admin - Parking')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.EVENT_ADMIN)
@Controller('admin/parking')
export class ParkingController {
  constructor(private readonly service: EventContentService) {}

  @Get()
  findAll(@Query() q: ScopedContentQueryDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.listParking(q, actor);
  }

  @Post()
  create(@Body() dto: CreateParkingInfoDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.createParking(dto, actor);
  }

  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateParkingInfoDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateParking(id, dto, actor);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePublishStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateParkingStatus(id, dto.status, actor);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.removeParking(id, actor);
  }
}

@ApiTags('Admin - Activities')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.EVENT_ADMIN)
@Controller('admin/activities')
export class ActivitiesController {
  constructor(private readonly service: EventContentService) {}

  @Get()
  findAll(@Query() q: ScopedContentQueryDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.listActivities(q, actor);
  }

  @Post()
  create(@Body() dto: CreateActivityDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.createActivity(dto, actor);
  }

  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateActivityDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateActivity(id, dto, actor);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePublishStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateActivityStatus(id, dto.status, actor);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.removeActivity(id, actor);
  }
}

@ApiTags('Admin - Emergency Contacts')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.EVENT_ADMIN)
@Controller('admin/emergency-contacts')
export class EmergencyContactsController {
  constructor(private readonly service: EventContentService) {}

  @Get()
  findAll(@Query() q: ScopedContentQueryDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.listEmergencyContacts(q, actor);
  }

  @Post()
  create(@Body() dto: CreateEmergencyContactDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.createEmergencyContact(dto, actor);
  }

  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateEmergencyContactDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateEmergencyContact(id, dto, actor);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePublishStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateEmergencyContactStatus(id, dto.status, actor);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.removeEmergencyContact(id, actor);
  }
}

@ApiTags('Admin - Announcements')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN, RoleCode.EVENT_ADMIN)
@Controller('admin/announcements')
export class AnnouncementsController {
  constructor(private readonly service: EventContentService) {}

  @Get()
  findAll(@Query() q: AnnouncementQueryDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.listAnnouncements(q, actor);
  }

  @Post()
  create(@Body() dto: CreateAnnouncementDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.createAnnouncement(dto, actor);
  }

  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateAnnouncementDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateAnnouncement(id, dto, actor);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePublishStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateAnnouncementStatus(id, dto.status, actor);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.removeAnnouncement(id, actor);
  }
}
