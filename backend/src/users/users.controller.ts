import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ResetUserPasswordDto } from './dto/reset-user-password.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { ExcelImportService } from './excel-import.service.js';
import { UsersService } from './users.service.js';

interface UploadedExcelFile {
  originalname: string;
  buffer: Buffer;
}

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly excelImportService: ExcelImportService,
  ) {}

  @Get()
  @RequirePermissions('users.read')
  async findAll() {
    const users = await this.usersService.findAllWithRoles();
    return users.map((user) => this.usersService.toSummary(user));
  }

  @Post()
  @RequirePermissions('users.write')
  async create(
    @Body() dto: CreateUserDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.createUser(dto, actor.role.name);
  }

  @Patch(':id')
  @RequirePermissions('users.write')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.updateUser(id, dto, {
      id: actor.id,
      roleName: actor.role.name,
    });
  }

  @Post(':id/reset-password')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('users.write')
  async resetPassword(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ResetUserPasswordDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.usersService.resetPassword(id, dto, {
      id: actor.id,
      roleName: actor.role.name,
    });
  }

  @Post('import-excel')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('users.write')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async importExcel(
    @UploadedFile() file: UploadedExcelFile | undefined,
    @Body('batchId') batchIdRaw?: string,
  ) {
    if (!file || !file.buffer?.length) {
      throw new BadRequestException('File Excel (.xlsx) wajib diunggah.');
    }
    const batchId =
      batchIdRaw && batchIdRaw.trim().length > 0
        ? Number(batchIdRaw)
        : undefined;
    if (batchId !== undefined && (!Number.isInteger(batchId) || batchId <= 0)) {
      throw new BadRequestException('batchId tidak valid.');
    }
    return this.excelImportService.importBuffer(file.buffer, batchId);
  }
}
