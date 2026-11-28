import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { access, mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, posix, resolve, sep } from 'node:path';
import type {
  StorageProvider,
  StorageUploadInput,
  StoredObject,
} from './storage.interface.js';

const ALLOWED_MIME_EXTENSIONS: Record<string, string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
  'application/pdf': ['.pdf'],
};

const DEFAULT_MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

/** Local filesystem implementation of {@link StorageProvider} for P0 media uploads. */
@Injectable()
export class LocalStorageProvider implements StorageProvider {
  private readonly rootDir: string;
  private readonly publicBaseUrl: string;
  private readonly maxBytes: number;

  constructor(private readonly configService: ConfigService) {
    const configuredPath =
      this.configService.get<string>('STORAGE_LOCAL_PATH') ?? './uploads';
    this.rootDir = resolve(configuredPath);
    const baseUrl =
      this.configService.get<string>('STORAGE_PUBLIC_BASE_URL') ??
      'http://localhost:3000/uploads';
    this.publicBaseUrl = baseUrl.replace(/\/+$/, '');
    const maxBytesRaw = Number(
      this.configService.get<string>('STORAGE_MAX_FILE_BYTES') ??
        DEFAULT_MAX_FILE_BYTES,
    );
    this.maxBytes =
      Number.isFinite(maxBytesRaw) && maxBytesRaw > 0
        ? maxBytesRaw
        : DEFAULT_MAX_FILE_BYTES;
  }

  async upload(input: StorageUploadInput): Promise<StoredObject> {
    this.validateInput(input);

    const safeFolder = this.sanitizeFolder(input.folder);
    const ext = this.resolveExtension(input.mimeType, input.originalName);
    const fileName = `${randomUUID()}${ext}`;
    const storageKey = safeFolder ? posix.join(safeFolder, fileName) : fileName;
    const targetPath = this.resolveSafePath(storageKey);

    await mkdir(resolve(targetPath, '..'), { recursive: true });
    await writeFile(targetPath, input.buffer);

    return {
      storageKey,
      originalName: input.originalName,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      publicUrl: this.getPublicUrl(storageKey),
    };
  }

  async delete(storageKey: string): Promise<void> {
    const targetPath = this.resolveSafePath(storageKey);
    try {
      await unlink(targetPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return;
      }
      throw error;
    }
  }

  getPublicUrl(storageKey: string): string {
    const normalized = this.normalizeStorageKey(storageKey);
    return `${this.publicBaseUrl}/${normalized}`;
  }

  async exists(storageKey: string): Promise<boolean> {
    const targetPath = this.resolveSafePath(storageKey);
    try {
      await access(targetPath);
      return true;
    } catch {
      return false;
    }
  }

  private validateInput(input: StorageUploadInput): void {
    if (!input.buffer || input.buffer.length === 0 || input.sizeBytes <= 0) {
      throw new BadRequestException('Uploaded file must not be empty');
    }
    if (input.sizeBytes > this.maxBytes || input.buffer.length > this.maxBytes) {
      throw new BadRequestException(
        `File size exceeds maximum limit of ${this.maxBytes} bytes`,
      );
    }
    if (!ALLOWED_MIME_EXTENSIONS[input.mimeType]) {
      throw new BadRequestException(
        `Unsupported file MIME type: ${input.mimeType}`,
      );
    }
  }

  private resolveExtension(mimeType: string, originalName: string): string {
    const allowedExts = ALLOWED_MIME_EXTENSIONS[mimeType];
    const originalExt = extname(originalName).toLowerCase();
    if (originalExt && allowedExts.includes(originalExt)) {
      return originalExt;
    }
    return allowedExts[0];
  }

  private sanitizeFolder(folder?: string): string {
    if (!folder) return '';
    const cleaned = folder
      .replace(/\\/g, '/')
      .split('/')
      .filter((segment) => segment.length > 0 && segment !== '.' && segment !== '..')
      .map((segment) => segment.replace(/[^a-zA-Z0-9_-]/g, ''))
      .filter((segment) => segment.length > 0);
    return cleaned.join('/');
  }

  private normalizeStorageKey(storageKey: string): string {
    const cleaned = storageKey.replace(/\\/g, '/').replace(/^\/+/, '');
    if (
      !cleaned ||
      cleaned.includes('\0') ||
      cleaned.split('/').some((seg) => seg === '..' || seg === '.')
    ) {
      throw new BadRequestException('Invalid storage key');
    }
    return cleaned;
  }

  private resolveSafePath(storageKey: string): string {
    const normalized = this.normalizeStorageKey(storageKey);
    const resolved = resolve(this.rootDir, normalized);
    const rootWithSep = this.rootDir.endsWith(sep)
      ? this.rootDir
      : `${this.rootDir}${sep}`;
    if (!resolved.startsWith(rootWithSep)) {
      throw new BadRequestException('Invalid storage path traversal attempt');
    }
    return resolved;
  }
}
