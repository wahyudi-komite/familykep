import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';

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
          <a
            routerLink="/admin"
            routerLinkActive="bg-slate-800 text-white"
            [routerLinkActiveOptions]="{ exact: true }"
            class="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 no-underline hover:bg-slate-800"
          >
            <app-icon name="chart" sizeClass="h-4 w-4" />
            <span>Dashboard</span>
          </a>
          <a
            routerLink="/"
            class="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 no-underline hover:bg-slate-800"
          >
            <app-icon name="external-link" sizeClass="h-4 w-4" />
            <span>Lihat Publik</span>
          </a>
        </nav>
      </aside>

      <div class="flex-1">
        <header class="hidden items-center justify-between border-b border-slate-200 bg-white px-6 py-3 md:flex">
          <div class="text-sm text-slate-600">
            Login sebagai <strong class="text-slate-900">{{ authService.user()?.fullName }}</strong>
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

  logout(): void {
    this.authService.logout('/admin/login');
  }
}
