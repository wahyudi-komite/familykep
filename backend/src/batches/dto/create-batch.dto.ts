import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { DEFAULT_TIMEZONE } from '../../common/constants/timezone.constant.js';

export class CreateBatchDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  code: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  eventConcept?: string | null;

  @IsOptional()
  @IsUUID()
  coverMediaId?: string | null;

  @IsOptional()
  @IsDateString()
  dateStart?: string | null;

  @IsOptional()
  @IsDateString()
  dateEnd?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string = DEFAULT_TIMEZONE;

  @IsOptional()
  @IsBoolean()
  isPublicArchive?: boolean = false;
}
