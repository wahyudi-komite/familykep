import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { AdminScopesService } from './admin-scopes.service.js';
import { GrantAdminScopeDto } from './dto/grant-admin-scope.dto.js';

@ApiTags('Admin - Scopes')
@ApiBearerAuth()
@Roles(RoleCode.SUPER_ADMIN)
@Controller('admin/scopes')
export class AdminScopesController {
  constructor(private readonly adminScopesService: AdminScopesService) {}

  @Get()
  findAll(@Query('userId') userId?: string) {
    return this.adminScopesService.findAll(userId);
  }

  @Post()
  grant(
    @Body() dto: GrantAdminScopeDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.adminScopesService.grantScope(dto, actor);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  revoke(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.adminScopesService.revokeScope(id, actor);
  }
}
