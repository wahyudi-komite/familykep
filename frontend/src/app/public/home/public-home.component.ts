import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PublicHomeResponse } from '../../core/models/public.models';
import { AuthService } from '../../core/services/auth.service';
import {
  PublicApiService,
  formatApiErrorMessage,
} from '../../core/services/public-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import {
  PRIORITY_BADGE_MAP,
  formatDateId,
  formatDateRangeId,
  formatTimeRange,
} from '../shared/public-format';

@Component({
  selector: 'app-public-home',
  standalone: true,
  imports: [RouterLink, AppIconComponent, StatusBadgeComponent, EmptyStateComponent],
  template: `
    <div class="space-y-6">
      <!-- Hero Banner -->
      <section class="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 p-6 text-white shadow-sm">
        <div class="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div class="max-w-xl space-y-2">
            <span class="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-sky-200">
              <app-icon name="compass" sizeClass="h-3.5 w-3.5" />
              <span>Multi-Batch Event Hub</span>
            </span>
            <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">
              ADM Family Visit
            </h1>
            <p class="text-sm leading-relaxed text-slate-200">
              Pusat informasi jadwal kunjungan keluarga, agenda resmi, rute kunjungan pabrik, keselamatan, dan kontak panitia untuk seluruh Batch dan Sub-batch.
            </p>
          </div>

          <div class="flex flex-col gap-2.5 sm:shrink-0 sm:flex-row">
            <a
              routerLink="/batches"
              class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 no-underline transition hover:bg-slate-100"
            >
              <app-icon name="grid" sizeClass="h-4 w-4" />
              <span>All Batches</span>
            </a>
            <a
              routerLink="/my-schedule"
              class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white no-underline transition hover:bg-white/20"
            >
              <app-icon name="user" sizeClass="h-4 w-4" />
              <span>My Sub-batch</span>
            </a>
          </div>
        </div>
      </section>

      @if (loading()) {
        <div class="space-y-4" aria-busy="true">
          <div class="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
            <div class="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
          </div>
        </div>
      } @else if (errorMessage()) {
        <div class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
          <div class="flex items-start gap-3">
            <app-icon name="alert-circle" sizeClass="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
            <div class="flex-1 space-y-2">
              <p class="font-semibold">Gagal memuat halaman utama</p>
              <p>{{ errorMessage() }}</p>
              <button
                type="button"
                (click)="loadHome()"
                class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-900 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
              >
                <app-icon name="refresh" sizeClass="h-4 w-4" />
                <span>Coba Lagi</span>
              </button>
            </div>
          </div>
        </div>
      } @else if (home(); as data) {
        <!-- Section: My Sub-batch (Personal Assignment — visually distinct from Active Events) -->
        @if (data.mySubBatch; as my) {
          <section
            aria-label="My Sub-batch"
            class="rounded-2xl border-2 border-indigo-200 bg-indigo-50/70 p-5 shadow-xs"
          >
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="inline-flex items-center gap-1.5 rounded-full bg-indigo-900 px-3 py-1 text-xs font-semibold text-white">
                    <app-icon name="user" sizeClass="h-3.5 w-3.5" />
                    <span>My Sub-batch</span>
                  </span>
                  <span class="rounded-full border border-indigo-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-indigo-900">
                    {{ my.batch.code }} • {{ my.subBatch.code }}
                  </span>
                  @if (my.subBatch.isActive) {
                    <app-status-badge status="Active" />
                  }
                </div>
                <h2 class="pt-1 text-lg font-bold text-slate-900">
                  {{ my.subBatch.name }}
                </h2>
                <p class="text-sm text-slate-700">
                  {{ my.batch.name }}
                </p>
              </div>

              <a
                [routerLink]="['/sub-batches', my.subBatch.id]"
                class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-900 px-4 py-2 text-sm font-semibold text-white no-underline transition hover:bg-indigo-800"
              >
                <span>Buka Jadwal Saya</span>
                <app-icon name="chevron-right" sizeClass="h-4 w-4" />
              </a>
            </div>

            <div class="mt-4 grid gap-2 text-sm text-slate-700 sm:grid-cols-3">
              <div class="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2">
                <app-icon name="calendar" sizeClass="h-4 w-4 shrink-0 text-indigo-700" />
                <span>{{ formatDateId(my.subBatch.eventDate) }}</span>
              </div>
              <div class="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2">
                <app-icon name="clock" sizeClass="h-4 w-4 shrink-0 text-indigo-700" />
                <span>{{ formatTimeRange(my.subBatch.startTime, my.subBatch.endTime) }}</span>
              </div>
              <div class="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2">
                <app-icon name="map-pin" sizeClass="h-4 w-4 shrink-0 text-indigo-700" />
                <span>{{ my.subBatch.venue || 'Lokasi menunggu konfirmasi' }}</span>
              </div>
            </div>

            <div class="mt-4 flex flex-wrap gap-2">
              <a
                [routerLink]="['/sub-batches', my.subBatch.id]"
                [queryParams]="{ tab: 'agenda' }"
                class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-900 no-underline hover:bg-indigo-100"
              >
                <app-icon name="clock" sizeClass="h-4 w-4" />
                <span>Agenda</span>
              </a>
              <a
                [routerLink]="['/sub-batches', my.subBatch.id]"
                [queryParams]="{ tab: 'route' }"
                class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-900 no-underline hover:bg-indigo-100"
              >
                <app-icon name="map" sizeClass="h-4 w-4" />
                <span>Factory Visit Route</span>
              </a>
              <a
                [routerLink]="['/sub-batches', my.subBatch.id]"
                [queryParams]="{ tab: 'emergency' }"
                class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-800 no-underline hover:bg-rose-50"
              >
                <app-icon name="phone" sizeClass="h-4 w-4" />
                <span>Emergency Contacts</span>
              </a>
            </div>
          </section>
        } @else if (!authService.isParticipant()) {
          <section class="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
            <div class="flex items-start gap-3">
              <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-800">
                <app-icon name="lock" sizeClass="h-5 w-5" />
              </div>
              <div>
                <h2 class="text-sm font-bold text-slate-900">Punya Kode Peserta & PIN?</h2>
                <p class="text-xs text-slate-600">
                  Masuk ke <span class="font-semibold">My Sub-batch</span> untuk menampilkan jadwal penugasan pribadi Anda. Anda tetap bebas menjelajahi seluruh Batch yang dipublikasikan.
                </p>
              </div>
            </div>
            <a
              routerLink="/my-schedule"
              class="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-900 no-underline transition hover:bg-indigo-100"
            >
              <app-icon name="sign-in" sizeClass="h-4 w-4" />
              <span>Masuk My Sub-batch</span>
            </a>
          </section>
        }

        <!-- Section: Active Events (Admin-controlled, multi-sub-batch simultaneous) -->
        <section aria-label="Active Events" class="space-y-3">
          <div class="flex items-center justify-between gap-3">
            <div>
              <h2 class="text-lg font-bold text-slate-900">Active Events</h2>
              <p class="text-xs text-slate-600">
                Seluruh Batch dan Sub-batch yang saat ini ditandai aktif oleh panitia.
              </p>
            </div>
            <a
              routerLink="/batches"
              class="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-xs font-semibold text-slate-700 no-underline hover:bg-slate-200/60"
            >
              <span>All Batches</span>
              <app-icon name="chevron-right" sizeClass="h-4 w-4" />
            </a>
          </div>

          @if (!data.hasActiveEvents) {
            <app-empty-state
              [title]="data.emptyState.title"
              [message]="data.emptyState.message"
              icon="calendar"
              actionLabel="All Batches"
              actionRoute="/batches"
            />
          } @else {
            @if (data.activeSubBatches.length > 0) {
              <div class="grid gap-4 sm:grid-cols-2">
                @for (sub of data.activeSubBatches; track sub.id) {
                  <article class="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div class="space-y-3">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="text-xs font-semibold text-slate-500">
                          {{ sub.batchCode }} • {{ sub.code }}
                        </span>
                        <app-status-badge status="Active" />
                      </div>

                      <div>
                        <h3 class="text-base font-bold text-slate-900">
                          {{ sub.name }}
                        </h3>
                        <p class="text-xs font-medium text-slate-600">
                          {{ sub.batchName }}
                        </p>
                      </div>

                      @if (sub.eventConcept) {
                        <p class="line-clamp-2 text-xs text-slate-600">
                          {{ sub.eventConcept }}
                        </p>
                      }

                      <div class="space-y-1.5 text-xs text-slate-700">
                        <div class="flex items-center gap-2">
                          <app-icon name="calendar" sizeClass="h-4 w-4 shrink-0 text-slate-500" />
                          <span>{{ formatDateId(sub.eventDate) }}</span>
                        </div>
                        <div class="flex items-center gap-2">
                          <app-icon name="clock" sizeClass="h-4 w-4 shrink-0 text-slate-500" />
                          <span>{{ formatTimeRange(sub.startTime, sub.endTime) }}</span>
                        </div>
                        <div class="flex items-center gap-2">
                          <app-icon name="map-pin" sizeClass="h-4 w-4 shrink-0 text-slate-500" />
                          <span>{{ sub.venue || 'Lokasi menunggu konfirmasi' }}</span>
                        </div>
                      </div>
                    </div>

                    <div class="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                      <a
                        [routerLink]="['/sub-batches', sub.id]"
                        class="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white no-underline transition hover:bg-slate-800"
                      >
                        <span>Lihat Detail Sub-batch</span>
                        <app-icon name="chevron-right" sizeClass="h-4 w-4" />
                      </a>
                      <a
                        [routerLink]="['/batches', sub.batchId]"
                        class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 no-underline hover:bg-slate-100"
                      >
                        Batch
                      </a>
                    </div>
                  </article>
                }
              </div>
            }

            @if (data.activeBatches.length > 0 && data.activeSubBatches.length === 0) {
              <div class="grid gap-4 sm:grid-cols-2">
                @for (batch of data.activeBatches; track batch.id) {
                  <article class="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div class="space-y-2">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-semibold text-slate-500">{{ batch.code }}</span>
                        <div class="flex items-center gap-1.5">
                          <app-status-badge status="Active" />
                          <app-status-badge [status]="batch.dateStatusLabel" />
                        </div>
                      </div>
                      <h3 class="text-base font-bold text-slate-900">{{ batch.name }}</h3>
                      <p class="text-xs text-slate-600">
                        {{ formatDateRangeId(batch.dateStart, batch.dateEnd) }}
                      </p>
                      @if (batch.description) {
                        <p class="text-xs text-slate-600">{{ batch.description }}</p>
                      }
                    </div>
                    <a
                      [routerLink]="['/batches', batch.id]"
                      class="mt-4 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white no-underline hover:bg-slate-800"
                    >
                      <span>Buka Batch</span>
                      <app-icon name="chevron-right" sizeClass="h-4 w-4" />
                    </a>
                  </article>
                }
              </div>
            }
          }
        </section>

        <!-- Section: Announcements -->
        @if (data.announcements.length > 0) {
          <section aria-label="Pengumuman Terbaru" class="space-y-3">
            <h2 class="flex items-center gap-2 text-lg font-bold text-slate-900">
              <app-icon name="megaphone" sizeClass="h-5 w-5 text-slate-700" />
              <span>Pengumuman Terbaru</span>
            </h2>
            <div class="space-y-3">
              @for (item of data.announcements; track item.id) {
                <article class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div class="flex flex-wrap items-center gap-2">
                    <span
                      class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                      [class]="priorityMap[item.priority].classes"
                    >
                      {{ priorityMap[item.priority].label }}
                    </span>
                    @if (item.isPinned) {
                      <span class="rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                        Disematkan
                      </span>
                    }
                    <span class="text-[11px] font-medium text-slate-500">
                      {{ item.scopeType }}
                    </span>
                  </div>
                  <h3 class="mt-2 text-sm font-bold text-slate-900">{{ item.title }}</h3>
                  <p class="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-700">
                    {{ item.message }}
                  </p>
                </article>
              }
            </div>
          </section>
        }

        <!-- Section: Quick Access -->
        <section aria-label="Akses Cepat" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <a
            routerLink="/batches"
            class="flex min-h-[72px] items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 no-underline shadow-xs transition hover:border-slate-300"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <app-icon name="grid" sizeClass="h-5 w-5" />
            </span>
            <div>
              <span class="block text-sm font-bold">All Batches</span>
              <span class="block text-xs text-slate-600">Semua batch & arsip</span>
            </div>
          </a>

          <a
            routerLink="/my-schedule"
            class="flex min-h-[72px] items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 no-underline shadow-xs transition hover:border-slate-300"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <app-icon name="user" sizeClass="h-5 w-5" />
            </span>
            <div>
              <span class="block text-sm font-bold">My Sub-batch</span>
              <span class="block text-xs text-slate-600">Jadwal pribadi peserta</span>
            </div>
          </a>

          <a
            routerLink="/information"
            class="flex min-h-[72px] items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 no-underline shadow-xs transition hover:border-slate-300"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <app-icon name="info" sizeClass="h-5 w-5" />
            </span>
            <div>
              <span class="block text-sm font-bold">Venue Information</span>
              <span class="block text-xs text-slate-600">Panduan, aturan & FAQ</span>
            </div>
          </a>

          <a
            routerLink="/activities"
            class="flex min-h-[72px] items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 no-underline shadow-xs transition hover:border-slate-300"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <app-icon name="sparkles" sizeClass="h-5 w-5" />
            </span>
            <div>
              <span class="block text-sm font-bold">Aktivitas Keluarga</span>
              <span class="block text-xs text-slate-600">Booth & hiburan</span>
            </div>
          </a>
        </section>
      }
    </div>
  `,
})
export class PublicHomeComponent implements OnInit {
  protected readonly authService = inject(AuthService);
  private readonly api = inject(PublicApiService);

  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly home = signal<PublicHomeResponse | null>(null);

  protected readonly priorityMap = PRIORITY_BADGE_MAP;
  protected readonly formatDateId = formatDateId;
  protected readonly formatDateRangeId = formatDateRangeId;
  protected readonly formatTimeRange = formatTimeRange;

  ngOnInit(): void {
    this.loadHome();
  }

  loadHome(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.api.getHome().subscribe({
      next: (res) => {
        this.home.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(
          formatApiErrorMessage(err, 'Tidak dapat terhubung ke server acara.'),
        );
        this.loading.set(false);
      },
    });
  }
}
