import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';

@Component({
  selector: 'app-dispensasi-display',
  imports: [DatePipe, AppIconComponent],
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
          <article class="rounded-2xl border border-black/10 bg-white p-5">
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

          <div class="grid gap-3 md:grid-cols-2">
            <!-- Surat Dispensasi -->
            <article class="flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-white p-5">
              <div class="flex items-start gap-3">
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
                    <p class="mt-1 truncate text-xs font-medium text-[#14171A]">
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
                <div class="flex flex-wrap gap-2">
                  <a
                    [href]="state.getMeDocumentUrl('dispensasi', false)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#D91E2A] px-4 text-xs font-bold text-white transition-all hover:brightness-95 active:scale-[0.98]"
                  >
                    <app-icon name="eye" [size]="15" />
                    <span>Buka PDF</span>
                  </a>
                  <a
                    [href]="state.getMeDocumentUrl('dispensasi', true)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-black/15 bg-[#F7F8F5] px-4 text-xs font-bold text-[#14171A] transition-colors hover:bg-white active:scale-[0.98]"
                  >
                    <span>Unduh</span>
                  </a>
                </div>
              }
            </article>

            <!-- Surat Undangan -->
            <article class="flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-white p-5">
              <div class="flex items-start gap-3">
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
                    <p class="mt-1 truncate text-xs font-medium text-[#14171A]">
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
                <div class="flex flex-wrap gap-2">
                  <a
                    [href]="state.getMeDocumentUrl('undangan', false)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#D91E2A] px-4 text-xs font-bold text-white transition-all hover:brightness-95 active:scale-[0.98]"
                  >
                    <app-icon name="eye" [size]="15" />
                    <span>Buka PDF</span>
                  </a>
                  <a
                    [href]="state.getMeDocumentUrl('undangan', true)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-black/15 bg-[#F7F8F5] px-4 text-xs font-bold text-[#14171A] transition-colors hover:bg-white active:scale-[0.98]"
                  >
                    <span>Unduh</span>
                  </a>
                </div>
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
  readonly docs = computed(() => this.state.meDocuments());
}
