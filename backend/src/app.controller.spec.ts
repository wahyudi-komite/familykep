import { ServiceUnavailableException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

    it('should throw 503 ServiceUnavailableException on readiness check when DataSource is unavailable', async () => {
      await expect(appController.getReadiness()).rejects.toBeInstanceOf(
        ServiceUnavailableException,
      );
    });
  });

  describe('health/ready with DataSource', () => {
    it('returns database up when SELECT 1 succeeds', async () => {
      const queryMock = vi.fn().mockResolvedValue([{ '1': 1 }]);
      const moduleRef = await Test.createTestingModule({
        controllers: [AppController],
        providers: [
          AppService,
          {
            provide: getDataSourceToken(),
            useValue: { query: queryMock },
          },
        ],
      }).compile();

      const controller = moduleRef.get<AppController>(AppController);
      const readiness = await controller.getReadiness();

      expect(queryMock).toHaveBeenCalledWith('SELECT 1');
      expect(readiness.status).toBe('ok');
      expect(readiness.database).toBe('up');
      expect(readiness.timezone).toBe(DEFAULT_TIMEZONE);
    });

    it('throws 503 without leaking database host or credentials when SELECT 1 fails', async () => {
      const queryMock = vi
        .fn()
        .mockRejectedValue(
          new Error(
            'ER_ACCESS_DENIED_ERROR: host=10.20.30.40 user=dbadmin password=supersecret',
          ),
        );
      const moduleRef = await Test.createTestingModule({
        controllers: [AppController],
        providers: [
          AppService,
          {
            provide: getDataSourceToken(),
            useValue: { query: queryMock },
          },
        ],
      }).compile();

      const controller = moduleRef.get<AppController>(AppController);

      let caught: unknown;
      try {
        await controller.getReadiness();
      } catch (error) {
        caught = error;
      }

      expect(caught).toBeInstanceOf(ServiceUnavailableException);
      const serialized = JSON.stringify(
        (caught as ServiceUnavailableException).getResponse(),
      );
      expect(serialized).toContain('unavailable');
      expect(serialized).not.toContain('10.20.30.40');
      expect(serialized).not.toContain('dbadmin');
      expect(serialized).not.toContain('supersecret');
    });
  });
});
