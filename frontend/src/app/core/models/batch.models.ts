export type BatchStatus = 'draft' | 'open' | 'closed';

export interface BatchItem {
  id: number;
  code: string;
  name: string;
  visitDate: string;
  startTime: string;
  endTime: string;
  quota: number;
  location: string;
  status: BatchStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBatchRequest {
  code: string;
  name: string;
  visitDate: string;
  startTime: string;
  endTime: string;
  quota: number;
  location?: string;
  status?: BatchStatus;
  notes?: string;
}

export interface UpdateBatchRequest {
  name?: string;
  visitDate?: string;
  startTime?: string;
  endTime?: string;
  quota?: number;
  location?: string;
  status?: BatchStatus;
  notes?: string | null;
}
