import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from '../users/entities/user.entity.js';
import { BatchRundownEntity } from './entities/batch-rundown.entity.js';
import { BatchEntity } from './entities/batch.entity.js';

export interface ParticipantSummary {
  id: number;
  username: string;
  name: string;
}

export interface BatchParticipantsResponse {
  batchId: number;
  quota: number;
  count: number;
  participants: ParticipantSummary[];
}

export interface AssignParticipantResponse extends ParticipantSummary {
  batchId: number;
  previousBatchId: number | null;
}

export interface MeRundownResponse {
  batch: {
    id: number;
    code: string;
    name: string;
    visitDate: string;
    startTime: string;
    endTime: string;
    location: string;
  } | null;
  items: BatchRundownEntity[];
}

@Injectable()
export class BatchParticipantsService {
  constructor(
    @InjectRepository(BatchEntity)
    private readonly batchesRepository: Repository<BatchEntity>,
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
    @InjectRepository(BatchRundownEntity)
    private readonly rundownsRepository: Repository<BatchRundownEntity>,
  ) {}

  async getForBatch(batchId: number): Promise<BatchParticipantsResponse> {
    const batch = await this.batchesRepository.findOne({
      where: { id: batchId },
    });
    if (!batch) {
      throw new NotFoundException(`Batch #${batchId} tidak ditemukan`);
    }

    const users = await this.usersRepository.find({
      where: { batchId },
      order: { username: 'ASC' },
      select: { id: true, username: true, name: true },
    });

    return {
      batchId: batch.id,
      quota: batch.quota,
      count: users.length,
      participants: users.map((u) => ({
        id: u.id,
        username: u.username,
        name: u.name,
      })),
    };
  }

  async assign(
    batchId: number,
    userId: number,
  ): Promise<AssignParticipantResponse> {
    const batch = await this.batchesRepository.findOne({
      where: { id: batchId },
    });
    if (!batch) {
      throw new NotFoundException(`Batch #${batchId} tidak ditemukan`);
    }

    const user = await this.usersRepository.findOne({
      where: { id: userId },
      relations: { role: true },
    });
    if (!user) {
      throw new NotFoundException(`User #${userId} tidak ditemukan`);
    }

    if (user.role.name.toLowerCase() !== 'participant' || !user.isActive) {
      throw new BadRequestException(
        'Hanya user aktif dengan role participant yang dapat ditugaskan ke batch',
      );
    }

    const previousBatchId = user.batchId ?? null;
    if (previousBatchId !== batchId) {
      const currentCount = await this.usersRepository.count({
        where: { batchId },
      });
      if (currentCount >= batch.quota) {
        throw new ConflictException('Kuota batch penuh');
      }
      user.batchId = batchId;
      await this.usersRepository.save(user);
    }

    return {
      id: user.id,
      username: user.username,
      name: user.name,
      batchId,
      previousBatchId: previousBatchId === batchId ? null : previousBatchId,
    };
  }

  async unassign(
    batchId: number,
    userId: number,
  ): Promise<{ removed: true; id: number }> {
    const batch = await this.batchesRepository.findOne({
      where: { id: batchId },
      select: { id: true },
    });
    if (!batch) {
      throw new NotFoundException(`Batch #${batchId} tidak ditemukan`);
    }

    const user = await this.usersRepository.findOne({
      where: { id: userId, batchId },
    });
    if (!user) {
      throw new NotFoundException(
        `Peserta #${userId} tidak terdaftar pada batch #${batchId}`,
      );
    }

    user.batchId = null;
    await this.usersRepository.save(user);
    return { removed: true, id: userId };
  }

  async getMeRundown(userId: number): Promise<MeRundownResponse> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      relations: { batch: true },
    });

    if (!user?.batch) {
      return { batch: null, items: [] };
    }

    const items = await this.rundownsRepository.find({
      where: { batchId: user.batch.id },
      order: { startTime: 'ASC', id: 'ASC' },
    });

    return {
      batch: {
        id: user.batch.id,
        code: user.batch.code,
        name: user.batch.name,
        visitDate: user.batch.visitDate,
        startTime: user.batch.startTime,
        endTime: user.batch.endTime,
        location: user.batch.location,
      },
      items,
    };
  }
}
