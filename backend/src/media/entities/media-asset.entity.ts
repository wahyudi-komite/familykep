import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ContentScope } from '../../common/enums/domain.enums.js';

@Entity({ name: 'media_assets' })
@Index('idx_media_scope', ['scopeType', 'batchId', 'subBatchId'])
export class MediaAssetEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'storage_key', type: 'varchar', length: 255, unique: true })
  storageKey: string;

  @Column({ name: 'original_name', type: 'varchar', length: 255 })
  originalName: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 128 })
  mimeType: string;

  @Column({ name: 'size_bytes', type: 'int' })
  sizeBytes: number;

  @Column({ name: 'public_url', type: 'varchar', length: 500 })
  publicUrl: string;

  @Column({ name: 'alt_text', type: 'varchar', length: 255, nullable: true })
  altText: string | null;

  @Column({ name: 'scope_type', type: 'varchar', length: 20, default: ContentScope.GLOBAL })
  scopeType: ContentScope;

  @Column({ name: 'batch_id', type: 'char', length: 36, nullable: true })
  batchId: string | null;

  @Column({ name: 'sub_batch_id', type: 'char', length: 36, nullable: true })
  subBatchId: string | null;

  @Column({ name: 'uploaded_by', type: 'char', length: 36, nullable: true })
  uploadedBy: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;
}
