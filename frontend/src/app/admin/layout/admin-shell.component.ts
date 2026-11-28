import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { AppIconComponent, AppIconName } from '../../shared/components/icon/app-icon.component';

interface AdminNavLink {
  label: string;
  route: string;
  icon: AppIconName;
  exact: boolean;
  superAdminOnly?: boolean;
}

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AppIconComponent],
  template: `
    <div class="min-h-screen bg-slate-100 md:flex">
      <aside class="border-b border-slate-200 bg-slate-900 text-slate-100 md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <div class="flex items-center justify-between px-4 py-4 md:block">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Admin CMS
            </p>
            <p class="text-base font-bold text-white">ADM Family Visit</p>
          </div>
          <button
            type="button"
            (click)="logout()"
            class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 md:hidden"
          >
            <app-icon name="sign-out" sizeClass="h-4 w-4" />
            <span>Keluar</span>
          </button>
        </div>

        <nav aria-label="Menu Admin" class="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-6">
          @for (item of navLinks; track item.route) {
            @if (!item.superAdminOnly || authService.isSuperAdmin()) {
              <a
                [routerLink]="item.route"
                routerLinkActive="bg-slate-800 text-white font-semibold"
                [routerLinkActiveOptions]="{ exact: item.exact }"
                class="inline-flex min-h-[42px] shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-300 no-underline transition hover:bg-slate-800/80"
              >
                <app-icon [name]="item.icon" sizeClass="h-4 w-4 shrink-0" />
                <span>{{ item.label }}</span>
              </a>
            }
          }

          <div class="hidden border-t border-slate-800 pt-2 md:block"></div>
          <a
            routerLink="/"
            class="inline-flex min-h-[42px] shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-300 no-underline transition hover:bg-slate-800/80"
          >
            <app-icon name="external-link" sizeClass="h-4 w-4 shrink-0" />
            <span>Lihat Publik</span>
          </a>
        </nav>
      </aside>

      <div class="min-w-0 flex-1">
        <header class="hidden items-center justify-between border-b border-slate-200 bg-white px-6 py-3 md:flex">
          <div class="flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span>Login sebagai <strong class="text-slate-900">{{ authService.user()?.fullName }}</strong></span>
            @for (role of authService.user()?.roles ?? []; track role) {
              <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                {{ role }}
              </span>
            }
          </div>
          <button
            type="button"
            (click)="logout()"
            class="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <app-icon name="sign-out" sizeClass="h-4 w-4" />
            <span>Keluar</span>
          </button>
        </header>

        <main class="p-4 md:p-6">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AdminShellComponent {
  protected readonly authService = inject(AuthService);

  protected readonly navLinks: AdminNavLink[] = [
    { label: 'Dashboard', route: '/admin', icon: 'chart', exact: true },
    { label: 'Batches & Sub-batches', route: '/admin/batches', icon: 'layers', exact: false },
    { label: 'Active Control', route: '/admin/active-control', icon: 'sliders', exact: false },
    { label: 'Peserta & Penugasan', route: '/admin/participants', icon: 'users', exact: false },
    { label: 'Konten Acara', route: '/admin/content', icon: 'file-text', exact: false },
    { label: 'Media Library', route: '/admin/media', icon: 'image', exact: false },
    {
      label: 'Pengaturan & Audit',
      route: '/admin/settings',
      icon: 'settings',
      exact: false,
      superAdminOnly: true,
    },
  ];

  logout(): void {
    this.authService.logout('/admin/login');
  }
}
