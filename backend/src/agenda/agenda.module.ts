import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgendaController } from './agenda.controller.js';
import { AgendaService } from './agenda.service.js';
import { AgendaItemEntity } from './entities/agenda-item.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([AgendaItemEntity])],
  controllers: [AgendaController],
  providers: [AgendaService],
  exports: [AgendaService, TypeOrmModule],
})
export class AgendaModule {}
