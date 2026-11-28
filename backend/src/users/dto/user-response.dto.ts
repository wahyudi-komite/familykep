import { RoleCode } from '../../common/enums/domain.enums.js';

export interface UserResponseDto {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  roles: RoleCode[];
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
