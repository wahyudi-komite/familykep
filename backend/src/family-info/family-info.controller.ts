import { createReadStream } from 'node:fs';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import type { Response } from 'express';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import {
  FamilyInfoService,
  MAX_FAMILY_INFO_IMAGE_BYTES,
  type UploadedImageFile,
} from './family-info.service.js';

class UpdateFamilyInfoPageDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;

  @IsOptional()
  @IsIn(['up', 'down'])
  direction?: 'up' | 'down';
}

@Controller('family-info')
export class FamilyInfoController {
  constructor(private readonly familyInfoService: FamilyInfoService) {}

  @Get()
  @RequirePermissions('profile.read')
  list() {
    return this.familyInfoService.listPages();
  }

  @Get(':id/image')
  @RequirePermissions('profile.read')
  async getImage(
    @Param('id', ParseIntPipe) id: number,
    @Res({ passthrough: true }) res: Response,
  ) {
    const resolved = await this.familyInfoService.resolveImageFile(id);
    res.setHeader('Content-Type', resolved.mimeType);
    res.setHeader('Cache-Control', 'private, max-age=300');
    return new StreamableFile(createReadStream(resolved.absolutePath));
  }

  @Post()
  @RequirePermissions('users.write')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_FAMILY_INFO_IMAGE_BYTES },
    }),
  )
  upload(
    @UploadedFile() file: UploadedImageFile | undefined,
    @Body('title') title?: string,
  ) {
    return this.familyInfoService.uploadPage(file, title);
  }

  @Patch(':id')
  @RequirePermissions('users.write')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateFamilyInfoPageDto,
  ) {
    return this.familyInfoService.updatePage(id, dto);
  }

  @Delete(':id')
  @RequirePermissions('users.write')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.familyInfoService.deletePage(id);
  }
}
