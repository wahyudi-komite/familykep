import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-admin-dashboard-shell',
  standalone: true,
  imports: [StatusBadgeComponent],
  template: `
    <div class="space-y-6">
      <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 class="text-xl font-bold text-slate-900">Dashboard Admin</h1>
            <p class="mt-1 text-sm text-slate-600">
              Pondasi autentikasi & RBAC aktif. Modul Batch, Sub-batch, Active Control, Peserta, dan Konten akan dibuka pada Stage 2–6.
            </p>
          </div>
          <app-status-badge status="Published" />
        </div>

        <div class="mt-4 flex flex-wrap gap-2">
          @for (role of authService.user()?.roles ?? []; track role) {
            <span class="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
              {{ role }}
            </span>
          }
        </div>
      </div>
    </div>
  `,
})
export class AdminDashboardShellComponent {
  protected readonly authService = inject(AuthService);
}
