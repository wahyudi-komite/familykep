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
import { AssignmentStatus } from '../../common/enums/domain.enums.js';
import { ParticipantEntity } from '../../participants/entities/participant.entity.js';
import { SubBatchEntity } from '../../sub-batches/entities/sub-batch.entity.js';

@Entity({ name: 'participant_assignments' })
@Index('idx_pa_participant_current', ['participantId', 'isCurrent'])
@Index('idx_pa_sub_batch_status', ['subBatchId', 'assignmentStatus'])
@Index('idx_pa_batch_sub_batch', ['batchId', 'subBatchId'])
export class ParticipantAssignmentEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'participant_id', type: 'char', length: 36 })
  participantId: string;

  @Column({ name: 'batch_id', type: 'char', length: 36 })
  batchId: string;

  @Column({ name: 'sub_batch_id', type: 'char', length: 36 })
  subBatchId: string;

  @Column({
    name: 'assignment_status',
    type: 'varchar',
    length: 20,
    default: AssignmentStatus.ACTIVE,
  })
  assignmentStatus: AssignmentStatus;

  @Column({ name: 'is_current', type: 'boolean', default: true })
  isCurrent: boolean;

  @Column({ name: 'assigned_at', type: 'datetime', precision: 3 })
  assignedAt: Date;

  @Column({ name: 'assigned_by', type: 'char', length: 36, nullable: true })
  assignedBy: string | null;

  @Column({ name: 'unassigned_at', type: 'datetime', precision: 3, nullable: true })
  unassignedAt: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToOne(() => ParticipantEntity, (participant) => participant.assignments, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'participant_id' })
  participant: Relation<ParticipantEntity>;

  @ManyToOne(() => BatchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'batch_id' })
  batch: Relation<BatchEntity>;

  @ManyToOne(() => SubBatchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn([
    { name: 'sub_batch_id', referencedColumnName: 'id' },
    { name: 'batch_id', referencedColumnName: 'batchId' },
  ])
  subBatch: Relation<SubBatchEntity>;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;
}
