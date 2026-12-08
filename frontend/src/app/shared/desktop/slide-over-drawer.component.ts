import { Component, HostListener, input, output } from '@angular/core';
import { AppIconComponent } from '../ui/icon/app-icon.component';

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
          class="relative flex h-full w-full max-w-[440px] flex-col border-l border-black/10 bg-white text-[#111111] animate-spring-drawer"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="title() || 'Panel Detail'"
          (click)="$event.stopPropagation()"
        >
          <header
            class="flex h-16 shrink-0 items-center justify-between border-b border-black/10 px-6"
          >
            <div class="min-w-0">
              @if (eyebrow()) {
                <p
                  class="font-mono-tabular text-[11px] font-semibold uppercase tracking-widest text-[#FF4F28]"
                >
                  {{ eyebrow() }}
                </p>
              }
              <h2 class="truncate text-base font-bold tracking-tight">
                {{ title() }}
              </h2>
            </div>

            <button
              type="button"
              class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-[#F6F5F2] text-[#111111] transition-colors hover:border-black/25 hover:bg-black/5 active:scale-[0.97]"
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
export class SlideOverDrawerComponent {
  readonly open = input<boolean>(false);
  readonly title = input<string>('');
  readonly eyebrow = input<string>('');
  readonly closed = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }
}
