import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { RoleCode } from '../common/enums/domain.enums.js';
import { RoleEntity } from './entities/role.entity.js';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(RoleEntity)
    private readonly roleRepository: Repository<RoleEntity>,
  ) {}

  findAll(): Promise<RoleEntity[]> {
    return this.roleRepository.find({ order: { code: 'ASC' } });
  }

  findByCodes(codes: RoleCode[]): Promise<RoleEntity[]> {
    if (codes.length === 0) return Promise.resolve([]);
    return this.roleRepository.find({ where: { code: In(codes) } });
  }
}
