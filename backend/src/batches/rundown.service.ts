import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CreateRundownItemDto } from './dto/create-rundown-item.dto.js';
import { UpdateRundownItemDto } from './dto/update-rundown-item.dto.js';
import { BatchRundownEntity } from './entities/batch-rundown.entity.js';
import { BatchEntity } from './entities/batch.entity.js';

@Injectable()
export class RundownService {
  constructor(
    @InjectRepository(BatchEntity)
    private readonly batchesRepository: Repository<BatchEntity>,
    @InjectRepository(BatchRundownEntity)
    private readonly rundownsRepository: Repository<BatchRundownEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async findByBatch(batchId: number): Promise<BatchRundownEntity[]> {
    await this.ensureBatchExists(batchId);
    return this.rundownsRepository.find({
      where: { batchId },
      order: { startTime: 'ASC', id: 'ASC' },
    });
  }

  async create(
    batchId: number,
    dto: CreateRundownItemDto,
  ): Promise<BatchRundownEntity> {
    await this.ensureBatchExists(batchId);
    this.assertValidTimeRange(dto.startTime, dto.endTime);

    const item = this.rundownsRepository.create({
      batchId,
      title: dto.title.trim(),
      description: dto.description?.trim() || null,
      startTime: dto.startTime,
      endTime: dto.endTime,
      pic: dto.pic?.trim() || null,
      location: dto.location?.trim() || null,
    });

    return this.rundownsRepository.save(item);
  }

  async update(
    batchId: number,
    rundownId: number,
    dto: UpdateRundownItemDto,
  ): Promise<BatchRundownEntity> {
    await this.ensureBatchExists(batchId);
    const item = await this.rundownsRepository.findOne({
      where: { id: rundownId, batchId },
    });
    if (!item) {
      throw new NotFoundException(
        `Item rundown #${rundownId} pada batch #${batchId} tidak ditemukan`,
      );
    }

    const nextStart = dto.startTime ?? item.startTime;
    const nextEnd = dto.endTime ?? item.endTime;
    this.assertValidTimeRange(nextStart, nextEnd);

    if (dto.title !== undefined) item.title = dto.title.trim();
    if (dto.description !== undefined) {
      item.description = dto.description ? dto.description.trim() : null;
    }
    item.startTime = nextStart;
    item.endTime = nextEnd;
    if (dto.pic !== undefined) {
      item.pic = dto.pic ? dto.pic.trim() : null;
    }
    if (dto.location !== undefined) {
      item.location = dto.location ? dto.location.trim() : null;
    }

    return this.rundownsRepository.save(item);
  }

  async remove(
    batchId: number,
    rundownId: number,
  ): Promise<{ deleted: true; id: number }> {
    await this.ensureBatchExists(batchId);
    const item = await this.rundownsRepository.findOne({
      where: { id: rundownId, batchId },
    });
    if (!item) {
      throw new NotFoundException(
        `Item rundown #${rundownId} pada batch #${batchId} tidak ditemukan`,
      );
    }
    await this.rundownsRepository.remove(item);
    return { deleted: true, id: rundownId };
  }

  async copyFromBatch(
    targetBatchId: number,
    sourceBatchId: number,
  ): Promise<BatchRundownEntity[]> {
    if (targetBatchId === sourceBatchId) {
      throw new BadRequestException(
        'Batch sumber dan tujuan salin tidak boleh sama',
      );
    }

    await this.ensureBatchExists(targetBatchId);
    await this.ensureBatchExists(sourceBatchId);

    const sourceItems = await this.rundownsRepository.find({
      where: { batchId: sourceBatchId },
      order: { startTime: 'ASC', id: 'ASC' },
    });

    if (sourceItems.length === 0) {
      throw new BadRequestException(
        'Batch sumber belum memiliki item rundown untuk disalin',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(BatchRundownEntity);
      await repo.delete({ batchId: targetBatchId });

      const clones = sourceItems.map((src) =>
        repo.create({
          batchId: targetBatchId,
          title: src.title,
          description: src.description,
          startTime: src.startTime,
          endTime: src.endTime,
          pic: src.pic,
          location: src.location,
        }),
      );

      await repo.save(clones);
      return repo.find({
        where: { batchId: targetBatchId },
        order: { startTime: 'ASC', id: 'ASC' },
      });
    });
  }

  private async ensureBatchExists(batchId: number): Promise<void> {
    const exists = await this.batchesRepository.findOne({
      where: { id: batchId },
      select: { id: true },
    });
    if (!exists) {
      throw new NotFoundException(`Batch #${batchId} tidak ditemukan`);
    }
  }

  private assertValidTimeRange(startTime: string, endTime: string): void {
    if (endTime < startTime) {
      throw new BadRequestException(
        'Jam selesai tidak boleh lebih awal dari jam mulai',
      );
    }
  }
}
