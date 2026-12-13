import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FamilyInfoService } from '../../../core/services/family-info.service';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';

@Component({
  selector: 'app-family-info-admin',
  imports: [FormsModule, AppIconComponent],
  template: `
    <section class="rounded-2xl border border-black/10 bg-white p-5 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-base font-bold tracking-tight text-[#14171A]">
            Family Informasi (Booklet Peserta)
          </h2>
          <p class="text-xs text-[#5C636A]">
            Unggah 5–25 gambar (JPG, PNG, WebP · maks 5 MB/gambar) untuk ditampilkan sebagai booklet informasi peserta.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <span class="font-mono-tabular rounded-full bg-[#F7F8F5] px-3 py-1.5 text-xs font-bold text-[#14171A]">
            {{ pages().length }} / 25 halaman
          </span>

          <label
            class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#D91E2A] px-3.5 text-xs font-bold text-white transition-all hover:brightness-95"
          >
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              class="sr-only"
              [disabled]="state.familyInfoSaving() || pages().length >= 25"
              (change)="onFilesSelected($event)"
            />
            <app-icon name="upload" [size]="14" />
            <span>{{ state.familyInfoSaving() ? 'Mengunggah...' : 'Unggah Gambar' }}</span>
          </label>
        </div>
      </div>

      @if (state.familyInfoError()) {
        <p
          class="mt-4 rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-4 py-2.5 text-xs font-semibold text-[#B3121D]"
          role="alert"
        >
          {{ state.familyInfoError() }}
        </p>
      }

      @if (state.familyInfoFeedback()) {
        <p
          class="mt-4 rounded-xl border border-[#3E9A2B]/30 bg-[#3E9A2B]/10 px-4 py-2.5 text-xs font-semibold text-[#2E7A1F]"
          role="status"
        >
          {{ state.familyInfoFeedback() }}
        </p>
      }

      @if (state.familyInfoLoading()) {
        <p class="mt-5 rounded-xl border border-black/10 bg-[#F7F8F5] px-4 py-10 text-center text-xs text-[#5C636A]">
          Memuat daftar halaman booklet...
        </p>
      } @else {
        <div class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (page of pages(); track page.id; let idx = $index) {
            <article class="flex flex-col gap-3 rounded-2xl border border-black/10 bg-[#F7F8F5] p-3.5">
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono-tabular rounded-full bg-[#14171A] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  Halaman {{ idx + 1 }}
                </span>
                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    class="inline-flex h-7 items-center rounded-lg border border-black/10 bg-white px-2 text-[11px] font-semibold text-[#14171A] disabled:opacity-40"
                    [disabled]="idx === 0 || state.familyInfoSaving()"
                    (click)="state.moveFamilyInfoPage(page.id, 'up')"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    class="inline-flex h-7 items-center rounded-lg border border-black/10 bg-white px-2 text-[11px] font-semibold text-[#14171A] disabled:opacity-40"
                    [disabled]="idx >= pages().length - 1 || state.familyInfoSaving()"
                    (click)="state.moveFamilyInfoPage(page.id, 'down')"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    class="inline-flex h-7 items-center rounded-lg border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-2 text-[11px] font-semibold text-[#B3121D]"
                    [disabled]="state.familyInfoSaving()"
                    (click)="state.deleteFamilyInfoPage(page.id)"
                  >
                    Hapus
                  </button>
                </div>
              </div>

              <div class="aspect-[4/3] overflow-hidden rounded-xl border border-black/10 bg-white">
                <img
                  [src]="familyInfoService.getImageUrl(page.id)"
                  [alt]="page.title || page.fileName"
                  class="h-full w-full object-contain"
                />
              </div>

              <div class="flex gap-1.5">
                <input
                  type="text"
                  [value]="editingTitles()[page.id] ?? page.title ?? ''"
                  (input)="setDraftTitle(page.id, $any($event.target).value)"
                  placeholder="Judul halaman (opsional)..."
                  maxlength="120"
                  class="h-8 flex-1 rounded-lg border border-black/10 bg-white px-2.5 text-xs text-[#14171A] outline-none focus:border-[#D91E2A]"
                />
                <button
                  type="button"
                  class="inline-flex h-8 items-center rounded-lg bg-[#14171A] px-2.5 text-[11px] font-bold text-white disabled:opacity-40"
                  [disabled]="state.familyInfoSaving()"
                  (click)="saveTitle(page.id, page.title ?? '')"
                >
                  Simpan
                </button>
              </div>
            </article>
          } @empty {
            <p class="col-span-full rounded-xl border border-dashed border-black/15 bg-[#F7F8F5] px-4 py-10 text-center text-xs text-[#5C636A]">
              Belum ada gambar booklet. Klik "Unggah Gambar" untuk menambahkan halaman.
            </p>
          }
        </div>
      }
    </section>
  `,
})
export class FamilyInfoAdminComponent {
  readonly state = inject(HomeDashboardStateService);
  readonly familyInfoService = inject(FamilyInfoService);
  readonly pages = this.state.familyInfoPages;
  readonly editingTitles = signal<Record<number, string>>({});

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const files = input?.files ? Array.from(input.files) : [];
    if (input) input.value = '';
    if (files.length === 0) return;
    this.state.uploadFamilyInfoFiles(files);
  }

  setDraftTitle(id: number, value: string): void {
    this.editingTitles.update((map) => ({ ...map, [id]: value }));
  }

  saveTitle(id: number, fallback: string): void {
    const draft = this.editingTitles()[id] ?? fallback;
    this.state.updateFamilyInfoTitle(id, draft);
  }
}
