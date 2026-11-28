import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { DEFAULT_TIMEZONE } from '../../common/constants/timezone.constant.js';
import { PublishStatus } from '../../common/enums/domain.enums.js';
import type { SubBatchEntity } from '../../sub-batches/entities/sub-batch.entity.js';

@Entity({ name: 'batches' })
@Index('idx_batches_home', ['status', 'isActive', 'showInActiveHome'])
export class BatchEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'event_concept', type: 'text', nullable: true })
  eventConcept: string | null;

  @Column({ name: 'cover_media_id', type: 'char', length: 36, nullable: true })
  coverMediaId: string | null;

  @Column({ name: 'date_start', type: 'date', nullable: true })
  dateStart: string | null;

  @Column({ name: 'date_end', type: 'date', nullable: true })
  dateEnd: string | null;

  @Column({ type: 'varchar', length: 64, default: DEFAULT_TIMEZONE })
  timezone: string;

  @Column({ type: 'varchar', length: 20, default: PublishStatus.DRAFT })
  status: PublishStatus;

  @Column({ name: 'is_active', type: 'boolean', default: false })
  isActive: boolean;

  @Column({ name: 'show_in_active_home', type: 'boolean', default: false })
  showInActiveHome: boolean;

  @Column({ name: 'is_public_archive', type: 'boolean', default: false })
  isPublicArchive: boolean;

  @Column({ name: 'active_changed_at', type: 'datetime', precision: 3, nullable: true })
  activeChangedAt: Date | null;

  @Column({ name: 'active_changed_by', type: 'char', length: 36, nullable: true })
  activeChangedBy: string | null;

  @OneToMany('SubBatchEntity', 'batch')
  subBatches: Relation<SubBatchEntity[]>;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;

  @Column({ name: 'created_by', type: 'char', length: 36, nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'char', length: 36, nullable: true })
  updatedBy: string | null;
}
