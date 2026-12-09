import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PasswordHashService } from '../auth/services/password-hash.service.js';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import { RoleEntity } from '../roles/entities/role.entity.js';
import { UserEntity } from './entities/user.entity.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity, RoleEntity, BatchEntity])],
  controllers: [UsersController],
  providers: [UsersService, PasswordHashService],
  exports: [UsersService],
})
export class UsersModule {}
