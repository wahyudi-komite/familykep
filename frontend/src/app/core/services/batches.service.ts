import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BatchItem,
  CreateBatchRequest,
  UpdateBatchRequest,
} from '../models/batch.models';

@Injectable({ providedIn: 'root' })
export class BatchesService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  readonly batches = signal<BatchItem[]>([]);
  readonly loading = signal<boolean>(false);
  readonly saving = signal<boolean>(false);

  loadAll(): Observable<BatchItem[]> {
    this.loading.set(true);
    return this.http
      .get<BatchItem[]>(`${this.apiBaseUrl}/batches`, {
        withCredentials: true,
      })
      .pipe(
        tap({
          next: (items) => {
            this.batches.set(items);
            this.loading.set(false);
          },
          error: () => {
            this.loading.set(false);
          },
        }),
      );
  }

  create(payload: CreateBatchRequest): Observable<BatchItem> {
    this.saving.set(true);
    return this.http
      .post<BatchItem>(`${this.apiBaseUrl}/batches`, payload, {
        withCredentials: true,
      })
      .pipe(
        tap({
          next: (created) => {
            this.batches.update((list) => [created, ...list]);
            this.saving.set(false);
          },
          error: () => {
            this.saving.set(false);
          },
        }),
      );
  }

  update(id: number, payload: UpdateBatchRequest): Observable<BatchItem> {
    this.saving.set(true);
    return this.http
      .patch<BatchItem>(`${this.apiBaseUrl}/batches/${id}`, payload, {
        withCredentials: true,
      })
      .pipe(
        tap({
          next: (updated) => {
            this.batches.update((list) =>
              list.map((item) => (item.id === id ? updated : item)),
            );
            this.saving.set(false);
          },
          error: () => {
            this.saving.set(false);
          },
        }),
      );
  }

  remove(id: number): Observable<{ deleted: true; id: number }> {
    this.saving.set(true);
    return this.http
      .delete<{ deleted: true; id: number }>(
        `${this.apiBaseUrl}/batches/${id}`,
        { withCredentials: true },
      )
      .pipe(
        tap({
          next: () => {
            this.batches.update((list) =>
              list.filter((item) => item.id !== id),
            );
            this.saving.set(false);
          },
          error: () => {
            this.saving.set(false);
          },
        }),
      );
  }
}
