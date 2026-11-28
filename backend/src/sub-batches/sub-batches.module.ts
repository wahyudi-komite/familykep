import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BatchesModule } from '../batches/batches.module.js';
import { SubBatchEntity } from './entities/sub-batch.entity.js';
import { SubBatchesController } from './sub-batches.controller.js';
import { SubBatchesService } from './sub-batches.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([SubBatchEntity]), BatchesModule],
  controllers: [SubBatchesController],
  providers: [SubBatchesService],
  exports: [SubBatchesService, TypeOrmModule],
})
export class SubBatchesModule {}
