import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';

@Component({
  selector: 'app-participant-batch-status',
  imports: [DatePipe, AppIconComponent],
  template: `
    <section class="grid gap-4">
      @if (state.meFamilyError()) {
        <p
          class="rounded-2xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-4 py-3 text-xs font-semibold text-[#B3121D]"
          role="alert"
        >
          {{ state.meFamilyError() }}
        </p>
      }

      @if (state.meFamilyLoading()) {
        <div class="rounded-2xl border border-black/10 bg-white p-8 text-center text-xs text-[#5C636A]">
          Memuat informasi batch terdaftar Anda...
        </div>
      } @else if (!family()?.batch) {
        <div class="rounded-2xl border border-dashed border-black/15 bg-white p-8 text-center">
          <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7F8F5] text-[#B3121D]">
            <app-icon name="layers" [size]="22" />
          </div>
          <h2 class="mt-4 text-base font-bold tracking-tight text-[#14171A]">
            Belum Terdaftar di Batch
          </h2>
          <p class="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#5C636A]">
            Anda belum terdaftar di batch kunjungan manapun. Silakan hubungi panitia atau admin untuk penjadwalan.
          </p>
        </div>
      } @else {
        @if (family()?.batch; as batch) {
          <article class="rounded-3xl border border-black/10 bg-white p-6 shadow-2xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-[#3E9A2B]/30 bg-[#3E9A2B]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#2E7A1F]">
                <span class="h-1.5 w-1.5 rounded-full bg-[#3E9A2B]"></span>
                {{ batch.code }} · Terdaftar
              </span>

              @if (family()?.registrasiScan) {
                <span class="font-mono-tabular rounded-full bg-[#3E9A2B] px-3 py-1 text-[10px] font-bold uppercase text-white">
                  Sudah Hadir
                </span>
              }
            </div>

            <h2 class="mt-4 text-xl font-extrabold tracking-tight text-[#14171A] sm:text-2xl">
              Anda terdaftar di {{ batch.name }}
            </h2>

            <p class="mt-2 text-sm text-[#5C636A]">
              Pada tanggal
              <strong class="font-bold text-[#14171A]">
                {{ batch.visitDate | date: 'dd MMMM yyyy' }}
              </strong>
              pukul
              <strong class="font-mono-tabular font-bold text-[#14171A]">
                {{ batch.startTime }}–{{ batch.endTime }} WIB
              </strong>
              bertempat di
              <strong class="font-bold text-[#14171A]">
                {{ batch.location }}
              </strong>.
            </p>

            @if (isBatchPassedAndAttended()) {
              <div class="mt-5 rounded-2xl border border-[#3E9A2B]/30 bg-[#3E9A2B]/10 p-4">
                <p class="text-sm font-bold text-[#2E7A1F]">
                  Terima kasih sudah menghadiri acara Family Visit ADM Engine Plant!
                </p>
                <p class="mt-1 text-xs leading-relaxed text-[#2E7A1F]/90">
                  Semoga keluarga sehat dan bahagia selalu.
                </p>
              </div>
            } @else {
              <div class="mt-5 rounded-2xl border border-sky-200 bg-sky-50/80 p-4">
                <p class="text-sm font-bold text-sky-950">
                  Semoga keluarga sehat dan bahagia selalu, sampai ketemu di ADM Engine Plant!
                </p>
              </div>
            }

            <div class="mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
              <button
                type="button"
                class="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#D91E2A] px-3 text-xs font-bold text-white transition-all hover:brightness-95 active:scale-[0.98] sm:px-4"
                (click)="state.setSection('rundown')"
              >
                <app-icon name="calendar" [size]="15" />
                <span>Lihat Rundown</span>
              </button>
              <button
                type="button"
                class="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-xs font-bold text-[#14171A] transition-colors hover:bg-white active:scale-[0.98] sm:px-4"
                (click)="state.setSection('qr')"
              >
                <app-icon name="qr-code" [size]="15" />
                <span>Buka QR Saya</span>
              </button>
            </div>
          </article>
        }
      }
    </section>
  `,
})
export class ParticipantBatchStatusComponent {
  readonly state = inject(HomeDashboardStateService);
  readonly family = computed(() => this.state.meFamily());

  readonly isBatchPassedAndAttended = computed(() => {
    const current = this.family();
    if (!current?.batch || !current.registrasiScan) {
      return false;
    }
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const todayStr = `${yyyy}-${mm}-${dd}`;
    return current.batch.visitDate.slice(0, 10) < todayStr;
  });
}
