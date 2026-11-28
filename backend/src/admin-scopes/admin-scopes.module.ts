import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import { ADMIN_SCOPE_RESOLVER } from '../common/guards/admin-scope.interface.js';
import { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';
import { UserEntity } from '../users/entities/user.entity.js';
import { AdminScopesController } from './admin-scopes.controller.js';
import { AdminScopesService } from './admin-scopes.service.js';
import { AdminScopeEntity } from './entities/admin-scope.entity.js';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      AdminScopeEntity,
      UserEntity,
      BatchEntity,
      SubBatchEntity,
    ]),
  ],
  controllers: [AdminScopesController],
  providers: [
    AdminScopesService,
    {
      provide: ADMIN_SCOPE_RESOLVER,
      useExisting: AdminScopesService,
    },
  ],
  exports: [AdminScopesService, ADMIN_SCOPE_RESOLVER],
})
export class AdminScopesModule {}
