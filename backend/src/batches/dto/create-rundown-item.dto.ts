import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateRundownItemDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsString()
  @Matches(HHMM_REGEX, { message: 'startTime must be in HH:mm (24h) format' })
  startTime: string;

  @IsString()
  @Matches(HHMM_REGEX, { message: 'endTime must be in HH:mm (24h) format' })
  endTime: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  pic?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  location?: string;
}
