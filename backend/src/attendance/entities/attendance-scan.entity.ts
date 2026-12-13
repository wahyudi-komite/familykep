import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BatchEntity } from '../../batches/entities/batch.entity.js';
import { UserEntity } from '../../users/entities/user.entity.js';

export type AttendanceCheckpoint = 'registrasi' | 'lunch';

@Entity({ name: 'attendance_scans' })
export class AttendanceScanEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'int' })
  userId: number;

  @ManyToOne(() => UserEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'batch_id', type: 'int', nullable: true })
  batchId: number | null;

  @ManyToOne(() => BatchEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'batch_id' })
  batch: BatchEntity | null;

  @Column({ type: 'varchar', length: 20 })
  checkpoint: AttendanceCheckpoint;

  @Column({ name: 'adult_count', type: 'int' })
  adultCount: number;

  @Column({ name: 'child_count', type: 'int' })
  childCount: number;

  @Column({ name: 'scanned_by_user_id', type: 'int', nullable: true })
  scannedByUserId: number | null;

  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'scanned_by_user_id' })
  scannedBy: UserEntity | null;

  @Column({
    name: 'scanned_at',
    type: 'datetime',
    precision: 3,
    default: () => 'CURRENT_TIMESTAMP(3)',
  })
  scannedAt: Date;
}
