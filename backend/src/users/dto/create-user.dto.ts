import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export const ALLOWED_USER_ROLES = [
  'participant',
  'admin',
  'superadmin',
  'panitia',
] as const;

export type AllowedUserRole = (typeof ALLOWED_USER_ROLES)[number];

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  username: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  wa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  familyStatus?: string;

  @IsIn(ALLOWED_USER_ROLES)
  roleName: AllowedUserRole;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  batchId?: number | null;

  /**
   * Optional initial password. Defaults to `FamilyKEP` when omitted; the user
   * is always forced to change it on first login (`cpasswd = 0`).
   */
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  password?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
