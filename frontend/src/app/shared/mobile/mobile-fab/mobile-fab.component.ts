import { Component, input, output } from '@angular/core';
import { AppIconComponent } from '../../ui/icon/app-icon.component';

@Component({
  selector: 'app-mobile-fab',
  imports: [AppIconComponent],
  templateUrl: './mobile-fab.component.html',
  styleUrl: './mobile-fab.component.scss',
})
export class MobileFabComponent {
  readonly label = input<string>('Aksi cepat');
  readonly pressed = output<void>();
}
