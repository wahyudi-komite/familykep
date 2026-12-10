import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Repository } from 'typeorm';
import { UserEntity } from '../users/entities/user.entity.js';
import { BatchEntity } from './entities/batch.entity.js';

export type BatchDocumentType = 'dispensasi' | 'undangan';

export interface UploadedPdfFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface BatchDocumentMeta {
  fileName: string;
  uploadedAt: Date;
}

export interface MeDocumentsResponse {
  batch: {
    id: number;
    code: string;
    name: string;
    visitDate: string;
    startTime: string;
    endTime: string;
    location: string;
  } | null;
  dispensasi: BatchDocumentMeta | null;
  undangan: BatchDocumentMeta | null;
}

const MAX_PDF_BYTES = 5 * 1024 * 1024;
const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads', 'batches');

export function parseBatchDocumentType(raw: string): BatchDocumentType {
  if (raw === 'dispensasi' || raw === 'undangan') {
    return raw;
  }
  throw new BadRequestException(
    'Jenis dokumen tidak valid. Gunakan "dispensasi" atau "undangan".',
  );
}

function sanitizeOriginalFilename(name: string, fallback: string): string {
  const base = path.basename(name || fallback).replace(/[^\w.\- ]+/g, '_').trim();
  if (!base) {
    return fallback;
  }
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

@Injectable()
export class BatchDocumentsService {
  constructor(
    @InjectRepository(BatchEntity)
    private readonly batchesRepository: Repository<BatchEntity>,
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
  ) {}

  async uploadDocument(
    batchId: number,
    docType: BatchDocumentType,
    file: UploadedPdfFile | undefined,
  ): Promise<BatchEntity> {
    if (!file || !file.buffer || file.size === 0) {
      throw new BadRequestException('File PDF wajib diunggah.');
    }

    if (file.size > MAX_PDF_BYTES) {
      throw new BadRequestException('Ukuran file PDF maksimal 5 MB.');
    }

    if (file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      throw new BadRequestException('File harus berupa dokumen PDF yang valid.');
    }

    const batch = await this.batchesRepository.findOne({
      where: { id: batchId },
    });
    if (!batch) {
      throw new NotFoundException(`Batch #${batchId} tidak ditemukan.`);
    }

    const batchDir = path.join(UPLOADS_ROOT, String(batchId));
    await mkdir(batchDir, { recursive: true });

    const storedRelativePath = path.posix.join(
      String(batchId),
      `${docType}-${Date.now()}-${randomBytes(4).toString('hex')}.pdf`,
    );
    const storedAbsolutePath = path.resolve(UPLOADS_ROOT, storedRelativePath);
    await writeFile(storedAbsolutePath, file.buffer);

    const previousPath =
      docType === 'dispensasi'
        ? batch.dispensasiFilePath
        : batch.undanganFilePath;

    const cleanName = sanitizeOriginalFilename(
      file.originalname,
      `${docType}.pdf`,
    );
    const now = new Date();

    if (docType === 'dispensasi') {
      batch.dispensasiFilePath = storedRelativePath;
      batch.dispensasiFileName = cleanName;
      batch.dispensasiUploadedAt = now;
    } else {
      batch.undanganFilePath = storedRelativePath;
      batch.undanganFileName = cleanName;
      batch.undanganUploadedAt = now;
    }

    const saved = await this.batchesRepository.save(batch);

    if (previousPath && previousPath !== storedRelativePath) {
      await rm(path.resolve(UPLOADS_ROOT, previousPath), { force: true });
    }

    return saved;
  }

  async deleteDocument(
    batchId: number,
    docType: BatchDocumentType,
  ): Promise<BatchEntity> {
    const batch = await this.batchesRepository.findOne({
      where: { id: batchId },
    });
    if (!batch) {
      throw new NotFoundException(`Batch #${batchId} tidak ditemukan.`);
    }

    const existingPath =
      docType === 'dispensasi'
        ? batch.dispensasiFilePath
        : batch.undanganFilePath;

    if (docType === 'dispensasi') {
      batch.dispensasiFilePath = null;
      batch.dispensasiFileName = null;
      batch.dispensasiUploadedAt = null;
    } else {
      batch.undanganFilePath = null;
      batch.undanganFileName = null;
      batch.undanganUploadedAt = null;
    }

    const saved = await this.batchesRepository.save(batch);

    if (existingPath) {
      await rm(path.resolve(UPLOADS_ROOT, existingPath), { force: true });
    }

    return saved;
  }

  async resolveDocumentFile(
    batchId: number,
    docType: BatchDocumentType,
  ): Promise<{ absolutePath: string; fileName: string }> {
    const batch = await this.batchesRepository.findOne({
      where: { id: batchId },
    });
    if (!batch) {
      throw new NotFoundException(`Batch #${batchId} tidak ditemukan.`);
    }

    const relativePath =
      docType === 'dispensasi'
        ? batch.dispensasiFilePath
        : batch.undanganFilePath;
    const fileName =
      (docType === 'dispensasi'
        ? batch.dispensasiFileName
        : batch.undanganFileName) ?? `${docType}.pdf`;

    if (!relativePath) {
      throw new NotFoundException(
        `Dokumen ${docType} belum diunggah untuk batch ini.`,
      );
    }

    const absolutePath = path.resolve(UPLOADS_ROOT, relativePath);
    if (
      !absolutePath.startsWith(UPLOADS_ROOT) ||
      !existsSync(absolutePath)
    ) {
      throw new NotFoundException(
        `File dokumen ${docType} tidak ditemukan di server.`,
      );
    }

    return { absolutePath, fileName };
  }

  async getMeDocuments(userId: number): Promise<MeDocumentsResponse> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      relations: { batch: true },
    });
    if (!user || !user.batch) {
      return {
        batch: null,
        dispensasi: null,
        undangan: null,
      };
    }

    const batch = user.batch;
    return {
      batch: {
        id: batch.id,
        code: batch.code,
        name: batch.name,
        visitDate: batch.visitDate,
        startTime: batch.startTime,
        endTime: batch.endTime,
        location: batch.location,
      },
      dispensasi:
        batch.dispensasiFilePath && batch.dispensasiFileName && batch.dispensasiUploadedAt
          ? {
              fileName: batch.dispensasiFileName,
              uploadedAt: batch.dispensasiUploadedAt,
            }
          : null,
      undangan:
        batch.undanganFilePath && batch.undanganFileName && batch.undanganUploadedAt
          ? {
              fileName: batch.undanganFileName,
              uploadedAt: batch.undanganUploadedAt,
            }
          : null,
    };
  }

  async resolveMeDocumentFile(
    userId: number,
    docType: BatchDocumentType,
  ): Promise<{ absolutePath: string; fileName: string }> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
    });
    if (!user || !user.batchId) {
      throw new NotFoundException('Anda belum terdaftar pada batch mana pun.');
    }

    return this.resolveDocumentFile(user.batchId, docType);
  }
}
