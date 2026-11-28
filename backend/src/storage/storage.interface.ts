export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');

export interface StorageUploadInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  folder?: string;
}

export interface StoredObject {
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  publicUrl: string;
}

/**
 * Storage abstraction allowing P0 local filesystem persistence and future
 * Cloudflare R2 migration without altering domain services.
 */
export interface StorageProvider {
  upload(input: StorageUploadInput): Promise<StoredObject>;
  delete(storageKey: string): Promise<void>;
  getPublicUrl(storageKey: string): string;
  exists(storageKey: string): Promise<boolean>;
}
