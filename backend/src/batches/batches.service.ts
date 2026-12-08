import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateBatchDto } from './dto/create-batch.dto.js';
import { UpdateBatchDto } from './dto/update-batch.dto.js';
import { BatchEntity } from './entities/batch.entity.js';

@Injectable()
export class BatchesService {
  constructor(
    @InjectRepository(BatchEntity)
    private readonly batchesRepository: Repository<BatchEntity>,
  ) {}

  findAll(): Promise<BatchEntity[]> {
    return this.batchesRepository.find({
      order: { visitDate: 'ASC', startTime: 'ASC', id: 'DESC' },
    });
  }

  async create(dto: CreateBatchDto): Promise<BatchEntity> {
    const normalizedCode = dto.code.trim().toUpperCase();
    const existing = await this.batchesRepository.findOne({
      where: { code: normalizedCode },
    });
    if (existing) {
      throw new ConflictException(
        `Kode batch "${normalizedCode}" sudah digunakan`,
      );
    }

    const entity = this.batchesRepository.create({
      code: normalizedCode,
      name: dto.name.trim(),
      visitDate: dto.visitDate,
      startTime: dto.startTime,
      endTime: dto.endTime,
      quota: dto.quota,
      location: dto.location?.trim() || 'ADM Engine Plant',
      status: dto.status ?? 'open',
      notes: dto.notes?.trim() || null,
    });

    return this.batchesRepository.save(entity);
  }

  async update(id: number, dto: UpdateBatchDto): Promise<BatchEntity> {
    const batch = await this.batchesRepository.findOne({ where: { id } });
    if (!batch) {
      throw new NotFoundException(`Batch #${id} tidak ditemukan`);
    }

    if (dto.name !== undefined) batch.name = dto.name.trim();
    if (dto.visitDate !== undefined) batch.visitDate = dto.visitDate;
    if (dto.startTime !== undefined) batch.startTime = dto.startTime;
    if (dto.endTime !== undefined) batch.endTime = dto.endTime;
    if (dto.quota !== undefined) batch.quota = dto.quota;
    if (dto.location !== undefined) {
      batch.location = dto.location.trim() || 'ADM Engine Plant';
    }
    if (dto.status !== undefined) batch.status = dto.status;
    if (dto.notes !== undefined) {
      batch.notes = dto.notes ? dto.notes.trim() : null;
    }

    return this.batchesRepository.save(batch);
  }

  async remove(id: number): Promise<{ deleted: true; id: number }> {
    const batch = await this.batchesRepository.findOne({ where: { id } });
    if (!batch) {
      throw new NotFoundException(`Batch #${id} tidak ditemukan`);
    }
    await this.batchesRepository.remove(batch);
    return { deleted: true, id };
  }
}
