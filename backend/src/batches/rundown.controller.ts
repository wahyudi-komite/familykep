import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { BatchParticipantsService } from './batch-participants.service.js';
import { AssignParticipantDto } from './dto/assign-participant.dto.js';
import { CopyRundownDto } from './dto/copy-rundown.dto.js';
import { CreateRundownItemDto } from './dto/create-rundown-item.dto.js';
import { UpdateRundownItemDto } from './dto/update-rundown-item.dto.js';
import { RundownService } from './rundown.service.js';

@Controller('batches/:batchId')
@RequirePermissions('users.write')
export class RundownController {
  constructor(
    private readonly rundownService: RundownService,
    private readonly participantsService: BatchParticipantsService,
  ) {}

  @Get('rundown')
  findAllRundown(@Param('batchId', ParseIntPipe) batchId: number) {
    return this.rundownService.findByBatch(batchId);
  }

  @Post('rundown')
  createRundown(
    @Param('batchId', ParseIntPipe) batchId: number,
    @Body() dto: CreateRundownItemDto,
  ) {
    return this.rundownService.create(batchId, dto);
  }

  @Patch('rundown/:rundownId')
  updateRundown(
    @Param('batchId', ParseIntPipe) batchId: number,
    @Param('rundownId', ParseIntPipe) rundownId: number,
    @Body() dto: UpdateRundownItemDto,
  ) {
    return this.rundownService.update(batchId, rundownId, dto);
  }

  @Delete('rundown/:rundownId')
  removeRundown(
    @Param('batchId', ParseIntPipe) batchId: number,
    @Param('rundownId', ParseIntPipe) rundownId: number,
  ) {
    return this.rundownService.remove(batchId, rundownId);
  }

  @Post('rundown/copy')
  copyRundown(
    @Param('batchId', ParseIntPipe) batchId: number,
    @Body() dto: CopyRundownDto,
  ) {
    return this.rundownService.copyFromBatch(batchId, dto.sourceBatchId);
  }

  @Get('participants')
  findParticipants(@Param('batchId', ParseIntPipe) batchId: number) {
    return this.participantsService.getForBatch(batchId);
  }

  @Post('participants')
  assignParticipant(
    @Param('batchId', ParseIntPipe) batchId: number,
    @Body() dto: AssignParticipantDto,
  ) {
    return this.participantsService.assign(batchId, dto.userId);
  }

  @Delete('participants/:userId')
  removeParticipant(
    @Param('batchId', ParseIntPipe) batchId: number,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.participantsService.unassign(batchId, userId);
  }
}
