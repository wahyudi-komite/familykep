import {
  Component,
  effect,
  ElementRef,
  HostListener,
  input,
  OnDestroy,
  output,
  viewChild,
} from '@angular/core';
import { ModalFocusGuard } from '../../ui/a11y/modal-focus.helper';
import { AppIconComponent } from '../../ui/icon/app-icon.component';

let nextSheetId = 0;

@Component({
  selector: 'app-bottom-sheet',
  imports: [AppIconComponent],
  templateUrl: './bottom-sheet.component.html',
  styleUrl: './bottom-sheet.component.scss',
})
export class BottomSheetComponent implements OnDestroy {
  readonly open = input<boolean>(false);
  readonly title = input<string>('');
  readonly eyebrow = input<string>('');
  readonly closed = output<void>();

  readonly titleId = `sheet-title-${++nextSheetId}`;
  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('sheetPanel');
  private readonly focusGuard = new ModalFocusGuard();

  constructor() {
    effect(() => {
      if (this.open()) {
        this.focusGuard.activate(this.panelRef()?.nativeElement ?? null);
      } else {
        this.focusGuard.deactivate();
      }
    });
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.open()) return;
    if (event.key === 'Escape') {
      this.closed.emit();
      return;
    }
    this.focusGuard.handleTabKey(
      event,
      this.panelRef()?.nativeElement ?? null,
    );
  }

  onBackdropClick(): void {
    this.closed.emit();
  }

  ngOnDestroy(): void {
    this.focusGuard.deactivate();
  }
}
