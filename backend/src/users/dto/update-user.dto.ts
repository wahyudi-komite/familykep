import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ALLOWED_USER_ROLES } from './create-user.dto.js';
import type { AllowedUserRole } from './create-user.dto.js';

export class UpdateUserChildDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  ageRange!: string;
}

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
  @MaxLength(40)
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

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateUserChildDto)
  children?: UpdateUserChildDto[];
}
