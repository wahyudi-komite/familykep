import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivityView } from '../../core/models/public.models';
import {
  PublicApiService,
  formatApiErrorMessage,
} from '../../core/services/public-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';

@Component({
  selector: 'app-public-activities',
  standalone: true,
  imports: [AppIconComponent, EmptyStateComponent],
  template: `
    <div class="space-y-5">
      <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-xl font-bold text-slate-900">Aktivitas Keluarga</h1>
          <p class="text-sm text-slate-600">
            Booth, hiburan keluarga, dan kegiatan umum ADM Family Visit. Untuk aktivitas spesifik sesi Anda, buka detail Sub-batch.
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

      @if (loading()) {
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
          <div class="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
        </div>
      } @else if (errorMessage()) {
        <div class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
          <p class="font-semibold">Gagal memuat aktivitas</p>
          <p class="mt-1">{{ errorMessage() }}</p>
        </div>
      } @else if (activities().length === 0) {
        <app-empty-state
          title="Belum ada aktivitas global dipublikasikan"
          message="Lihat halaman All Batches lalu buka Sub-batch Anda untuk aktivitas khusus tiap sesi."
          icon="sparkles"
          actionLabel="All Batches"
          actionRoute="/batches"
        />
      } @else {
        <div class="grid gap-4 sm:grid-cols-2">
          @for (act of activities(); track act.id) {
            <article class="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div class="space-y-2.5">
                @if (resolveUrl(act.imageUrl); as imgUrl) {
                  <img
                    [src]="imgUrl"
                    [alt]="act.title"
                    class="h-44 w-full rounded-xl border border-slate-100 object-cover"
                  />
                }
                <div class="flex flex-wrap items-center gap-2">
                  @if (act.targetAudience) {
                    <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                      {{ act.targetAudience }}
                    </span>
                  }
                  @if (act.isPlaceholder) {
                    <span class="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                      Placeholder
                    </span>
                  }
                </div>
                <h2 class="text-base font-bold text-slate-900">{{ act.title }}</h2>
                @if (act.description) {
                  <p class="text-sm text-slate-700">{{ act.description }}</p>
                }
              </div>

              <div class="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
                @if (act.scheduleText) {
                  <div class="flex items-center gap-1.5">
                    <app-icon name="clock" sizeClass="h-3.5 w-3.5" />
                    <span>{{ act.scheduleText }}</span>
                  </div>
                }
                @if (act.location) {
                  <div class="flex items-center gap-1.5">
                    <app-icon name="map-pin" sizeClass="h-3.5 w-3.5" />
                    <span>{{ act.location }}</span>
                  </div>
                }
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class PublicActivitiesComponent implements OnInit {
  private readonly api = inject(PublicApiService);

  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly activities = signal<ActivityView[]>([]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.api.getGlobalActivities().subscribe({
      next: (list) => {
        this.activities.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(
          formatApiErrorMessage(err, 'Gagal mengambil daftar aktivitas.'),
        );
        this.loading.set(false);
      },
    });
  }

  resolveUrl(url: string | null | undefined): string | null {
    return this.api.resolveMediaUrl(url);
  }
}
