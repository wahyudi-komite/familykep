import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import {
  AdminBatch,
  AdminMediaAsset,
  AdminSubBatch,
} from '../../core/models/admin.models';
import { ContentScope } from '../../core/models/domain.models';
import { AdminApiService } from '../../core/services/admin-api.service';
import { AuthService } from '../../core/services/auth.service';
import { formatApiErrorMessage } from '../../core/services/public-api.service';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';
import { formatBytes } from '../shared/admin-helpers';

@Component({
  selector: 'app-admin-media',
  standalone: true,
  imports: [FormsModule, AppIconComponent],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-xl font-bold text-slate-900">Media Library</h1>
        <p class="text-sm text-slate-600">
          Unggah gambar peta Factory Route, peta parkir, dan foto aktivitas (maksimal 5 MB: JPEG, PNG, WebP, atau PDF).
        </p>
      </div>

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

      <!-- Upload Panel -->
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <h2 class="text-base font-bold text-slate-900">Unggah Media Baru</h2>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700">Scope</label>
            <select [(ngModel)]="uploadForm.scopeType" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-2.5 text-xs">
              @if (authService.isSuperAdmin()) {
                <option value="GLOBAL">GLOBAL</option>
              }
              <option value="BATCH">BATCH</option>
              <option value="SUB_BATCH">SUB_BATCH</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">Folder</label>
            <select [(ngModel)]="uploadForm.folder" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-2.5 text-xs">
              <option value="routes">routes</option>
              <option value="parking">parking</option>
              <option value="activities">activities</option>
              <option value="general">general</option>
            </select>
          </div>
          @if (uploadForm.scopeType !== 'GLOBAL') {
            <div>
              <label class="block text-xs font-semibold text-slate-700">Batch</label>
              <select [(ngModel)]="uploadForm.batchId" (ngModelChange)="uploadForm.subBatchId = ''" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-2.5 text-xs">
                <option value="">-- Pilih Batch --</option>
                @for (b of batches(); track b.id) { <option [value]="b.id">{{ b.code }} — {{ b.name }}</option> }
              </select>
            </div>
          }
          @if (uploadForm.scopeType === 'SUB_BATCH') {
            <div>
              <label class="block text-xs font-semibold text-slate-700">Sub-batch</label>
              <select [(ngModel)]="uploadForm.subBatchId" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-2.5 text-xs">
                <option value="">-- Pilih Sub-batch --</option>
                @for (sub of filteredSubBatches(); track sub.id) { <option [value]="sub.id">{{ sub.code }} — {{ sub.name }}</option> }
              </select>
            </div>
          }
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-slate-700">Teks Alternatif (Alt Text)</label>
            <input type="text" [(ngModel)]="uploadForm.altText" placeholder="Contoh: Peta jalur kunjungan pabrik Sub-batch 1A" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
          </div>
          <div class="sm:col-span-2 flex items-end gap-3">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              (change)="onFileSelected($event)"
              class="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white"
            />
            <button
              type="button"
              [disabled]="uploading() || !selectedFile()"
              (click)="upload()"
              class="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-indigo-900 px-4 text-xs font-semibold text-white disabled:opacity-50"
            >
              <app-icon name="upload" sizeClass="h-4 w-4" />
              <span>{{ uploading() ? 'Mengunggah...' : 'Unggah' }}</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Gallery -->
      @if (loading()) {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div class="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
          <div class="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
        </div>
      } @else if (assets().length === 0) {
        <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          Belum ada aset media diunggah.
        </div>
      } @else {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (asset of assets(); track asset.id) {
            <article class="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              @if (asset.mimeType.startsWith('image/')) {
                <img
                  [src]="resolveUrl(asset.publicUrl)"
                  [alt]="asset.altText || asset.originalName"
                  class="h-44 w-full bg-slate-100 object-cover"
                />
              } @else {
                <div class="flex h-44 items-center justify-center bg-slate-100 text-xs font-semibold text-slate-600">
                  {{ asset.mimeType }}
                </div>
              }
              <div class="space-y-2 p-4 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <span class="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">{{ asset.scopeType }}</span>
                  <span class="text-slate-500">{{ formatBytes(asset.sizeBytes) }}</span>
                </div>
                <p class="truncate font-bold text-slate-900">{{ asset.originalName }}</p>
                <p class="truncate font-mono text-[11px] text-slate-500">ID: {{ asset.id }}</p>
                <div class="flex gap-2 pt-1">
                  <button
                    type="button"
                    (click)="copyId(asset.id)"
                    class="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <app-icon name="copy" sizeClass="h-3.5 w-3.5" />
                    <span>Salin ID</span>
                  </button>
                  <button
                    type="button"
                    (click)="deleteAsset(asset.id)"
                    class="min-h-[34px] rounded-lg border border-rose-200 px-2.5 font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class AdminMediaComponent implements OnInit {
  protected readonly authService = inject(AuthService);
  private readonly adminApi = inject(AdminApiService);

  protected readonly loading = signal<boolean>(true);
  protected readonly uploading = signal<boolean>(false);
  protected readonly selectedFile = signal<File | null>(null);
  protected readonly feedbackMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly batches = signal<AdminBatch[]>([]);
  protected readonly subBatches = signal<AdminSubBatch[]>([]);
  protected readonly assets = signal<AdminMediaAsset[]>([]);

  protected uploadForm = {
    scopeType: ContentScope.GLOBAL,
    batchId: '',
    subBatchId: '',
    altText: '',
    folder: 'routes',
  };

  protected readonly filteredSubBatches = computed(() =>
    this.subBatches().filter((s) => s.batchId === this.uploadForm.batchId),
  );

  protected readonly formatBytes = formatBytes;

  ngOnInit(): void {
    if (!this.authService.isSuperAdmin()) {
      this.uploadForm.scopeType = ContentScope.BATCH;
    }
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    forkJoin({
      batches: this.adminApi.listBatches({ limit: 100 }),
      subBatches: this.adminApi.listSubBatches({ limit: 100 }),
      media: this.adminApi.listMedia({ limit: 100 }),
    }).subscribe({
      next: ({ batches, subBatches, media }) => {
        this.batches.set(batches.items);
        this.subBatches.set(subBatches.items);
        this.assets.set(media.items);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(formatApiErrorMessage(err, 'Gagal memuat media library.'));
        this.loading.set(false);
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (file && file.size > 5 * 1024 * 1024) {
      this.errorMessage.set('Ukuran file maksimal 5 MB.');
      this.selectedFile.set(null);
      return;
    }
    this.errorMessage.set(null);
    this.selectedFile.set(file);
  }

  upload(): void {
    const file = this.selectedFile();
    if (!file) return;

    this.uploading.set(true);
    this.errorMessage.set(null);
    this.adminApi
      .uploadMedia(file, {
        scopeType: this.uploadForm.scopeType,
        batchId:
          this.uploadForm.scopeType !== ContentScope.GLOBAL && this.uploadForm.batchId
            ? this.uploadForm.batchId
            : null,
        subBatchId:
          this.uploadForm.scopeType === ContentScope.SUB_BATCH &&
          this.uploadForm.subBatchId
            ? this.uploadForm.subBatchId
            : null,
        altText: this.uploadForm.altText,
        folder: this.uploadForm.folder,
      })
      .subscribe({
        next: (asset) => {
          this.uploading.set(false);
          this.selectedFile.set(null);
          this.uploadForm.altText = '';
          this.feedbackMessage.set(`Media ${asset.originalName} berhasil diunggah.`);
          this.assets.update((list) => [asset, ...list]);
        },
        error: (err) => {
          this.uploading.set(false);
          this.errorMessage.set(formatApiErrorMessage(err, 'Gagal mengunggah media.'));
        },
      });
  }

  copyId(id: string): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(id);
    }
    this.feedbackMessage.set(`ID media disalin: ${id}`);
  }

  deleteAsset(id: string): void {
    this.adminApi.deleteMedia(id).subscribe({
      next: () => {
        this.assets.update((list) => list.filter((a) => a.id !== id));
        this.feedbackMessage.set('Media berhasil dihapus.');
      },
      error: (err) =>
        this.errorMessage.set(formatApiErrorMessage(err, 'Gagal menghapus media.')),
    });
  }

  resolveUrl(url: string): string | null {
    return this.adminApi.resolveMediaUrl(url);
  }
}
