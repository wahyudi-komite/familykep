import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FactoryRouteStopEntity } from './entities/factory-route-stop.entity.js';
import { FactoryRouteEntity } from './entities/factory-route.entity.js';
import { FactoryRoutesController } from './factory-routes.controller.js';
import { FactoryRoutesService } from './factory-routes.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([FactoryRouteEntity, FactoryRouteStopEntity]),
  ],
  controllers: [FactoryRoutesController],
  providers: [FactoryRoutesService],
  exports: [FactoryRoutesService, TypeOrmModule],
})
export class FactoryRoutesModule {}
