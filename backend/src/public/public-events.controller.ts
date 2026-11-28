import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OptionalAuth, Public } from '../common/decorators/public.decorator.js';
import { PublicEventsService } from './public-events.service.js';

@ApiTags('Public - Events')
@Controller('public')
export class PublicEventsController {
  constructor(private readonly publicEventsService: PublicEventsService) {}

  @OptionalAuth()
  @Get('home')
  getHome() {
    return this.publicEventsService.getHome();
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
}
