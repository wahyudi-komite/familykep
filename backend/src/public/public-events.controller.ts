import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { OptionalAuth, Public } from '../common/decorators/public.decorator.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { PublicContentService } from './public-content.service.js';
import { PublicEventsService } from './public-events.service.js';

@ApiTags('Public - Events & Content')
@Controller('public')
export class PublicEventsController {
  constructor(
    private readonly publicEventsService: PublicEventsService,
    private readonly publicContentService: PublicContentService,
  ) {}

  @OptionalAuth()
  @Get('home')
  getHome(@CurrentUser() user: AuthenticatedUser | null) {
    return this.publicEventsService.getHome(user);
  }

  @Public()
  @Get('batches')
  listBatches() {
    return this.publicEventsService.listPublicBatches();
  }

  @Public()
  @Get('batches/:batchId')
  getBatch(@Param('batchId', new ParseUUIDPipe()) batchId: string) {
    return this.publicEventsService.getPublicBatch(batchId);
  }

  @Public()
  @Get('batches/:batchId/sub-batches')
  getBatchSubBatches(@Param('batchId', new ParseUUIDPipe()) batchId: string) {
    return this.publicEventsService.getPublicSubBatchesForBatch(batchId);
  }

  @Public()
  @Get('sub-batches/:subBatchId')
  getSubBatch(@Param('subBatchId', new ParseUUIDPipe()) subBatchId: string) {
    return this.publicEventsService.getPublicSubBatch(subBatchId);
  }

  @Public()
  @Get('sub-batches/:subBatchId/agenda')
  getSubBatchAgenda(
    @Param('subBatchId', new ParseUUIDPipe()) subBatchId: string,
  ) {
    return this.publicContentService.getSubBatchAgenda(subBatchId);
  }

  @Public()
  @Get('sub-batches/:subBatchId/factory-route')
  getSubBatchFactoryRoute(
    @Param('subBatchId', new ParseUUIDPipe()) subBatchId: string,
  ) {
    return this.publicContentService.getSubBatchFactoryRoute(subBatchId);
  }

  @Public()
  @Get('sub-batches/:subBatchId/checklist')
  getSubBatchChecklist(
    @Param('subBatchId', new ParseUUIDPipe()) subBatchId: string,
  ) {
    return this.publicContentService.getSubBatchChecklist(subBatchId);
  }

  @Public()
  @Get('sub-batches/:subBatchId/information')
  getSubBatchInformation(
    @Param('subBatchId', new ParseUUIDPipe()) subBatchId: string,
  ) {
    return this.publicContentService.getSubBatchInformation(subBatchId);
  }

  @Public()
  @Get('sub-batches/:subBatchId/parking')
  getSubBatchParking(
    @Param('subBatchId', new ParseUUIDPipe()) subBatchId: string,
  ) {
    return this.publicContentService.getSubBatchParking(subBatchId);
  }

  @Public()
  @Get('sub-batches/:subBatchId/activities')
  getSubBatchActivities(
    @Param('subBatchId', new ParseUUIDPipe()) subBatchId: string,
  ) {
    return this.publicContentService.getSubBatchActivities(subBatchId);
  }

  @Public()
  @Get('sub-batches/:subBatchId/emergency-contacts')
  getSubBatchEmergencyContacts(
    @Param('subBatchId', new ParseUUIDPipe()) subBatchId: string,
  ) {
    return this.publicContentService.getSubBatchEmergencyContacts(subBatchId);
  }

  @Public()
  @Get('sub-batches/:subBatchId/announcements')
  getSubBatchAnnouncements(
    @Param('subBatchId', new ParseUUIDPipe()) subBatchId: string,
  ) {
    return this.publicContentService.getSubBatchAnnouncements(subBatchId);
  }

  @Public()
  @Get('announcements')
  listAnnouncements(
    @Query('batchId') batchId?: string,
    @Query('subBatchId') subBatchId?: string,
  ) {
    return this.publicContentService.listGlobalAnnouncements(
      batchId,
      subBatchId,
    );
  }

  @Public()
  @Get('information')
  listGlobalInformation() {
    return this.publicContentService.listGlobalInformation();
  }

  @Public()
  @Get('activities')
  listGlobalActivities() {
    return this.publicContentService.listGlobalActivities();
  }
}
