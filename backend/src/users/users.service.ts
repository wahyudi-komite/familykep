import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { UserEntity } from './entities/user.entity.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
  ) {}

  /**
   * Loads a user including credential columns (which are `select: false` by
   * default) and the role/permission graph required by the auth guards.
   */
  findByUsernameWithCredentials(username: string): Promise<UserEntity | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect(['user.password', 'user.salt'])
      .leftJoinAndSelect('user.role', 'role')
      .leftJoinAndSelect('role.permissions', 'permission')
      .where('LOWER(user.username) = LOWER(:username)', { username })
      .getOne();
  }

  findByIdWithCredentials(id: number): Promise<UserEntity | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect(['user.password', 'user.salt'])
      .leftJoinAndSelect('user.role', 'role')
      .leftJoinAndSelect('role.permissions', 'permission')
      .where('user.id = :id', { id })
      .getOne();
  }

  findByIdWithRole(id: number): Promise<UserEntity | null> {
    return this.usersRepository.findOne({
      where: { id },
      relations: { role: { permissions: true } },
    });
  }

  async findActiveById(id: number): Promise<UserEntity | null> {
    const user = await this.findByIdWithRole(id);
    return user?.isActive ? user : null;
  }

  findAllWithRoles(): Promise<UserEntity[]> {
    return this.usersRepository.find({
      relations: { role: { permissions: true }, batch: true },
      order: { username: 'ASC' },
    });
  }

  async recordSuccessfulLogin(id: number): Promise<void> {
    await this.usersRepository
      .createQueryBuilder()
      .update(UserEntity)
      .set({
        lastLoginAt: new Date(),
        loginCount: () => 'login_count + 1',
      })
      .where('id = :id', { id })
      .execute();
  }

  async updatePassword(id: number, passwordHash: string, salt: string): Promise<void> {
    const result = await this.usersRepository
      .createQueryBuilder()
      .update(UserEntity)
      .set({
        password: passwordHash,
        salt,
        cpasswd: 1,
        tokenVersion: () => 'token_version + 1',
      })
      .where('id = :id', { id })
      .execute();
    if (!result.affected) {
      throw new NotFoundException('User not found');
    }
  }

  toAuthenticatedUser(user: UserEntity): AuthenticatedUser {
    return {
      id: user.id,
      username: user.username,
      name: user.name,
      role: {
        id: user.role.id,
        name: user.role.name,
        description: user.role.description,
      },
      permissions: (user.role.permissions ?? []).map(
        (permission) => permission.name,
      ),
      isActive: user.isActive,
      cpasswd: user.cpasswd,
      lastLoginAt: user.lastLoginAt,
      loginCount: user.loginCount,
      subjectType: 'USER',
    };
  }
}
