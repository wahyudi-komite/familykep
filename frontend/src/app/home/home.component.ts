import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-home',
  imports: [DatePipe, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    // Revalidate the cached profile against the server. The access token lives
    // in an httpOnly cookie, so localStorage alone is never trusted for data.
    this.authService.fetchMe().subscribe({
      next: (user) => {
        if (user.cpasswd === 0) {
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
