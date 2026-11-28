import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { PasswordHashService } from '../auth/services/password-hash.service.js';
import type { PaginatedResponse } from '../common/dto/pagination.dto.js';
import { PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { RoleCode } from '../common/enums/domain.enums.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { isDuplicateEntryError } from '../common/utils/mysql-error.util.js';
import { RolesService } from '../roles/roles.service.js';
import { CreateAdminUserDto } from './dto/create-admin-user.dto.js';
import type { UserResponseDto } from './dto/user-response.dto.js';
import { UserRoleEntity } from './entities/user-role.entity.js';
import { UserEntity } from './entities/user.entity.js';

export interface AuthUserCredentials {
  user: AuthenticatedUser;
  passwordHash: string;
  isActive: boolean;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly rolesService: RolesService,
    private readonly passwordHashService: PasswordHashService,
  ) {}

  async findAuthByEmail(email: string): Promise<AuthUserCredentials | null> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .leftJoinAndSelect('user.userRoles', 'userRole')
      .leftJoinAndSelect('userRole.role', 'role')
      .where('LOWER(user.email) = :email', { email: normalizedEmail })
      .getOne();

    if (!user) {
      return null;
    }

    return {
      user: this.toAuthenticatedUser(user),
      passwordHash: user.passwordHash,
      isActive: user.isActive,
    };
  }

  async findActiveAuthUserById(id: string): Promise<AuthenticatedUser | null> {
    const user = await this.userRepository.findOne({
      where: { id, isActive: true },
      relations: { userRoles: { role: true } },
    });

    if (!user) {
      return null;
    }

    return this.toAuthenticatedUser(user);
  }

  async findAllPaginated(
    query: PaginationQueryDto,
  ): Promise<PaginatedResponse<UserResponseDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const [users, totalItems] = await this.userRepository.findAndCount({
      relations: { userRoles: { role: true } },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      items: users.map((user) => this.toResponseDto(user)),
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  async createAdminUser(
    dto: CreateAdminUserDto,
    actorId: string,
  ): Promise<UserResponseDto> {
    const uniqueRoleCodes = Array.from(new Set(dto.roles));
    const roles = await this.rolesService.findByCodes(uniqueRoleCodes);
    if (roles.length !== uniqueRoleCodes.length) {
      throw new BadRequestException('One or more requested roles do not exist');
    }

    const passwordHash = await this.passwordHashService.hash(dto.password);
    const normalizedEmail = dto.email.trim().toLowerCase();
    const trimmedName = dto.fullName.trim();

    try {
      const savedUserId = await this.dataSource.transaction(async (manager) => {
        const userRepo = manager.getRepository(UserEntity);
        const userRoleRepo = manager.getRepository(UserRoleEntity);

        const createdUser = userRepo.create({
          email: normalizedEmail,
          fullName: trimmedName,
          passwordHash,
          isActive: true,
        });
        const savedUser = await userRepo.save(createdUser);

        const now = new Date();
        const roleLinks = roles.map((role) =>
          userRoleRepo.create({
            userId: savedUser.id,
            roleId: role.id,
            assignedAt: now,
            assignedBy: actorId,
          }),
        );
        await userRoleRepo.save(roleLinks);
        return savedUser.id;
      });

      const reloaded = await this.userRepository.findOneOrFail({
        where: { id: savedUserId },
        relations: { userRoles: { role: true } },
      });
      return this.toResponseDto(reloaded);
    } catch (error) {
      if (isDuplicateEntryError(error)) {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  async updateStatus(
    targetUserId: string,
    isActive: boolean,
    actorId: string,
  ): Promise<UserResponseDto> {
    if (targetUserId === actorId && !isActive) {
      throw new BadRequestException('Admins cannot disable their own account');
    }

    const user = await this.userRepository.findOne({
      where: { id: targetUserId },
      relations: { userRoles: { role: true } },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.isActive = isActive;
    await this.userRepository.save(user);
    return this.toResponseDto(user);
  }

  async updateLastLogin(userId: string): Promise<void> {
    await this.userRepository.update({ id: userId }, { lastLoginAt: new Date() });
  }

  private toAuthenticatedUser(user: UserEntity): AuthenticatedUser {
    const roles = (user.userRoles ?? [])
      .map((ur) => ur.role?.code)
      .filter((code): code is RoleCode => Boolean(code));

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      roles,
      subjectType: 'USER',
    };
  }

  private toResponseDto(user: UserEntity): UserResponseDto {
    const roles = (user.userRoles ?? [])
      .map((ur) => ur.role?.code)
      .filter((code): code is RoleCode => Boolean(code));

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      isActive: user.isActive,
      roles,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
