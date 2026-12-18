export type AttendanceCheckpoint = 'registrasi' | 'lunch';

export interface ChildInfo {
  id: number;
  childOrder: number;
  name: string;
  ageRange: string;
  isAdultPortion: boolean;
}

export interface FamilyPortionBreakdown {
  employeeCount: number;
  spouseCount: number;
  adultChildrenCount: number;
  kidChildrenCount: number;
  totalAdults: number;
  totalChildren: number;
}

export interface ScanRecord {
  id: number;
  checkpoint: AttendanceCheckpoint;
  adultCount: number;
  childCount: number;
  scannedAt: string;
}

export interface FamilyAttendanceSnapshot {
  user: {
    id: number;
    username: string;
    name: string;
    wa: string | null;
    familyStatus: string | null;
    transportMode: string | null;
    qrToken: string;
  };
  batch: {
    id: number;
    code: string;
    name: string;
    visitDate: string;
    startTime: string;
    endTime: string;
    location: string;
  } | null;
  children: ChildInfo[];
  portions: FamilyPortionBreakdown;
  registrasiScan: ScanRecord | null;
  lunchScan: ScanRecord | null;
  canScanRegistrasi: boolean;
  canScanLunch: boolean;
  lunchBlockedReason: string | null;
}

export interface AttendanceScanResponse {
  scan: ScanRecord;
  snapshot: FamilyAttendanceSnapshot;
}

export interface UnregisteredParticipantItem {
  id: number;
  username: string;
  name: string;
  wa: string | null;
  batchId: number | null;
  batchCode: string | null;
  hasRegistrasi?: boolean;
}

export interface AttendanceSummaryScanItem {
  id: number;
  checkpoint: AttendanceCheckpoint;
  adultCount: number;
  childCount: number;
  scannedAt: string;
  username: string;
  name: string;
  batchId?: number | null;
  batchCode: string | null;
}

export interface AttendanceSummaryResponse {
  registrasiCount: number;
  registrasiAdults: number;
  registrasiChildren: number;
  lunchCount: number;
  lunchAdults: number;
  lunchChildren: number;
  recentScans: AttendanceSummaryScanItem[];
  registrasiScans?: AttendanceSummaryScanItem[];
  lunchScans?: AttendanceSummaryScanItem[];
  unregisteredParticipants: UnregisteredParticipantItem[];
  unclaimedLunchParticipants?: UnregisteredParticipantItem[];
}

export interface ExcelImportResult {
  importedCount: number;
  createdCount: number;
  updatedCount: number;
  childrenCount: number;
  batchId: number | null;
}

export interface BatchReportUnregisteredParticipant {
  id: number;
  username: string;
  name: string;
  wa: string | null;
}

export interface BatchReportRow {
  batchId: number;
  code: string;
  name: string;
  visitDate: string;
  startTime: string;
  endTime: string;
  location: string;
  status: 'draft' | 'open' | 'closed';
  quota: number;
  registeredUsersCount: number;
  expectedAdults: number;
  expectedChildren: number;
  registrasiCount: number;
  unregisteredCount: number;
  registrasiRate: number;
  registrasiAdults: number;
  registrasiChildren: number;
  lunchCount: number;
  lunchRate: number;
  lunchAdults: number;
  lunchChildren: number;
  unregisteredParticipants?: BatchReportUnregisteredParticipant[];
}

export interface BatchReportTotals {
  totalBatches: number;
  totalQuota: number;
  totalParticipants: number;
  totalExpectedAdults: number;
  totalExpectedChildren: number;
  totalRegistrasiCount: number;
  totalUnregisteredCount: number;
  totalRegistrasiAdults: number;
  totalRegistrasiChildren: number;
  totalLunchCount: number;
  totalLunchAdults: number;
  totalLunchChildren: number;
}

export interface BatchReportResponse {
  totals: BatchReportTotals;
  batches: BatchReportRow[];
}
