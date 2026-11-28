import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import {
  AdminBatch,
  AdminMediaAsset,
  AdminParticipant,
  AdminSubBatch,
  PaginatedResponse,
} from '../../core/models/admin.models';
import { PublishStatus } from '../../core/models/domain.models';
import { AdminApiService } from '../../core/services/admin-api.service';
import { AuthService } from '../../core/services/auth.service';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { publishStatusBadge } from '../shared/admin-helpers';

function emptyPage<T>(): PaginatedResponse<T> {
  return { items: [], meta: { page: 1, limit: 20, totalItems: 0, totalPages: 1 } };
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink, AppIconComponent, StatusBadgeComponent],
  template: `
    <div class="space-y-6">
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-xl font-bold text-slate-900">Dashboard Admin CMS</h1>
            <p class="mt-1 text-sm text-slate-600">
              Ringkasan operasional Multi-Batch, status Active di Home, peserta, dan media ADM Family Visit.
            </p>
          </div>
          <button
            type="button"
            (click)="loadSummary()"
            class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <app-icon name="refresh" sizeClass="h-4 w-4" />
            <span>Muat Ulang</span>
          </button>
        </div>
      </section>

      @if (loading()) {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div class="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
          <div class="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
          <div class="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
          <div class="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
        </div>
      } @else {
        <!-- KPI Cards -->
        <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Batch</p>
            <p class="mt-2 text-3xl font-bold text-slate-900">{{ batchesTotal() }}</p>
            <p class="mt-1 text-xs text-emerald-700">{{ activeBatchesCount() }} ditandai Active</p>
          </div>

          <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Sub-batch</p>
            <p class="mt-2 text-3xl font-bold text-slate-900">{{ subBatchesTotal() }}</p>
            <p class="mt-1 text-xs text-emerald-700">
              {{ activePublishedSubBatches().length }} tayang di Active Events
            </p>
          </div>

          <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Peserta</p>
            <p class="mt-2 text-3xl font-bold text-slate-900">{{ participantsTotal() }}</p>
            <p class="mt-1 text-xs text-slate-500">Menggunakan Participant Code + PIN</p>
          </div>

          <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Media Library</p>
            <p class="mt-2 text-3xl font-bold text-slate-900">{{ mediaTotal() }}</p>
            <p class="mt-1 text-xs text-slate-500">Aset peta rute, parkir & aktivitas</p>
          </div>
        </section>

        <!-- Quick Actions -->
        <section class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <a
            routerLink="/admin/active-control"
            class="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 no-underline shadow-xs transition hover:border-slate-300"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <app-icon name="sliders" sizeClass="h-5 w-5" />
            </span>
            <div>
              <p class="text-sm font-bold">Active Control Board</p>
              <p class="text-xs text-slate-600">Kontrol Batch/Sub-batch mana yang aktif di Home</p>
            </div>
          </a>

          <a
            routerLink="/admin/batches"
            class="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 no-underline shadow-xs transition hover:border-slate-300"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <app-icon name="layers" sizeClass="h-5 w-5" />
            </span>
            <div>
              <p class="text-sm font-bold">Kelola Batch & Sub-batch</p>
              <p class="text-xs text-slate-600">Buat sesi baru, atur konsep, jadwal, dan publish</p>
            </div>
          </a>

          <a
            routerLink="/admin/participants"
            class="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 no-underline shadow-xs transition hover:border-slate-300"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <app-icon name="users" sizeClass="h-5 w-5" />
            </span>
            <div>
              <p class="text-sm font-bold">Peserta, PIN & Assignment</p>
              <p class="text-xs text-slate-600">Terbitkan/reset PIN dan tempatkan ke Sub-batch</p>
            </div>
          </a>

          <a
            routerLink="/admin/content"
            class="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 no-underline shadow-xs transition hover:border-slate-300"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
              <app-icon name="file-text" sizeClass="h-5 w-5" />
            </span>
            <div>
              <p class="text-sm font-bold">Konten Acara Multi-Scope</p>
              <p class="text-xs text-slate-600">Agenda, Factory Route, Checklist, Darurat & Info</p>
            </div>
          </a>

          <a
            routerLink="/admin/media"
            class="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 no-underline shadow-xs transition hover:border-slate-300"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <app-icon name="image" sizeClass="h-5 w-5" />
            </span>
            <div>
              <p class="text-sm font-bold">Media Library</p>
              <p class="text-xs text-slate-600">Unggah gambar peta rute, parkir & kegiatan</p>
            </div>
          </a>

          @if (authService.isSuperAdmin()) {
            <a
              routerLink="/admin/settings"
              class="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 no-underline shadow-xs transition hover:border-slate-300"
            >
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                <app-icon name="settings" sizeClass="h-5 w-5" />
              </span>
              <div>
                <p class="text-sm font-bold">Pengaturan & Audit Logs</p>
                <p class="text-xs text-slate-600">Empty state Home, timezone & riwayat perubahan</p>
              </div>
            </a>
          }
        </section>

        <!-- Active Sub-batches Live Summary -->
        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-base font-bold text-slate-900">
              Sesi Sub-batch Aktif di Home ({{ activePublishedSubBatches().length }})
            </h2>
            <a
              routerLink="/admin/active-control"
              class="text-xs font-semibold text-indigo-800 no-underline hover:underline"
            >
              Ubah di Active Control →
            </a>
          </div>

          @if (activePublishedSubBatches().length === 0) {
            <p class="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-600">
              Belum ada Sub-batch berstatus Published + Active. Pengunjung Home akan melihat empty state hingga Admin mengaktifkan minimal satu Batch/Sub-batch.
            </p>
          } @else {
            <div class="overflow-x-auto">
              <table class="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead class="text-slate-500">
                  <tr>
                    <th class="py-2 pr-4 font-semibold">Kode</th>
                    <th class="py-2 pr-4 font-semibold">Sub-batch</th>
                    <th class="py-2 pr-4 font-semibold">Tanggal</th>
                    <th class="py-2 pr-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (sub of activePublishedSubBatches(); track sub.id) {
                    <tr>
                      <td class="py-2.5 pr-4 font-mono font-semibold text-slate-700">{{ sub.code }}</td>
                      <td class="py-2.5 pr-4 font-semibold text-slate-900">{{ sub.name }}</td>
                      <td class="py-2.5 pr-4 text-slate-600">{{ sub.eventDate || '-' }}</td>
                      <td class="py-2.5 pr-4">
                        <div class="flex items-center gap-1.5">
                          <app-status-badge status="Active" />
                          <app-status-badge [status]="publishBadge(sub.status)" />
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }
    </div>
  `,
})
export class AdminDashboardComponent implements OnInit {
  protected readonly authService = inject(AuthService);
  private readonly adminApi = inject(AdminApiService);

