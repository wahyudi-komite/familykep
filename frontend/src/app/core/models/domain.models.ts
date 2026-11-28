export enum RoleCode {
  SUPER_ADMIN = 'SUPER_ADMIN',
  EVENT_ADMIN = 'EVENT_ADMIN',
  PARTICIPANT = 'PARTICIPANT',
}

export enum PublishStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum ContentScope {
  GLOBAL = 'GLOBAL',
  BATCH = 'BATCH',
  SUB_BATCH = 'SUB_BATCH',
}

export interface AuthUser {
  id: string;
  email: string | null;
  fullName: string;
  roles: RoleCode[];
  subjectType: 'USER' | 'PARTICIPANT';
  participantId?: string;
  participantCode?: string;
}

export interface AdminLoginRequest {
  email: string;
  password: string;
}

export interface AdminLoginResponse {
  accessToken: string;
  expiresIn: string;
  user: AuthUser;
}

export interface ApiErrorResponse {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}
