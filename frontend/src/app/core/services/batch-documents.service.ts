import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BatchDocumentType,
  BatchItem,
  MeDocumentsResponse,
} from '../models/batch.models';
import { BatchesService } from './batches.service';

@Injectable({ providedIn: 'root' })
export class BatchDocumentsService {
  private readonly http = inject(HttpClient);
  private readonly batchesService = inject(BatchesService);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  readonly saving = signal<boolean>(false);
  readonly meData = signal<MeDocumentsResponse | null>(null);
  readonly meLoading = signal<boolean>(false);

  upload(
    batchId: number,
    docType: BatchDocumentType,
    file: File,
  ): Observable<BatchItem> {
    const formData = new FormData();
    formData.append('file', file);
    this.saving.set(true);
    return this.http
      .post<BatchItem>(
        `${this.apiBaseUrl}/batches/${batchId}/documents/${docType}`,
        formData,
        { withCredentials: true },
      )
      .pipe(
        tap((updated) => {
          this.batchesService.batches.update((list) =>
            list.map((b) => (b.id === batchId ? updated : b)),
          );
        }),
        finalize(() => this.saving.set(false)),
      );
  }

  remove(batchId: number, docType: BatchDocumentType): Observable<BatchItem> {
    this.saving.set(true);
    return this.http
      .delete<BatchItem>(
        `${this.apiBaseUrl}/batches/${batchId}/documents/${docType}`,
        { withCredentials: true },
      )
      .pipe(
        tap((updated) => {
          this.batchesService.batches.update((list) =>
            list.map((b) => (b.id === batchId ? updated : b)),
          );
        }),
        finalize(() => this.saving.set(false)),
      );
  }

  loadMeDocuments(): Observable<MeDocumentsResponse> {
    this.meLoading.set(true);
    return this.http
      .get<MeDocumentsResponse>(`${this.apiBaseUrl}/me/documents`, {
        withCredentials: true,
      })
      .pipe(
        tap((res) => this.meData.set(res)),
        finalize(() => this.meLoading.set(false)),
      );
  }

  getAdminDocumentUrl(
    batchId: number,
    docType: BatchDocumentType,
    download = false,
  ): string {
    const suffix = download ? '?download=1' : '';
    return `${this.apiBaseUrl}/batches/${batchId}/documents/${docType}${suffix}`;
  }

  getMeDocumentUrl(docType: BatchDocumentType, download = false): string {
    const suffix = download ? '?download=1' : '';
    return `${this.apiBaseUrl}/me/documents/${docType}${suffix}`;
  }

  fetchMeDocumentBlob(docType: BatchDocumentType): Observable<Blob> {
    return this.http.get(`${this.apiBaseUrl}/me/documents/${docType}`, {
      withCredentials: true,
      responseType: 'blob',
    });
  }
}
