import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MeRundownResponse } from '../models/rundown.models';

@Injectable({ providedIn: 'root' })
export class MeRundownService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  readonly data = signal<MeRundownResponse | null>(null);
  readonly loading = signal<boolean>(false);

  load(): Observable<MeRundownResponse> {
    this.loading.set(true);
    return this.http
      .get<MeRundownResponse>(`${this.apiBaseUrl}/me/rundown`, {
        withCredentials: true,
      })
      .pipe(
        tap({
          next: (res) => {
            this.data.set(res);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        }),
      );
  }
}
