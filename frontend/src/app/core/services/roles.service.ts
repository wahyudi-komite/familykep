import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateRoleRequest,
  RolePermissionItem,
  RoleSummary,
  UpdateRoleRequest,
} from '../models/role.models';

@Injectable({ providedIn: 'root' })
export class RolesService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  readonly roles = signal<RoleSummary[]>([]);
  readonly permissions = signal<RolePermissionItem[]>([]);
  readonly loading = signal<boolean>(false);
  readonly saving = signal<boolean>(false);

  loadAll(): Observable<RoleSummary[]> {
    this.loading.set(true);
    return this.http
      .get<RoleSummary[]>(`${this.apiBaseUrl}/roles`, {
        withCredentials: true,
      })
      .pipe(
        tap((roles) => this.roles.set(roles)),
        finalize(() => this.loading.set(false)),
      );
  }

  loadPermissions(): Observable<RolePermissionItem[]> {
    return this.http
      .get<RolePermissionItem[]>(`${this.apiBaseUrl}/roles/permissions`, {
        withCredentials: true,
      })
      .pipe(tap((perms) => this.permissions.set(perms)));
  }

  create(payload: CreateRoleRequest): Observable<RoleSummary> {
    this.saving.set(true);
    return this.http
      .post<RoleSummary>(`${this.apiBaseUrl}/roles`, payload, {
        withCredentials: true,
      })
      .pipe(
        tap((created) => {
          this.roles.update((list) => [...list, created]);
        }),
        finalize(() => this.saving.set(false)),
      );
  }

  update(id: number, payload: UpdateRoleRequest): Observable<RoleSummary> {
    this.saving.set(true);
    return this.http
      .patch<RoleSummary>(`${this.apiBaseUrl}/roles/${id}`, payload, {
        withCredentials: true,
      })
      .pipe(
        tap((updated) => {
          this.roles.update((list) =>
            list.map((item) => (item.id === id ? updated : item)),
          );
        }),
        finalize(() => this.saving.set(false)),
      );
  }

  remove(id: number): Observable<{ message: string }> {
    this.saving.set(true);
    return this.http
      .delete<{ message: string }>(`${this.apiBaseUrl}/roles/${id}`, {
        withCredentials: true,
      })
      .pipe(
        tap(() => {
          this.roles.update((list) => list.filter((item) => item.id !== id));
        }),
        finalize(() => this.saving.set(false)),
      );
  }
}
