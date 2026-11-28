import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminLoginRequest,
  AdminLoginResponse,
  AuthUser,
  RoleCode,
} from '../models/domain.models';
import { ParticipantLoginRequest } from '../models/public.models';

const TOKEN_STORAGE_KEY = 'adm_fv_access_token';
const USER_STORAGE_KEY = 'adm_fv_auth_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly tokenSignal = signal<string | null>(this.readStoredToken());
  private readonly userSignal = signal<AuthUser | null>(this.readStoredUser());

  readonly accessToken = this.tokenSignal.asReadonly();
  readonly user = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(
    () => Boolean(this.tokenSignal()) && Boolean(this.userSignal()),
  );
  readonly isAdmin = computed(() => {
    const roles = this.userSignal()?.roles ?? [];
    return (
      roles.includes(RoleCode.SUPER_ADMIN) ||
      roles.includes(RoleCode.EVENT_ADMIN)
    );
  });
  readonly isSuperAdmin = computed(() =>
    (this.userSignal()?.roles ?? []).includes(RoleCode.SUPER_ADMIN),
  );
  readonly isParticipant = computed(
    () =>
      this.userSignal()?.subjectType === 'PARTICIPANT' ||
      (this.userSignal()?.roles ?? []).includes(RoleCode.PARTICIPANT),
  );

  loginAdmin(payload: AdminLoginRequest): Observable<AdminLoginResponse> {
    return this.http
      .post<AdminLoginResponse>(
        `${environment.apiBaseUrl}/auth/admin/login`,
        payload,
      )
      .pipe(tap((response) => this.persistSession(response.accessToken, response.user)));
  }

  loginParticipant(payload: ParticipantLoginRequest): Observable<AdminLoginResponse> {
    return this.http
      .post<AdminLoginResponse>(
        `${environment.apiBaseUrl}/auth/participant/login`,
        payload,
      )
      .pipe(tap((response) => this.persistSession(response.accessToken, response.user)));
  }

  fetchMe(): Observable<AuthUser> {
    return this.http.get<AuthUser>(`${environment.apiBaseUrl}/auth/me`).pipe(
      tap((user) => {
        const token = this.tokenSignal();
        if (token) {
          this.persistSession(token, user);
        }
      }),
    );
  }

  hasRole(role: RoleCode): boolean {
    return (this.userSignal()?.roles ?? []).includes(role);
  }

  clearSession(): void {
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  }

  logout(redirectTo = '/admin/login'): void {
    this.clearSession();
    void this.router.navigateByUrl(redirectTo);
  }

  private persistSession(token: string, user: AuthUser): void {
    this.tokenSignal.set(token);
    this.userSignal.set(user);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    }
  }

  private readStoredToken(): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  }

  private readStoredUser(): AuthUser | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      localStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
  }
}
