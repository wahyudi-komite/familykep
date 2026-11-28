import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import { SubBatchEntity } from '../sub-batches/entities/sub-batch.entity.js';
import { ContentResolutionService } from './content-resolution.service.js';
import { ScopeOwnershipService } from './scope-ownership.service.js';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([BatchEntity, SubBatchEntity])],
  providers: [ContentResolutionService, ScopeOwnershipService],
  exports: [ContentResolutionService, ScopeOwnershipService],
})
export class ContentResolutionModule {}
