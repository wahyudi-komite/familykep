import { Component, input, output } from '@angular/core';
import { AppIconComponent } from '../../ui/icon/app-icon.component';

export interface MobileCardItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  meta?: string;
}

@Component({
  selector: 'app-mobile-card-list',
  imports: [AppIconComponent],
  templateUrl: './mobile-card-list.component.html',
  styleUrl: './mobile-card-list.component.scss',
})
export class MobileCardListComponent {
  readonly items = input<MobileCardItem[]>([]);
  readonly emptyMessage = input<string>('Belum ada data.');
  readonly actionClicked = output<MobileCardItem>();
}
