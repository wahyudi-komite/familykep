import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { DataSource, Repository } from 'typeorm';
import { vi } from 'vitest';
import { BatchRundownEntity } from './entities/batch-rundown.entity.js';
import type { BatchEntity } from './entities/batch.entity.js';
import { RundownService } from './rundown.service.js';

function createMocks() {
  const batchesRepository = {
    findOne: vi.fn(),
  } as unknown as Repository<BatchEntity>;

  const rundownsRepository = {
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn((data: Partial<BatchRundownEntity>) => ({
      id: 1,
      ...data,
    })),
    save: vi.fn(async (item: BatchRundownEntity) => item),
    remove: vi.fn(async () => undefined),
    delete: vi.fn(async () => undefined),
  } as unknown as Repository<BatchRundownEntity>;

  const txRepo = {
    delete: vi.fn(async () => undefined),
    create: vi.fn((data: Partial<BatchRundownEntity>) => ({ ...data })),
    save: vi.fn(async (items: BatchRundownEntity[]) => items),
    find: vi.fn(async () => []),
  };

  const dataSource = {
    transaction: vi.fn(
      async (cb: (manager: { getRepository: () => typeof txRepo }) => unknown) =>
        cb({ getRepository: () => txRepo }),
    ),
  } as unknown as DataSource;

  const service = new RundownService(
    batchesRepository,
    rundownsRepository,
    dataSource,
  );

  return { service, batchesRepository, rundownsRepository, txRepo };
}

describe('RundownService', () => {
  it('lists rundown items ordered by startTime', async () => {
    const { service, batchesRepository, rundownsRepository } = createMocks();
    vi.mocked(batchesRepository.findOne).mockResolvedValue({ id: 1 } as BatchEntity);
    vi.mocked(rundownsRepository.find).mockResolvedValue([
      { id: 1, startTime: '08:00', title: 'Registrasi' } as BatchRundownEntity,
    ]);

    const result = await service.findByBatch(1);
    expect(result).toHaveLength(1);
    expect(rundownsRepository.find).toHaveBeenCalledWith({
      where: { batchId: 1 },
      order: { startTime: 'ASC', id: 'ASC' },
    });
  });

  it('rejects creating rundown when endTime < startTime', async () => {
    const { service, batchesRepository } = createMocks();
    vi.mocked(batchesRepository.findOne).mockResolvedValue({ id: 1 } as BatchEntity);

    await expect(
      service.create(1, {
        title: 'Tur Plant',
        startTime: '11:00',
        endTime: '10:00',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('throws 404 when batch is not found', async () => {
    const { service, batchesRepository } = createMocks();
    vi.mocked(batchesRepository.findOne).mockResolvedValue(null);

    await expect(service.findByBatch(999)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('updates and deletes an existing rundown item', async () => {
    const { service, batchesRepository, rundownsRepository } = createMocks();
    vi.mocked(batchesRepository.findOne).mockResolvedValue({ id: 1 } as BatchEntity);
    const existing = {
      id: 5,
      batchId: 1,
      title: 'Pembukaan',
      startTime: '08:00',
      endTime: '09:00',
    } as BatchRundownEntity;
    vi.mocked(rundownsRepository.findOne).mockResolvedValue(existing);

    const updated = await service.update(1, 5, { title: 'Opening Ceremony' });
    expect(updated.title).toBe('Opening Ceremony');

    const deleted = await service.remove(1, 5);
    expect(deleted).toEqual({ deleted: true, id: 5 });
  });

  it('rejects copying rundown from self or empty source batch', async () => {
    const { service, batchesRepository, rundownsRepository } = createMocks();
    await expect(service.copyFromBatch(1, 1)).rejects.toBeInstanceOf(
      BadRequestException,
    );

    vi.mocked(batchesRepository.findOne).mockResolvedValue({ id: 1 } as BatchEntity);
    vi.mocked(rundownsRepository.find).mockResolvedValue([]);
    await expect(service.copyFromBatch(2, 1)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('copies rundown snapshot in a transaction replacing target items', async () => {
    const { service, batchesRepository, rundownsRepository, txRepo } =
      createMocks();
    vi.mocked(batchesRepository.findOne).mockResolvedValue({ id: 1 } as BatchEntity);
    const srcItems = [
      {
        id: 1,
        batchId: 1,
        title: 'Registrasi',
        description: 'Lobby',
        startTime: '08:00',
        endTime: '08:30',
        pic: 'Panitia',
        location: 'Lobby',
      } as BatchRundownEntity,
    ];
    vi.mocked(rundownsRepository.find).mockResolvedValue(srcItems);
    vi.mocked(txRepo.find).mockResolvedValue([
      { ...srcItems[0], id: 10, batchId: 2 },
    ]);

    const copied = await service.copyFromBatch(2, 1);
    expect(txRepo.delete).toHaveBeenCalledWith({ batchId: 2 });
    expect(txRepo.save).toHaveBeenCalledTimes(1);
    expect(copied[0].batchId).toBe(2);
    expect(copied[0].startTime).toBe('08:00');
  });
});
