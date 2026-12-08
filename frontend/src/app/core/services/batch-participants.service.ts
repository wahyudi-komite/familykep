import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AssignParticipantResponse,
  BatchParticipantsResponse,
  BatchParticipantSummary,
} from '../models/rundown.models';

@Injectable({ providedIn: 'root' })
export class BatchParticipantsService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  readonly participants = signal<BatchParticipantSummary[]>([]);
  readonly count = signal<number>(0);
  readonly quota = signal<number>(0);
  readonly loading = signal<boolean>(false);
  readonly saving = signal<boolean>(false);

  load(batchId: number): Observable<BatchParticipantsResponse> {
    this.loading.set(true);
    return this.http
      .get<BatchParticipantsResponse>(
        `${this.apiBaseUrl}/batches/${batchId}/participants`,
        { withCredentials: true },
      )
      .pipe(
        tap({
          next: (res) => {
            this.participants.set(res.participants);
            this.count.set(res.count);
            this.quota.set(res.quota);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        }),
      );
  }

  assign(
    batchId: number,
    userId: number,
  ): Observable<AssignParticipantResponse> {
    this.saving.set(true);
    return this.http
      .post<AssignParticipantResponse>(
        `${this.apiBaseUrl}/batches/${batchId}/participants`,
        { userId },
        { withCredentials: true },
      )
      .pipe(
        tap({
          next: (assigned) => {
            this.participants.update((list) => {
              if (list.some((p) => p.id === assigned.id)) return list;
              const next = [
                ...list,
                {
                  id: assigned.id,
                  username: assigned.username,
                  name: assigned.name,
                },
              ];
              this.count.set(next.length);
              return next;
            });
            this.saving.set(false);
          },
          error: () => this.saving.set(false),
        }),
      );
  }

  unassign(
    batchId: number,
    userId: number,
  ): Observable<{ removed: true; id: number }> {
    this.saving.set(true);
    return this.http
      .delete<{ removed: true; id: number }>(
        `${this.apiBaseUrl}/batches/${batchId}/participants/${userId}`,
        { withCredentials: true },
      )
      .pipe(
        tap({
          next: () => {
            this.participants.update((list) => {
              const next = list.filter((p) => p.id !== userId);
              this.count.set(next.length);
              return next;
            });
            this.saving.set(false);
          },
          error: () => this.saving.set(false),
        }),
      );
  }
}
