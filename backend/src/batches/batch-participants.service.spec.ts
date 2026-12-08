import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import type { Repository } from 'typeorm';
import { vi } from 'vitest';
import type { UserEntity } from '../users/entities/user.entity.js';
import { BatchParticipantsService } from './batch-participants.service.js';
import type { BatchRundownEntity } from './entities/batch-rundown.entity.js';
import type { BatchEntity } from './entities/batch.entity.js';

function createMocks() {
  const batchesRepository = {
    findOne: vi.fn(),
  } as unknown as Repository<BatchEntity>;

  const usersRepository = {
    find: vi.fn(),
    findOne: vi.fn(),
    count: vi.fn(),
    save: vi.fn(async (u: UserEntity) => u),
  } as unknown as Repository<UserEntity>;

  const rundownsRepository = {
    find: vi.fn(),
  } as unknown as Repository<BatchRundownEntity>;

  const service = new BatchParticipantsService(
    batchesRepository,
    usersRepository,
    rundownsRepository,
  );

  return { service, batchesRepository, usersRepository, rundownsRepository };
}

describe('BatchParticipantsService', () => {
  it('assigns only active participant users and returns previousBatchId when moving', async () => {
    const { service, batchesRepository, usersRepository } = createMocks();
    vi.mocked(batchesRepository.findOne).mockResolvedValue({
      id: 2,
      quota: 50,
    } as BatchEntity);
    vi.mocked(usersRepository.findOne).mockResolvedValue({
      id: 10,
      username: '23893',
      name: 'Budi',
      isActive: true,
      batchId: 1,
      role: { name: 'participant' },
    } as unknown as UserEntity);
    vi.mocked(usersRepository.count).mockResolvedValue(5);

    const res = await service.assign(2, 10);
    expect(res).toEqual({
      id: 10,
      username: '23893',
      name: 'Budi',
      batchId: 2,
      previousBatchId: 1,
    });
  });

  it('rejects assigning non-participant or inactive user', async () => {
    const { service, batchesRepository, usersRepository } = createMocks();
    vi.mocked(batchesRepository.findOne).mockResolvedValue({
      id: 1,
      quota: 50,
    } as BatchEntity);
    vi.mocked(usersRepository.findOne).mockResolvedValue({
      id: 2,
      isActive: true,
      role: { name: 'admin' },
    } as unknown as UserEntity);

    await expect(service.assign(1, 2)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects assigning when batch quota is full (409)', async () => {
    const { service, batchesRepository, usersRepository } = createMocks();
    vi.mocked(batchesRepository.findOne).mockResolvedValue({
      id: 1,
      quota: 10,
    } as BatchEntity);
    vi.mocked(usersRepository.findOne).mockResolvedValue({
      id: 10,
      isActive: true,
      batchId: null,
      role: { name: 'participant' },
    } as unknown as UserEntity);
    vi.mocked(usersRepository.count).mockResolvedValue(10);

    await expect(service.assign(1, 10)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('unassigns participant or throws 404 when user is not in batch', async () => {
    const { service, batchesRepository, usersRepository } = createMocks();
    vi.mocked(batchesRepository.findOne).mockResolvedValue({ id: 1 } as BatchEntity);
    vi.mocked(usersRepository.findOne).mockResolvedValue(null);

    await expect(service.unassign(1, 99)).rejects.toBeInstanceOf(
      NotFoundException,
    );

    const member = { id: 10, batchId: 1 } as UserEntity;
    vi.mocked(usersRepository.findOne).mockResolvedValue(member);
    const res = await service.unassign(1, 10);
    expect(res).toEqual({ removed: true, id: 10 });
    expect(member.batchId).toBeNull();
  });

  it('returns empty {batch: null, items: []} for /me/rundown when user has no batch', async () => {
    const { service, usersRepository, rundownsRepository } = createMocks();
    vi.mocked(usersRepository.findOne).mockResolvedValue({
      id: 10,
      batch: null,
    } as unknown as UserEntity);

    const res = await service.getMeRundown(10);
    expect(res).toEqual({ batch: null, items: [] });
    expect(rundownsRepository.find).not.toHaveBeenCalled();
  });

  it('returns assigned batch and ordered rundown items for /me/rundown', async () => {
    const { service, usersRepository, rundownsRepository } = createMocks();
    vi.mocked(usersRepository.findOne).mockResolvedValue({
      id: 10,
      batch: {
        id: 2,
        code: 'BATCH-01-B',
        name: 'Batch Siang',
        visitDate: '2026-12-08',
        startTime: '13:00',
        endTime: '16:00',
        location: 'ADM Engine Plant',
      },
    } as unknown as UserEntity);
    vi.mocked(rundownsRepository.find).mockResolvedValue([
      { id: 1, title: 'Tur Plant', startTime: '13:00' } as BatchRundownEntity,
    ]);

    const res = await service.getMeRundown(10);
    expect(res.batch?.code).toBe('BATCH-01-B');
    expect(res.items).toHaveLength(1);
  });
});
