import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { AuthSessionEntity } from '../entities/auth-session.entity.js';

@Injectable()
export class AuthSessionsService {
  constructor(
    @InjectRepository(AuthSessionEntity)
    private readonly sessionsRepository: Repository<AuthSessionEntity>,
  ) {}

  async create(
    userId: number,
    jti: string,
    expiresAt: Date,
  ): Promise<AuthSessionEntity> {
    const session = this.sessionsRepository.create({
      userId,
      currentJti: jti,
      expiresAt,
      revokedAt: null,
    });
    return this.sessionsRepository.save(session);
  }

  findById(id: number): Promise<AuthSessionEntity | null> {
    return this.sessionsRepository.findOne({ where: { id } });
  }

  /**
   * Atomically swaps the session's refresh token id. Returns false when the
   * session was revoked, expired, or another request already rotated it.
   */
  async rotate(
    id: number,
    currentJti: string,
    nextJti: string,
    expiresAt: Date,
  ): Promise<boolean> {
    const result = await this.sessionsRepository
      .createQueryBuilder()
      .update(AuthSessionEntity)
      .set({ currentJti: nextJti, expiresAt })
      .where('id = :id', { id })
      .andWhere('current_jti = :currentJti', { currentJti })
      .andWhere('revoked_at IS NULL')
      .andWhere('expires_at > :now', { now: new Date() })
      .execute();
    return (result.affected ?? 0) === 1;
  }

  async revoke(id: number): Promise<void> {
    await this.sessionsRepository.update(
      { id, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  async revokeForUser(id: number, userId: number): Promise<void> {
    await this.sessionsRepository.update(
      { id, userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  async revokeAllForUser(userId: number): Promise<void> {
    await this.sessionsRepository.update(
      { userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  async isActive(id: number, userId: number): Promise<boolean> {
    const session = await this.sessionsRepository.findOne({
      where: { id, userId, revokedAt: IsNull() },
    });
    return Boolean(session && session.expiresAt.getTime() > Date.now());
  }
}
