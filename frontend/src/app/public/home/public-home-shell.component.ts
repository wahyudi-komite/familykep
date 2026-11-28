import { Component } from '@angular/core';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PlaceholderNoticeComponent } from '../../shared/components/placeholder-notice/placeholder-notice.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-public-home-shell',
  standalone: true,
  imports: [
    PlaceholderNoticeComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="space-y-6">
      <section class="rounded-2xl bg-slate-900 p-5 text-white shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Selamat Datang
          </span>
          <app-status-badge status="Upcoming" />
        </div>
        <h1 class="mt-2 text-2xl font-bold tracking-tight">ADM Family Visit</h1>
        <p class="mt-1.5 text-sm text-slate-200">
          [Menunggu konfirmasi panitia] Pesan sambutan resmi dan identitas acara akan ditampilkan di sini setelah materi panitia tersedia.
        </p>
      </section>

      <app-placeholder-notice
        title="Platform Multi-Batch Stage 1 Aktif"
        description="Pondasi aplikasi siap. Daftar Active Events dan katalog All Batches akan terhubung otomatis pada tahap pengembangan modul Batch & Public Browsing."
      />

      <section aria-labelledby="active-events-heading" class="space-y-3">
        <div class="flex items-center justify-between">
          <h2 id="active-events-heading" class="text-lg font-bold text-slate-900">
            Active Events
          </h2>
          <app-status-badge status="Active" />
        </div>
        <app-empty-state
          title="Belum ada sesi yang ditandai Active"
          message="Admin dapat mengaktifkan satu atau beberapa Batch/Sub-batch sekaligus setelah data event dipublikasikan."
          actionLabel="Lihat All Batches"
          actionRoute="/batches"
        />
      </section>
    </div>
  `,
})
export class PublicHomeShellComponent {}
