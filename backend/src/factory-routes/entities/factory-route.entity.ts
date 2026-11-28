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
import { ContentScope, PublishStatus } from '../../common/enums/domain.enums.js';
import type { FactoryRouteStopEntity } from './factory-route-stop.entity.js';

@Entity({ name: 'factory_routes' })
@Index('idx_routes_scope', ['scopeType', 'batchId', 'subBatchId', 'status'])
export class FactoryRouteEntity {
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

  @Column({ name: 'map_media_id', type: 'char', length: 36, nullable: true })
  mapMediaId: string | null;

  @Column({ name: 'safety_notice', type: 'text', nullable: true })
  safetyNotice: string | null;

  @Column({ name: 'is_verified', type: 'boolean', default: false })
  isVerified: boolean;

  @Column({ name: 'display_order', type: 'int', default: 0 })
  displayOrder: number;

  @Column({ type: 'varchar', length: 20, default: PublishStatus.DRAFT })
  status: PublishStatus;

  @Column({ name: 'is_placeholder', type: 'boolean', default: false })
  isPlaceholder: boolean;

  @OneToMany('FactoryRouteStopEntity', 'factoryRoute')
  stops: Relation<FactoryRouteStopEntity[]>;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;

  @Column({ name: 'created_by', type: 'char', length: 36, nullable: true })
  createdBy: string | null;

  @Column({ name: 'updated_by', type: 'char', length: 36, nullable: true })
  updatedBy: string | null;
}
