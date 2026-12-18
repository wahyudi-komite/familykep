import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { UserEntity } from '../users/entities/user.entity.js';
import type { CreateRoleDto } from './dto/create-role.dto.js';
import type { UpdateRoleDto } from './dto/update-role.dto.js';
import { PermissionEntity } from './entities/permission.entity.js';
import { RoleEntity } from './entities/role.entity.js';

export interface RolePermissionSummary {
  id: number;
  name: string;
  description: string | null;
}

export interface RoleSummary {
  id: number;
  name: string;
  description: string | null;
  isSystem: boolean;
  userCount: number;
  permissions: RolePermissionSummary[];
}

const SYSTEM_ROLES = new Set(['superadmin', 'admin', 'participant', 'panitia']);

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(RoleEntity)
    private readonly rolesRepository: Repository<RoleEntity>,
    @InjectRepository(PermissionEntity)
    private readonly permissionsRepository: Repository<PermissionEntity>,
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
  ) {}

  async findAllRoles(): Promise<RoleSummary[]> {
    const roles = await this.rolesRepository.find({
      relations: { permissions: true },
      order: { id: 'ASC' },
    });

    const rawCounts = await this.usersRepository
      .createQueryBuilder('user')
      .select('user.role_id', 'roleId')
      .addSelect('COUNT(*)', 'cnt')
      .groupBy('user.role_id')
      .getRawMany<{ roleId: string | number; cnt: string | number }>();

    const countByRoleId = new Map<number, number>();
    for (const row of rawCounts) {
      countByRoleId.set(Number(row.roleId), Number(row.cnt));
    }

    return roles.map((role) =>
      this.toSummary(role, countByRoleId.get(role.id) ?? 0),
    );
  }

  async findAllPermissions(): Promise<RolePermissionSummary[]> {
    const permissions = await this.permissionsRepository.find({
      order: { name: 'ASC' },
    });
    return permissions.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description ?? null,
    }));
  }

  async createRole(dto: CreateRoleDto): Promise<RoleSummary> {
    const normalizedName = dto.name.trim().toLowerCase();
    if (!normalizedName) {
      throw new BadRequestException('Nama role wajib diisi.');
    }

    const existing = await this.rolesRepository
      .createQueryBuilder('role')
      .where('LOWER(role.name) = LOWER(:name)', { name: normalizedName })
      .getOne();
    if (existing) {
      throw new ConflictException(`Role "${normalizedName}" sudah ada.`);
    }

    const permissions = await this.resolvePermissions(dto.permissionIds ?? []);
    const created = this.rolesRepository.create({
      name: normalizedName,
      description: dto.description?.trim() || null,
      permissions,
    });

    const saved = await this.rolesRepository.save(created);
    return this.toSummary(saved, 0);
  }

  async updateRole(id: number, dto: UpdateRoleDto): Promise<RoleSummary> {
    const role = await this.rolesRepository.findOne({
      where: { id },
      relations: { permissions: true },
    });
    if (!role) {
      throw new NotFoundException(`Role #${id} tidak ditemukan.`);
    }

    if (role.name.toLowerCase() === 'superadmin' && dto.permissionIds !== undefined) {
      throw new ForbiddenException(
        'Permission role superadmin tidak dapat dikurangi.',
      );
    }

    if (dto.description !== undefined) {
      role.description = dto.description?.trim() || null;
    }

    if (dto.permissionIds !== undefined) {
      role.permissions = await this.resolvePermissions(dto.permissionIds);
    }

    const saved = await this.rolesRepository.save(role);
    const userCount = await this.usersRepository.count({
      where: { role: { id: saved.id } },
    });

    return this.toSummary(saved, userCount);
  }

  async deleteRole(id: number): Promise<{ message: string }> {
    const role = await this.rolesRepository.findOne({ where: { id } });
    if (!role) {
      throw new NotFoundException(`Role #${id} tidak ditemukan.`);
    }

    if (SYSTEM_ROLES.has(role.name.toLowerCase())) {
      throw new ForbiddenException(
        `Role sistem "${role.name}" tidak dapat dihapus.`,
      );
    }

    const userCount = await this.usersRepository.count({
      where: { role: { id: role.id } },
    });
    if (userCount > 0) {
      throw new ConflictException(
        `Role "${role.name}" masih digunakan oleh ${userCount} user.`,
      );
    }

    await this.rolesRepository.remove(role);
    return { message: `Role "${role.name}" berhasil dihapus.` };
  }

  private async resolvePermissions(ids: number[]): Promise<PermissionEntity[]> {
    const uniqueIds = [...new Set(ids)];
    if (uniqueIds.length === 0) {
      return [];
    }

    const found = await this.permissionsRepository.find({
      where: { id: In(uniqueIds) },
    });
    if (found.length !== uniqueIds.length) {
      throw new BadRequestException('Sebagian permission ID tidak valid.');
    }

    return found.sort((a, b) => a.name.localeCompare(b.name));
  }

  private toSummary(role: RoleEntity, userCount: number): RoleSummary {
    return {
      id: role.id,
      name: role.name,
      description: role.description ?? null,
      isSystem: SYSTEM_ROLES.has(role.name.toLowerCase()),
      userCount,
      permissions: [...(role.permissions ?? [])]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description ?? null,
        })),
    };
  }
}
