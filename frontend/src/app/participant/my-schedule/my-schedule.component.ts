import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  MyAssignmentView,
  MyParticipantProfile,
} from '../../core/models/public.models';
import { AuthService } from '../../core/services/auth.service';
import {
  PublicApiService,
  formatApiErrorMessage,
} from '../../core/services/public-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { formatDateId, formatTimeRange } from '../../public/shared/public-format';

@Component({
  selector: 'app-my-schedule',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    AppIconComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="space-y-5">
      <div>
        <h1 class="text-xl font-bold text-slate-900">My Sub-batch</h1>
        <p class="text-sm text-slate-600">
          Lihat jadwal penugasan Batch & Sub-batch pribadi Anda. Tanpa masuk pun, Anda tetap dapat menjelajahi seluruh event di <a routerLink="/batches" class="font-semibold text-slate-900 underline">All Batches</a>.
        </p>
      </div>

      @if (authService.isAuthenticated() && authService.isParticipant()) {
        @if (loadingPersonal()) {
          <div class="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
        } @else if (personalError()) {
          <div class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
            <p class="font-semibold">Gagal memuat jadwal peserta</p>
            <p class="mt-1">{{ personalError() }}</p>
            <div class="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                (click)="loadPersonalData()"
                class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-rose-900 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
              >
                <app-icon name="refresh" sizeClass="h-4 w-4" />
                <span>Coba Lagi</span>
              </button>
              <button
                type="button"
                (click)="logoutParticipant()"
                class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-100"
              >
                <app-icon name="sign-out" sizeClass="h-4 w-4" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        } @else {
          <!-- Profile Header -->
          <section class="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
            <div class="flex items-start gap-3">
              <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-900 text-white">
                <app-icon name="user" sizeClass="h-6 w-6" />
              </div>
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-900">
                    {{ profile()?.participantCode || authService.user()?.participantCode }}
                  </span>
                  @if (profile()?.department) {
                    <span class="text-xs text-slate-500">{{ profile()?.department }}</span>
                  }
                </div>
                <h2 class="mt-1 text-base font-bold text-slate-900">
                  {{ profile()?.fullName || authService.user()?.fullName }}
                </h2>
                <p class="text-xs text-slate-500">
                  Akun peserta hanya menampilkan informasi penugasan pribadi Anda.
                </p>
              </div>
            </div>

            <button
              type="button"
              (click)="logoutParticipant()"
              class="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <app-icon name="sign-out" sizeClass="h-4 w-4" />
              <span>Keluar</span>
            </button>
          </section>

          <!-- Personal Assignment Card -->
          @if (assignment(); as assigned) {
            <section class="rounded-2xl border-2 border-indigo-200 bg-indigo-50/60 p-5 shadow-xs space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="rounded-full bg-indigo-900 px-3 py-1 text-xs font-semibold text-white">
                    Penugasan Resmi Anda
                  </span>
                  <span class="rounded-full border border-indigo-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-indigo-900">
                    {{ assigned.batch.code }} • {{ assigned.subBatch.code }}
                  </span>
                  @if (assigned.subBatch.isActive) {
                    <app-status-badge status="Active" />
                  }
                </div>
              </div>

              <div>
                <h3 class="text-xl font-bold text-slate-900">{{ assigned.subBatch.name }}</h3>
                <p class="text-sm font-medium text-slate-700">{{ assigned.batch.name }}</p>
                @if (assigned.subBatch.eventConcept) {
                  <p class="mt-2 text-xs text-indigo-950">{{ assigned.subBatch.eventConcept }}</p>
                }
              </div>

              <div class="grid gap-2 text-sm text-slate-700 sm:grid-cols-3">
                <div class="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5">
                  <app-icon name="calendar" sizeClass="h-4 w-4 shrink-0 text-indigo-700" />
                  <span>{{ formatDateId(assigned.subBatch.eventDate) }}</span>
                </div>
                <div class="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5">
                  <app-icon name="clock" sizeClass="h-4 w-4 shrink-0 text-indigo-700" />
                  <span>{{ formatTimeRange(assigned.subBatch.startTime, assigned.subBatch.endTime) }}</span>
                </div>
                <div class="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5">
                  <app-icon name="map-pin" sizeClass="h-4 w-4 shrink-0 text-indigo-700" />
                  <span>{{ assigned.subBatch.venue || 'Lokasi menunggu konfirmasi' }}</span>
                </div>
              </div>

              <div class="flex flex-wrap gap-2 pt-1">
                <a
                  [routerLink]="['/sub-batches', assigned.subBatch.id]"
                  [queryParams]="{ tab: 'agenda' }"
                  class="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-indigo-900 px-4 py-2 text-xs font-semibold text-white no-underline hover:bg-indigo-800"
                >
                  <app-icon name="clock" sizeClass="h-4 w-4" />
                  <span>Buka Agenda</span>
                </a>
                <a
                  [routerLink]="['/sub-batches', assigned.subBatch.id]"
                  [queryParams]="{ tab: 'route' }"
                  class="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-indigo-900 no-underline hover:bg-indigo-100"
                >
                  <app-icon name="map" sizeClass="h-4 w-4" />
                  <span>Factory Visit Route</span>
                </a>
                <a
                  [routerLink]="['/sub-batches', assigned.subBatch.id]"
                  [queryParams]="{ tab: 'checklist' }"
                  class="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-indigo-900 no-underline hover:bg-indigo-100"
                >
                  <app-icon name="check-square" sizeClass="h-4 w-4" />
                  <span>Safety & Preparation</span>
                </a>
                <a
                  [routerLink]="['/sub-batches', assigned.subBatch.id]"
                  [queryParams]="{ tab: 'emergency' }"
                  class="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-800 no-underline hover:bg-rose-50"
                >
                  <app-icon name="phone" sizeClass="h-4 w-4" />
                  <span>Emergency Contacts</span>
                </a>
              </div>
            </section>
          } @else {
            <app-empty-state
              title="Belum ada penugasan Sub-batch aktif"
              message="Akun Anda belum ditempatkan pada Sub-batch mana pun. Hubungi panitia jika Anda seharusnya sudah memiliki penugasan, atau jelajahi seluruh Batch yang tersedia."
              icon="calendar"
              actionLabel="Jelajahi All Batches"
              actionRoute="/batches"
            />
          }
        }
      } @else {
        <!-- Participant Login Card (Participant Code + Admin-issued 6-digit PIN) -->
        @if (authService.isAuthenticated() && authService.isAdmin()) {
          <div class="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
            Saat ini Anda masuk menggunakan akun <span class="font-semibold">Admin</span>. Masuk dengan Kode Peserta & PIN di bawah jika Anda ingin menguji tampilan peserta pribadi.
          </div>
        }

        <section class="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div class="flex items-center gap-3">
            <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-900">
              <app-icon name="lock" sizeClass="h-5 w-5" />
            </div>
            <div>
              <h2 class="text-base font-bold text-slate-900">Masuk ke My Sub-batch</h2>
              <p class="text-xs text-slate-600">Gunakan Kode Peserta dan PIN 6 digit dari panitia.</p>
            </div>
          </div>

          <form (ngSubmit)="submitLogin()" class="mt-5 space-y-4">
            <div>
              <label for="participantCode" class="block text-xs font-semibold text-slate-700">
                Kode Peserta
              </label>
              <input
                id="participantCode"
                name="participantCode"
                type="text"
                autocomplete="username"
                placeholder="Contoh: ADM-1001"
                [ngModel]="participantCode()"
                (ngModelChange)="participantCode.set($event)"
                class="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm uppercase text-slate-900 focus:border-slate-900 focus:outline-none"
                required
              />
            </div>

            <div>
              <label for="pin" class="block text-xs font-semibold text-slate-700">
                PIN (6 digit dari Panitia)
              </label>
              <div class="relative mt-1">
                <input
                  id="pin"
                  name="pin"
                  [type]="showPin() ? 'text' : 'password'"
                  inputmode="numeric"
                  maxlength="6"
                  autocomplete="current-password"
                  placeholder="••••••"
                  [ngModel]="pin()"
                  (ngModelChange)="pin.set($event)"
                  class="min-h-[44px] w-full rounded-xl border border-slate-300 pr-11 pl-3.5 py-2 text-sm tracking-widest text-slate-900 focus:border-slate-900 focus:outline-none"
                  required
                />
                <button
                  type="button"
                  (click)="showPin.set(!showPin())"
                  [attr.aria-label]="showPin() ? 'Sembunyikan PIN' : 'Tampilkan PIN'"
                  class="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <app-icon [name]="showPin() ? 'eye-off' : 'eye'" sizeClass="h-4 w-4" />
                </button>
              </div>
              <p class="mt-1.5 text-[11px] text-slate-500">
                PIN diterbitkan oleh panitia (bukan tanggal lahir). Hubungi panitia untuk reset PIN jika lupa.
              </p>
            </div>

            @if (loginError()) {
              <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                {{ loginError() }}
              </div>
            }

            <button
              type="submit"
              [disabled]="submitting()"
              class="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              <app-icon name="sign-in" sizeClass="h-4 w-4" />
              <span>{{ submitting() ? 'Memverifikasi...' : 'Masuk My Sub-batch' }}</span>
            </button>
          </form>

          <div class="mt-5 border-t border-slate-100 pt-4 text-center">
            <a
              routerLink="/batches"
              class="inline-flex min-h-[44px] items-center justify-center gap-1 text-xs font-semibold text-slate-700 no-underline hover:text-slate-950"
            >
              <span>Jelajahi seluruh Batch tanpa login</span>
              <app-icon name="chevron-right" sizeClass="h-4 w-4" />
            </a>
          </div>
        </section>
      }
    </div>
  `,
})
export class MyScheduleComponent implements OnInit {
  protected readonly authService = inject(AuthService);
  private readonly api = inject(PublicApiService);

  protected readonly participantCode = signal<string>('');
  protected readonly pin = signal<string>('');
  protected readonly showPin = signal<boolean>(false);
  protected readonly submitting = signal<boolean>(false);
  protected readonly loginError = signal<string | null>(null);

  protected readonly loadingPersonal = signal<boolean>(false);
  protected readonly personalError = signal<string | null>(null);
  protected readonly profile = signal<MyParticipantProfile | null>(null);
  protected readonly assignment = signal<MyAssignmentView | null>(null);

  protected readonly formatDateId = formatDateId;
  protected readonly formatTimeRange = formatTimeRange;

  ngOnInit(): void {
    if (this.authService.isAuthenticated() && this.authService.isParticipant()) {
      this.loadPersonalData();
    }
  }

  submitLogin(): void {
    const code = this.participantCode().trim().toUpperCase();
    const rawPin = this.pin().trim();

    if (!code) {
      this.loginError.set('Masukkan Kode Peserta Anda.');
      return;
    }
    if (!/^\d{6}$/.test(rawPin)) {
      this.loginError.set('PIN harus berupa 6 digit angka.');
      return;
    }

    this.submitting.set(true);
    this.loginError.set(null);

    this.authService.loginParticipant({ participantCode: code, pin: rawPin }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.pin.set('');
        this.loadPersonalData();
      },
      error: (err) => {
        this.submitting.set(false);
        this.loginError.set(
          formatApiErrorMessage(err, 'Kode Peserta atau PIN tidak valid.'),
        );
      },
    });
  }

  loadPersonalData(): void {
    this.loadingPersonal.set(true);
    this.personalError.set(null);

    forkJoin({
      profile: this.api.getMyProfile(),
      assignmentRes: this.api.getMyAssignment(),
    }).subscribe({
      next: ({ profile, assignmentRes }) => {
        this.profile.set(profile);
        this.assignment.set(assignmentRes.assignment);
        this.loadingPersonal.set(false);
      },
      error: (err) => {
        this.personalError.set(
          formatApiErrorMessage(err, 'Tidak dapat mengambil jadwal penugasan Anda.'),
        );
        this.loadingPersonal.set(false);
      },
    });
  }

  logoutParticipant(): void {
    this.profile.set(null);
    this.assignment.set(null);
    this.authService.logout('/my-schedule');
  }
}
