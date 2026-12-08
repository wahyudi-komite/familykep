import { Controller, Get } from '@nestjs/common';
import { RequirePermissions } from '../common/decorators/permissions.decorator.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions('users.read')
  async findAll() {
    const users = await this.usersService.findAllWithRoles();
    return users.map((user) => ({
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role.name,
      batchId: user.batchId ?? null,
      batchCode: user.batch?.code ?? null,
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt,
      loginCount: user.loginCount,
      createdAt: user.createdAt,
    }));
  }
}
