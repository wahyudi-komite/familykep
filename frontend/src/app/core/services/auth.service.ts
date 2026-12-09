import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  computed,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthUser,
  ChangePasswordRequest,
  LoginRequest,
} from '../models/auth.models';

const USER_STORAGE_KEY = 'fv_auth_user';
const SKIP_PASSWORD_PROMPT_KEY = 'fv_pw_prompt_skipped';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly apiBaseUrl = environment.apiBaseUrl;

  private readonly userSignal = signal<AuthUser | null>(this.readStoredUser());
  private readonly passwordPromptSkippedSignal = signal<boolean>(
    this.readSkippedFlag(),
  );

  readonly user = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this.userSignal()));
  readonly isSuperAdmin = computed(
    () => this.userSignal()?.role.name.toLowerCase() === 'superadmin',
  );
  readonly mustChangePassword = computed(
    () => this.userSignal()?.cpasswd === 0,
  );
  readonly passwordPromptSkipped = this.passwordPromptSkippedSignal.asReadonly();
  readonly shouldPromptPasswordChange = computed(
    () => this.mustChangePassword() && !this.passwordPromptSkippedSignal(),
  );

  login(payload: LoginRequest): Observable<AuthUser> {
    return this.http
      .post<AuthUser>(`${this.apiBaseUrl}/auth/login`, payload, {
        withCredentials: true,
      })
      .pipe(
        tap((user) => {
          this.resetPasswordPromptSkip();
          this.persistUser(user);
        }),
      );
  }

  fetchMe(): Observable<AuthUser> {
    return this.http
      .get<AuthUser>(`${this.apiBaseUrl}/auth/me`, { withCredentials: true })
      .pipe(tap((user) => this.persistUser(user)));
  }

  refresh(): Observable<AuthUser> {
    return this.http
      .post<AuthUser>(
        `${this.apiBaseUrl}/auth/refresh`,
        {},
        { withCredentials: true },
      )
      .pipe(tap((user) => this.persistUser(user)));
  }

  changePassword(payload: ChangePasswordRequest): Observable<{ message: string }> {
    return this.http
      .post<{ message: string }>(
        `${this.apiBaseUrl}/auth/change-password`,
        payload,
        { withCredentials: true },
      )
      .pipe(
        tap(() => {
          const current = this.userSignal();
          if (current) {
            this.persistUser({ ...current, cpasswd: 1 });
          }
        }),
      );
  }

  hasPermission(permission: string): boolean {
    const user = this.userSignal();
    if (!user) {
      return false;
    }
    return (
      user.role.name.toLowerCase() === 'superadmin' ||
      user.permissions.includes(permission)
    );
  }

  logout(redirectTo = '/login'): void {
    this.http
      .post(
        `${this.apiBaseUrl}/auth/logout`,
        {},
        { withCredentials: true },
      )
      .subscribe({
        next: () => this.finishLogout(redirectTo),
        error: () => this.finishLogout(redirectTo),
      });
  }

  skipPasswordChange(): void {
    this.passwordPromptSkippedSignal.set(true);
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem(SKIP_PASSWORD_PROMPT_KEY, '1');
    }
  }

  clearSession(): void {
    this.userSignal.set(null);
    this.resetPasswordPromptSkip();
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  }

  private resetPasswordPromptSkip(): void {
    this.passwordPromptSkippedSignal.set(false);
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.removeItem(SKIP_PASSWORD_PROMPT_KEY);
    }
  }

  private readSkippedFlag(): boolean {
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }
    return sessionStorage.getItem(SKIP_PASSWORD_PROMPT_KEY) === '1';
  }

  private finishLogout(redirectTo: string): void {
    this.clearSession();
    void this.router.navigateByUrl(redirectTo);
  }

  private persistUser(user: AuthUser): void {
    this.userSignal.set(user);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    }
  }

  private readStoredUser(): AuthUser | null {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      localStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
  }
}
