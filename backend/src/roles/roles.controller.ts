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
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import {
  RolesService,
  type RolePermissionSummary,
  type RoleSummary,
} from './roles.service.js';

@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @RequirePermissions('roles.read')
  findAll(): Promise<RoleSummary[]> {
    return this.rolesService.findAllRoles();
  }

  @Get('permissions')
  @RequirePermissions('roles.read')
  findAllPermissions(): Promise<RolePermissionSummary[]> {
    return this.rolesService.findAllPermissions();
  }

  @Post()
  @RequirePermissions('roles.write')
  create(@Body() dto: CreateRoleDto): Promise<RoleSummary> {
    return this.rolesService.createRole(dto);
  }

  @Patch(':id')
  @RequirePermissions('roles.write')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRoleDto,
  ): Promise<RoleSummary> {
    return this.rolesService.updateRole(id, dto);
  }

  @Delete(':id')
  @RequirePermissions('roles.write')
  remove(@Param('id', ParseIntPipe) id: number): Promise<{ message: string }> {
    return this.rolesService.deleteRole(id);
  }
}
