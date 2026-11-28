import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BatchesController } from './batches.controller.js';
import { BatchesService } from './batches.service.js';
import { BatchEntity } from './entities/batch.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([BatchEntity])],
  controllers: [BatchesController],
  providers: [BatchesService],
  exports: [BatchesService, TypeOrmModule],
})
export class BatchesModule {}
