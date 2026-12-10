import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';

const FALLBACK_ADMIN_WA = '6282298227670';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="flex min-h-dvh items-center justify-center bg-[#F7F8F5] p-4 text-[#14171A]">
      <div class="w-full max-w-md rounded-3xl border border-black/10 bg-white p-7 shadow-sm sm:p-8">
        <div class="flex flex-col items-center text-center">
          <div class="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-black/10 bg-[#F7F8F5] p-2">
            <img
              src="favicon.ico"
              alt="Family Visit ADM"
              class="h-full w-full object-contain"
            />
          </div>
          <h1 class="mt-4 text-2xl font-extrabold tracking-tight text-[#14171A]">
            Family <span class="text-[#D91E2A]">Visit</span>
          </h1>
          <p class="mt-1 text-xs font-medium text-[#5C636A]">
            ADM Engine Plant · Information System
          </p>
          <div class="mt-4 h-1 w-16 rounded-full bg-gradient-to-r from-[#0284C7] via-[#FACC15] to-[#D91E2A]"></div>
        </div>

        <div class="mt-6">
          <h2 class="text-lg font-extrabold tracking-tight text-[#14171A]">
            Hubungi Admin
          </h2>
          <p class="mt-1 text-xs leading-relaxed text-[#5C636A]">
            Reset password dilakukan oleh admin melalui WhatsApp
          </p>
        </div>

        <form class="mt-5 grid gap-3.5" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div>
            <label
              for="fp-npk"
              class="font-mono-tabular block text-xs font-bold text-[#14171A]"
            >
              NPK <span class="text-[#D91E2A]">*</span>
            </label>
            <input
              id="fp-npk"
              type="text"
              formControlName="npk"
              placeholder="Npk.."
              class="mt-1.5 h-12 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3.5 text-sm font-medium text-[#14171A] outline-none transition-all placeholder:text-[#5C636A]/60 focus:border-[#D91E2A] focus:bg-white focus:ring-4 focus:ring-[#D91E2A]/10"
            />
            <p class="mt-1.5 text-[11px] font-medium text-[#5C636A]">
              NPK akan disertakan pada pesan WhatsApp
            </p>
            @if (form.controls.npk.touched && form.controls.npk.invalid) {
              <small class="mt-1 block text-xs font-medium text-[#B3121D]">
                NPK wajib diisi.
              </small>
            }
          </div>

          <button
            type="submit"
            class="mt-1 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#D91E2A] px-5 text-sm font-bold text-white transition-all hover:brightness-95 active:scale-[0.98]"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
            <span>Hubungi Admin</span>
          </button>
        </form>

        <p class="mt-6 text-center text-xs text-[#5C636A]">
          Kembali ke
          <a
            routerLink="/login"
            class="ml-1 font-bold text-[#D91E2A] hover:underline"
          >
            Masuk
          </a>
        </p>
      </div>
    </div>
  `,
})
export class ForgotPasswordComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly http = inject(HttpClient);

  readonly adminWa = signal<string>(FALLBACK_ADMIN_WA);

  readonly form = this.formBuilder.nonNullable.group({
    npk: ['', [Validators.required, Validators.maxLength(50)]],
  });

  ngOnInit(): void {
    this.http
      .get<{ adminWa: string }>(
        `${environment.apiBaseUrl}/auth/forgot-password-config`,
      )
      .subscribe({
        next: (res) => {
          if (res?.adminWa) {
            this.adminWa.set(res.adminWa);
          }
        },
        error: () => {
          this.adminWa.set(FALLBACK_ADMIN_WA);
        },
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const npk = this.form.controls.npk.value.trim();
    if (!npk) {
      this.form.controls.npk.setErrors({ required: true });
      this.form.markAllAsTouched();
      return;
    }

    const message = `Admin, tolong reset password saya dengan NPK ${npk}`;
    const url = `https://wa.me/${this.adminWa()}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
