import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { BatchDocumentType } from '../../../core/models/batch.models';
import { BatchDocumentsService } from '../../../core/services/batch-documents.service';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';
import { PdfCanvasViewerComponent } from './pdf-canvas-viewer.component';

@Component({
  selector: 'app-dispensasi-display',
  imports: [DatePipe, AppIconComponent, PdfCanvasViewerComponent],
  template: `
    <section class="grid gap-4">
      @if (state.meDocumentsError()) {
        <p
          class="rounded-2xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-4 py-3 text-xs font-semibold text-[#B3121D]"
          role="alert"
        >
          {{ state.meDocumentsError() }}
        </p>
      }

      @if (state.meDocumentsLoading()) {
        <div class="rounded-2xl border border-black/10 bg-white p-8 text-center text-xs text-[#5C636A]">
          Memuat dokumen dispensasi &amp; undangan...
        </div>
      } @else if (!docs()?.batch) {
        <div class="rounded-2xl border border-dashed border-black/15 bg-white p-8 text-center">
          <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7F8F5] text-[#B3121D]">
            <app-icon name="file-text" [size]="22" />
          </div>
          <h2 class="mt-4 text-base font-bold tracking-tight text-[#14171A]">
            Belum Ada Batch Kunjungan
          </h2>
          <p class="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#5C636A]">
            Akun Anda belum ditugaskan ke batch manapun. Silakan hubungi admin
            atau panitia Family Visit untuk penjadwalan.
          </p>
          <button
            type="button"
            class="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-black/10 bg-[#F7F8F5] px-4 text-xs font-bold text-[#14171A] active:scale-[0.97]"
            (click)="state.loadMeDocuments()"
          >
            <app-icon name="refresh" [size]="15" />
            <span>Muat Ulang</span>
          </button>
        </div>
      } @else {
        @if (docs()?.batch; as batch) {
          <article class="rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span class="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B3121D]">
                  {{ batch.code }}
                </span>
                <h2 class="mt-2 text-xl font-extrabold tracking-tight text-[#14171A]">
                  {{ batch.name }}
                </h2>
                <p class="font-mono-tabular mt-1 text-xs text-[#5C636A]">
                  {{ batch.visitDate | date: 'dd MMMM yyyy' }} · {{ batch.startTime }}–{{ batch.endTime }} WIB · {{ batch.location }}
                </p>
              </div>
              <button
                type="button"
                class="inline-flex h-9 items-center gap-1.5 rounded-xl border border-black/10 bg-[#F7F8F5] px-3 text-xs font-semibold text-[#14171A] transition-colors hover:border-black/25 active:scale-[0.97]"
                (click)="state.loadMeDocuments()"
              >
                <app-icon name="refresh" [size]="14" />
                <span>Refresh</span>
              </button>
            </div>
          </article>

          <div class="grid gap-4 lg:grid-cols-2">
            <!-- Surat Dispensasi -->
            <article class="flex min-w-0 flex-col gap-3.5 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
              <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div class="flex min-w-0 items-start gap-3">
                  <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-[#F7F8F5] text-[#D91E2A]">
                    <app-icon name="file-text" [size]="20" />
                  </div>
                  <div class="min-w-0">
                    <span class="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#5C636A]">
                      Dokumen 01 · PDF
                    </span>
                    <h3 class="mt-0.5 text-base font-bold tracking-tight text-[#14171A]">
                      Surat Dispensasi
                    </h3>
                    @if (docs()?.dispensasi; as file) {
                      <p class="mt-1 truncate text-xs font-medium text-[#14171A]" [title]="file.fileName">
                        {{ file.fileName }}
                      </p>
                      <p class="font-mono-tabular mt-0.5 text-[11px] text-[#5C636A]">
                        Diunggah {{ file.uploadedAt | date: 'dd MMM yyyy · HH:mm' }} WIB
                      </p>
                    } @else {
                      <p class="mt-1 text-xs text-[#5C636A]">
                        Belum diunggah oleh panitia/admin untuk batch ini.
                      </p>
                    }
                  </div>
                </div>

                @if (docs()?.dispensasi) {
                  <div class="flex w-full shrink-0 gap-2 sm:w-auto">
                    <a
                      [href]="state.getMeDocumentUrl('dispensasi', false)"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#D91E2A] px-3.5 text-xs font-bold text-white transition-all hover:brightness-95 active:scale-[0.98] sm:h-9 sm:min-h-0 sm:flex-initial"
                    >
                      <app-icon name="eye" [size]="15" />
                      <span>Buka PDF</span>
                    </a>
                    <a
                      [href]="state.getMeDocumentUrl('dispensasi', true)"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-black/15 bg-[#F7F8F5] px-3.5 text-xs font-bold text-[#14171A] transition-colors hover:bg-white active:scale-[0.98] sm:h-9 sm:min-h-0 sm:flex-initial"
                    >
                      <span>Unduh</span>
                    </a>
                  </div>
                }
              </div>

              @if (docs()?.dispensasi) {
                @if (dispensasiBlob(); as pdfBlob) {
                  <app-pdf-canvas-viewer [blob]="pdfBlob" />
                } @else if (dispensasiLoading()) {
                  <div class="flex h-48 items-center justify-center rounded-xl border border-black/10 bg-[#F7F8F5] text-xs text-[#5C636A]">
                    Memuat pratinjau PDF Surat Dispensasi...
                  </div>
                } @else if (dispensasiPreviewError()) {
                  <p class="rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-3 py-2 text-xs text-[#B3121D]">
                    {{ dispensasiPreviewError() }}
                  </p>
                }
              }
            </article>

            <!-- Surat Undangan -->
            <article class="flex min-w-0 flex-col gap-3.5 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
              <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div class="flex min-w-0 items-start gap-3">
                  <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-[#F7F8F5] text-[#D91E2A]">
                    <app-icon name="file-text" [size]="20" />
                  </div>
                  <div class="min-w-0">
                    <span class="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#5C636A]">
                      Dokumen 02 · PDF
                    </span>
                    <h3 class="mt-0.5 text-base font-bold tracking-tight text-[#14171A]">
                      Surat Undangan
                    </h3>
                    @if (docs()?.undangan; as file) {
                      <p class="mt-1 truncate text-xs font-medium text-[#14171A]" [title]="file.fileName">
                        {{ file.fileName }}
                      </p>
                      <p class="font-mono-tabular mt-0.5 text-[11px] text-[#5C636A]">
                        Diunggah {{ file.uploadedAt | date: 'dd MMM yyyy · HH:mm' }} WIB
                      </p>
                    } @else {
                      <p class="mt-1 text-xs text-[#5C636A]">
                        Belum diunggah oleh panitia/admin untuk batch ini.
                      </p>
                    }
                  </div>
                </div>

                @if (docs()?.undangan) {
                  <div class="flex w-full shrink-0 gap-2 sm:w-auto">
                    <a
                      [href]="state.getMeDocumentUrl('undangan', false)"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#D91E2A] px-3.5 text-xs font-bold text-white transition-all hover:brightness-95 active:scale-[0.98] sm:h-9 sm:min-h-0 sm:flex-initial"
                    >
                      <app-icon name="eye" [size]="15" />
                      <span>Buka PDF</span>
                    </a>
                    <a
                      [href]="state.getMeDocumentUrl('undangan', true)"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-black/15 bg-[#F7F8F5] px-3.5 text-xs font-bold text-[#14171A] transition-colors hover:bg-white active:scale-[0.98] sm:h-9 sm:min-h-0 sm:flex-initial"
                    >
                      <span>Unduh</span>
                    </a>
                  </div>
                }
              </div>

              @if (docs()?.undangan) {
                @if (undanganBlob(); as pdfBlob) {
                  <app-pdf-canvas-viewer [blob]="pdfBlob" />
                } @else if (undanganLoading()) {
                  <div class="flex h-48 items-center justify-center rounded-xl border border-black/10 bg-[#F7F8F5] text-xs text-[#5C636A]">
                    Memuat pratinjau PDF Surat Undangan...
                  </div>
                } @else if (undanganPreviewError()) {
                  <p class="rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-3 py-2 text-xs text-[#B3121D]">
                    {{ undanganPreviewError() }}
                  </p>
                }
              }
            </article>
          </div>
        }
      }
    </section>
  `,
})
export class DispensasiDisplayComponent {
  readonly state = inject(HomeDashboardStateService);
  private readonly batchDocumentsService = inject(BatchDocumentsService);

