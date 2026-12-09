import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../core/services/auth.service';
import { BrandMarkComponent } from '../shared/ui/brand-mark/brand-mark.component';
import { AppIconComponent } from '../shared/ui/icon/app-icon.component';

function passwordsMatch(
  control: AbstractControl,
): ValidationErrors | null {
  const parent = control.parent;
  if (!parent) {
    return null;
  }
  return control.value === parent.get('newPassword')?.value
    ? null
    : { passwordMismatch: true };
}

@Component({
  selector: 'app-change-password',
  imports: [ReactiveFormsModule, RouterLink, BrandMarkComponent, AppIconComponent],
  templateUrl: './change-password.component.html',
  styleUrl: './change-password.component.scss',
})
export class ChangePasswordComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly forced = this.authService.mustChangePassword();

  readonly form = this.formBuilder.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required, passwordsMatch]],
  });

  constructor() {
    this.form.controls.newPassword.valueChanges.subscribe(() => {
      this.form.controls.confirmPassword.updateValueAndValidity({
        onlySelf: true,
      });
    });
  }

  skip(): void {
    this.authService.skipPasswordChange();
    void this.router.navigateByUrl('/');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.authService
      .changePassword(this.form.getRawValue())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.successMessage.set(response.message);
          this.authService.fetchMe().subscribe({
            next: () => {
              void this.router.navigateByUrl('/');
            },
            error: () => {
              void this.router.navigateByUrl('/login');
            },
          });
        },
        error: (error: { status?: number; error?: { message?: string } }) => {
          if (error.status === 400) {
            this.errorMessage.set(
              error.error?.message ?? 'Password saat ini tidak sesuai.',
            );
            return;
          }
          this.errorMessage.set('Gagal menyimpan password. Coba lagi.');
        },
      });
  }
}
