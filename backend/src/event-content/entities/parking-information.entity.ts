import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ContentScope, PublishStatus } from '../../common/enums/domain.enums.js';

@Entity({ name: 'parking_information' })
@Index('idx_parking_scope', ['scopeType', 'batchId', 'subBatchId', 'status'])
export class ParkingInformationEntity {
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

  @Column({ name: 'entry_gate', type: 'varchar', length: 150, nullable: true })
  entryGate: string | null;

  @Column({ name: 'arrival_guidance', type: 'text', nullable: true })
  arrivalGuidance: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ name: 'map_media_id', type: 'char', length: 36, nullable: true })
  mapMediaId: string | null;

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
