import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  AdminBatch,
  AdminSubBatch,
  CreateBatchPayload,
  CreateSubBatchPayload,
} from '../../core/models/admin.models';
import { PublishStatus } from '../../core/models/domain.models';
import { AdminApiService } from '../../core/services/admin-api.service';
import { AuthService } from '../../core/services/auth.service';
import { formatApiErrorMessage } from '../../core/services/public-api.service';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { nullIfBlank, publishStatusBadge } from '../shared/admin-helpers';

@Component({
  selector: 'app-admin-batches',
  standalone: true,
  imports: [FormsModule, RouterLink, AppIconComponent, StatusBadgeComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold text-slate-900">Kelola Batch & Sub-batch</h1>
          <p class="text-sm text-slate-600">
            Batch baru tidak pernah mewarisi atau mengubah konten Batch sebelumnya. Setiap Sub-batch dikelola independen.
          </p>
        </div>

        @if (authService.isSuperAdmin()) {
          <button
            type="button"
            (click)="openNewBatchForm()"
            class="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <app-icon name="plus" sizeClass="h-4 w-4" />
            <span>Buat Batch Baru</span>
          </button>
        }
      </div>

      @if (feedbackMessage()) {
        <div class="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900">
          <span>{{ feedbackMessage() }}</span>
          <button type="button" (click)="feedbackMessage.set(null)" class="text-emerald-700">
            <app-icon name="x" sizeClass="h-4 w-4" />
          </button>
        </div>
      }
      @if (errorMessage()) {
        <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-900">
          {{ errorMessage() }}
        </div>
      }

      <!-- Batch Create/Edit Form -->
      @if (showBatchForm()) {
        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-base font-bold text-slate-900">
              {{ editingBatchId() ? 'Edit Batch' : 'Buat Batch Baru' }}
            </h2>
            <button
              type="button"
              (click)="showBatchForm.set(false)"
              class="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <app-icon name="x" sizeClass="h-4 w-4" />
            </button>
          </div>

          <form (ngSubmit)="saveBatch()" class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="block text-xs font-semibold text-slate-700">Kode Batch *</label>
              <input
                name="batchCode"
                type="text"
                [(ngModel)]="batchForm.code"
                placeholder="B2"
                required
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700">Nama Batch *</label>
              <input
                name="batchName"
                type="text"
                [(ngModel)]="batchForm.name"
                placeholder="Batch 2 Family Visit 2026"
                required
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700">Tanggal Mulai</label>
              <input
                name="dateStart"
                type="date"
                [(ngModel)]="batchForm.dateStart"
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700">Tanggal Selesai</label>
              <input
                name="dateEnd"
                type="date"
                [(ngModel)]="batchForm.dateEnd"
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700">Zona Waktu</label>
              <input
                name="timezone"
                type="text"
                [(ngModel)]="batchForm.timezone"
                placeholder="Asia/Jakarta"
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div class="flex items-end pb-2">
              <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  name="isPublicArchive"
                  [(ngModel)]="batchForm.isPublicArchive"
                  class="h-4 w-4 rounded border-slate-300"
                />
                <span>Tampilkan sebagai Arsip Publik</span>
              </label>
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-700">Konsep Acara</label>
              <input
                name="eventConcept"
                type="text"
                [(ngModel)]="batchForm.eventConcept"
                placeholder="Tema utama batch"
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-700">Deskripsi</label>
              <textarea
                name="batchDescription"
                rows="2"
                [(ngModel)]="batchForm.description"
                class="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"
              ></textarea>
            </div>
            <div class="flex justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                (click)="showBatchForm.set(false)"
                class="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                [disabled]="saving()"
                class="min-h-[40px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {{ saving() ? 'Menyimpan...' : 'Simpan Batch' }}
              </button>
            </div>
          </form>
        </section>
      }

      <!-- Batch List -->
      @if (loading()) {
        <div class="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
      } @else {
        <section class="grid gap-4 lg:grid-cols-5">
          <!-- Left: Batches -->
          <div class="space-y-3 lg:col-span-2">
            <h2 class="text-sm font-bold uppercase tracking-wide text-slate-500">
              Daftar Batch ({{ batches().length }})
            </h2>
            @for (b of batches(); track b.id) {
              <div
                [class]="
                  selectedBatchId() === b.id
                    ? 'rounded-2xl border-2 border-slate-900 bg-white p-4 shadow-xs'
                    : 'rounded-2xl border border-slate-200 bg-white p-4 shadow-xs'
                "
              >
                <div class="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    (click)="selectBatch(b.id)"
                    class="min-w-0 flex-1 text-left"
                  >
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                        {{ b.code }}
                      </span>
                      <app-status-badge [status]="publishBadge(b.status)" />
                      @if (b.isActive) {
                        <app-status-badge status="Active" />
                      }
                    </div>
                    <p class="mt-1.5 text-sm font-bold text-slate-900">{{ b.name }}</p>
                    <p class="text-xs text-slate-500">
                      {{ b.dateStart || 'TBA' }} s/d {{ b.dateEnd || 'TBA' }}
                    </p>
                  </button>

                  <button
                    type="button"
                    (click)="openEditBatchForm(b)"
                    class="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                </div>

                <div class="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                  <select
                    [ngModel]="b.status"
                    (ngModelChange)="changeBatchStatus(b.id, $event)"
                    aria-label="Status publikasi batch"
                    class="min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-semibold text-slate-700"
                  >
                    @for (st of statusOptions; track st) {
                      <option [value]="st">{{ st }}</option>
                    }
                  </select>

                  <a
                    [routerLink]="['/admin/content']"
                    [queryParams]="{ scopeType: 'BATCH', batchId: b.id }"
                    class="inline-flex min-h-[34px] items-center rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 no-underline hover:bg-slate-50"
                  >
                    Konten Batch
                  </a>
                </div>
              </div>
            }
          </div>

          <!-- Right: Sub-batches of Selected Batch -->
          <div class="space-y-4 lg:col-span-3">
            @if (selectedBatch(); as batch) {
              <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Sub-batch milik {{ batch.code }}
                    </p>
                    <h2 class="text-lg font-bold text-slate-900">{{ batch.name }}</h2>
                  </div>
                  <button
                    type="button"
                    (click)="openNewSubBatchForm()"
                    class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-800"
                  >
                    <app-icon name="plus" sizeClass="h-4 w-4" />
                    <span>Tambah Sub-batch</span>
                  </button>
                </div>

                @if (showSubBatchForm()) {
                  <form
                    (ngSubmit)="saveSubBatch()"
                    class="grid gap-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 sm:grid-cols-2"
                  >
                    <div>
                      <label class="block text-xs font-semibold text-slate-700">Kode Sub-batch *</label>
                      <input
                        name="subCode"
                        type="text"
                        [(ngModel)]="subBatchForm.code"
                        placeholder="1A"
                        required
                        class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label class="block text-xs font-semibold text-slate-700">Nama Sub-batch *</label>
                      <input
                        name="subName"
                        type="text"
                        [(ngModel)]="subBatchForm.name"
                        placeholder="Sub-batch 1A Pagi"
                        required
                        class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label class="block text-xs font-semibold text-slate-700">Tanggal Pelaksanaan</label>
                      <input
                        name="eventDate"
                        type="date"
                        [(ngModel)]="subBatchForm.eventDate"
                        class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                      />
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                      <div>
                        <label class="block text-xs font-semibold text-slate-700">Jam Mulai</label>
                        <input
                          name="startTime"
                          type="text"
                          [(ngModel)]="subBatchForm.startTime"
                          placeholder="08:00"
                          class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label class="block text-xs font-semibold text-slate-700">Jam Selesai</label>
                        <input
                          name="endTime"
                          type="text"
                          [(ngModel)]="subBatchForm.endTime"
                          placeholder="12:00"
                          class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label class="block text-xs font-semibold text-slate-700">Venue / Lokasi</label>
                      <input
                        name="venue"
                        type="text"
                        [(ngModel)]="subBatchForm.venue"
                        placeholder="Plant Karawang"
                        class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                      />
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                      <div>
                        <label class="block text-xs font-semibold text-slate-700">Kapasitas</label>
                        <input
                          name="capacity"
                          type="number"
                          min="1"
                          [(ngModel)]="subBatchForm.capacity"
                          class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label class="block text-xs font-semibold text-slate-700">Urutan</label>
                        <input
                          name="displayOrder"
                          type="number"
                          min="0"
                          [(ngModel)]="subBatchForm.displayOrder"
                          class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                        />
                      </div>
                    </div>
                    <div class="sm:col-span-2">
                      <label class="block text-xs font-semibold text-slate-700">Konsep Khusus Sub-batch</label>
                      <input
                        name="eventConceptOverride"
                        type="text"
                        [(ngModel)]="subBatchForm.eventConceptOverride"
                        class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                      />
                    </div>
                    <div class="sm:col-span-2">
                      <label class="block text-xs font-semibold text-slate-700">Deskripsi</label>
                      <textarea
                        name="subDescription"
                        rows="2"
                        [(ngModel)]="subBatchForm.description"
                        class="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
                      ></textarea>
                    </div>
                    <div class="flex justify-end gap-2 sm:col-span-2">
                      <button
                        type="button"
                        (click)="showSubBatchForm.set(false)"
                        class="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        [disabled]="saving()"
                        class="min-h-[38px] rounded-lg bg-indigo-900 px-4 text-xs font-semibold text-white"
                      >
                        {{ editingSubBatchId() ? 'Simpan Perubahan' : 'Buat Sub-batch' }}
                      </button>
                    </div>
                  </form>
                }

                @if (subBatches().length === 0) {
                  <p class="rounded-xl border border-dashed border-slate-300 p-5 text-center text-xs text-slate-500">
                    Belum ada Sub-batch pada Batch ini. Klik "Tambah Sub-batch" untuk membuat sesi baru.
                  </p>
                } @else {
                  <div class="space-y-3">
                    @for (sub of subBatches(); track sub.id) {
                      <div class="rounded-xl border border-slate-200 p-4 space-y-2.5">
                        <div class="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div class="flex flex-wrap items-center gap-1.5">
                              <span class="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                                {{ sub.code }}
                              </span>
                              <app-status-badge [status]="publishBadge(sub.status)" />
                              @if (sub.isActive) {
                                <app-status-badge status="Active" />
                              }
                            </div>
                            <h3 class="mt-1 text-sm font-bold text-slate-900">{{ sub.name }}</h3>
                            <p class="text-xs text-slate-600">
                              {{ sub.eventDate || 'TBA' }} • {{ sub.startTime || '--:--' }}–{{ sub.endTime || '--:--' }} • {{ sub.venue || 'Venue TBA' }}
                            </p>
                          </div>

                          <button
                            type="button"
                            (click)="openEditSubBatchForm(sub)"
                            class="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Edit
                          </button>
                        </div>

                        <div class="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2">
                          <select
                            [ngModel]="sub.status"
                            (ngModelChange)="changeSubBatchStatus(sub.id, $event)"
                            aria-label="Status publikasi sub-batch"
                            class="min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-semibold text-slate-700"
                          >
                            @for (st of statusOptions; track st) {
                              <option [value]="st">{{ st }}</option>
                            }
                          </select>

                          <button
                            type="button"
                            (click)="toggleSubBatchActive(sub)"
                            [class]="
                              sub.isActive
                                ? 'min-h-[34px] rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-900'
                                : 'min-h-[34px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700'
                            "
                          >
                            {{ sub.isActive ? 'Nonaktifkan Active' : 'Jadikan Active' }}
                          </button>

                          <a
                            [routerLink]="['/admin/content']"
                            [queryParams]="{ scopeType: 'SUB_BATCH', batchId: sub.batchId, subBatchId: sub.id }"
                            class="inline-flex min-h-[34px] items-center rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white no-underline hover:bg-slate-800"
                          >
                            Kelola Konten
                          </a>
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>
            } @else {
              <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                Pilih salah satu Batch di sebelah kiri untuk mengelola Sub-batch.
              </div>
            }
          </div>
        </section>
      }
    </div>
  `,
})
export class AdminBatchesComponent implements OnInit {
  protected readonly authService = inject(AuthService);
  private readonly adminApi = inject(AdminApiService);

  protected readonly loading = signal<boolean>(true);
  protected readonly saving = signal<boolean>(false);
  protected readonly feedbackMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly batches = signal<AdminBatch[]>([]);
  protected readonly selectedBatchId = signal<string | null>(null);
  protected readonly subBatches = signal<AdminSubBatch[]>([]);

  protected readonly selectedBatch = computed(
    () => this.batches().find((b) => b.id === this.selectedBatchId()) ?? null,
  );

  protected readonly showBatchForm = signal<boolean>(false);
  protected readonly editingBatchId = signal<string | null>(null);
  protected batchForm = {
    code: '',
    name: '',
    description: '',
    eventConcept: '',
    dateStart: '',
    dateEnd: '',
    timezone: 'Asia/Jakarta',
    isPublicArchive: false,
  };

  protected readonly showSubBatchForm = signal<boolean>(false);
  protected readonly editingSubBatchId = signal<string | null>(null);
  protected subBatchForm = {
    code: '',
    name: '',
    description: '',
    eventConceptOverride: '',
    eventDate: '',
    startTime: '',
    endTime: '',
    venue: '',
    capacity: null as number | null,
    displayOrder: 0,
  };

  protected readonly statusOptions = [
    PublishStatus.DRAFT,
    PublishStatus.PUBLISHED,
    PublishStatus.ARCHIVED,
  ];

  protected readonly publishBadge = publishStatusBadge;

  ngOnInit(): void {
    this.loadBatches();
  }

  loadBatches(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.adminApi.listBatches({ limit: 100 }).subscribe({
      next: (res) => {
        this.batches.set(res.items);
        this.loading.set(false);
        const current = this.selectedBatchId();
        const targetId =
          current && res.items.some((b) => b.id === current)
            ? current
            : (res.items[0]?.id ?? null);
        if (targetId) {
          this.selectBatch(targetId);
        }
      },
      error: (err) => {
        this.errorMessage.set(formatApiErrorMessage(err, 'Gagal memuat daftar Batch.'));
        this.loading.set(false);
      },
    });
  }

  selectBatch(batchId: string): void {
    this.selectedBatchId.set(batchId);
    this.showSubBatchForm.set(false);
    this.adminApi.listSubBatches({ batchId, limit: 100 }).subscribe({
      next: (res) => this.subBatches.set(res.items),
      error: (err) =>
        this.errorMessage.set(formatApiErrorMessage(err, 'Gagal memuat Sub-batch.')),
    });
  }

  openNewBatchForm(): void {
    this.editingBatchId.set(null);
    this.batchForm = {
      code: '',
      name: '',
      description: '',
      eventConcept: '',
      dateStart: '',
      dateEnd: '',
      timezone: 'Asia/Jakarta',
      isPublicArchive: false,
    };
    this.showBatchForm.set(true);
  }

  openEditBatchForm(batch: AdminBatch): void {
    this.editingBatchId.set(batch.id);
    this.batchForm = {
      code: batch.code,
      name: batch.name,
      description: batch.description ?? '',
      eventConcept: batch.eventConcept ?? '',
      dateStart: batch.dateStart ?? '',
      dateEnd: batch.dateEnd ?? '',
      timezone: batch.timezone ?? 'Asia/Jakarta',
      isPublicArchive: batch.isPublicArchive,
    };
    this.showBatchForm.set(true);
  }

  saveBatch(): void {
    this.saving.set(true);
    this.errorMessage.set(null);
    const payload: CreateBatchPayload = {
      code: this.batchForm.code.trim(),
      name: this.batchForm.name.trim(),
      description: nullIfBlank(this.batchForm.description),
      eventConcept: nullIfBlank(this.batchForm.eventConcept),
      dateStart: nullIfBlank(this.batchForm.dateStart),
      dateEnd: nullIfBlank(this.batchForm.dateEnd),
      timezone: nullIfBlank(this.batchForm.timezone) ?? 'Asia/Jakarta',
      isPublicArchive: this.batchForm.isPublicArchive,
    };

    const editId = this.editingBatchId();
    const request$ = editId
      ? this.adminApi.updateBatch(editId, payload)
      : this.adminApi.createBatch(payload);

    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.showBatchForm.set(false);
        this.feedbackMessage.set(
          editId ? `Batch ${saved.code} diperbarui.` : `Batch ${saved.code} berhasil dibuat.`,
        );
        this.selectedBatchId.set(saved.id);
        this.loadBatches();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(formatApiErrorMessage(err, 'Gagal menyimpan Batch.'));
      },
    });
  }

  changeBatchStatus(batchId: string, status: PublishStatus): void {
    this.adminApi.updateBatchStatus(batchId, status).subscribe({
      next: (updated) => {
        this.batches.update((list) =>
          list.map((b) => (b.id === updated.id ? updated : b)),
        );
        this.feedbackMessage.set(`Status Batch ${updated.code} diubah menjadi ${updated.status}.`);
      },
      error: (err) =>
        this.errorMessage.set(formatApiErrorMessage(err, 'Gagal mengubah status Batch.')),
    });
  }

  openNewSubBatchForm(): void {
    this.editingSubBatchId.set(null);
    this.subBatchForm = {
      code: '',
      name: '',
      description: '',
      eventConceptOverride: '',
      eventDate: '',
      startTime: '',
      endTime: '',
      venue: '',
      capacity: null,
      displayOrder: this.subBatches().length,
    };
    this.showSubBatchForm.set(true);
  }

  openEditSubBatchForm(sub: AdminSubBatch): void {
    this.editingSubBatchId.set(sub.id);
    this.subBatchForm = {
      code: sub.code,
      name: sub.name,
      description: sub.description ?? '',
      eventConceptOverride: sub.eventConceptOverride ?? '',
      eventDate: sub.eventDate ?? '',
      startTime: sub.startTime ? sub.startTime.slice(0, 5) : '',
      endTime: sub.endTime ? sub.endTime.slice(0, 5) : '',
      venue: sub.venue ?? '',
      capacity: sub.capacity,
      displayOrder: sub.displayOrder,
    };
    this.showSubBatchForm.set(true);
  }

  saveSubBatch(): void {
    const batchId = this.selectedBatchId();
    if (!batchId) return;

    this.saving.set(true);
    this.errorMessage.set(null);

    const commonFields = {
      code: this.subBatchForm.code.trim(),
      name: this.subBatchForm.name.trim(),
      description: nullIfBlank(this.subBatchForm.description),
      eventConceptOverride: nullIfBlank(this.subBatchForm.eventConceptOverride),
      eventDate: nullIfBlank(this.subBatchForm.eventDate),
      startTime: nullIfBlank(this.subBatchForm.startTime),
      endTime: nullIfBlank(this.subBatchForm.endTime),
      venue: nullIfBlank(this.subBatchForm.venue),
      capacity: this.subBatchForm.capacity ? Number(this.subBatchForm.capacity) : null,
      displayOrder: Number(this.subBatchForm.displayOrder ?? 0),
    };

    const editId = this.editingSubBatchId();
    const request$ = editId
      ? this.adminApi.updateSubBatch(editId, commonFields)
      : this.adminApi.createSubBatch({
          batchId,
          ...commonFields,
        } satisfies CreateSubBatchPayload);

    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.showSubBatchForm.set(false);
        this.feedbackMessage.set(
          editId
            ? `Sub-batch ${saved.code} diperbarui.`
            : `Sub-batch ${saved.code} berhasil ditambahkan.`,
        );
        this.selectBatch(batchId);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(formatApiErrorMessage(err, 'Gagal menyimpan Sub-batch.'));
      },
    });
  }

  changeSubBatchStatus(subBatchId: string, status: PublishStatus): void {
    this.adminApi.updateSubBatchStatus(subBatchId, status).subscribe({
      next: (updated) => {
        this.subBatches.update((list) =>
          list.map((s) => (s.id === updated.id ? updated : s)),
        );
        this.feedbackMessage.set(
          `Status Sub-batch ${updated.code} diubah menjadi ${updated.status}.`,
        );
      },
      error: (err) =>
        this.errorMessage.set(
          formatApiErrorMessage(err, 'Gagal mengubah status Sub-batch.'),
        ),
    });
  }

  toggleSubBatchActive(sub: AdminSubBatch): void {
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
            `Sub-batch ${updated.code} sekarang ${updated.isActive ? 'ACTIVE di Home' : 'NONAKTIF dari Home'}.`,
          );
        },
        error: (err) =>
          this.errorMessage.set(
            formatApiErrorMessage(err, 'Gagal mengubah status Active Sub-batch.'),
          ),
      });
  }
}
