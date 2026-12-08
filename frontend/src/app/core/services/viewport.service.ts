import { Injectable, OnDestroy, signal } from '@angular/core';

const MOBILE_MEDIA_QUERY = '(max-width: 767.98px)';

@Injectable({ providedIn: 'root' })
export class ViewportService implements OnDestroy {
  private readonly mediaQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(MOBILE_MEDIA_QUERY)
      : null;

  readonly isMobile = signal<boolean>(this.mediaQuery?.matches ?? false);

  private readonly onChange = (event: MediaQueryListEvent): void => {
    this.isMobile.set(event.matches);
  };

  constructor() {
    this.mediaQuery?.addEventListener('change', this.onChange);
  }

  ngOnDestroy(): void {
    this.mediaQuery?.removeEventListener('change', this.onChange);
  }
}
