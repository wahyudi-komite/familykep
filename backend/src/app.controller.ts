import {
  Controller,
  Get,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { AppService } from './app.service.js';
import { DEFAULT_TIMEZONE } from './common/constants/timezone.constant.js';
import { Public } from './common/decorators/public.decorator.js';

@ApiTags('Health')
@Public()
@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @Optional()
    @InjectDataSource()
    private readonly dataSource?: DataSource,
  ) {}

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

  @Get('health/ready')
  async getReadiness() {
    const timestamp = new Date().toISOString();
    if (!this.dataSource) {
      throw new ServiceUnavailableException({
        status: 'error',
        service: 'adm-family-visit-backend',
        database: 'unavailable',
        timestamp,
      });
    }

    try {
      await this.dataSource.query('SELECT 1');
      return {
        status: 'ok',
        service: 'adm-family-visit-backend',
        database: 'up',
        timezone: DEFAULT_TIMEZONE,
        timestamp,
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'error',
        service: 'adm-family-visit-backend',
        database: 'unavailable',
        timestamp,
      });
    }
  }
}
