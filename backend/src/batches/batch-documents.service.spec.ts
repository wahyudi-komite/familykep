import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { UserEntity } from '../users/entities/user.entity.js';
import {
  BatchDocumentsService,
  parseBatchDocumentType,
} from './batch-documents.service.js';
import type { BatchEntity } from './entities/batch.entity.js';

function createMocks() {
  const batchesRepository = {
    findOne: vi.fn(),
    save: vi.fn((entity: BatchEntity) => Promise.resolve(entity)),
  } as unknown as Repository<BatchEntity>;

  const usersRepository = {
    findOne: vi.fn(),
  } as unknown as Repository<UserEntity>;

  const service = new BatchDocumentsService(
    batchesRepository,
    usersRepository,
  );

  return { service, batchesRepository, usersRepository };
}

describe('BatchDocumentsService', () => {
  it('validates document type parameter', () => {
    expect(parseBatchDocumentType('dispensasi')).toBe('dispensasi');
    expect(parseBatchDocumentType('undangan')).toBe('undangan');
    expect(() => parseBatchDocumentType('other')).toThrow(BadRequestException);
  });

  it('rejects non-PDF files', async () => {
    const { service } = createMocks();

    await expect(
      service.uploadDocument(1, 'dispensasi', {
        originalname: 'fake.pdf',
        mimetype: 'application/pdf',
        size: 16,
        buffer: Buffer.from('NOT_A_PDF_FILE!!'),
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects files larger than 5 MB', async () => {
    const { service } = createMocks();

    await expect(
      service.uploadDocument(1, 'undangan', {
        originalname: 'huge.pdf',
        mimetype: 'application/pdf',
        size: 5 * 1024 * 1024 + 1,
        buffer: Buffer.from('%PDF-1.7'),
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('returns null document metadata when user has no batch', async () => {
    const { service, usersRepository } = createMocks();
    vi.mocked(usersRepository.findOne).mockResolvedValue({
      id: 10,
      batch: null,
    } as UserEntity);

    const res = await service.getMeDocuments(10);
    expect(res).toEqual({
      batch: null,
      dispensasi: null,
      undangan: null,
    });
  });

  it('throws NotFoundException when resolving missing participant document', async () => {
    const { service, usersRepository } = createMocks();
    vi.mocked(usersRepository.findOne).mockResolvedValue({
      id: 10,
      batchId: null,
    } as UserEntity);

    await expect(
      service.resolveMeDocumentFile(10, 'dispensasi'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
