import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { createReadStream } from 'node:fs';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import {
  BatchDocumentsService,
  parseBatchDocumentType,
  type UploadedPdfFile,
} from './batch-documents.service.js';

@Controller('batches/:batchId/documents')
export class BatchDocumentsController {
  constructor(
    private readonly documentsService: BatchDocumentsService,
  ) {}

  @Post(':type')
  @RequirePermissions('users.write')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  upload(
    @Param('batchId', ParseIntPipe) batchId: number,
    @Param('type') rawType: string,
    @UploadedFile() file: UploadedPdfFile | undefined,
  ) {
    const docType = parseBatchDocumentType(rawType);
    return this.documentsService.uploadDocument(batchId, docType, file);
  }

  @Delete(':type')
  @RequirePermissions('users.write')
  remove(
    @Param('batchId', ParseIntPipe) batchId: number,
    @Param('type') rawType: string,
  ) {
    const docType = parseBatchDocumentType(rawType);
    return this.documentsService.deleteDocument(batchId, docType);
  }

  @Get(':type')
  @RequirePermissions('users.read')
  async download(
    @Param('batchId', ParseIntPipe) batchId: number,
    @Param('type') rawType: string,
    @Query('download') downloadFlag: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const docType = parseBatchDocumentType(rawType);
    const { absolutePath, fileName } =
      await this.documentsService.resolveDocumentFile(batchId, docType);
    const disposition = downloadFlag === '1' ? 'attachment' : 'inline';
    response.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="${fileName}"`,
    });
    return new StreamableFile(createReadStream(absolutePath));
  }
}
