import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DEFAULT_TIMEZONE } from './common/constants/timezone.constant.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root & health', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });

    it('should return health status with Asia/Jakarta timezone', () => {
      const health = appController.getHealth();
      expect(health.status).toBe('ok');
      expect(health.timezone).toBe(DEFAULT_TIMEZONE);
    });
  });
});
