export interface AuthenticatedUser {
  id: number;
  username: string;
  name: string;
  role: {
    id: number;
    name: string;
    description: string | null;
  };
  permissions: string[];
  isActive: boolean;
  cpasswd: number;
  lastLoginAt: Date | null;
  loginCount: number;
  familyStatus?: string | null;
  subjectType: 'USER';
}
