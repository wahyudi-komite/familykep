import { Global, Module } from '@nestjs/common';
import { ContentResolutionService } from './content-resolution.service.js';

@Global()
@Module({
  providers: [ContentResolutionService],
  exports: [ContentResolutionService],
})
export class ContentResolutionModule {}
