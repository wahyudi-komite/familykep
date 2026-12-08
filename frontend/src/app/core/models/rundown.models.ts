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

export interface PlatformUserSummary {
  id: number;
  username: string;
  name: string;
  role: string;
  batchId: number | null;
  batchCode: string | null;
  isActive: boolean;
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
