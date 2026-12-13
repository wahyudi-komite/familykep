import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import type { FamilyInfoPageEntity } from './entities/family-info-page.entity.js';
import {
  detectImageFormat,
  FamilyInfoService,
  MAX_FAMILY_INFO_PAGES,
} from './family-info.service.js';

describe('FamilyInfoService', () => {
  it('detects JPEG, PNG, and WebP magic bytes and rejects invalid files', () => {
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = Buffer.from('RIFF0000WEBP', 'ascii');
    const pdf = Buffer.from('%PDF-1.4....', 'ascii');

    expect(detectImageFormat(jpg)).toEqual({ mimeType: 'image/jpeg', ext: '.jpg' });
    expect(detectImageFormat(png)).toEqual({ mimeType: 'image/png', ext: '.png' });
    expect(detectImageFormat(webp)).toEqual({ mimeType: 'image/webp', ext: '.webp' });
    expect(detectImageFormat(pdf)).toBeNull();
  });

  it('rejects upload when max 25 pages reached', async () => {
    const repo = {
      count: vi.fn().mockResolvedValue(MAX_FAMILY_INFO_PAGES),
    } as unknown as Repository<FamilyInfoPageEntity>;
    const service = new FamilyInfoService(repo);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

    await expect(
      service.uploadPage({
        originalname: 'page.png',
        mimetype: 'image/png',
        size: png.length,
        buffer: png,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('swaps pageOrder when moving a page up', async () => {
    const p1 = { id: 1, pageOrder: 1, title: 'Cover' } as FamilyInfoPageEntity;
    const p2 = { id: 2, pageOrder: 2, title: 'Map' } as FamilyInfoPageEntity;
    const repo = {
      find: vi.fn().mockResolvedValue([p1, p2]),
      save: vi.fn().mockResolvedValue([p1, p2]),
    } as unknown as Repository<FamilyInfoPageEntity>;
    const service = new FamilyInfoService(repo);

    await service.updatePage(2, { direction: 'up' });
    expect(p2.pageOrder).toBe(1);
    expect(p1.pageOrder).toBe(2);
  });
});
