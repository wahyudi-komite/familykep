import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isAdultAgeRange } from '../attendance/portion-calculator.js';
import { PasswordHashService } from '../auth/services/password-hash.service.js';
import { BatchEntity } from '../batches/entities/batch.entity.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { RoleEntity } from '../roles/entities/role.entity.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ResetUserPasswordDto } from './dto/reset-user-password.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserChildEntity } from './entities/user-child.entity.js';
import { UserEntity } from './entities/user.entity.js';

export const DEFAULT_USER_PASSWORD = 'FamilyKEP';

export interface UserChildSummary {
  id: number;
  childOrder: number;
  name: string;
  ageRange: string;
  isAdultPortion: boolean;
}

export interface UserSummary {
  id: number;
  username: string;
  name: string;
  wa: string | null;
  familyStatus: string | null;
  role: string;
  batchId: number | null;
  batchCode: string | null;
  isActive: boolean;
  cpasswd: number;
  lastLoginAt: Date | null;
  loginCount: number;
  createdAt: Date;
  children?: UserChildSummary[];
}

interface Actor {
  id: number;
  roleName: string;
}

function normalizedText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function normalizedFamilyStatus(
  value: string | null | undefined,
): string | null {
  const trimmed = value?.trim().toUpperCase();
  return trimmed ? trimmed : null;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
    @InjectRepository(RoleEntity)
    private readonly rolesRepository: Repository<RoleEntity>,
    @InjectRepository(BatchEntity)
    private readonly batchesRepository: Repository<BatchEntity>,
    private readonly passwordHashService: PasswordHashService,
    @Optional()
    @InjectRepository(UserChildEntity)
    private readonly childrenRepository?: Repository<UserChildEntity>,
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
      relations: { role: true, batch: true },
      order: { username: 'ASC' },
    });
  }

  async findAllSummaries(): Promise<UserSummary[]> {
    const users = await this.findAllWithRoles();
    const childrenByUser = new Map<number, UserChildSummary[]>();

    if (this.childrenRepository) {
      const allChildren = await this.childrenRepository.find({
        order: { childOrder: 'ASC', id: 'ASC' },
      });
      for (const child of allChildren) {
        const list = childrenByUser.get(child.userId) ?? [];
        list.push({
          id: child.id,
          childOrder: child.childOrder,
          name: child.name,
          ageRange: child.ageRange,
          isAdultPortion: child.isAdultPortion,
        });
        childrenByUser.set(child.userId, list);
      }
    }

    return users.map((user) =>
      this.toSummary(user, childrenByUser.get(user.id) ?? []),
    );
  }

  async createUser(
    dto: CreateUserDto,
    actorRoleName: string,
  ): Promise<UserSummary> {
    const roleName = dto.roleName;
    if (
      roleName === 'superadmin' &&
      actorRoleName.toLowerCase() !== 'superadmin'
    ) {
      throw new ForbiddenException(
        'Hanya superadmin yang dapat membuat akun superadmin.',
      );
    }

    const username = dto.username.trim();
    const name = dto.name.trim();
    if (!username) {
      throw new BadRequestException('NPK/username wajib diisi.');
    }
    if (!name) {
      throw new BadRequestException('Nama user wajib diisi.');
    }

    const existing = await this.usersRepository
      .createQueryBuilder('user')
      .where('LOWER(user.username) = LOWER(:username)', { username })
      .getOne();
    if (existing) {
      throw new ConflictException('NPK/username sudah digunakan.');
    }

    const role = await this.findRoleOrFail(roleName);
    const batch = await this.resolveBatch(dto.batchId);

    const salt = randomBytes(8).toString('hex');
    const password = await this.passwordHashService.hashWithSalt(
      dto.password?.trim() || DEFAULT_USER_PASSWORD,
      salt,
    );

    const created = this.usersRepository.create({
      username,
      name,
      wa: normalizedText(dto.wa),
      familyStatus: normalizedFamilyStatus(dto.familyStatus),
      password,
      salt,
      role,
      batchId: batch?.id ?? null,
      batch,
      isActive: dto.isActive ?? true,
      cpasswd: 0,
    });

    const saved = await this.usersRepository.save(created);
    return this.toSummary(saved);
  }

  async updateUser(
    id: number,
    dto: UpdateUserDto,
    actor: Actor,
  ): Promise<UserSummary> {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: { role: true, batch: true },
    });
    if (!user) {
      throw new NotFoundException('User tidak ditemukan.');
    }

    const actorIsSuperAdmin = actor.roleName.toLowerCase() === 'superadmin';
    const targetIsSuperAdmin = user.role.name.toLowerCase() === 'superadmin';
    if (!actorIsSuperAdmin && targetIsSuperAdmin) {
      throw new ForbiddenException(
        'Hanya superadmin yang dapat mengubah akun superadmin.',
      );
    }

    if (dto.roleName !== undefined) {
      const roleChanged = dto.roleName !== user.role.name;
      if (roleChanged) {
        if (user.id === actor.id) {
          throw new BadRequestException(
            'Tidak dapat mengubah role akun sendiri.',
          );
        }
        if (dto.roleName === 'superadmin' && !actorIsSuperAdmin) {
          throw new ForbiddenException(
            'Hanya superadmin yang dapat memberikan role superadmin.',
          );
        }
        user.role = await this.findRoleOrFail(dto.roleName);
        user.tokenVersion += 1;
      }
    }

    if (dto.name !== undefined) {
      const name = dto.name.trim();
      if (!name) {
        throw new BadRequestException('Nama user wajib diisi.');
      }
      user.name = name;
    }

    if (dto.wa !== undefined) {
      user.wa = normalizedText(dto.wa);
    }

    if (dto.familyStatus !== undefined) {
      user.familyStatus = normalizedFamilyStatus(dto.familyStatus);
    }

    if (dto.batchId !== undefined) {
      const batch = await this.resolveBatch(dto.batchId);
      user.batchId = batch?.id ?? null;
      user.batch = batch;
    }

    if (dto.isActive !== undefined && dto.isActive !== user.isActive) {
      if (user.id === actor.id && !dto.isActive) {
        throw new BadRequestException(
          'Tidak dapat menonaktifkan akun sendiri.',
        );
      }
      user.isActive = dto.isActive;
      // Revoke existing sessions when an account is (de)activated.
      user.tokenVersion += 1;
    }

    const saved = await this.usersRepository.save(user);

    let updatedChildren: UserChildSummary[] | undefined;
    if (dto.children !== undefined && this.childrenRepository) {
      await this.childrenRepository.delete({ userId: saved.id });
      const cleaned = dto.children
        .map((c, idx) => ({
          name: c.name.trim() || `Anak ${idx + 1}`,
          ageRange: c.ageRange.trim() || '6 - 10 Tahun',
        }))
        .filter((c) => c.name.length > 0);

      if (cleaned.length > 0) {
        const entities = cleaned.map((c, idx) =>
          this.childrenRepository!.create({
            userId: saved.id,
            childOrder: idx + 1,
            name: c.name,
            ageRange: c.ageRange,
            isAdultPortion: isAdultAgeRange(c.ageRange),
          }),
        );
        const savedChildren = await this.childrenRepository.save(entities);
        updatedChildren = savedChildren.map((c) => ({
          id: c.id,
          childOrder: c.childOrder,
          name: c.name,
          ageRange: c.ageRange,
          isAdultPortion: c.isAdultPortion,
        }));
      } else {
        updatedChildren = [];
      }

      saved.declaredChildrenCount = updatedChildren.length;
      await this.usersRepository.save(saved);
    } else if (this.childrenRepository) {
      const existingChildren = await this.childrenRepository.find({
        where: { userId: saved.id },
        order: { childOrder: 'ASC', id: 'ASC' },
      });
      updatedChildren = existingChildren.map((c) => ({
        id: c.id,
        childOrder: c.childOrder,
        name: c.name,
        ageRange: c.ageRange,
        isAdultPortion: c.isAdultPortion,
      }));
    }

    return this.toSummary(saved, updatedChildren);
  }

  async resetPassword(
    id: number,
    dto: ResetUserPasswordDto,
    actor: Actor,
  ): Promise<{ message: string }> {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: { role: true, batch: true },
    });
    if (!user) {
      throw new NotFoundException('User tidak ditemukan.');
    }

    if (
      user.role.name.toLowerCase() === 'superadmin' &&
      actor.roleName.toLowerCase() !== 'superadmin'
    ) {
      throw new ForbiddenException(
        'Hanya superadmin yang dapat mereset password superadmin.',
      );
    }

    const customPassword = dto.password?.trim();
    const newPassword = customPassword || DEFAULT_USER_PASSWORD;
    const salt = randomBytes(8).toString('hex');

    user.salt = salt;
    user.password = await this.passwordHashService.hashWithSalt(
      newPassword,
      salt,
    );
    user.cpasswd = 0;
    user.tokenVersion += 1;

    await this.usersRepository.save(user);

    return {
      message: customPassword
        ? `Password user ${user.username} berhasil direset.`
        : `Password user ${user.username} direset ke default ${DEFAULT_USER_PASSWORD}.`,
    };
  }

  toSummary(
    user: UserEntity,
    children?: UserChildSummary[],
  ): UserSummary {
    return {
      id: user.id,
      username: user.username,
      name: user.name,
      wa: user.wa ?? null,
      familyStatus: user.familyStatus ?? null,
      role: user.role.name,
      batchId: user.batchId ?? user.batch?.id ?? null,
      batchCode: user.batch?.code ?? null,
      isActive: user.isActive,
      cpasswd: user.cpasswd,
      lastLoginAt: user.lastLoginAt,
      loginCount: user.loginCount,
      createdAt: user.createdAt,
      ...(children !== undefined ? { children } : {}),
    };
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
      familyStatus: user.familyStatus ?? null,
      subjectType: 'USER',
    };
  }

  private async findRoleOrFail(roleName: string): Promise<RoleEntity> {
    const role = await this.rolesRepository.findOne({
      where: { name: roleName },
    });
    if (!role) {
      throw new BadRequestException('Role tidak ditemukan.');
    }
    return role;
  }

  private async resolveBatch(
    batchId: number | null | undefined,
  ): Promise<BatchEntity | null> {
    if (batchId === null || batchId === undefined) {
      return null;
    }
    const batch = await this.batchesRepository.findOne({
      where: { id: batchId },
    });
    if (!batch) {
      throw new BadRequestException('Batch tidak ditemukan.');
    }
    return batch;
  }
}
