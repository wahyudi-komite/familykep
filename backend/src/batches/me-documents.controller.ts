import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import type { Response } from 'express';
import { createReadStream } from 'node:fs';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import {
  BatchDocumentsService,
  parseBatchDocumentType,
} from './batch-documents.service.js';

@Controller('me/documents')
export class MeDocumentsController {
  constructor(
    private readonly documentsService: BatchDocumentsService,
  ) {}

  @Get()
  @RequirePermissions('profile.read')
  getMyDocuments(@CurrentUser('id') userId: number) {
    return this.documentsService.getMeDocuments(userId);
  }

  @Get(':type')
  @RequirePermissions('profile.read')
  async downloadMyDocument(
    @CurrentUser('id') userId: number,
    @Param('type') rawType: string,
    @Query('download') downloadFlag: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const docType = parseBatchDocumentType(rawType);
    const { absolutePath, fileName } =
      await this.documentsService.resolveMeDocumentFile(userId, docType);
    const disposition = downloadFlag === '1' ? 'attachment' : 'inline';
    response.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="${fileName}"`,
    });
    return new StreamableFile(createReadStream(absolutePath));
  }
}