  readonly docs = computed(() => this.state.meDocuments());
  readonly dispensasiBlob = signal<Blob | null>(null);
  readonly undanganBlob = signal<Blob | null>(null);
  readonly dispensasiLoading = signal<boolean>(false);
  readonly undanganLoading = signal<boolean>(false);
  readonly dispensasiPreviewError = signal<string | null>(null);
  readonly undanganPreviewError = signal<string | null>(null);

  constructor() {
    effect(() => {
      const current = this.docs();
      if (current?.dispensasi) {
        this.loadPreview('dispensasi');
      } else {
        this.dispensasiBlob.set(null);
        this.dispensasiPreviewError.set(null);
      }
      if (current?.undangan) {
        this.loadPreview('undangan');
      } else {
        this.undanganBlob.set(null);
        this.undanganPreviewError.set(null);
      }
    });
  }

  private loadPreview(docType: BatchDocumentType): void {
    const loadingSig =
      docType === 'dispensasi' ? this.dispensasiLoading : this.undanganLoading;
    const blobSig =
      docType === 'dispensasi' ? this.dispensasiBlob : this.undanganBlob;
    const errorSig =
      docType === 'dispensasi'
        ? this.dispensasiPreviewError
        : this.undanganPreviewError;

    blobSig.set(null);
    errorSig.set(null);
    loadingSig.set(true);

    this.batchDocumentsService.fetchMeDocumentBlob(docType).subscribe({
      next: (blob) => {
        blobSig.set(blob);
        loadingSig.set(false);
      },
      error: () => {
        errorSig.set('Gagal memuat pratinjau PDF. Gunakan tombol Buka PDF atau Unduh.');
        loadingSig.set(false);
      },
    });
  }
}
