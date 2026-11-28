import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import express from 'express';
import { resolve } from 'node:path';
import { AppModule } from './app.module.js';
import {
  applyUploadsSecurityHeaders,
  assertValidProductionJwtSecret,
  createSecurityHeadersMiddleware,
} from './common/security/security-headers.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);
  const nodeEnv = configService.get<string>('NODE_ENV');
  const isProduction = nodeEnv?.trim().toLowerCase() === 'production';

  assertValidProductionJwtSecret(
    nodeEnv,
    configService.get<string>('JWT_SECRET'),
  );

  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');
  app.use(createSecurityHeadersMiddleware(isProduction));

  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const storageDriver = (
    configService.get<string>('STORAGE_DRIVER') ?? 'local'
  ).toLowerCase();
  if (storageDriver === 'local') {
    const uploadsPath = resolve(
      configService.get<string>('STORAGE_LOCAL_PATH') ?? './uploads',
    );
    app.use(
      '/uploads',
      express.static(uploadsPath, {
        dotfiles: 'deny',
        index: false,
        setHeaders: applyUploadsSecurityHeaders,
      }),
    );
  }

  const corsOriginsRaw =
    configService.get<string>('CORS_ORIGINS') ?? 'http://localhost:4200';
  const allowedOrigins = corsOriginsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  if (!isProduction) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('ADM Family Visit API')
      .setDescription('Multi-batch event information & management platform API')
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = Number(configService.get<string>('APP_PORT') ?? 3000);
  await app.listen(Number.isFinite(port) && port > 0 ? port : 3000);
}

await bootstrap();
