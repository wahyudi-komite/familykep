import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AppIconComponent],
  template: `
    <div class="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8">
      <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div class="mb-6">
          <a
            routerLink="/"
            class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <app-icon name="arrow-left" sizeClass="h-3.5 w-3.5" />
            <span>Kembali ke halaman publik</span>
          </a>
          <h1 class="mt-3 text-2xl font-bold text-slate-900">Admin CMS Login</h1>
          <p class="mt-1 text-sm text-slate-600">
            Masuk menggunakan akun Event Admin atau Super Admin untuk mengelola Batch dan Sub-batch.
          </p>
        </div>

        @if (errorMessage()) {
          <div
            role="alert"
            class="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
          >
            <app-icon name="alert-circle" sizeClass="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{{ errorMessage() }}</span>
          </div>
        }

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="space-y-4">
          <div class="space-y-1.5">
            <label for="admin-email" class="block text-sm font-medium text-slate-800">
              Email Admin
            </label>
            <input
              id="admin-email"
              type="email"
              formControlName="email"
              autocomplete="email"
              placeholder="admin@example.local"
              class="block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
            />
          </div>

          <div class="space-y-1.5">
            <label for="admin-password" class="block text-sm font-medium text-slate-800">
              Password
            </label>
            <div class="relative">
              <input
                id="admin-password"
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="password"
                autocomplete="current-password"
                class="block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
              <button
                type="button"
                (click)="togglePassword()"
                [attr.aria-label]="showPassword() ? 'Sembunyikan password' : 'Tampilkan password'"
                class="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 hover:text-slate-800"
              >
                <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" sizeClass="h-4 w-4" />
              </button>
            </div>
          </div>

          <button
            type="submit"
            [disabled]="loginForm.invalid || isSubmitting()"
            class="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <app-icon name="sign-in" sizeClass="h-4 w-4" />
            <span>{{ isSubmitting() ? 'Memproses...' : 'Masuk ke Admin CMS' }}</span>
          </button>
        </form>
      </div>
    </div>
  `,
})
export class AdminLoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly isSubmitting = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  togglePassword(): void {
    this.showPassword.update((current) => !current);
  }

  onSubmit(): void {
    if (this.loginForm.invalid || this.isSubmitting()) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.authService.loginAdmin(this.loginForm.getRawValue()).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        void this.router.navigateByUrl('/admin');
      },
      error: (err: unknown) => {
        this.isSubmitting.set(false);
        if (err instanceof HttpErrorResponse) {
          const msg = (err.error as { message?: string | string[] } | undefined)?.message;
          this.errorMessage.set(
            Array.isArray(msg)
              ? msg.join(', ')
              : msg ?? 'Gagal masuk. Periksa email dan password Anda.',
          );
          return;
        }
        this.errorMessage.set('Terjadi gangguan koneksi ke server.');
      },
    });
  }
}
