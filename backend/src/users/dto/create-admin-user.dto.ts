import {
  ArrayNotEmpty,
  IsArray,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { RoleCode } from '../../common/enums/domain.enums.js';

export const ADMIN_ASSIGNABLE_ROLES = [
  RoleCode.SUPER_ADMIN,
  RoleCode.EVENT_ADMIN,
] as const;

export class CreateAdminUserDto {
  @IsEmail()
  @MaxLength(255)
  email: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  fullName: string;

  @IsString()
  @MinLength(10)
  @MaxLength(128)
  password: string;

  @IsArray()
  @ArrayNotEmpty()
  @IsIn(ADMIN_ASSIGNABLE_ROLES, { each: true })
  roles: RoleCode[];
}
