import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AttendanceCheckpoint,
  AttendanceScanResponse,
  AttendanceSummaryResponse,
  BatchReportResponse,
  ExcelImportResult,
  FamilyAttendanceSnapshot,
} from '../models/attendance.models';

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  readonly meFamily = signal<FamilyAttendanceSnapshot | null>(null);
  readonly meLoading = signal<boolean>(false);
  readonly scanning = signal<boolean>(false);
  readonly summary = signal<AttendanceSummaryResponse | null>(null);
  readonly batchReport = signal<BatchReportResponse | null>(null);
  readonly batchReportLoading = signal<boolean>(false);
  readonly importing = signal<boolean>(false);

  loadMeFamily(): Observable<FamilyAttendanceSnapshot> {
    this.meLoading.set(true);
    return this.http
      .get<FamilyAttendanceSnapshot>(`${this.apiBaseUrl}/me/family`, {
        withCredentials: true,
      })
      .pipe(
        tap((res) => this.meFamily.set(res)),
        finalize(() => this.meLoading.set(false)),
      );
  }

  previewByCode(
    code: string,
    batchId?: number | null,
  ): Observable<FamilyAttendanceSnapshot> {
    this.scanning.set(true);
    return this.http
      .post<FamilyAttendanceSnapshot>(
        `${this.apiBaseUrl}/attendance/preview`,
        { code, ...(batchId ? { batchId } : {}) },
        { withCredentials: true },
      )
      .pipe(finalize(() => this.scanning.set(false)));
  }

  recordScan(
    code: string,
    checkpoint: AttendanceCheckpoint,
    batchId?: number | null,
  ): Observable<AttendanceScanResponse> {
    this.scanning.set(true);
    return this.http
      .post<AttendanceScanResponse>(
        `${this.apiBaseUrl}/attendance/scan`,
        { code, checkpoint, ...(batchId ? { batchId } : {}) },
        { withCredentials: true },
      )
      .pipe(finalize(() => this.scanning.set(false)));
  }

  loadSummary(batchId?: number): Observable<AttendanceSummaryResponse> {
    const query = batchId ? `?batchId=${batchId}` : '';
    return this.http
      .get<AttendanceSummaryResponse>(
        `${this.apiBaseUrl}/attendance/summary${query}`,
        { withCredentials: true },
      )
      .pipe(tap((res) => this.summary.set(res)));
  }

  loadBatchReport(): Observable<BatchReportResponse> {
    this.batchReportLoading.set(true);
    return this.http
      .get<BatchReportResponse>(`${this.apiBaseUrl}/attendance/batch-report`, {
        withCredentials: true,
      })
      .pipe(
        tap((res) => this.batchReport.set(res)),
        finalize(() => this.batchReportLoading.set(false)),
      );
  }

  importExcel(file: File, batchId?: number | null): Observable<ExcelImportResult> {
    const formData = new FormData();
    formData.append('file', file);
    if (batchId) {
      formData.append('batchId', String(batchId));
    }
    this.importing.set(true);
    return this.http
      .post<ExcelImportResult>(
        `${this.apiBaseUrl}/users/import-excel`,
        formData,
        { withCredentials: true },
      )
      .pipe(finalize(() => this.importing.set(false)));
  }
}
