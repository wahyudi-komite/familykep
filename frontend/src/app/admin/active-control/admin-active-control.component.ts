import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import {
  AdminBatch,
  AdminSubBatch,
  BatchActiveSubBatchMode,
} from '../../core/models/admin.models';
import { PublishStatus } from '../../core/models/domain.models';
import { AdminApiService } from '../../core/services/admin-api.service';
import { formatApiErrorMessage } from '../../core/services/public-api.service';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { publishStatusBadge } from '../shared/admin-helpers';

@Component({
  selector: 'app-admin-active-control',
  standalone: true,
  imports: [AppIconComponent, StatusBadgeComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold text-slate-900">Active Control Board</h1>
          <p class="text-sm text-slate-600">
            Kontrol independen Batch & Sub-batch mana yang tampil pada bagian <span class="font-semibold">Active Events</span> di Home. Status Active terpisah dari Publish Status dan tanggal pelaksanaan.
          </p>
        </div>

        <button
          type="button"
          (click)="loadBoard()"
          class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <app-icon name="refresh" sizeClass="h-4 w-4" />
          <span>Muat Ulang</span>
        </button>
      </div>

      <!-- Summary Banner -->
      @if (!loading()) {
        <div
          [class]="
            liveCount() > 0
              ? 'rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950'
              : 'rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950'
          "
        >
          @if (liveCount() > 0) {
            <strong>{{ liveCount() }} sesi/batch berstatus Published + Active</strong> saat ini tampil di halaman Home publik (mendukung beberapa Sub-batch aktif bersamaan).
          } @else {
            <strong>0 sesi Published + Active.</strong> Saat ini halaman Home publik akan menampilkan <em>empty state</em>. Aktifkan minimal satu Batch atau Sub-batch berstatus Published untuk menayangkannya di Home.
          }
        </div>
      }

      @if (feedbackMessage()) {
        <div class="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900">
          {{ feedbackMessage() }}
        </div>
      }
      @if (errorMessage()) {
        <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-900">
          {{ errorMessage() }}
        </div>
      }

      @if (loading()) {
        <div class="space-y-4">
          <div class="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
          <div class="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
        </div>
      } @else {
        <div class="space-y-4">
          @for (group of groupedBatches(); track group.batch.id) {
            <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div class="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                      {{ group.batch.code }}
                    </span>
                    <app-status-badge [status]="publishBadge(group.batch.status)" />
                    @if (group.batch.isActive) {
                      <app-status-badge status="Active" />
                    }
                  </div>
                  <h2 class="text-base font-bold text-slate-900">{{ group.batch.name }}</h2>
                  <p class="text-xs text-slate-500">
                    {{ group.batch.dateStart || 'TBA' }} s/d {{ group.batch.dateEnd || 'TBA' }}
                  </p>
                </div>

                <div class="flex flex-wrap gap-2">
                  @if (!group.batch.isActive) {
                    <button
                      type="button"
                      (click)="setBatchActive(group.batch.id, true, 'ALL')"
                      class="min-h-[38px] rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      Aktifkan Batch + Semua Sub-batch
                    </button>
                    <button
                      type="button"
                      (click)="setBatchActive(group.batch.id, true, 'NONE')"
                      class="min-h-[38px] rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                    >
                      Aktifkan Batch Saja
                    </button>
                  } @else {
                    <button
                      type="button"
                      (click)="setBatchActive(group.batch.id, false, 'ALL')"
                      class="min-h-[38px] rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100"
                    >
                      Nonaktifkan Batch + Sub-batch
                    </button>
                  }
                </div>
              </div>

              @if (group.subBatches.length === 0) {
                <p class="text-xs text-slate-500">Belum ada Sub-batch di Batch ini.</p>
              } @else {
                <div class="grid gap-3 sm:grid-cols-2">
                  @for (sub of group.subBatches; track sub.id) {
                    <div
                      [class]="
                        sub.isActive
                          ? 'flex items-center justify-between gap-3 rounded-xl border-2 border-emerald-200 bg-emerald-50/40 p-3.5'
                          : 'flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5'
                      "
                    >
                      <div class="min-w-0 space-y-1">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="font-mono text-xs font-bold text-slate-700">{{ sub.code }}</span>
                          <app-status-badge [status]="publishBadge(sub.status)" />
                          @if (sub.isActive) {
                            <app-status-badge status="Active" />
                          }
                        </div>
                        <p class="truncate text-sm font-bold text-slate-900">{{ sub.name }}</p>
                        <p class="truncate text-xs text-slate-600">
                          {{ sub.eventDate || 'TBA' }} • {{ sub.venue || 'Venue TBA' }}
                        </p>
                      </div>

                      <button
                        type="button"
                        (click)="toggleSubBatchActive(sub)"
                        [class]="
                          sub.isActive
                            ? 'min-h-[38px] shrink-0 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100'
                            : 'min-h-[38px] shrink-0 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800'
                        "
                      >
                        {{ sub.isActive ? 'Nonaktifkan' : 'Aktifkan' }}
                      </button>
                    </div>
                  }
                </div>
              }
            </section>
          }
        </div>
      }
    </div>
  `,
})
export class AdminActiveControlComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);

  protected readonly loading = signal<boolean>(true);
  protected readonly feedbackMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly batches = signal<AdminBatch[]>([]);
  protected readonly subBatches = signal<AdminSubBatch[]>([]);

  protected readonly groupedBatches = computed(() => {
    const subsByBatch = new Map<string, AdminSubBatch[]>();
    for (const sub of this.subBatches()) {
      const list = subsByBatch.get(sub.batchId) ?? [];
      list.push(sub);
      subsByBatch.set(sub.batchId, list);
    }
    return this.batches().map((batch) => ({
      batch,
      subBatches: subsByBatch.get(batch.id) ?? [],
    }));
  });

  protected readonly liveCount = computed(() => {
    const activeSubs = this.subBatches().filter(
      (s) => s.isActive && s.showInActiveHome && s.status === PublishStatus.PUBLISHED,
    ).length;
    const activeBatches = this.batches().filter(
      (b) => b.isActive && b.showInActiveHome && b.status === PublishStatus.PUBLISHED,
    ).length;
    return activeSubs > 0 ? activeSubs : activeBatches;
  });

  protected readonly publishBadge = publishStatusBadge;

  ngOnInit(): void {
    this.loadBoard();
  }

  loadBoard(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      batches: this.adminApi.listBatches({ limit: 100 }),
      subBatches: this.adminApi.listSubBatches({ limit: 100 }),
    }).subscribe({
      next: ({ batches, subBatches }) => {
        this.batches.set(batches.items);
        this.subBatches.set(subBatches.items);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(
          formatApiErrorMessage(err, 'Gagal memuat data Active Control.'),
        );
        this.loading.set(false);
      },
    });
  }

  setBatchActive(
    batchId: string,
    isActive: boolean,
    subBatchMode: BatchActiveSubBatchMode,
  ): void {
    this.errorMessage.set(null);
    this.adminApi
      .updateBatchActive(batchId, {
        isActive,
        showInActiveHome: isActive,
        subBatchMode,
      })
      .subscribe({
        next: (updated) => {
          this.feedbackMessage.set(
            `Batch ${updated.code} diubah menjadi ${updated.isActive ? 'ACTIVE' : 'NONAKTIF'} (mode: ${subBatchMode}).`,
          );
          this.loadBoard();
        },
        error: (err) =>
          this.errorMessage.set(
            formatApiErrorMessage(err, 'Gagal memperbarui status Active Batch.'),
          ),
      });
  }

  toggleSubBatchActive(sub: AdminSubBatch): void {
    this.errorMessage.set(null);
    const nextActive = !sub.isActive;
    this.adminApi
      .updateSubBatchActive(sub.id, {
        isActive: nextActive,
        showInActiveHome: nextActive,
      })
      .subscribe({
        next: (updated) => {
          this.subBatches.update((list) =>
            list.map((s) => (s.id === updated.id ? updated : s)),
          );
          this.feedbackMessage.set(
            `Sub-batch ${updated.code} diubah menjadi ${updated.isActive ? 'ACTIVE' : 'NONAKTIF'} di Home.`,
          );
        },
        error: (err) =>
          this.errorMessage.set(
            formatApiErrorMessage(err, 'Gagal mengubah status Active Sub-batch.'),
          ),
      });
  }
}
