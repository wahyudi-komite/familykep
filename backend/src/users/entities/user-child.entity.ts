import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from './user.entity.js';

@Entity({ name: 'user_children' })
export class UserChildEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'int' })
  userId: number;

  @ManyToOne(() => UserEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'child_order', type: 'int', default: 1 })
  childOrder: number;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ name: 'age_range', type: 'varchar', length: 40 })
  ageRange: string;

  @Column({ name: 'is_adult_portion', type: 'boolean', default: false })
  isAdultPortion: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;
}
