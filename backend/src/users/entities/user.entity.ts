import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { BatchEntity } from '../../batches/entities/batch.entity.js';
import { RoleEntity } from '../../roles/entities/role.entity.js';

@Entity({ name: 'users' })
export class UserEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  username: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  wa: string | null;

  @Column({ name: 'family_status', type: 'varchar', length: 40, nullable: true })
  familyStatus: string | null;

  @Column({ name: 'qr_token', type: 'varchar', length: 64, nullable: true, unique: true })
  qrToken: string | null;

  @Column({ name: 'transport_mode', type: 'varchar', length: 60, nullable: true })
  transportMode: string | null;

  @Column({ name: 'declared_children_count', type: 'int', nullable: true })
  declaredChildrenCount: number | null;

  @Column({ type: 'varchar', length: 191, select: false })
  @Exclude()
  password: string;

  @Column({ type: 'varchar', length: 32, select: false })
  @Exclude()
  salt: string;

  @ManyToOne(() => RoleEntity, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'role_id' })
  role: RoleEntity;

  @Column({ name: 'batch_id', type: 'int', nullable: true })
  batchId: number | null;

  @ManyToOne(() => BatchEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'batch_id' })
  batch: BatchEntity | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'cpasswd', type: 'tinyint', default: 0 })
  cpasswd: number;

  @Column({ name: 'token_version', type: 'int', default: 0 })
  tokenVersion: number;

  @Column({
    name: 'last_login_at',
    type: 'datetime',
    precision: 3,
    nullable: true,
  })
  lastLoginAt: Date | null;

  @Column({ name: 'login_count', type: 'int', default: 0 })
  loginCount: number;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;
}
