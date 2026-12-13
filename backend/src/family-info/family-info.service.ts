import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FamilyInfoPageEntity } from './entities/family-info-page.entity.js';

export const MAX_FAMILY_INFO_PAGES = 25;
export const MAX_FAMILY_INFO_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface UploadedImageFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export function detectImageFormat(
  buffer: Buffer,
): { mimeType: string; ext: string } | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', ext: '.jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mimeType: 'image/png', ext: '.png' };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mimeType: 'image/webp', ext: '.webp' };
  }

  return null;
}

@Injectable()
export class FamilyInfoService {
  private readonly uploadsDir = resolve(process.cwd(), 'uploads', 'family-info');

  constructor(
    @InjectRepository(FamilyInfoPageEntity)
    private readonly pagesRepository: Repository<FamilyInfoPageEntity>,
  ) {}

  async listPages(): Promise<FamilyInfoPageEntity[]> {
    return this.pagesRepository.find({
      order: { pageOrder: 'ASC', id: 'ASC' },
    });
  }

  async uploadPage(
    file: UploadedImageFile | undefined,
    title?: string,
  ): Promise<FamilyInfoPageEntity> {
    if (!file || !file.buffer?.length) {
      throw new BadRequestException('File gambar wajib diunggah.');
    }
    if (file.size > MAX_FAMILY_INFO_IMAGE_BYTES) {
      throw new BadRequestException('Ukuran gambar maksimal 5 MB.');
    }

    const detected = detectImageFormat(file.buffer);
    if (!detected) {
      throw new BadRequestException(
        'Format gambar harus JPG, PNG, atau WebP.',
      );
    }

    const existingCount = await this.pagesRepository.count();
    if (existingCount >= MAX_FAMILY_INFO_PAGES) {
      throw new BadRequestException(
        `Maksimal ${MAX_FAMILY_INFO_PAGES} halaman booklet informasi.`,
      );
    }

    mkdirSync(this.uploadsDir, { recursive: true });
    const storedName = `${randomUUID()}${detected.ext}`;
    const absolutePath = join(this.uploadsDir, storedName);
    writeFileSync(absolutePath, file.buffer);

    const safeTitle = title?.trim() ? title.trim().slice(0, 120) : null;
    const originalBase = basename(file.originalname || `halaman${detected.ext}`)
      .replace(/[^\w.\- ()]/g, '_')
      .slice(0, 255);

    const entity = this.pagesRepository.create({
      pageOrder: existingCount + 1,
      title: safeTitle,
      filePath: storedName,
      fileName: originalBase,
      mimeType: detected.mimeType,
    });

    return this.pagesRepository.save(entity);
  }

  async updatePage(
    id: number,
    payload: { title?: string | null; direction?: 'up' | 'down' },
  ): Promise<FamilyInfoPageEntity[]> {
    const pages = await this.listPages();
    const index = pages.findIndex((p) => p.id === id);
    if (index === -1) {
      throw new NotFoundException('Halaman informasi tidak ditemukan.');
    }

    const target = pages[index];
    if (payload.title !== undefined) {
      target.title = payload.title?.trim() ? payload.title.trim().slice(0, 120) : null;
      await this.pagesRepository.save(target);
    }

    if (payload.direction === 'up' && index > 0) {
      const prev = pages[index - 1];
      const tempOrder = prev.pageOrder;
      prev.pageOrder = target.pageOrder;
      target.pageOrder = tempOrder;
      await this.pagesRepository.save([prev, target]);
    } else if (payload.direction === 'down' && index < pages.length - 1) {
      const next = pages[index + 1];
      const tempOrder = next.pageOrder;
      next.pageOrder = target.pageOrder;
      target.pageOrder = tempOrder;
      await this.pagesRepository.save([target, next]);
    }

    return this.listPages();
  }

  async deletePage(id: number): Promise<FamilyInfoPageEntity[]> {
    const target = await this.pagesRepository.findOne({ where: { id } });
    if (!target) {
      throw new NotFoundException('Halaman informasi tidak ditemukan.');
    }

    const filePath = join(this.uploadsDir, target.filePath);
    if (existsSync(filePath)) {
      try {
        unlinkSync(filePath);
      } catch {
        // Ignore file unlink failure
      }
    }

    await this.pagesRepository.delete({ id });

    const remaining = await this.listPages();
    for (let i = 0; i < remaining.length; i++) {
      if (remaining[i].pageOrder !== i + 1) {
        remaining[i].pageOrder = i + 1;
        await this.pagesRepository.save(remaining[i]);
      }
    }

    return this.listPages();
  }

  async resolveImageFile(id: number): Promise<{
    absolutePath: string;
    mimeType: string;
    fileName: string;
  }> {
    const page = await this.pagesRepository.findOne({ where: { id } });
    if (!page) {
      throw new NotFoundException('Halaman informasi tidak ditemukan.');
    }
    const absolutePath = join(this.uploadsDir, page.filePath);
    if (!existsSync(absolutePath)) {
      throw new NotFoundException('File gambar tidak ditemukan di server.');
    }
    return {
      absolutePath,
      mimeType: page.mimeType,
      fileName: page.fileName,
    };
  }
}
