import { Component, input, output } from '@angular/core';

export interface ChipOption {
  id: string;
  label: string;
  count?: number;
}

@Component({
  selector: 'app-horizontal-chips',
  templateUrl: './horizontal-chips.component.html',
  styleUrl: './horizontal-chips.component.scss',
})
export class HorizontalChipsComponent {
  readonly options = input<ChipOption[]>([]);
  readonly selectedId = input<string>('');
  readonly selectedChange = output<string>();
}
