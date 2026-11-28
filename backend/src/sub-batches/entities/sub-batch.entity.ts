import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { BatchEntity } from '../../batches/entities/batch.entity.js';
import { PublishStatus } from '../../common/enums/domain.enums.js';

@Entity({ name: 'sub_batches' })
@Index('uq_sub_batches_batch_code', ['batchId', 'code'], { unique: true })
@Index('uq_sub_batches_id_batch', ['id', 'batchId'], { unique: true })
@Index('idx_sub_batches_home', ['status', 'isActive', 'showInActiveHome'])
@Index('idx_sub_batches_batch_order', ['batchId', 'displayOrder'])
export class SubBatchEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'batch_id', type: 'char', length: 36 })
  batchId: string;

  @Column({ type: 'varchar', length: 64 })
  code: string;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'event_concept_override', type: 'text', nullable: true })
  eventConceptOverride: string | null;

  @Column({ name: 'event_date', type: 'date', nullable: true })
  eventDate: string | null;

  @Column({ name: 'start_time', type: 'time', nullable: true })
  startTime: string | null;

  @Column({ name: 'end_time', type: 'time', nullable: true })
  endTime: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  venue: string | null;

  @Column({ type: 'int', nullable: true })
  capacity: number | null;

  @Column({ type: 'varchar', length: 20, default: PublishStatus.DRAFT })
  status: PublishStatus;

  @Column({ name: 'is_active', type: 'boolean', default: false })
  isActive: boolean;

  @Column({ name: 'show_in_active_home', type: 'boolean', default: false })
  showInActiveHome: boolean;

  @Column({ name: 'display_order', type: 'int', default: 0 })
  displayOrder: number;

  @Column({ name: 'active_changed_at', type: 'datetime', precision: 3, nullable: true })
  activeChangedAt: Date | null;

  @Column({ name: 'active_changed_by', type: 'char', length: 36, nullable: true })
  activeChangedBy: string | null;

  @ManyToOne(() => BatchEntity, (batch) => batch.subBatches, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'batch_id' })
  batch: Relation<BatchEntity>;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;

  @Column({ name: 'created_by', type: 'char', length: 36, nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'char', length: 36, nullable: true })
  updatedBy: string | null;
}
