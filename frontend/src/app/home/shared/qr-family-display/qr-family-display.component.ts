import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';

@Component({
  selector: 'app-qr-family-display',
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
          Memuat QR Code &amp; data keluarga Anda...
        </div>
      } @else if (family(); as data) {
        <div class="grid gap-4 lg:grid-cols-12">
          <!-- Left: QR Code Card (5 cols) -->
          <article class="flex flex-col items-center rounded-2xl border border-black/10 bg-white p-6 text-center lg:col-span-5">
            <div class="flex w-full items-center justify-between gap-2">
              <span class="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B3121D]">
                QR REGISTRASI &amp; LUNCH
              </span>
              <button
                type="button"
                class="inline-flex h-8 items-center gap-1 rounded-lg border border-black/10 bg-[#F7F8F5] px-2.5 text-[11px] font-semibold text-[#14171A] hover:border-black/25"
                (click)="state.loadMeFamily()"
              >
                <app-icon name="refresh" [size]="13" />
                <span>Refresh</span>
              </button>
            </div>

            <div class="mt-5 rounded-2xl border-2 border-black/10 bg-white p-4 shadow-xs">
              @if (qrDataUrl(); as src) {
                <img
                  [src]="src"
                  alt="QR Code Registrasi dan Makan Siang"
                  class="h-56 w-56 object-contain sm:h-64 sm:w-64"
                />
              } @else {
                <div class="flex h-56 w-56 items-center justify-center text-xs text-[#5C636A]">
                  Menyiapkan QR Code...
                </div>
              }
            </div>

            <p class="mt-4 text-base font-extrabold tracking-tight text-[#14171A]">
              {{ data.user.name }}
            </p>
            <p class="font-mono-tabular mt-0.5 text-xs font-semibold text-[#5C636A]">
              NPK {{ data.user.username }}
              @if (data.batch) {
                · {{ data.batch.code }}
              }
            </p>
            <p class="mt-2 max-w-xs text-[11px] leading-relaxed text-[#5C636A]">
              Tunjukkan QR Code ini kepada panitia saat <strong>Registrasi (Snack)</strong> dan saat <strong>Makan Siang</strong>.
            </p>

            <!-- Scan Status Badges -->
            <div class="mt-4 grid w-full grid-cols-2 gap-2.5 border-t border-black/10 pt-4 text-left">
              <div
                class="rounded-xl border p-3"
                [class]="
                  data.registrasiScan
                    ? 'border-[#3E9A2B]/30 bg-[#3E9A2B]/10'
                    : 'border-black/10 bg-[#F7F8F5]'
                "
              >
                <span class="font-mono-tabular block text-[10px] font-bold uppercase tracking-wider text-[#5C636A]">
                  Registrasi &amp; Snack
                </span>
                @if (data.registrasiScan; as scan) {
                  <p class="mt-1 text-xs font-bold text-[#2E7A1F]">
                    Sudah · {{ scan.scannedAt | date: 'HH:mm' }} WIB
                  </p>
                } @else {
                  <p class="mt-1 text-xs font-bold text-[#14171A]">Belum Scan</p>
                }
              </div>

              <div
                class="rounded-xl border p-3"
                [class]="
                  data.lunchScan
                    ? 'border-[#3E9A2B]/30 bg-[#3E9A2B]/10'
                    : 'border-black/10 bg-[#F7F8F5]'
                "
              >
                <span class="font-mono-tabular block text-[10px] font-bold uppercase tracking-wider text-[#5C636A]">
                  Makan Siang
                </span>
                @if (data.lunchScan; as scan) {
                  <p class="mt-1 text-xs font-bold text-[#2E7A1F]">
                    Sudah · {{ scan.scannedAt | date: 'HH:mm' }} WIB
                  </p>
                } @else {
                  <p class="mt-1 text-xs font-bold text-[#14171A]">Belum Scan</p>
                }
              </div>
            </div>
          </article>

          <!-- Right: Portions + Children List (7 cols) -->
          <div class="grid gap-4 lg:col-span-7">
            <!-- Portion Summary -->
            <article class="rounded-2xl border border-black/10 bg-white p-5">
              <span class="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#5C636A]">
                ESTIMASI PORSI SNACK &amp; MAKAN SIANG
              </span>

              <div class="mt-3 grid grid-cols-2 gap-3">
                <div class="rounded-2xl border border-sky-200 bg-sky-50/80 p-4">
                  <span class="font-mono-tabular text-[11px] font-bold uppercase text-sky-800">
                    Dewasa
                  </span>
                  <p class="font-mono-tabular mt-1 text-3xl font-extrabold text-sky-950">
                    {{ data.portions.totalAdults }}
                  </p>
                  <p class="mt-1 text-[11px] text-sky-800">
                    Karyawan ({{ data.portions.employeeCount }})
                    @if (data.portions.spouseCount > 0) {
                      + Istri ({{ data.portions.spouseCount }})
                    }
                    @if (data.portions.adultChildrenCount > 0) {
                      + Anak &gt;10 thn ({{ data.portions.adultChildrenCount }})
                    }
                  </p>
                </div>

                <div class="rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
                  <span class="font-mono-tabular text-[11px] font-bold uppercase text-amber-800">
                    Anak-anak
                  </span>
                  <p class="font-mono-tabular mt-1 text-3xl font-extrabold text-amber-950">
                    {{ data.portions.totalChildren }}
                  </p>
                  <p class="mt-1 text-[11px] text-amber-800">
                    Anak usia ≤ 10 tahun (paket anak)
                  </p>
                </div>
              </div>

              <div class="mt-3 flex flex-wrap gap-2 text-[11px] text-[#5C636A]">
                <span class="rounded-lg border border-black/10 bg-[#F7F8F5] px-2.5 py-1 font-medium">
                  Status Keluarga: <strong class="text-[#14171A]">{{ data.user.familyStatus || '-' }}</strong>
                </span>
                @if (data.user.transportMode) {
                  <span class="rounded-lg border border-black/10 bg-[#F7F8F5] px-2.5 py-1 font-medium">
                    Transportasi: <strong class="text-[#14171A]">{{ data.user.transportMode }}</strong>
                  </span>
                }
              </div>
            </article>

            <!-- Children List -->
            <article class="rounded-2xl border border-black/10 bg-white p-5">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <h3 class="text-base font-bold tracking-tight text-[#14171A]">
                    Daftar Anak Terdaftar
                  </h3>
                  <p class="text-xs text-[#5C636A]">
                    Anak di bawah/sampai 10 tahun mendapat paket anak; di atas 10 tahun dihitung porsi dewasa.
                  </p>
                </div>
                <span class="font-mono-tabular rounded-full bg-black/5 px-2.5 py-1 text-[11px] font-bold text-[#14171A]">
                  {{ data.children.length }} Anak
                </span>
              </div>

              @if (data.children.length === 0) {
                <p class="mt-4 rounded-xl border border-dashed border-black/15 bg-[#F7F8F5] px-4 py-6 text-center text-xs text-[#5C636A]">
                  Belum ada data anak yang tercatat.
                </p>
              } @else {
                <ul class="mt-4 grid list-none gap-2.5 p-0">
                  @for (child of data.children; track child.id) {
                    <li class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
                      <div class="min-w-0">
                        <p class="text-sm font-bold text-[#14171A]">
                          {{ child.childOrder }}. {{ child.name }}
                        </p>
                        <p class="font-mono-tabular mt-0.5 text-xs text-[#5C636A]">
                          Range Umur: {{ child.ageRange }}
                        </p>
                      </div>

                      <span
                        class="font-mono-tabular shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase"
                        [class]="
                          child.isAdultPortion
                            ? 'border-sky-300 bg-sky-100 text-sky-900'
                            : 'border-amber-300 bg-amber-100 text-amber-900'
                        "
                      >
                        {{ child.isAdultPortion ? 'Porsi Dewasa (>10 thn)' : 'Paket Anak (≤10 thn)' }}
                      </span>
                    </li>
                  }
                </ul>
              }
            </article>
          </div>
        </div>
      }
    </section>
  `,
})
export class QrFamilyDisplayComponent {
  readonly state = inject(HomeDashboardStateService);
  readonly family = computed(() => this.state.meFamily());
  readonly qrDataUrl = signal<string | null>(null);

  constructor() {
    effect(() => {
      const token = this.family()?.user.qrToken;
      if (!token) {
        this.qrDataUrl.set(null);
        return;
      }
      void this.generateQr(token);
    });
  }

  private async generateQr(token: string): Promise<void> {
    try {
      const qrModule = await import('qrcode');
      const QRCode = qrModule.default ?? qrModule;
      const dataUrl = await QRCode.toDataURL(token, {
        width: 320,
        margin: 2,
        errorCorrectionLevel: 'M',
      });
      this.qrDataUrl.set(dataUrl);
    } catch {
      this.qrDataUrl.set(null);
    }
  }
}
