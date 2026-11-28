import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { BatchEntity } from '../../batches/entities/batch.entity.js';
import { SubBatchEntity } from '../../sub-batches/entities/sub-batch.entity.js';
import { UserEntity } from '../../users/entities/user.entity.js';

@Entity({ name: 'admin_scopes' })
@Index('idx_admin_scopes_user_batch', ['userId', 'batchId'])
export class AdminScopeEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'char', length: 36 })
  userId: string;

  @Column({ name: 'batch_id', type: 'char', length: 36 })
  batchId: string;

  @Column({ name: 'sub_batch_id', type: 'char', length: 36, nullable: true })
  subBatchId: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @Column({ name: 'created_by', type: 'char', length: 36, nullable: true })
  createdBy: string | null;

  @ManyToOne(() => UserEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<UserEntity>;

  @ManyToOne(() => BatchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'batch_id' })
  batch: Relation<BatchEntity>;

  @ManyToOne(() => SubBatchEntity, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn([
    { name: 'sub_batch_id', referencedColumnName: 'id' },
    { name: 'batch_id', referencedColumnName: 'batchId' },
  ])
  subBatch: Relation<SubBatchEntity> | null;
}
