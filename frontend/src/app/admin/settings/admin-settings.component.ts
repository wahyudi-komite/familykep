import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AuditLogEntry } from '../../core/models/admin.models';
import { AdminApiService } from '../../core/services/admin-api.service';
import { formatApiErrorMessage } from '../../core/services/public-api.service';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-xl font-bold text-slate-900">Pengaturan Platform & Audit Logs</h1>
        <p class="text-sm text-slate-600">
          Khusus Super Admin: konfigurasi pesan empty state Home, zona waktu default, serta pantau jejak audit perubahan Admin.
        </p>
      </div>

      @if (feedbackMessage()) {
        <div class="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900">
          {{ feedbackMessage() }}
        </div>
      }
      @if (errorMessage()) {
        <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-900">
          {{ errorMessage() }}
        </div>
      }

      <!-- Settings Forms -->
      <section class="grid gap-4 lg:grid-cols-2">
        <form (ngSubmit)="saveEmptyState()" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h2 class="text-base font-bold text-slate-900">Pesan Empty State Home</h2>
          <div>
            <label class="block text-xs font-semibold text-slate-700">Judul Empty State</label>
            <input name="emptyTitle" type="text" [(ngModel)]="emptyStateForm.title" required class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700">Pesan</label>
            <textarea name="emptyMsg" rows="2" [(ngModel)]="emptyStateForm.message" required class="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"></textarea>
          </div>
          <button type="submit" [disabled]="saving()" class="min-h-[38px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white">
            Simpan Empty State
          </button>
        </form>

        <form (ngSubmit)="saveTimezone()" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h2 class="text-base font-bold text-slate-900">Zona Waktu Default</h2>
          <div>
            <label class="block text-xs font-semibold text-slate-700">IANA Timezone</label>
            <input name="defaultTz" type="text" [(ngModel)]="timezoneForm.timezone" placeholder="Asia/Jakarta" required class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
          </div>
          <button type="submit" [disabled]="saving()" class="min-h-[38px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white">
            Simpan Zona Waktu
          </button>
        </form>
      </section>

      <!-- Audit Logs -->
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-base font-bold text-slate-900">Audit Logs</h2>
          <div class="flex gap-2">
            <input
              type="text"
              [ngModel]="filterEntityType()"
              (ngModelChange)="filterEntityType.set($event)"
              placeholder="Filter entity (batch/participant)..."
              class="min-h-[36px] rounded-lg border border-slate-300 px-2.5 text-xs"
            />
            <button
              type="button"
              (click)="loadLogs(1)"
              class="min-h-[36px] rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white"
            >
              Filter
            </button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead class="bg-slate-50 text-slate-600">
              <tr>
                <th class="px-3 py-2 font-semibold">Waktu</th>
                <th class="px-3 py-2 font-semibold">Aksi</th>
                <th class="px-3 py-2 font-semibold">Entitas</th>
                <th class="px-3 py-2 font-semibold">Actor</th>
                <th class="px-3 py-2 font-semibold">Ringkasan</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (log of logs(); track log.id) {
                <tr>
                  <td class="px-3 py-2 whitespace-nowrap text-slate-500">{{ log.createdAt }}</td>
                  <td class="px-3 py-2 font-mono font-semibold text-slate-900">{{ log.action }}</td>
                  <td class="px-3 py-2 text-slate-700">{{ log.entityType }} ({{ log.entityId.slice(0, 8) }})</td>
                  <td class="px-3 py-2 text-slate-600">{{ log.actorRole || '-' }}</td>
                  <td class="px-3 py-2 font-mono text-[11px] text-slate-500">
                    {{ formatSummary(log.changeSummary) }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="flex items-center justify-between text-xs text-slate-600">
          <span>Halaman {{ page() }} dari {{ totalPages() }}</span>
          <div class="flex gap-2">
            <button
              type="button"
              [disabled]="page() <= 1"
              (click)="loadLogs(page() - 1)"
              class="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              [disabled]="page() >= totalPages()"
              (click)="loadLogs(page() + 1)"
              class="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class AdminSettingsComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);

  protected readonly saving = signal<boolean>(false);
  protected readonly feedbackMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected emptyStateForm = {
    title: 'Belum ada event aktif saat ini',
    message: 'Silakan lihat All Batches untuk menjelajahi event mendatang atau arsip sebelumnya.',
  };
  protected timezoneForm = {
    timezone: 'Asia/Jakarta',
  };

  protected readonly logs = signal<AuditLogEntry[]>([]);
  protected readonly page = signal<number>(1);
  protected readonly totalPages = signal<number>(1);
  protected readonly filterEntityType = signal<string>('');

  ngOnInit(): void {
    forkJoin({
      settings: this.adminApi.listSettings(),
      logs: this.adminApi.listAuditLogs({ page: 1, limit: 20 }),
    }).subscribe({
      next: ({ settings, logs }) => {
        for (const s of settings) {
          if (s.settingKey === 'home_empty_state') {
            this.emptyStateForm = {
              title: String(s.valueJson['title'] ?? this.emptyStateForm.title),
              message: String(s.valueJson['message'] ?? this.emptyStateForm.message),
            };
          } else if (s.settingKey === 'default_timezone') {
            this.timezoneForm = {
              timezone: String(s.valueJson['timezone'] ?? 'Asia/Jakarta'),
            };
          }
        }
        this.logs.set(logs.items);
        this.page.set(logs.meta.page);
        this.totalPages.set(logs.meta.totalPages);
      },
      error: (err) =>
        this.errorMessage.set(formatApiErrorMessage(err, 'Gagal memuat pengaturan & audit logs.')),
    });
  }

  saveEmptyState(): void {
    this.saving.set(true);
    this.adminApi
      .upsertSetting('home_empty_state', {
        title: this.emptyStateForm.title.trim(),
        message: this.emptyStateForm.message.trim(),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.feedbackMessage.set('Pengaturan home_empty_state diperbarui.');
          this.loadLogs(1);
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMessage.set(formatApiErrorMessage(err, 'Gagal menyimpan setting.'));
        },
      });
  }

  saveTimezone(): void {
    this.saving.set(true);
    this.adminApi
      .upsertSetting('default_timezone', {
        timezone: this.timezoneForm.timezone.trim(),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.feedbackMessage.set('Zona waktu default diperbarui.');
          this.loadLogs(1);
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMessage.set(formatApiErrorMessage(err, 'Gagal menyimpan timezone.'));
        },
      });
  }

  loadLogs(targetPage: number): void {
    this.adminApi
      .listAuditLogs({
        page: targetPage,
        limit: 20,
        entityType: this.filterEntityType().trim() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.logs.set(res.items);
          this.page.set(res.meta.page);
          this.totalPages.set(res.meta.totalPages);
        },
        error: (err) =>
          this.errorMessage.set(formatApiErrorMessage(err, 'Gagal memuat audit logs.')),
      });
  }

  formatSummary(summary: Record<string, unknown> | null): string {
    if (!summary) return '-';
    return JSON.stringify(summary);
  }
}
