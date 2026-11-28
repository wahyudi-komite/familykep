import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import { ContentScope } from '../../common/enums/domain.enums.js';

export interface UploadedMediaFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

export class UploadMediaDto {
  @IsOptional()
  @IsEnum(ContentScope)
  scopeType?: ContentScope = ContentScope.GLOBAL;

  @IsOptional()
  @IsUUID()
  batchId?: string | null;

  @IsOptional()
  @IsUUID()
  subBatchId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  altText?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  folder?: string;
}

export class MediaQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ContentScope)
  scopeType?: ContentScope;

  @IsOptional()
  @IsUUID()
  batchId?: string;

  @IsOptional()
  @IsUUID()
  subBatchId?: string;
}
