const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Lightweight focus trap, body scroll lock, and focus restoration helper
 * for modal drawers and bottom sheets.
 */
export class ModalFocusGuard {
  private previousActiveElement: HTMLElement | null = null;
  private previousBodyOverflow = '';
  private active = false;

  activate(container: HTMLElement | null): void {
    if (this.active || typeof document === 'undefined') return;
    this.active = true;
    this.previousActiveElement = document.activeElement as HTMLElement | null;
    this.previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (container) {
      queueMicrotask(() => {
        const focusables = this.getFocusables(container);
        (focusables[0] ?? container).focus();
      });
    }
  }

  deactivate(): void {
    if (!this.active || typeof document === 'undefined') return;
    this.active = false;
    document.body.style.overflow = this.previousBodyOverflow;
    this.previousActiveElement?.focus();
    this.previousActiveElement = null;
  }

  handleTabKey(event: KeyboardEvent, container: HTMLElement | null): void {
    if (event.key !== 'Tab' || !container) return;
    const focusables = this.getFocusables(container);
    if (focusables.length === 0) {
      event.preventDefault();
      container.focus();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const current = document.activeElement as HTMLElement | null;

    if (event.shiftKey && (current === first || !container.contains(current))) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (current === last || !container.contains(current))
    ) {
      event.preventDefault();
      first.focus();
    }
  }

  private getFocusables(container: HTMLElement): HTMLElement[] {
    return Array.from(
      container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    ).filter((el) => el.offsetParent !== null);
  }
}
