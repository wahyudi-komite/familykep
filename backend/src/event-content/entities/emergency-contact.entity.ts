import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  ContentScope,
  EmergencyContactType,
  PublishStatus,
} from '../../common/enums/domain.enums.js';

@Entity({ name: 'emergency_contacts' })
@Index('idx_emergency_scope', ['scopeType', 'batchId', 'subBatchId', 'status'])
export class EmergencyContactEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'scope_type', type: 'varchar', length: 20 })
  scopeType: ContentScope;

  @Column({ name: 'batch_id', type: 'char', length: 36, nullable: true })
  batchId: string | null;

  @Column({ name: 'sub_batch_id', type: 'char', length: 36, nullable: true })
  subBatchId: string | null;

  @Column({ type: 'varchar', length: 150 })
  label: string;

  @Column({
    name: 'contact_type',
    type: 'varchar',
    length: 20,
    default: EmergencyContactType.EMERGENCY,
  })
  contactType: EmergencyContactType;

  @Column({ name: 'phone_number', type: 'varchar', length: 64 })
  phoneNumber: string;

  @Column({ type: 'text', nullable: true })
  instructions: string | null;

  @Column({ name: 'is_verified', type: 'boolean', default: false })
  isVerified: boolean;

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
