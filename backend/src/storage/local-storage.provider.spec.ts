import { BadRequestException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LocalStorageProvider } from './local-storage.provider.js';

describe('LocalStorageProvider', () => {
  let tempDir: string;
  let provider: LocalStorageProvider;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'adm-fv-storage-'));
    const configService = {
      get: (key: string) => {
        if (key === 'STORAGE_LOCAL_PATH') return tempDir;
        if (key === 'STORAGE_PUBLIC_BASE_URL') return 'http://localhost:3000/uploads';
        if (key === 'STORAGE_MAX_FILE_BYTES') return '1024';
        return undefined;
      },
    } as unknown as ConfigService;

    provider = new LocalStorageProvider(configService);
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('uploads, checks existence, generates URL, and deletes files', async () => {
    const stored = await provider.upload({
      buffer: Buffer.from('fake-png-content'),
      originalName: 'route-map.png',
      mimeType: 'image/png',
      sizeBytes: 16,
      folder: 'routes',
    });

    expect(stored.storageKey).toMatch(/^routes\/.+\.png$/);
    expect(stored.publicUrl).toBe(
      `http://localhost:3000/uploads/${stored.storageKey}`,
    );
    await expect(provider.exists(stored.storageKey)).resolves.toBe(true);

    await provider.delete(stored.storageKey);
    await expect(provider.exists(stored.storageKey)).resolves.toBe(false);
  });

  it('rejects unsupported MIME types and oversized uploads', async () => {
    await expect(
      provider.upload({
        buffer: Buffer.from('alert(1)'),
        originalName: 'evil.html',
        mimeType: 'text/html',
        sizeBytes: 8,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      provider.upload({
        buffer: Buffer.alloc(2048, 1),
        originalName: 'big.png',
        mimeType: 'image/png',
        sizeBytes: 2048,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks path traversal attempts', async () => {
    await expect(provider.exists('../../secret.txt')).rejects.toThrow(
      BadRequestException,
    );
  });
});
