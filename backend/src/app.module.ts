import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminScopesModule } from './admin-scopes/admin-scopes.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuditLogsModule } from './audit-logs/audit-logs.module.js';
import { AuthModule } from './auth/auth.module.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { RolesGuard } from './auth/guards/roles.guard.js';
import { BatchesModule } from './batches/batches.module.js';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { ContentResolutionModule } from './content-resolution/content-resolution.module.js';
import { buildDatabaseOptions } from './database/database.config.js';
import { PlatformSettingsModule } from './platform-settings/platform-settings.module.js';
import { PublicModule } from './public/public.module.js';
import { RolesModule } from './roles/roles.module.js';
import { StorageModule } from './storage/storage.module.js';
import { SubBatchesModule } from './sub-batches/sub-batches.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
    }),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60000,
        limit: 100,
      },
    ]),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        buildDatabaseOptions({
          NODE_ENV: configService.get<string>('NODE_ENV'),
          DB_HOST: configService.get<string>('DB_HOST'),
          DB_PORT: configService.get<string>('DB_PORT'),
          DB_USERNAME: configService.get<string>('DB_USERNAME'),
          DB_PASSWORD: configService.get<string>('DB_PASSWORD'),
          DB_NAME: configService.get<string>('DB_NAME'),
        }),
    }),
    StorageModule,
    AuditLogsModule,
    PlatformSettingsModule,
    ContentResolutionModule,
    RolesModule,
    UsersModule,
    AuthModule,
    BatchesModule,
    SubBatchesModule,
    AdminScopesModule,
    PublicModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
