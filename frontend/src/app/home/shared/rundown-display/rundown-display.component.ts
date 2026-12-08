import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';
import { getRundownTimelineStatuses } from '../rundown-helpers';

@Component({
  selector: 'app-rundown-display',
  imports: [DatePipe, AppIconComponent],
  template: `
    <section class="grid gap-4">
      @if (state.meRundownError()) {
        <p
          class="rounded-2xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-4 py-3 text-xs font-semibold text-[#B3121D]"
          role="alert"
        >
          {{ state.meRundownError() }}
        </p>
      }

      @if (state.meRundownLoading()) {
        <div class="rounded-2xl border border-black/10 bg-white p-8 text-center text-xs text-[#5C636A]">
          Memuat rundown kunjungan Anda...
        </div>
      } @else if (!rundown()?.batch) {
        <!-- Empty state: belum ditugaskan ke batch -->
        <div class="rounded-2xl border border-dashed border-black/15 bg-white p-8 text-center">
          <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7F8F5] text-[#B3121D]">
            <app-icon name="calendar" [size]="22" />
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
            (click)="state.loadMeRundown()"
          >
            <app-icon name="refresh" [size]="15" />
            <span>Muat Ulang</span>
          </button>
        </div>
      } @else {
        @if (rundown()?.batch; as batch) {
          <!-- Batch Header Summary Card -->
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
                class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-black/10 bg-[#F7F8F5] px-3 text-xs font-bold text-[#14171A] transition-colors hover:border-black/25 active:scale-[0.97]"
                (click)="state.loadMeRundown()"
              >
                <app-icon name="refresh" [size]="14" />
                <span>Refresh</span>
              </button>
            </div>
          </article>

          <!-- Timeline Items -->
          @if (rundown()!.items.length === 0) {
            <div class="rounded-2xl border border-dashed border-black/15 bg-white p-8 text-center text-xs text-[#5C636A]">
              Rundown acara untuk batch ini belum tersedia.
            </div>
          } @else {
            <ol class="m-0 grid list-none gap-3 p-0">
              @for (item of rundown()!.items; track item.id; let idx = $index) {
                @let status = itemStatuses()[idx];
                <li
                  class="rounded-2xl border p-4 transition-colors"
                  [class]="
                    status === 'current'
                      ? 'border-[#D91E2A] bg-white ring-2 ring-[#D91E2A]/15'
                      : status === 'past'
                        ? 'border-black/10 bg-white/60 opacity-60'
                        : 'border-black/10 bg-white'
                  "
                >
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="font-mono-tabular text-xs font-bold text-[#14171A]">
                      {{ item.startTime }} – {{ item.endTime }} WIB
                    </span>

                    @if (status === 'current') {
                      <span class="font-mono-tabular inline-flex items-center gap-1.5 rounded-full bg-[#D91E2A] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                        <span class="h-1.5 w-1.5 rounded-full bg-white"></span>
                        Sedang berlangsung
                      </span>
                    } @else if (status === 'next') {
                      <span class="font-mono-tabular rounded-full border border-[#FACC15]/60 bg-[#FACC15]/25 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#14171A]">
                        Berikutnya
                      </span>
                    } @else if (status === 'past') {
                      <span class="font-mono-tabular text-[10px] font-semibold uppercase text-[#5C636A]">
                        Selesai
                      </span>
                    }
                  </div>

                  <h3 class="mt-2 text-sm font-bold text-[#14171A]">
                    {{ item.title }}
                  </h3>

                  @if (item.description) {
                    <p class="mt-1 text-xs leading-relaxed text-[#5C636A]">
                      {{ item.description }}
                    </p>
                  }

                  @if (item.location || item.pic) {
                    <div class="mt-2.5 flex flex-wrap gap-2 text-[11px] text-[#5C636A]">
                      @if (item.location) {
                        <span class="rounded-lg bg-[#F7F8F5] px-2 py-1 font-medium">
                          Lokasi: {{ item.location }}
                        </span>
                      }
                      @if (item.pic) {
                        <span class="rounded-lg bg-[#F7F8F5] px-2 py-1 font-medium">
                          PIC: {{ item.pic }}
                        </span>
                      }
                    </div>
                  }
                </li>
              }
            </ol>
          }
        }
      }
    </section>
  `,
})
export class RundownDisplayComponent {
  readonly state = inject(HomeDashboardStateService);
  readonly rundown = this.state.meRundown;

  readonly itemStatuses = computed(() => {
    const data = this.rundown();
    if (!data?.batch) return [];
    return getRundownTimelineStatuses(
      data.items,
      new Date(),
      data.batch.visitDate,
    );
  });
}
