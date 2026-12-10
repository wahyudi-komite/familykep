export type BatchStatus = 'draft' | 'open' | 'closed';
export type BatchDocumentType = 'dispensasi' | 'undangan';

export interface BatchDocumentMeta {
  fileName: string;
  uploadedAt: string;
}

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
  dispensasiFileName?: string | null;
  dispensasiUploadedAt?: string | null;
  undanganFileName?: string | null;
  undanganUploadedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MeDocumentsResponse {
  batch: {
    id: number;
    code: string;
    name: string;
    visitDate: string;
    startTime: string;
    endTime: string;
    location: string;
  } | null;
  dispensasi: BatchDocumentMeta | null;
  undangan: BatchDocumentMeta | null;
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
