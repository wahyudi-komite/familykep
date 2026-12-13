import { Component, computed, inject, signal } from '@angular/core';
import { FamilyInfoService } from '../../../core/services/family-info.service';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';

@Component({
  selector: 'app-family-info-booklet',
  imports: [AppIconComponent],
  template: `
    <section class="grid gap-4">
      @if (state.familyInfoError()) {
        <p
          class="rounded-2xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-4 py-3 text-xs font-semibold text-[#B3121D]"
          role="alert"
        >
          {{ state.familyInfoError() }}
        </p>
      }

      @if (state.familyInfoLoading()) {
        <div class="rounded-2xl border border-black/10 bg-white p-8 text-center text-xs text-[#5C636A]">
          Memuat booklet Family Informasi...
        </div>
      } @else if (pages().length === 0) {
        <div class="rounded-2xl border border-dashed border-black/15 bg-white p-8 text-center">
          <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7F8F5] text-[#D91E2A]">
            <app-icon name="book-open" [size]="22" />
          </div>
          <h2 class="mt-4 text-base font-bold tracking-tight text-[#14171A]">
            Booklet Family Informasi Belum Tersedia
          </h2>
          <p class="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#5C636A]">
            Panitia belum mengunggah halaman booklet informasi. Silakan cek kembali beberapa saat lagi.
          </p>
        </div>
      } @else {
        @if (activePage(); as page) {
          <article class="rounded-3xl border border-black/10 bg-white p-4 sm:p-6">
            <!-- Header -->
            <div>
              <span class="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B3121D]">
                BOOKLET INFORMASI · HALAMAN {{ activeIndex() + 1 }} / {{ pages().length }}
              </span>
              <h2 class="mt-1.5 text-lg font-extrabold tracking-tight text-[#14171A] sm:text-xl">
                {{ page.title || 'Family Informasi — Halaman ' + (activeIndex() + 1) }}
              </h2>
            </div>

            <!-- Booklet Page Stage (Swipeable on Mobile) -->
            <div
              class="relative mt-4 overflow-hidden rounded-2xl border border-black/10 bg-[#F7F8F5] p-2 sm:p-4"
              (touchstart)="onTouchStart($event)"
              (touchend)="onTouchEnd($event)"
            >
              <button
                type="button"
                aria-label="Perbesar gambar"
                title="Perbesar"
                class="absolute right-3.5 top-3.5 z-10 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 bg-white/90 text-[#14171A] shadow-sm backdrop-blur-xs transition-all hover:bg-white active:scale-95"
                (click)="zoomOpen.set(true)"
              >
                <app-icon name="maximize" [size]="16" />
              </button>

              <img
                [src]="familyInfoService.getImageUrl(page.id)"
                [alt]="page.title || 'Halaman ' + (activeIndex() + 1)"
                class="mx-auto max-h-[68vh] w-full cursor-zoom-in rounded-xl bg-white object-contain shadow-xs"
                (click)="zoomOpen.set(true)"
              />
            </div>

            <!-- Prev / Next Controls -->
            <div class="mt-4 grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:justify-between">
              <button
                type="button"
                class="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-black/15 bg-[#F7F8F5] px-4 text-xs font-bold text-[#14171A] transition-colors hover:bg-white disabled:opacity-40"
                [disabled]="activeIndex() === 0"
                (click)="prevPage()"
              >
                <app-icon name="chevron-left" [size]="16" />
                <span>Sebelumnya</span>
              </button>

              <span class="hidden font-mono-tabular text-xs font-semibold text-[#5C636A] sm:inline">
                Halaman {{ activeIndex() + 1 }} dari {{ pages().length }}
              </span>

              <button
                type="button"
                class="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#D91E2A] px-4 text-xs font-bold text-white transition-all hover:brightness-95 disabled:opacity-40"
                [disabled]="activeIndex() >= pages().length - 1"
                (click)="nextPage()"
              >
                <span>Berikutnya</span>
                <app-icon name="chevron-right" [size]="16" />
              </button>
            </div>

            <!-- Thumbnail Strip -->
            @if (pages().length > 1) {
              <div class="mt-4 flex gap-2 overflow-x-auto pb-1">
                @for (item of pages(); track item.id; let idx = $index) {
                  <button
                    type="button"
                    class="relative h-16 w-12 shrink-0 overflow-hidden rounded-xl border-2 transition-all"
                    [class]="
                      idx === activeIndex()
                        ? 'border-[#D91E2A] ring-2 ring-[#D91E2A]/25'
                        : 'border-black/10 opacity-70 hover:opacity-100'
                    "
                    [attr.aria-label]="'Buka halaman ' + (idx + 1)"
                    (click)="activeIndex.set(idx)"
                  >
                    <img
                      [src]="familyInfoService.getImageUrl(item.id)"
                      [alt]="item.title || 'Halaman ' + (idx + 1)"
                      class="h-full w-full object-cover"
                    />
                    <span class="font-mono-tabular absolute bottom-0.5 right-0.5 rounded bg-black/75 px-1 text-[9px] font-bold text-white">
                      {{ idx + 1 }}
                    </span>
                  </button>
                }
              </div>
            }
          </article>

          <!-- Fullscreen Lightbox Modal -->
          @if (zoomOpen()) {
            <div
              class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-3 sm:p-6"
              (click)="zoomOpen.set(false)"
              (touchstart)="onTouchStart($event)"
              (touchend)="onTouchEnd($event)"
            >
              <div
                class="mb-3 flex w-full max-w-4xl items-center justify-between text-white"
                (click)="$event.stopPropagation()"
              >
                <span class="font-mono-tabular text-xs font-bold">
                  {{ page.title || 'Halaman ' + (activeIndex() + 1) }} ({{ activeIndex() + 1 }}/{{ pages().length }})
                </span>
                <button
                  type="button"
                  class="inline-flex h-9 items-center gap-1 rounded-xl bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25"
                  (click)="zoomOpen.set(false)"
                >
                  <app-icon name="x" [size]="15" />
                  <span>Tutup</span>
                </button>
              </div>

              <div
                class="flex w-full max-w-5xl flex-1 items-center justify-center gap-2 sm:gap-4"
                (click)="$event.stopPropagation()"
              >
                <button
                  type="button"
                  aria-label="Halaman sebelumnya"
                  class="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 disabled:opacity-30 sm:inline-flex"
                  [disabled]="activeIndex() === 0"
                  (click)="prevPage()"
                >
                  <app-icon name="chevron-left" [size]="22" />
                </button>

                <img
                  [src]="familyInfoService.getImageUrl(page.id)"
                  [alt]="page.title || 'Halaman ' + (activeIndex() + 1)"
                  class="max-h-[76vh] max-w-full rounded-xl object-contain"
                />

                <button
                  type="button"
                  aria-label="Halaman berikutnya"
                  class="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 disabled:opacity-30 sm:inline-flex"
                  [disabled]="activeIndex() >= pages().length - 1"
                  (click)="nextPage()"
                >
                  <app-icon name="chevron-right" [size]="22" />
                </button>
              </div>

              @if (pages().length > 1) {
                <div
                  class="mt-3 grid w-full max-w-sm grid-cols-2 gap-2.5 sm:hidden"
                  (click)="$event.stopPropagation()"
                >
                  <button
                    type="button"
                    class="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-white/15 px-4 text-xs font-bold text-white disabled:opacity-35"
                    [disabled]="activeIndex() === 0"
                    (click)="prevPage()"
                  >
                    <app-icon name="chevron-left" [size]="16" />
                    <span>Sebelumnya</span>
                  </button>
                  <button
                    type="button"
                    class="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#D91E2A] px-4 text-xs font-bold text-white disabled:opacity-35"
                    [disabled]="activeIndex() >= pages().length - 1"
                    (click)="nextPage()"
                  >
                    <span>Berikutnya</span>
                    <app-icon name="chevron-right" [size]="16" />
                  </button>
                </div>
              }
            </div>
          }
        }
      }
    </section>
  `,
})
export class FamilyInfoBookletComponent {
  readonly state = inject(HomeDashboardStateService);
  readonly familyInfoService = inject(FamilyInfoService);

  readonly pages = this.state.familyInfoPages;
  readonly activeIndex = signal<number>(0);
  readonly zoomOpen = signal<boolean>(false);
  private touchStartX = 0;

  readonly activePage = computed(() => {
    const list = this.pages();
    if (!list.length) return null;
    const idx = Math.min(Math.max(0, this.activeIndex()), list.length - 1);
    return list[idx];
  });

  prevPage(): void {
    this.activeIndex.update((idx) => Math.max(0, idx - 1));
  }

  nextPage(): void {
    const max = Math.max(0, this.pages().length - 1);
    this.activeIndex.update((idx) => Math.min(max, idx + 1));
  }

  onTouchStart(event: TouchEvent): void {
    this.touchStartX = event.changedTouches[0]?.clientX ?? 0;
  }

  onTouchEnd(event: TouchEvent): void {
    const endX = event.changedTouches[0]?.clientX ?? 0;
    const delta = endX - this.touchStartX;
    if (Math.abs(delta) < 40) return;
    if (delta < 0) {
      this.nextPage();
    } else {
      this.prevPage();
    }
  }
}
