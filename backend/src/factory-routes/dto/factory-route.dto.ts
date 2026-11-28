import { OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import { ContentScope, PublishStatus } from '../../common/enums/domain.enums.js';

export class CreateFactoryRouteDto {
  @IsEnum(ContentScope)
  scopeType: ContentScope;

  @IsOptional()
  @IsUUID()
  batchId?: string | null;

  @IsOptional()
  @IsUUID()
  subBatchId?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsUUID()
  mapMediaId?: string | null;

  @IsOptional()
  @IsString()
  safetyNotice?: string | null;

  @IsOptional()
  @IsBoolean()
  isVerified?: boolean = false;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number = 0;

  @IsOptional()
  @IsBoolean()
  isPlaceholder?: boolean = false;
}

export class UpdateFactoryRouteDto extends PartialType(
  OmitType(CreateFactoryRouteDto, ['scopeType', 'batchId', 'subBatchId'] as const),
) {}

export class FactoryRouteQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ContentScope)
  scopeType?: ContentScope;

  @IsOptional()
  @IsUUID()
  batchId?: string;

  @IsOptional()
  @IsUUID()
  subBatchId?: string;

  @IsOptional()
  @IsEnum(PublishStatus)
  status?: PublishStatus;
}

export class CreateFactoryRouteStopDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  visitorInstructions?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  estimatedDurationMinutes?: number | null;

  @IsOptional()
  @IsUUID()
  imageMediaId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  mapCoordX?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  mapCoordY?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number = 0;
}

export class UpdateFactoryRouteStopDto extends PartialType(
  CreateFactoryRouteStopDto,
) {}

export class ReorderFactoryRouteStopsDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  stopIds: string[];
}
