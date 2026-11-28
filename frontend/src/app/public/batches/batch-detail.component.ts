import { Component, OnInit, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PublicBatchView } from '../../core/models/public.models';
import {
  PublicApiService,
  formatApiErrorMessage,
} from '../../core/services/public-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import {
  formatDateId,
  formatDateRangeId,
  formatTimeRange,
} from '../shared/public-format';

@Component({
  selector: 'app-batch-detail',
  standalone: true,
  imports: [RouterLink, AppIconComponent, StatusBadgeComponent, EmptyStateComponent],
  template: `
    <div class="space-y-5">
      <a
        routerLink="/batches"
        class="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-slate-700 no-underline hover:text-slate-950"
      >
        <app-icon name="arrow-left" sizeClass="h-4 w-4" />
        <span>Kembali ke All Batches</span>
      </a>

      @if (loading()) {
        <div class="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
      } @else if (errorMessage()) {
        <div class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
          <p class="font-semibold">Gagal memuat detail Batch</p>
          <p class="mt-1">{{ errorMessage() }}</p>
        </div>
      } @else if (batch(); as data) {
        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div class="flex flex-wrap items-center gap-2">
            <span class="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
              {{ data.code }}
            </span>
            @if (data.isActive) {
              <app-status-badge status="Active" />
            }
            <app-status-badge [status]="data.dateStatusLabel" />
          </div>

          <h1 class="mt-3 text-2xl font-bold text-slate-900">{{ data.name }}</h1>

          <p class="mt-2 flex items-center gap-2 text-sm text-slate-600">
            <app-icon name="calendar" sizeClass="h-4 w-4 shrink-0 text-slate-400" />
            <span>{{ formatDateRangeId(data.dateStart, data.dateEnd) }}</span>
            <span>•</span>
            <span>{{ data.timezone }}</span>
          </p>

          @if (data.eventConcept) {
            <div class="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5">
              <p class="text-xs font-semibold uppercase tracking-wide text-indigo-800">
                Konsep Acara Batch
              </p>
              <p class="mt-1 text-sm text-slate-800">{{ data.eventConcept }}</p>
            </div>
          }

          @if (data.description) {
            <p class="mt-3 text-sm leading-relaxed text-slate-700">
              {{ data.description }}
            </p>
          }
        </section>

        <section class="space-y-3">
          <div>
            <h2 class="text-lg font-bold text-slate-900">
              Daftar Sub-batch ({{ data.subBatches.length }})
            </h2>
            <p class="text-xs text-slate-600">
              Setiap Sub-batch memiliki jadwal, konsep, rundown, dan rute kunjungan pabrik masing-masing.
            </p>
          </div>

          @if (data.subBatches.length === 0) {
            <app-empty-state
              title="Belum ada Sub-batch dipublikasikan"
              message="Sub-batch untuk Batch ini belum dipublikasikan oleh panitia."
              icon="calendar"
            />
          } @else {
            <div class="grid gap-4 sm:grid-cols-2">
              @for (sub of data.subBatches; track sub.id) {
                <article class="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div class="space-y-2.5">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                        {{ sub.code }}
                      </span>
                      @if (sub.isActive) {
                        <app-status-badge status="Active" />
                      }
                    </div>

                    <h3 class="text-base font-bold text-slate-900">{{ sub.name }}</h3>

                    @if (sub.eventConcept) {
                      <p class="text-xs font-medium text-indigo-900">{{ sub.eventConcept }}</p>
                    }
                    @if (sub.description) {
                      <p class="text-xs text-slate-600">{{ sub.description }}</p>
                    }

                    <div class="space-y-1.5 pt-1 text-xs text-slate-700">
                      <div class="flex items-center gap-2">
                        <app-icon name="calendar" sizeClass="h-4 w-4 shrink-0 text-slate-400" />
                        <span>{{ formatDateId(sub.eventDate) }}</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <app-icon name="clock" sizeClass="h-4 w-4 shrink-0 text-slate-400" />
                        <span>{{ formatTimeRange(sub.startTime, sub.endTime) }}</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <app-icon name="map-pin" sizeClass="h-4 w-4 shrink-0 text-slate-400" />
                        <span>{{ sub.venue || 'Lokasi menunggu konfirmasi' }}</span>
                      </div>
                    </div>
                  </div>

                  <div class="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    <a
                      [routerLink]="['/sub-batches', sub.id]"
                      class="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white no-underline hover:bg-slate-800"
                    >
                      <span>Buka Sub-batch</span>
                      <app-icon name="chevron-right" sizeClass="h-4 w-4" />
                    </a>
                    <a
                      [routerLink]="['/sub-batches', sub.id]"
                      [queryParams]="{ tab: 'route' }"
                      class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 no-underline hover:bg-slate-100"
                    >
                      Factory Visit Route
                    </a>
                  </div>
                </article>
              }
            </div>
          }
        </section>
      }
    </div>
  `,
})
export class BatchDetailComponent implements OnInit {
  private readonly api = inject(PublicApiService);

  readonly batchId = input.required<string>();

  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly batch = signal<PublicBatchView | null>(null);

  protected readonly formatDateId = formatDateId;
  protected readonly formatDateRangeId = formatDateRangeId;
  protected readonly formatTimeRange = formatTimeRange;

  constructor() {
    effect(() => {
      const id = this.batchId();
      if (id) {
        this.loadBatch(id);
      }
    });
  }

  ngOnInit(): void {
    const id = this.batchId();
    if (id && !this.batch()) {
      this.loadBatch(id);
    }
  }

  private loadBatch(id: string): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.api.getBatch(id).subscribe({
      next: (data) => {
        this.batch.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(
          formatApiErrorMessage(err, 'Batch tidak ditemukan atau belum dipublikasikan.'),
        );
        this.loading.set(false);
      },
    });
  }
}
