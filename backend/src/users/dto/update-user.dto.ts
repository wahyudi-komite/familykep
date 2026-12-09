import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ALLOWED_USER_ROLES } from './create-user.dto.js';
import type { AllowedUserRole } from './create-user.dto.js';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  wa?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  familyStatus?: string | null;

  @IsOptional()
  @IsIn(ALLOWED_USER_ROLES)
  roleName?: AllowedUserRole;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  batchId?: number | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
