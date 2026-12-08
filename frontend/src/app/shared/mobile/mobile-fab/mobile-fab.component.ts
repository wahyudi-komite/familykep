import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-mobile-fab',
  templateUrl: './mobile-fab.component.html',
  styleUrl: './mobile-fab.component.scss',
})
export class MobileFabComponent {
  readonly label = input<string>('Aksi cepat');
  readonly pressed = output<void>();
}
