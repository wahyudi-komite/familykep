export interface RundownItem {
  id: number;
  batchId: number;
  title: string;
  description: string | null;
  startTime: string;
  endTime: string;
  pic: string | null;
  location: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRundownRequest {
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  pic?: string;
  location?: string;
}

export interface UpdateRundownRequest {
  title?: string;
  description?: string | null;
  startTime?: string;
  endTime?: string;
  pic?: string | null;
  location?: string | null;
}

export interface BatchParticipantSummary {
  id: number;
  username: string;
  name: string;
}

export interface BatchParticipantsResponse {
  batchId: number;
  quota: number;
  count: number;
  participants: BatchParticipantSummary[];
}

export interface AssignParticipantResponse extends BatchParticipantSummary {
  batchId: number;
  previousBatchId: number | null;
}

export type AllowedUserRole =
  | 'participant'
  | 'admin'
  | 'superadmin'
  | 'panitia';

export interface UserChildSummary {
  id?: number;
  childOrder?: number;
  name: string;
  ageRange: string;
  isAdultPortion?: boolean;
}

export interface PlatformUserSummary {
  id: number;
  username: string;
  name: string;
  wa: string | null;
  familyStatus: string | null;
  role: string;
  batchId: number | null;
  batchCode: string | null;
  isActive: boolean;
  cpasswd: number;
  lastLoginAt: string | null;
  loginCount: number;
  createdAt: string;
  children?: UserChildSummary[];
}

export interface CreateUserRequest {
  username: string;
  name: string;
  wa?: string;
  familyStatus?: string;
  roleName: AllowedUserRole;
  batchId?: number | null;
  password?: string;
  isActive?: boolean;
}

export interface UpdateUserRequest {
  name?: string;
  wa?: string | null;
  familyStatus?: string | null;
  roleName?: AllowedUserRole;
  batchId?: number | null;
  isActive?: boolean;
  children?: UserChildSummary[];
}

export interface ResetUserPasswordRequest {
  password?: string;
}

export interface MeRundownBatch {
  id: number;
  code: string;
  name: string;
  visitDate: string;
  startTime: string;
  endTime: string;
  location: string;
}

export interface MeRundownResponse {
  batch: MeRundownBatch | null;
  items: RundownItem[];
}
