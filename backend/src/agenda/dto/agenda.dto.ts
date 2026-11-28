import { OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import { ContentScope, PublishStatus } from '../../common/enums/domain.enums.js';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export class CreateAgendaItemDto {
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

  @IsString()
  @Matches(TIME_PATTERN, { message: 'startTime must be HH:mm or HH:mm:ss' })
  startTime: string;

  @IsOptional()
  @IsString()
  @Matches(TIME_PATTERN, { message: 'endTime must be HH:mm or HH:mm:ss' })
  endTime?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  phaseCategory?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  iconOrMediaId?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number = 0;

  @IsOptional()
  @IsBoolean()
  isPlaceholder?: boolean = false;
}

export class UpdateAgendaItemDto extends PartialType(
  OmitType(CreateAgendaItemDto, ['scopeType', 'batchId', 'subBatchId'] as const),
) {}

export class AgendaQueryDto extends PaginationQueryDto {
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
