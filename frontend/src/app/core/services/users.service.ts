import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateUserRequest,
  PlatformUserSummary,
  ResetUserPasswordRequest,
  UpdateUserRequest,
} from '../models/rundown.models';

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  readonly users = signal<PlatformUserSummary[]>([]);
  readonly loading = signal<boolean>(false);
  readonly saving = signal<boolean>(false);

  readonly activeParticipants = computed(() =>
    this.users().filter(
      (u) => u.role.toLowerCase() === 'participant' && u.isActive,
    ),
  );

  loadAll(): Observable<PlatformUserSummary[]> {
    this.loading.set(true);
    return this.http
      .get<PlatformUserSummary[]>(`${this.apiBaseUrl}/users`, {
        withCredentials: true,
      })
      .pipe(
        tap((users) => this.users.set(users)),
        finalize(() => this.loading.set(false)),
      );
  }

  create(payload: CreateUserRequest): Observable<PlatformUserSummary> {
    this.saving.set(true);
    return this.http
      .post<PlatformUserSummary>(`${this.apiBaseUrl}/users`, payload, {
        withCredentials: true,
      })
      .pipe(
        tap((created) => {
          this.users.update((list) =>
            [...list, created].sort((a, b) =>
              a.username.localeCompare(b.username),
            ),
          );
        }),
        finalize(() => this.saving.set(false)),
      );
  }

  update(
    id: number,
    payload: UpdateUserRequest,
  ): Observable<PlatformUserSummary> {
    this.saving.set(true);
    return this.http
      .patch<PlatformUserSummary>(`${this.apiBaseUrl}/users/${id}`, payload, {
        withCredentials: true,
      })
      .pipe(
        tap((updated) => {
          this.users.update((list) =>
            list.map((item) => (item.id === id ? updated : item)),
          );
        }),
        finalize(() => this.saving.set(false)),
      );
  }

  resetPassword(
    id: number,
    payload: ResetUserPasswordRequest = {},
  ): Observable<{ message: string }> {
    this.saving.set(true);
    return this.http
      .post<{ message: string }>(
        `${this.apiBaseUrl}/users/${id}/reset-password`,
        payload,
        { withCredentials: true },
      )
      .pipe(
        tap(() => {
          this.users.update((list) =>
            list.map((item) =>
              item.id === id ? { ...item, cpasswd: 0 } : item,
            ),
          );
        }),
        finalize(() => this.saving.set(false)),
      );
  }
}
