import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { ViewportService } from '../core/services/viewport.service';
import { HomeDesktopComponent } from './desktop/home-desktop.component';
import { HomeMobileComponent } from './mobile/home-mobile.component';
import { HomeDashboardStateService } from './state/home-dashboard-state.service';

@Component({
  selector: 'app-home',
  imports: [HomeDesktopComponent, HomeMobileComponent],
  providers: [HomeDashboardStateService],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly viewport = inject(ViewportService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    this.syncSession();
  }

  syncSession(): void {
    // Revalidate the cached profile against the server. The access token lives
    // in an httpOnly cookie, so localStorage alone is never trusted for data.
    this.authService.fetchMe().subscribe({
      next: (user) => {
        if (user.cpasswd === 0 && !this.authService.passwordPromptSkipped()) {
          void this.router.navigateByUrl('/change-password');
        }
      },
      error: () => {
        this.authService.clearSession();
        void this.router.navigateByUrl('/login');
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
