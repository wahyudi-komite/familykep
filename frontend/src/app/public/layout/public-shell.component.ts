import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AppIconComponent, AppIconName } from '../../shared/components/icon/app-icon.component';

interface PublicNavItem {
  label: string;
  route: string;
  icon: AppIconName;
  exact: boolean;
}

@Component({
  selector: 'app-public-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AppIconComponent],
  template: `
    <div class="min-h-screen bg-slate-50 pb-20 md:pb-8">
      <header class="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div class="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <a routerLink="/" class="flex items-center gap-2.5 text-slate-900 no-underline">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">
              FV
            </span>
            <div>
              <span class="block text-sm font-bold leading-tight">ADM Family Visit</span>
              <span class="block text-xs text-slate-500">Hub Informasi Kunjungan Keluarga</span>
            </div>
          </a>

          <nav aria-label="Navigasi utama" class="hidden items-center gap-1 md:flex">
            @for (item of navItems; track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="bg-slate-900 text-white"
                [routerLinkActiveOptions]="{ exact: item.exact }"
                class="inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <app-icon [name]="item.icon" sizeClass="h-4 w-4" />
                <span>{{ item.label }}</span>
              </a>
            }
          </nav>

          <a
            routerLink="/admin/login"
            class="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <app-icon name="shield" sizeClass="h-4 w-4" />
            <span>Admin</span>
          </a>
        </div>
      </header>

      <main class="mx-auto max-w-5xl px-4 py-5">
        <router-outlet />
      </main>

      <nav
        aria-label="Navigasi mobile"
        class="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white md:hidden"
      >
        <div class="grid grid-cols-5">
          @for (item of navItems; track item.route) {
            <a
              [routerLink]="item.route"
              routerLinkActive="text-slate-950 font-semibold"
              [routerLinkActiveOptions]="{ exact: item.exact }"
              class="flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] text-slate-500 no-underline"
            >
              <app-icon [name]="item.icon" sizeClass="h-5 w-5" />
              <span class="truncate">{{ item.label }}</span>
            </a>
          }
        </div>
      </nav>
    </div>
  `,
})
export class PublicShellComponent {
  protected readonly navItems: PublicNavItem[] = [
    { label: 'Home', route: '/', icon: 'home', exact: true },
    { label: 'Batches', route: '/batches', icon: 'grid', exact: false },
    { label: 'Informasi', route: '/information', icon: 'info', exact: false },
    { label: 'Aktivitas', route: '/activities', icon: 'sparkles', exact: false },
    { label: 'Jadwal Saya', route: '/my-schedule', icon: 'user', exact: false },
  ];
}
