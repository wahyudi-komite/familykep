import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FamilyInfoPageItem } from '../models/family-info.models';

@Injectable({ providedIn: 'root' })
export class FamilyInfoService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  readonly pages = signal<FamilyInfoPageItem[]>([]);
  readonly loading = signal<boolean>(false);
  readonly saving = signal<boolean>(false);

  loadPages(): Observable<FamilyInfoPageItem[]> {
    this.loading.set(true);
    return this.http
      .get<FamilyInfoPageItem[]>(`${this.apiBaseUrl}/family-info`, {
        withCredentials: true,
      })
      .pipe(
        tap((list) => this.pages.set(list)),
        finalize(() => this.loading.set(false)),
      );
  }

  uploadPage(file: File, title?: string): Observable<FamilyInfoPageItem> {
    const formData = new FormData();
    formData.append('file', file);
    if (title?.trim()) {
      formData.append('title', title.trim());
    }
    this.saving.set(true);
    return this.http
      .post<FamilyInfoPageItem>(`${this.apiBaseUrl}/family-info`, formData, {
        withCredentials: true,
      })
      .pipe(
        tap((created) => {
          this.pages.update((list) =>
            [...list, created].sort((a, b) => a.pageOrder - b.pageOrder),
          );
        }),
        finalize(() => this.saving.set(false)),
      );
  }

  updatePage(
    id: number,
    payload: { title?: string; direction?: 'up' | 'down' },
  ): Observable<FamilyInfoPageItem[]> {
    this.saving.set(true);
    return this.http
      .patch<FamilyInfoPageItem[]>(
        `${this.apiBaseUrl}/family-info/${id}`,
        payload,
        { withCredentials: true },
      )
      .pipe(
        tap((list) => this.pages.set(list)),
        finalize(() => this.saving.set(false)),
      );
  }

  deletePage(id: number): Observable<FamilyInfoPageItem[]> {
    this.saving.set(true);
    return this.http
      .delete<FamilyInfoPageItem[]>(`${this.apiBaseUrl}/family-info/${id}`, {
        withCredentials: true,
      })
      .pipe(
        tap((list) => this.pages.set(list)),
        finalize(() => this.saving.set(false)),
      );
  }

  getImageUrl(id: number): string {
    return `${this.apiBaseUrl}/family-info/${id}/image`;
  }
}
