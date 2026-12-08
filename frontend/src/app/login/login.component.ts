import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../core/services/auth.service';

import { BrandMarkComponent } from '../shared/ui/brand-mark/brand-mark.component';
import { AppIconComponent } from '../shared/ui/icon/app-icon.component';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, BrandMarkComponent, AppIconComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly formBuilder = inject(FormBuilder);

  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly errorMessage = signal<string | null>(null);

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  readonly form = this.formBuilder.nonNullable.group({
    username: ['', [Validators.required, Validators.maxLength(50)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    this.authService
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (user) => {
          if (user.cpasswd === 0) {
            void this.router.navigateByUrl('/change-password');
            return;
          }
          const returnUrl =
            this.route.snapshot.queryParamMap.get('returnUrl') ?? '/';
          void this.router.navigateByUrl(returnUrl);
        },
        error: (error: { status?: number; error?: { message?: string } }) => {
          if (error.status === 401) {
            this.errorMessage.set('Username atau password salah.');
          } else if (error.status === 423) {
            this.errorMessage.set(
              'Akun Anda nonaktif. Hubungi admin untuk mengaktifkan kembali.',
            );
          } else if (error.status === 429) {
            this.errorMessage.set(
              'Terlalu banyak percobaan masuk. Tunggu 1 menit lalu coba lagi.',
            );
          } else if (error.status && error.status >= 500) {
            this.errorMessage.set(
              'Terjadi gangguan pada server. Silakan coba beberapa saat lagi.',
            );
          } else {
            this.errorMessage.set(
              error.error?.message ??
                'Tidak dapat terhubung ke server. Coba lagi.',
            );
          }
        },
      });
  }
}
