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
import { ModalFocusGuard } from '../ui/a11y/modal-focus.helper';
import { AppIconComponent } from '../ui/icon/app-icon.component';

let nextDrawerId = 0;

@Component({
  selector: 'app-slide-over-drawer',
  imports: [AppIconComponent],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex justify-end bg-black/25 backdrop-blur-[2px] animate-fade-backdrop"
        role="presentation"
        (click)="closed.emit()"
      >
        <aside
          #drawerPanel
          tabindex="-1"
          class="relative flex h-full w-full max-w-[440px] flex-col border-l border-black/10 bg-white text-[#14171A] outline-none animate-spring-drawer"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="title() ? titleId : null"
          [attr.aria-label]="title() ? null : 'Panel Detail'"
          (click)="$event.stopPropagation()"
        >
          <header
            class="flex h-16 shrink-0 items-center justify-between border-b border-black/10 px-6"
          >
            <div class="min-w-0">
              @if (eyebrow()) {
                <p
                  class="font-mono-tabular text-[11px] font-semibold uppercase tracking-widest text-[#B3121D]"
                >
                  {{ eyebrow() }}
                </p>
              }
              <h2 [id]="titleId" class="truncate text-base font-bold tracking-tight">
                {{ title() }}
              </h2>
            </div>

            <button
              type="button"
              class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-[#F7F8F5] text-[#14171A] transition-colors hover:border-black/25 hover:bg-black/5 active:scale-[0.97]"
              aria-label="Tutup panel"
              (click)="closed.emit()"
            >
              <app-icon name="x" [size]="18" />
            </button>
          </header>

          <div class="flex-1 overflow-y-auto p-6">
            <ng-content />
          </div>
        </aside>
      </div>
    }
  `,
})
export class SlideOverDrawerComponent implements OnDestroy {
  readonly open = input<boolean>(false);
  readonly title = input<string>('');
  readonly eyebrow = input<string>('');
  readonly closed = output<void>();

  readonly titleId = `drawer-title-${++nextDrawerId}`;
  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('drawerPanel');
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

  ngOnDestroy(): void {
    this.focusGuard.deactivate();
  }
}
