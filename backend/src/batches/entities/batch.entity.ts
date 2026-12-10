import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type BatchStatus = 'draft' | 'open' | 'closed';

@Entity({ name: 'batches' })
export class BatchEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 40, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ name: 'visit_date', type: 'date' })
  visitDate: string;

  @Column({ name: 'start_time', type: 'varchar', length: 10 })
  startTime: string;

  @Column({ name: 'end_time', type: 'varchar', length: 10 })
  endTime: string;

  @Column({ type: 'int', default: 50 })
  quota: number;

  @Column({ type: 'varchar', length: 120, default: 'ADM Engine Plant' })
  location: string;

  @Column({ type: 'varchar', length: 20, default: 'open' })
  status: BatchStatus;

  @Column({ type: 'varchar', length: 255, nullable: true })
  notes: string | null;

  @Column({ name: 'dispensasi_file_path', type: 'varchar', length: 255, nullable: true })
  @Exclude()
  dispensasiFilePath: string | null;

  @Column({ name: 'dispensasi_file_name', type: 'varchar', length: 255, nullable: true })
  dispensasiFileName: string | null;

  @Column({ name: 'dispensasi_uploaded_at', type: 'datetime', precision: 3, nullable: true })
  dispensasiUploadedAt: Date | null;

  @Column({ name: 'undangan_file_path', type: 'varchar', length: 255, nullable: true })
  @Exclude()
  undanganFilePath: string | null;

  @Column({ name: 'undangan_file_name', type: 'varchar', length: 255, nullable: true })
  undanganFileName: string | null;

  @Column({ name: 'undangan_uploaded_at', type: 'datetime', precision: 3, nullable: true })
  undanganUploadedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;
}
