import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
  });
  const configService = app.get(ConfigService);
  const nodeEnv = (configService.get<string>('NODE_ENV') ?? 'development').toLowerCase();
  const isProduction = nodeEnv === 'production';

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cookieParser());
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const corsOrigins = (
    configService.get<string>('CORS_ORIGINS') ?? 'http://localhost:4200'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  app.enableShutdownHooks();

  const port = Number(configService.get<string>('APP_PORT') ?? 3000);
  await app.listen(Number.isFinite(port) && port > 0 ? port : 3000);

  console.log(
    `Family Visit API listening on http://localhost:${port}/api/v1 (${isProduction ? 'production' : nodeEnv})`,
  );
}

await bootstrap();
