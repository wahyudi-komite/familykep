import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LocalStorageProvider } from './local-storage.provider.js';
import { STORAGE_PROVIDER } from './storage.interface.js';

@Global()
@Module({
  providers: [
    LocalStorageProvider,
    {
      provide: STORAGE_PROVIDER,
      inject: [ConfigService, LocalStorageProvider],
      useFactory: (
        configService: ConfigService,
        localProvider: LocalStorageProvider,
      ) => {
        const driver = (
          configService.get<string>('STORAGE_DRIVER') ?? 'local'
        ).toLowerCase();
        if (driver === 'local') {
          return localProvider;
        }
        throw new Error(
          `Unsupported STORAGE_DRIVER "${driver}". Only "local" is implemented in P0.`,
        );
      },
    },
  ],
  exports: [STORAGE_PROVIDER],
})
export class StorageModule {}
