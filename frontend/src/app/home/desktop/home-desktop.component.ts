import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthUser } from '../../core/models/auth.models';

@Component({
  selector: 'app-home-desktop',
  imports: [DatePipe, RouterLink],
  templateUrl: './home-desktop.component.html',
  styleUrl: './home-desktop.component.scss',
})
export class HomeDesktopComponent {
  readonly user = input.required<AuthUser>();
  readonly logoutRequested = output<void>();
}
