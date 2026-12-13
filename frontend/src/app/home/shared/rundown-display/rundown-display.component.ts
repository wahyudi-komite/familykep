import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';
import { getRundownTimelineStatuses } from '../rundown-helpers';

interface RundownTheme {
  pillClass: string;
  cardClass: string;
  iconBoxClass: string;
  chipClass: string;
}

type RundownPlayIcon =
  | 'ticket'
  | 'bus'
  | 'food'
  | 'party'
  | 'camera'
  | 'gift'
  | 'star';

const RUNDOWN_THEMES: RundownTheme[] = [
  {
    pillClass: 'bg-gradient-to-r from-[#0EA5E9] to-[#0284C7] shadow-sky-200',
    cardClass: 'border-sky-200 bg-gradient-to-br from-sky-50/90 via-white to-cyan-50/70',
    iconBoxClass: 'border-sky-200 bg-sky-100 text-sky-600',
    chipClass: 'border-sky-200 bg-white/90 text-sky-800',
  },
  {
    pillClass: 'bg-gradient-to-r from-[#F97316] to-[#EA580C] shadow-orange-200',
    cardClass: 'border-orange-200 bg-gradient-to-br from-orange-50/90 via-white to-amber-50/70',
    iconBoxClass: 'border-orange-200 bg-orange-100 text-orange-600',
    chipClass: 'border-orange-200 bg-white/90 text-orange-800',
  },
  {
    pillClass: 'bg-gradient-to-r from-[#EC4899] to-[#DB2777] shadow-pink-200',
    cardClass: 'border-pink-200 bg-gradient-to-br from-pink-50/90 via-white to-rose-50/70',
    iconBoxClass: 'border-pink-200 bg-pink-100 text-pink-600',
    chipClass: 'border-pink-200 bg-white/90 text-pink-800',
  },
  {
    pillClass: 'bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] shadow-violet-200',
    cardClass: 'border-violet-200 bg-gradient-to-br from-violet-50/90 via-white to-purple-50/70',
    iconBoxClass: 'border-violet-200 bg-violet-100 text-violet-600',
    chipClass: 'border-violet-200 bg-white/90 text-violet-800',
  },
  {
    pillClass: 'bg-gradient-to-r from-[#14B8A6] to-[#0D9488] shadow-teal-200',
    cardClass: 'border-teal-200 bg-gradient-to-br from-teal-50/90 via-white to-emerald-50/70',
    iconBoxClass: 'border-teal-200 bg-teal-100 text-teal-600',
    chipClass: 'border-teal-200 bg-white/90 text-teal-800',
  },
  {
    pillClass: 'bg-gradient-to-r from-[#F59E0B] to-[#D97706] shadow-amber-200',
    cardClass: 'border-amber-200 bg-gradient-to-br from-amber-50/90 via-white to-yellow-50/70',
    iconBoxClass: 'border-amber-200 bg-amber-100 text-amber-600',
    chipClass: 'border-amber-200 bg-white/90 text-amber-800',
  },
];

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
          <!-- Colorful Kid-Friendly Batch Header Card -->
          <article class="rounded-3xl border border-sky-200/80 bg-gradient-to-br from-sky-50/70 via-white to-amber-50/70 p-5 shadow-xs">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span class="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100/80 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  <span class="h-1.5 w-1.5 rounded-full bg-amber-500"></span>
                  OFFICIAL TIMELINE · {{ batch.code }}
                </span>
                <h2 class="mt-2.5 text-xl font-extrabold tracking-tight text-[#14171A] sm:text-2xl">
                  Rundown
                  <span class="bg-gradient-to-r from-[#0EA5E9] via-[#EC4899] to-[#F59E0B] bg-clip-text text-transparent">
                    Acara
                  </span>
                </h2>
                <p class="mt-1 text-xs font-semibold text-[#14171A]">
                  {{ batch.name }}
                </p>
                <p class="font-mono-tabular mt-0.5 text-[11px] text-[#5C636A]">
                  {{ batch.visitDate | date: 'dd MMMM yyyy' }} · {{ batch.startTime }}–{{ batch.endTime }} WIB · {{ batch.location }}
                </p>
              </div>
            </div>
          </article>

          <!-- Colorful Timeline Items -->
          @if (rundown()!.items.length === 0) {
            <div class="rounded-2xl border border-dashed border-black/15 bg-white p-8 text-center text-xs text-[#5C636A]">
              Rundown acara untuk batch ini belum tersedia.
            </div>
          } @else {
            <ol class="m-0 grid list-none gap-3.5 p-0">
              @for (item of rundown()!.items; track item.id; let idx = $index) {
                @let status = itemStatuses()[idx];
                @let theme = getTheme(idx);
                @let playIcon = getPlayIcon(item.title);
                <li
                  class="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3"
                  [class.opacity-65]="status === 'past'"
                >
                  <!-- Left Colorful Time Pill -->
                  <div class="flex items-center gap-2 sm:shrink-0">
                    <div
                      class="font-mono-tabular inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white shadow-md sm:w-44 sm:justify-center"
                      [class]="theme.pillClass"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="15"
                        height="15"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      <span>{{ item.startTime }} – {{ item.endTime }}</span>
                    </div>

                    <span class="hidden text-sm font-bold text-[#5C636A]/60 sm:inline" aria-hidden="true">
                      ›
                    </span>
                  </div>

                  <!-- Right Colorful Activity Card -->
                  <div
                    class="flex flex-1 items-start gap-3.5 rounded-2xl border-2 p-4 transition-all"
                    [class]="
                      status === 'current'
                        ? theme.cardClass + ' ring-2 ring-[#D91E2A]/40'
                        : theme.cardClass
                    "
                  >
                    <!-- Playful Kid-Friendly Icon Badge -->
                    <div
                      class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border shadow-2xs"
                      [class]="theme.iconBoxClass"
                      aria-hidden="true"
                    >
                      @switch (playIcon) {
                        @case ('ticket') {
                          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V9z" />
                            <path d="M13 7v2M13 15v2M13 11v2" />
                          </svg>
                        }
                        @case ('bus') {
                          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M4 11V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5" />
                            <path d="M4 11h16v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6z" />
                            <circle cx="8" cy="15.5" r="1" />
                            <circle cx="16" cy="15.5" r="1" />
                            <path d="M6 19v2M18 19v2" />
                          </svg>
                        }
                        @case ('food') {
                          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M4 3v7a3 3 0 0 0 6 0V3" />
                            <path d="M7 3v18" />
                            <path d="M16 3v18" />
                            <path d="M16 3c2.5 0 4 2 4 5s-1.5 5-4 5" />
                          </svg>
                        }
                        @case ('party') {
                          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M5.8 11.3 2 22l10.7-3.8" />
                            <path d="M4 3h.01M22 8h.01M15 2h.01M22 20h.01" />
                            <path d="m22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10" />
                            <path d="m11 13 9 9" />
                          </svg>
                        }
                        @case ('camera') {
                          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                            <circle cx="12" cy="13" r="3.5" />
                          </svg>
                        }
                        @case ('gift') {
                          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="8" width="18" height="4" rx="1" />
                            <path d="M12 8v13" />
                            <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
                            <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
                          </svg>
                        }
                        @default {
                          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                          </svg>
                        }
                      }
                    </div>

                    <div class="min-w-0 flex-1">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <h3 class="text-sm font-extrabold tracking-tight text-[#14171A]">
                          {{ item.title }}
                        </h3>

                        @if (status === 'current') {
                          <span class="font-mono-tabular inline-flex items-center gap-1.5 rounded-full bg-[#D91E2A] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                            <span class="h-1.5 w-1.5 rounded-full bg-white"></span>
                            Sedang berlangsung
                          </span>
                        } @else if (status === 'next') {
                          <span class="font-mono-tabular rounded-full border border-[#FACC15]/80 bg-[#FACC15]/35 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#14171A]">
                            Berikutnya
                          </span>
                        } @else if (status === 'past') {
                          <span class="font-mono-tabular rounded-full bg-black/5 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#5C636A]">
                            Selesai
                          </span>
                        }
                      </div>

                      @if (item.description) {
                        <p class="mt-1 text-xs leading-relaxed text-[#5C636A]">
                          {{ item.description }}
                        </p>
                      }

                      @if (item.location || item.pic) {
                        <div class="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                          @if (item.location) {
                            <span
                              class="rounded-full border px-2.5 py-0.5 font-semibold"
                              [class]="theme.chipClass"
                            >
                              Lokasi: {{ item.location }}
                            </span>
                          }
                          @if (item.pic) {
                            <span
                              class="rounded-full border px-2.5 py-0.5 font-semibold"
                              [class]="theme.chipClass"
                            >
                              PIC: {{ item.pic }}
                            </span>
                          }
                        </div>
                      }
                    </div>
                  </div>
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

  getTheme(index: number): RundownTheme {
    return RUNDOWN_THEMES[index % RUNDOWN_THEMES.length];
  }

  getPlayIcon(title: string): RundownPlayIcon {
    const text = title.toLowerCase();
    if (text.includes('registrasi') || text.includes('daftar') || text.includes('check')) {
      return 'ticket';
    }
    if (text.includes('tur') || text.includes('tour') || text.includes('plant') || text.includes('pabrik') || text.includes('bus') || text.includes('kunjungan')) {
      return 'bus';
    }
    if (text.includes('makan') || text.includes('ishoma') || text.includes('snack') || text.includes('dinner') || text.includes('lunch') || text.includes('sarapan')) {
      return 'food';
    }
    if (text.includes('opening') || text.includes('sambutan') || text.includes('ceremony') || text.includes('musik') || text.includes('band') || text.includes('game') || text.includes('carnival')) {
      return 'party';
    }
    if (text.includes('foto') || text.includes('photo')) {
      return 'camera';
    }
    if (text.includes('doorprize') || text.includes('prize') || text.includes('hadiah') || text.includes('hampers') || text.includes('souvenir') || text.includes('closing') || text.includes('penutup')) {
      return 'gift';
    }
    return 'star';
  }
}
