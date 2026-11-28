import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PasswordHashService } from '../auth/services/password-hash.service.js';
import { RolesModule } from '../roles/roles.module.js';
import { UserRoleEntity } from './entities/user-role.entity.js';
import { UserEntity } from './entities/user.entity.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity, UserRoleEntity]), RolesModule],
  controllers: [UsersController],
  providers: [UsersService, PasswordHashService],
  exports: [UsersService, PasswordHashService],
})
export class UsersModule {}
