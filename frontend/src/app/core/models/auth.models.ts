export interface AuthRole {
  id: number;
  name: string;
  description: string | null;
}

export interface AuthUser {
  id: number;
  username: string;
  name: string;
  role: AuthRole;
  permissions: string[];
  isActive: boolean;
  cpasswd: number;
  lastLoginAt: string | null;
  loginCount: number;
  familyStatus?: string | null;
  subjectType: 'USER';
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
