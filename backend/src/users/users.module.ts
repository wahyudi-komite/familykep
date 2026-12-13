import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PasswordHashService } from '../auth/services/password-hash.service.js';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import { RoleEntity } from '../roles/entities/role.entity.js';
import { UserChildEntity } from './entities/user-child.entity.js';
import { UserEntity } from './entities/user.entity.js';
import { ExcelImportService } from './excel-import.service.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      UserChildEntity,
      RoleEntity,
      BatchEntity,
    ]),
  ],
  controllers: [UsersController],
  providers: [UsersService, PasswordHashService, ExcelImportService],
  exports: [UsersService, ExcelImportService],
})
export class UsersModule {}
