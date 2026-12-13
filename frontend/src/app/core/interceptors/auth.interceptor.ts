import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  catchError,
  finalize,
  Observable,
  shareReplay,
  switchMap,
  throwError,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthUser } from '../models/auth.models';
import { AuthService } from '../services/auth.service';

let refreshInFlight$: Observable<AuthUser> | null = null;

/**
 * Cookies are httpOnly and scoped to the API origin, so the browser sends them
 * automatically. `withCredentials` is still set explicitly for credentialed
 * CORS requests during local development.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const isApiRequest = req.url.startsWith(environment.apiBaseUrl);

  const outgoingRequest = isApiRequest
    ? req.clone({ withCredentials: true })
    : req;

  return next(outgoingRequest).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        isApiRequest &&
        !req.url.endsWith('/auth/login') &&
        !req.url.endsWith('/auth/refresh') &&
        !req.url.endsWith('/auth/logout')
      ) {
        if (!refreshInFlight$) {
          refreshInFlight$ = authService.refresh().pipe(
            shareReplay(1),
            finalize(() => {
              refreshInFlight$ = null;
            }),
          );
        }

        return refreshInFlight$.pipe(
          switchMap(() => next(outgoingRequest)),
          catchError((refreshError: unknown) => {
            authService.clearSession();
            if (!router.url.startsWith('/login')) {
              void router.navigateByUrl('/login');
            }
            return throwError(() => refreshError);
          }),
        );
      }
      if (error instanceof HttpErrorResponse && error.status === 0) {
        return throwError(
          () =>
            new HttpErrorResponse({
              error: {
                message:
                  'Server belum siap atau sedang tidak dapat dihubungi. Silakan coba beberapa saat lagi.',
              },
              headers: error.headers,
              status: 0,
              statusText: error.statusText,
              url: error.url ?? undefined,
            }),
        );
      }

      return throwError(() => error);
    }),
  );
};
