import { BadRequestException, ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import type { BatchEntity } from '../batches/entities/batch.entity.js';
import type { UserChildEntity } from '../users/entities/user-child.entity.js';
import type { UserEntity } from '../users/entities/user.entity.js';
import { AttendanceService } from './attendance.service.js';
import type { AttendanceScanEntity } from './entities/attendance-scan.entity.js';

function createMocks() {
  const usersRepository = {
    find: vi.fn().mockResolvedValue([]),
    findOne: vi.fn(),
    update: vi.fn(),
  } as unknown as Repository<UserEntity>;

  const childrenRepository = {
    find: vi.fn(),
  } as unknown as Repository<UserChildEntity>;

  const batchesRepository = {
    findOne: vi.fn(),
  } as unknown as Repository<BatchEntity>;

  const scansRepository = {
    find: vi.fn(),
    create: vi.fn((val: Partial<AttendanceScanEntity>) => val),
    save: vi.fn((val: Partial<AttendanceScanEntity>) =>
      Promise.resolve({ id: 1, scannedAt: new Date(), ...val }),
    ),
  } as unknown as Repository<AttendanceScanEntity>;

  const service = new AttendanceService(
    usersRepository,
    childrenRepository,
    batchesRepository,
    scansRepository,
  );

  return {
    service,
    usersRepository,
    childrenRepository,
    batchesRepository,
    scansRepository,
  };
}

describe('AttendanceService', () => {
  it('blocks lunch scan if registrasi has not been scanned yet', async () => {
    const { service, usersRepository, childrenRepository, batchesRepository, scansRepository } =
      createMocks();

    vi.mocked(usersRepository.findOne).mockResolvedValue({
      id: 10,
      username: '15080',
      name: 'Anggun Wicaksono',
      familyStatus: 'K01 - Menikah anak 1',
      qrToken: 'qr-15080',
      batchId: 1,
      isActive: true,
    } as UserEntity);
    vi.mocked(childrenRepository.find).mockResolvedValue([
      { id: 1, childOrder: 1, name: 'Habiib', ageRange: '11 - 15 Tahun', isAdultPortion: true },
    ] as UserChildEntity[]);
    vi.mocked(batchesRepository.findOne).mockResolvedValue({
      id: 1,
      code: 'BATCH-01-A',
      name: 'Batch 1 A',
    } as BatchEntity);
    vi.mocked(scansRepository.find).mockResolvedValue([]);

    await expect(service.recordScan('qr-15080', 'lunch', 1)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('records registrasi scan with computed adult and child counts', async () => {
    const { service, usersRepository, childrenRepository, batchesRepository, scansRepository } =
      createMocks();

    vi.mocked(usersRepository.findOne).mockResolvedValue({
      id: 11,
      username: '24144',
      name: 'Rino pamungkas',
      familyStatus: 'K01 - Menikah anak 1',
      qrToken: 'qr-24144',
      batchId: 1,
      isActive: true,
    } as UserEntity);
    vi.mocked(childrenRepository.find).mockResolvedValue([
      { id: 2, childOrder: 1, name: 'Magenta', ageRange: '6 - 10 Tahun', isAdultPortion: false },
    ] as UserChildEntity[]);
    vi.mocked(batchesRepository.findOne).mockResolvedValue({
      id: 1,
      code: 'BATCH-01-A',
      name: 'Batch 1 A',
    } as BatchEntity);
    vi.mocked(scansRepository.find)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: 1,
          checkpoint: 'registrasi',
          adultCount: 2,
          childCount: 1,
          scannedAt: new Date(),
        } as AttendanceScanEntity,
      ]);

    const result = await service.recordScan('qr-24144', 'registrasi', 99);
    expect(result.scan.adultCount).toBe(2);
    expect(result.scan.childCount).toBe(1);
    expect(result.snapshot.canScanLunch).toBe(true);
  });

  it('rejects duplicate registrasi scan with ConflictException', async () => {
    const { service, usersRepository, childrenRepository, batchesRepository, scansRepository } =
      createMocks();

    vi.mocked(usersRepository.findOne).mockResolvedValue({
      id: 11,
      username: '24144',
      name: 'Rino pamungkas',
      familyStatus: 'K01 - Menikah anak 1',
      qrToken: 'qr-24144',
      batchId: 1,
      isActive: true,
    } as UserEntity);
    vi.mocked(childrenRepository.find).mockResolvedValue([]);
    vi.mocked(batchesRepository.findOne).mockResolvedValue({
      id: 1,
      code: 'BATCH-01-A',
    } as BatchEntity);
    vi.mocked(scansRepository.find).mockResolvedValue([
      {
        id: 1,
        checkpoint: 'registrasi',
        adultCount: 2,
        childCount: 0,
        scannedAt: new Date(),
      } as AttendanceScanEntity,
    ]);

    await expect(service.recordScan('qr-24144', 'registrasi', 99)).rejects.toThrow(
      ConflictException,
    );
  });
});
