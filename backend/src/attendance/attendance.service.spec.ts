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
    find: vi.fn().mockResolvedValue([]),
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

  it('returns lunchScans filtered to lunch checkpoint in getSummary', async () => {
    const { service, usersRepository, scansRepository } = createMocks();

    vi.mocked(scansRepository.find).mockResolvedValue([
      {
        id: 2,
        userId: 10,
        batchId: 1,
        checkpoint: 'lunch',
        adultCount: 2,
        childCount: 1,
        scannedAt: new Date('2026-12-15T12:15:00Z'),
        user: { username: '15080', name: 'Anggun' } as UserEntity,
        batch: { code: 'BATCH-01-A' } as BatchEntity,
      } as AttendanceScanEntity,
      {
        id: 1,
        userId: 10,
        batchId: 1,
        checkpoint: 'registrasi',
        adultCount: 2,
        childCount: 1,
        scannedAt: new Date('2026-12-15T08:00:00Z'),
        user: { username: '15080', name: 'Anggun' } as UserEntity,
        batch: { code: 'BATCH-01-A' } as BatchEntity,
      } as AttendanceScanEntity,
    ]);
    vi.mocked(usersRepository.find).mockResolvedValue([
      {
        id: 10,
        username: '15080',
        name: 'Anggun',
        batchId: 1,
      } as UserEntity,
      {
        id: 11,
        username: '24144',
        name: 'Rino',
        batchId: 1,
      } as UserEntity,
    ]);

    const summary = await service.getSummary();
    expect(summary.registrasiCount).toBe(1);
    expect(summary.registrasiScans).toHaveLength(1);
    expect(summary.registrasiScans[0]?.checkpoint).toBe('registrasi');
    expect(summary.lunchCount).toBe(1);
    expect(summary.lunchScans).toHaveLength(1);
    expect(summary.lunchScans[0]?.checkpoint).toBe('lunch');
    expect(summary.lunchScans[0]?.username).toBe('15080');
    expect(summary.unregisteredParticipants).toHaveLength(1);
    expect(summary.unregisteredParticipants[0]?.username).toBe('24144');
    expect(summary.unclaimedLunchParticipants).toHaveLength(1);
    expect(summary.unclaimedLunchParticipants[0]?.username).toBe('24144');
    expect(summary.recentScans).toHaveLength(2);
  });

  it('includes unregistered participant names in getBatchReport', async () => {
    const {
      service,
      usersRepository,
      childrenRepository,
      batchesRepository,
      scansRepository,
    } = createMocks();

    vi.mocked(batchesRepository.find).mockResolvedValue([
      {
        id: 1,
        code: 'BATCH-01-A',
        name: 'Batch 1 A',
        visitDate: '2026-12-15',
        startTime: '08:00',
        endTime: '10:00',
        location: 'Plant',
        status: 'open',
        quota: 10,
      } as BatchEntity,
    ]);
    vi.mocked(usersRepository.find).mockResolvedValue([
      {
        id: 10,
        username: '15080',
        name: 'Anggun',
        batchId: 1,
      } as UserEntity,
      {
        id: 11,
        username: '24144',
        name: 'Rino',
        batchId: 1,
      } as UserEntity,
    ]);
    vi.mocked(childrenRepository.find).mockResolvedValue([]);
    vi.mocked(scansRepository.find).mockResolvedValue([
      {
        id: 1,
        userId: 10,
        batchId: 1,
        checkpoint: 'registrasi',
        adultCount: 2,
        childCount: 0,
        scannedAt: new Date(),
      } as AttendanceScanEntity,
    ]);

    const report = await service.getBatchReport();

    expect(report.batches[0]?.unregisteredCount).toBe(1);
    expect(report.batches[0]?.unregisteredParticipants).toEqual([
      { id: 11, username: '24144', name: 'Rino', wa: null },
    ]);
  });

  it('rejects preview and scan when participant belongs to a different batch than selected session', async () => {
    const { service, usersRepository, batchesRepository } = createMocks();

    vi.mocked(usersRepository.findOne).mockResolvedValue({
      id: 10,
      username: '15080',
      name: 'Anggun',
      qrToken: 'qr-15080',
      batchId: 2,
      isActive: true,
    } as UserEntity);
    vi.mocked(batchesRepository.findOne)
      .mockResolvedValueOnce({
        id: 1,
        code: 'BATCH-01-A',
        status: 'open',
      } as BatchEntity)
      .mockResolvedValueOnce({
        id: 2,
        code: 'BATCH-02-A',
        status: 'open',
      } as BatchEntity)
      .mockResolvedValueOnce({
        id: 1,
        code: 'BATCH-01-A',
        status: 'open',
      } as BatchEntity)
      .mockResolvedValueOnce({
        id: 2,
        code: 'BATCH-02-A',
        status: 'open',
      } as BatchEntity);

    await expect(service.previewByCode('qr-15080', 1)).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.recordScan('qr-15080', 'registrasi', 99, 1)).rejects.toThrow(
      BadRequestException,
    );
  });
});
