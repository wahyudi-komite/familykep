import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service.js';
import { DEFAULT_TIMEZONE } from './common/constants/timezone.constant.js';
import { Public } from './common/decorators/public.decorator.js';

@ApiTags('Health')
@Public()
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      service: 'adm-family-visit-backend',
      timezone: DEFAULT_TIMEZONE,
      timestamp: new Date().toISOString(),
    };
  }
}
