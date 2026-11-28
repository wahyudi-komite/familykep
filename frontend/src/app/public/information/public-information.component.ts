import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InformationCategory, InformationPageView } from '../../core/models/public.models';
import {
  PublicApiService,
  formatApiErrorMessage,
} from '../../core/services/public-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';
import { PlaceholderNoticeComponent } from '../../shared/components/placeholder-notice/placeholder-notice.component';
import { INFORMATION_CATEGORY_LABELS } from '../shared/public-format';

type InfoFilter = 'ALL' | InformationCategory;

@Component({
  selector: 'app-public-information',
  standalone: true,
  imports: [
    FormsModule,
    AppIconComponent,
    PlaceholderNoticeComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="space-y-5">
      <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-xl font-bold text-slate-900">Venue Information & FAQ</h1>
          <p class="text-sm text-slate-600">
            Panduan umum kunjungan, keselamatan dasar, aturan kedatangan, dan FAQ lintas Batch.
          </p>
        </div>
        <button
          type="button"
          (click)="load()"
          class="inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <app-icon name="refresh" sizeClass="h-4 w-4" />
          <span>Muat Ulang</span>
        </button>
      </div>

      <div class="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <label class="relative block">
          <span class="sr-only">Cari informasi</span>
          <app-icon
            name="search"
            sizeClass="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            [ngModel]="searchTerm()"
            (ngModelChange)="searchTerm.set($event)"
            placeholder="Cari panduan, aturan keselamatan, atau FAQ..."
            class="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 pr-4 pl-10 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
          />
        </label>

        <div class="flex flex-wrap gap-2">
          @for (opt of filterOptions; track opt.value) {
            <button
              type="button"
              (click)="activeCategory.set(opt.value)"
              [class]="
                activeCategory() === opt.value
                  ? 'min-h-[38px] rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white'
                  : 'min-h-[38px] rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100'
              "
            >
              {{ opt.label }}
            </button>
          }
        </div>
      </div>

      @if (loading()) {
        <div class="space-y-3">
          <div class="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
          <div class="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
        </div>
      } @else if (errorMessage()) {
        <div class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
          <p class="font-semibold">Gagal memuat informasi venue</p>
          <p class="mt-1">{{ errorMessage() }}</p>
        </div>
      } @else if (filteredItems().length === 0) {
        <app-empty-state
          title="Belum ada informasi global yang sesuai"
          message="Cek kembali halaman detail Sub-batch masing-masing untuk informasi spesifik sesi Anda, atau ubah filter pencarian."
          icon="book-open"
          actionLabel="All Batches"
          actionRoute="/batches"
        />
      } @else {
        @if (hasPlaceholder()) {
          <app-placeholder-notice
            title="Sebagian konten informasi menunggu konfirmasi final"
            description="Item bertanda placeholder akan diperbarui segera setelah disetujui oleh panitia resmi ADM."
          />
        }

        <div class="space-y-3">
          @for (item of filteredItems(); track item.id) {
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <span class="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
                  {{ categoryLabel(item.category) }}
                </span>
                @if (item.isPlaceholder) {
                  <span class="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                    Placeholder
                  </span>
                }
              </div>
              <h2 class="text-base font-bold text-slate-900">{{ item.title }}</h2>
              <p class="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {{ item.bodyMarkdown }}
              </p>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class PublicInformationComponent implements OnInit {
  private readonly api = inject(PublicApiService);

  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly items = signal<InformationPageView[]>([]);
  protected readonly searchTerm = signal<string>('');
  protected readonly activeCategory = signal<InfoFilter>('ALL');

  protected readonly filterOptions: Array<{ value: InfoFilter; label: string }> = [
    { value: 'ALL', label: 'Semua' },
    { value: 'OVERVIEW', label: 'Ringkasan' },
    { value: 'VISITOR_RULES', label: 'Tata Tertib' },
    { value: 'DRESS_CODE', label: 'Berpakaian' },
    { value: 'ACCESSIBILITY', label: 'Aksesibilitas' },
    { value: 'FOOD_BEVERAGE', label: 'Konsumsi' },
    { value: 'FACILITIES', label: 'Fasilitas' },
    { value: 'FAQ', label: 'FAQ' },
    { value: 'CONTACT', label: 'Kontak' },
  ];

  protected readonly filteredItems = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const cat = this.activeCategory();
    return this.items().filter((item) => {
      if (cat !== 'ALL' && item.category !== cat) return false;
      if (!q) return true;
      return `${item.title} ${item.bodyMarkdown}`.toLowerCase().includes(q);
    });
  });

  protected readonly hasPlaceholder = computed(() =>
    this.filteredItems().some((i) => i.isPlaceholder),
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.api.getGlobalInformation().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(
          formatApiErrorMessage(err, 'Gagal mengambil halaman informasi.'),
        );
        this.loading.set(false);
      },
    });
  }

  categoryLabel(category: InformationCategory): string {
    return INFORMATION_CATEGORY_LABELS[category] ?? category;
  }
}
