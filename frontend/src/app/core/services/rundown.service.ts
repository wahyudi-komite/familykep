import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateRundownRequest,
  RundownItem,
  UpdateRundownRequest,
} from '../models/rundown.models';

@Injectable({ providedIn: 'root' })
export class RundownService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  readonly items = signal<RundownItem[]>([]);
  readonly loading = signal<boolean>(false);
  readonly saving = signal<boolean>(false);

  load(batchId: number): Observable<RundownItem[]> {
    this.loading.set(true);
    return this.http
      .get<RundownItem[]>(`${this.apiBaseUrl}/batches/${batchId}/rundown`, {
        withCredentials: true,
      })
      .pipe(
        tap({
          next: (items) => {
            this.items.set(items);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        }),
      );
  }

  create(batchId: number, payload: CreateRundownRequest): Observable<RundownItem> {
    this.saving.set(true);
    return this.http
      .post<RundownItem>(
        `${this.apiBaseUrl}/batches/${batchId}/rundown`,
        payload,
        { withCredentials: true },
      )
      .pipe(
        tap({
          next: (created) => {
            this.items.update((list) =>
              [...list, created].sort((a, b) =>
                a.startTime.localeCompare(b.startTime) || a.id - b.id,
              ),
            );
            this.saving.set(false);
          },
          error: () => this.saving.set(false),
        }),
      );
  }

  update(
    batchId: number,
    rundownId: number,
    payload: UpdateRundownRequest,
  ): Observable<RundownItem> {
    this.saving.set(true);
    return this.http
      .patch<RundownItem>(
        `${this.apiBaseUrl}/batches/${batchId}/rundown/${rundownId}`,
        payload,
        { withCredentials: true },
      )
      .pipe(
        tap({
          next: (updated) => {
            this.items.update((list) =>
              list
                .map((item) => (item.id === rundownId ? updated : item))
                .sort(
                  (a, b) =>
                    a.startTime.localeCompare(b.startTime) || a.id - b.id,
                ),
            );
            this.saving.set(false);
          },
          error: () => this.saving.set(false),
        }),
      );
  }

  remove(
    batchId: number,
    rundownId: number,
  ): Observable<{ deleted: true; id: number }> {
    this.saving.set(true);
    return this.http
      .delete<{ deleted: true; id: number }>(
        `${this.apiBaseUrl}/batches/${batchId}/rundown/${rundownId}`,
        { withCredentials: true },
      )
      .pipe(
        tap({
          next: () => {
            this.items.update((list) =>
              list.filter((item) => item.id !== rundownId),
            );
            this.saving.set(false);
          },
          error: () => this.saving.set(false),
        }),
      );
  }

  copy(batchId: number, sourceBatchId: number): Observable<RundownItem[]> {
    this.saving.set(true);
    return this.http
      .post<RundownItem[]>(
        `${this.apiBaseUrl}/batches/${batchId}/rundown/copy`,
        { sourceBatchId },
        { withCredentials: true },
      )
      .pipe(
        tap({
          next: (items) => {
            this.items.set(items);
            this.saving.set(false);
          },
          error: () => this.saving.set(false),
        }),
      );
  }
}
