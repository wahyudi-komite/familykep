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
import { FactoryRouteEntity } from './factory-route.entity.js';

@Entity({ name: 'factory_route_stops' })
@Index('idx_route_stops_order', ['factoryRouteId', 'displayOrder'])
export class FactoryRouteStopEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'factory_route_id', type: 'char', length: 36 })
  factoryRouteId: string;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'visitor_instructions', type: 'text', nullable: true })
  visitorInstructions: string | null;

  @Column({ name: 'estimated_duration_minutes', type: 'int', nullable: true })
  estimatedDurationMinutes: number | null;

  @Column({ name: 'image_media_id', type: 'char', length: 36, nullable: true })
  imageMediaId: string | null;

  @Column({ name: 'map_coord_x', type: 'decimal', precision: 6, scale: 2, nullable: true })
  mapCoordX: string | null;

  @Column({ name: 'map_coord_y', type: 'decimal', precision: 6, scale: 2, nullable: true })
  mapCoordY: string | null;

  @Column({ name: 'display_order', type: 'int', default: 0 })
  displayOrder: number;

  @ManyToOne(() => FactoryRouteEntity, (route) => route.stops, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'factory_route_id' })
  factoryRoute: Relation<FactoryRouteEntity>;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;
}
