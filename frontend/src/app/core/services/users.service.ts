import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PlatformUserSummary } from '../models/rundown.models';

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  readonly users = signal<PlatformUserSummary[]>([]);
  readonly loading = signal<boolean>(false);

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
        tap({
          next: (users) => {
            this.users.set(users);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        }),
      );
  }
}
