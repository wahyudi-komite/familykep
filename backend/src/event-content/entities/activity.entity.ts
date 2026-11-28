import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ContentScope, PublishStatus } from '../../common/enums/domain.enums.js';

@Entity({ name: 'activities' })
@Index('idx_activities_scope', ['scopeType', 'batchId', 'subBatchId', 'status'])
export class ActivityEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'scope_type', type: 'varchar', length: 20 })
  scopeType: ContentScope;

  @Column({ name: 'batch_id', type: 'char', length: 36, nullable: true })
  batchId: string | null;

  @Column({ name: 'sub_batch_id', type: 'char', length: 36, nullable: true })
  subBatchId: string | null;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'schedule_text', type: 'varchar', length: 200, nullable: true })
  scheduleText: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  location: string | null;

  @Column({ name: 'target_audience', type: 'varchar', length: 200, nullable: true })
  targetAudience: string | null;

  @Column({ name: 'image_media_id', type: 'char', length: 36, nullable: true })
  imageMediaId: string | null;

  @Column({ name: 'linked_agenda_item_id', type: 'char', length: 36, nullable: true })
  linkedAgendaItemId: string | null;

  @Column({ name: 'display_order', type: 'int', default: 0 })
  displayOrder: number;

  @Column({ type: 'varchar', length: 20, default: PublishStatus.DRAFT })
  status: PublishStatus;

  @Column({ name: 'is_placeholder', type: 'boolean', default: false })
  isPlaceholder: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;

  @Column({ name: 'created_by', type: 'char', length: 36, nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'char', length: 36, nullable: true })
  updatedBy: string | null;
}
