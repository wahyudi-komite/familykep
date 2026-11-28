import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import type { ParticipantAssignmentEntity } from '../../assignments/entities/participant-assignment.entity.js';
import { ParticipantStatus } from '../../common/enums/domain.enums.js';

@Entity({ name: 'participants' })
export class ParticipantEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'participant_code', type: 'varchar', length: 64, unique: true })
  participantCode: string;

  @Column({ name: 'full_name', type: 'varchar', length: 150 })
  fullName: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  department: string | null;

  @Column({ name: 'pin_hash', type: 'varchar', length: 255, nullable: true, select: false })
  pinHash: string | null;

  @Column({ name: 'pin_issued_at', type: 'datetime', precision: 3, nullable: true })
  pinIssuedAt: Date | null;

  @Column({ name: 'pin_issued_by', type: 'char', length: 36, nullable: true })
  pinIssuedBy: string | null;

  @Column({ type: 'varchar', length: 20, default: ParticipantStatus.ACTIVE })
  status: ParticipantStatus;

  @Column({ name: 'last_login_at', type: 'datetime', precision: 3, nullable: true })
  lastLoginAt: Date | null;

  @OneToMany('ParticipantAssignmentEntity', 'participant')
  assignments: Relation<ParticipantAssignmentEntity[]>;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;

  @Column({ name: 'created_by', type: 'char', length: 36, nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'char', length: 36, nullable: true })
  updatedBy: string | null;
}