  protected readonly loading = signal<boolean>(true);
  protected readonly batches = signal<AdminBatch[]>([]);
  protected readonly subBatches = signal<AdminSubBatch[]>([]);
  protected readonly batchesTotal = signal<number>(0);
  protected readonly subBatchesTotal = signal<number>(0);
  protected readonly participantsTotal = signal<number>(0);
  protected readonly mediaTotal = signal<number>(0);

  protected readonly activeBatchesCount = computed(
    () => this.batches().filter((b) => b.isActive).length,
  );
  protected readonly activePublishedSubBatches = computed(() =>
    this.subBatches().filter(
      (s) => s.isActive && s.showInActiveHome && s.status === PublishStatus.PUBLISHED,
    ),
  );

  protected readonly publishBadge = publishStatusBadge;

  ngOnInit(): void {
    this.loadSummary();
  }

  loadSummary(): void {
    this.loading.set(true);
    forkJoin({
      batches: this.adminApi
        .listBatches({ limit: 100 })
        .pipe(catchError(() => of(emptyPage<AdminBatch>()))),
      subBatches: this.adminApi
        .listSubBatches({ limit: 100 })
        .pipe(catchError(() => of(emptyPage<AdminSubBatch>()))),
      participants: this.adminApi
        .listParticipants({ limit: 1 })
        .pipe(catchError(() => of(emptyPage<AdminParticipant>()))),
      media: this.adminApi
        .listMedia({ limit: 1 })
        .pipe(catchError(() => of(emptyPage<AdminMediaAsset>()))),
    }).subscribe({
      next: (res) => {
        this.batches.set(res.batches.items);
        this.batchesTotal.set(res.batches.meta.totalItems);
        this.subBatches.set(res.subBatches.items);
        this.subBatchesTotal.set(res.subBatches.meta.totalItems);
        this.participantsTotal.set(res.participants.meta.totalItems);
        this.mediaTotal.set(res.media.meta.totalItems);
        this.loading.set(false);
      },
    });
  }
}
