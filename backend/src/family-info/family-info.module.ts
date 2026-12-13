import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FamilyInfoPageEntity } from './entities/family-info-page.entity.js';
import { FamilyInfoController } from './family-info.controller.js';
import { FamilyInfoService } from './family-info.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([FamilyInfoPageEntity])],
  controllers: [FamilyInfoController],
  providers: [FamilyInfoService],
  exports: [FamilyInfoService],
})
export class FamilyInfoModule {}
