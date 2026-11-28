import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BatchDateStatusLabel, PublicBatchView } from '../../core/models/public.models';
import {
  PublicApiService,
  formatApiErrorMessage,
} from '../../core/services/public-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { formatDateId, formatDateRangeId } from '../shared/public-format';

type BatchFilter = 'ALL' | 'ACTIVE' | BatchDateStatusLabel;

@Component({
  selector: 'app-batches-list',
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
      <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-xl font-bold text-slate-900">All Batches</h1>
          <p class="text-sm text-slate-600">
            Jelajahi seluruh Batch dan Sub-batch yang dipublikasikan. Status <span class="font-semibold">Active</span> dikontrol terpisah dari label tanggal.
          </p>
        </div>
        <button
          type="button"
          (click)="loadBatches()"
          class="inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <app-icon name="refresh" sizeClass="h-4 w-4" />
          <span>Muat Ulang</span>
        </button>
      </div>

      <!-- Search & Filter -->
      <div class="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <label class="relative block">
          <span class="sr-only">Cari Batch atau Sub-batch</span>
          <app-icon
            name="search"
            sizeClass="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            [ngModel]="searchTerm()"
            (ngModelChange)="searchTerm.set($event)"
            placeholder="Cari nama batch, kode batch, konsep, atau sub-batch..."
            class="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 pr-4 pl-10 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
          />
        </label>

        <div class="flex flex-wrap gap-2" role="group" aria-label="Filter status batch">
          @for (opt of filterOptions; track opt.value) {
            <button
              type="button"
              (click)="activeFilter.set(opt.value)"
              [class]="
                activeFilter() === opt.value
                  ? 'min-h-[38px] rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white'
                  : 'min-h-[38px] rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100'
              "
            >
              {{ opt.label }}
            </button>
          }
        </div>
      </div>

      @if (loading()) {
        <div class="space-y-4">
          <div class="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
          <div class="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
        </div>
      } @else if (errorMessage()) {
        <div class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
          <p class="font-semibold">Gagal memuat daftar batch</p>
          <p class="mt-1">{{ errorMessage() }}</p>
        </div>
      } @else if (filteredBatches().length === 0) {
        <app-empty-state
          title="Tidak ada Batch yang cocok"
          message="Coba ubah kata kunci pencarian atau pilih filter status lainnya."
          icon="grid"
        />
      } @else {
        <div class="space-y-4">
          @for (batch of filteredBatches(); track batch.id) {
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div class="space-y-1.5">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                      {{ batch.code }}
                    </span>
                    @if (batch.isActive) {
                      <app-status-badge status="Active" />
                    }
                    <app-status-badge [status]="batch.dateStatusLabel" />
                  </div>
                  <h2 class="text-lg font-bold text-slate-900">{{ batch.name }}</h2>
                  <p class="flex items-center gap-1.5 text-xs text-slate-600">
                    <app-icon name="calendar" sizeClass="h-4 w-4 shrink-0 text-slate-400" />
                    <span>{{ formatDateRangeId(batch.dateStart, batch.dateEnd) }}</span>
                    <span>•</span>
                    <span>{{ batch.timezone }}</span>
                  </p>
                  @if (batch.eventConcept) {
                    <p class="text-xs font-medium text-indigo-900">
                      Konsep: {{ batch.eventConcept }}
                    </p>
                  }
                  @if (batch.description) {
                    <p class="text-sm text-slate-700">{{ batch.description }}</p>
                  }
                </div>

                <a
                  [routerLink]="['/batches', batch.id]"
                  class="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white no-underline transition hover:bg-slate-800"
                >
                  <span>Detail Batch</span>
                  <app-icon name="chevron-right" sizeClass="h-4 w-4" />
                </a>
              </div>

              @if (batch.subBatches.length > 0) {
                <div class="mt-4 border-t border-slate-100 pt-4">
                  <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Sub-batch ({{ batch.subBatches.length }})
                  </p>
                  <div class="grid gap-2.5 sm:grid-cols-2">
                    @for (sub of batch.subBatches; track sub.id) {
                      <a
                        [routerLink]="['/sub-batches', sub.id]"
                        class="flex min-h-[56px] items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-900 no-underline transition hover:border-slate-300 hover:bg-white"
                      >
                        <div class="min-w-0">
                          <div class="flex flex-wrap items-center gap-1.5">
                            <span class="text-xs font-bold text-slate-600">{{ sub.code }}</span>
                            @if (sub.isActive) {
                              <app-status-badge status="Active" />
                            }
                          </div>
                          <p class="truncate text-sm font-semibold text-slate-900">
                            {{ sub.name }}
                          </p>
                          <p class="truncate text-xs text-slate-600">
                            {{ formatDateId(sub.eventDate) }}
                          </p>
                        </div>
                        <app-icon name="chevron-right" sizeClass="h-4 w-4 shrink-0 text-slate-400" />
                      </a>
                    }
                  </div>
                </div>
              }
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class BatchesListComponent implements OnInit {
  private readonly api = inject(PublicApiService);

  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly batches = signal<PublicBatchView[]>([]);
  protected readonly searchTerm = signal<string>('');
  protected readonly activeFilter = signal<BatchFilter>('ALL');

  protected readonly formatDateId = formatDateId;
  protected readonly formatDateRangeId = formatDateRangeId;

  protected readonly filterOptions: Array<{ value: BatchFilter; label: string }> = [
    { value: 'ALL', label: 'Semua' },
    { value: 'ACTIVE', label: 'Active' },
    { value: 'Upcoming', label: 'Upcoming' },
    { value: 'Ongoing', label: 'Ongoing' },
    { value: 'Previous', label: 'Previous' },
    { value: 'Archived', label: 'Archived' },
  ];

  protected readonly filteredBatches = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const filter = this.activeFilter();
    return this.batches().filter((batch) => {
      if (filter === 'ACTIVE' && !batch.isActive) return false;
      if (
        filter !== 'ALL' &&
        filter !== 'ACTIVE' &&
        batch.dateStatusLabel !== filter
      ) {
        return false;
      }
      if (!query) return true;
      const haystack = [
        batch.code,
        batch.name,
        batch.eventConcept ?? '',
        batch.description ?? '',
        ...batch.subBatches.flatMap((s) => [s.code, s.name, s.venue ?? '']),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  });

  ngOnInit(): void {
    this.loadBatches();
  }

  loadBatches(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.api.getBatches().subscribe({
      next: (list) => {
        this.batches.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(
          formatApiErrorMessage(err, 'Gagal mengambil daftar batch.'),
        );
        this.loading.set(false);
      },
    });
  }
}
