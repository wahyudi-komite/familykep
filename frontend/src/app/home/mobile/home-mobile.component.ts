import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthUser } from '../../core/models/auth.models';
import { BottomSheetComponent } from '../../shared/mobile/bottom-sheet/bottom-sheet.component';
import { HorizontalChipsComponent } from '../../shared/mobile/horizontal-chips/horizontal-chips.component';
import {
  MobileCardItem,
  MobileCardListComponent,
} from '../../shared/mobile/mobile-card-list/mobile-card-list.component';
import { MobileFabComponent } from '../../shared/mobile/mobile-fab/mobile-fab.component';
import { AppIconComponent } from '../../shared/ui/icon/app-icon.component';
import {
  HomeDashboardStateService,
  NavSectionId,
} from '../state/home-dashboard-state.service';

@Component({
  selector: 'app-home-mobile',
  imports: [
    DatePipe,
    RouterLink,
    AppIconComponent,
    BottomSheetComponent,
    HorizontalChipsComponent,
    MobileCardListComponent,
    MobileFabComponent,
  ],
  templateUrl: './home-mobile.component.html',
  styleUrl: './home-mobile.component.scss',
})
export class HomeMobileComponent {
  readonly state = inject(HomeDashboardStateService);
  readonly user = input.required<AuthUser>();
  readonly logoutRequested = output<void>();
  readonly refreshRequested = output<void>();

  readonly headerCompact = signal<boolean>(false);
  private lastScrollTop = 0;

  readonly pageTitle = computed(() => {
    switch (this.state.activeSection()) {
      case 'beranda':
        return 'Family Visit · ADM';
      case 'akses':
        return 'Matriks Akses';
      case 'keamanan':
        return 'Keamanan';
      case 'akun':
        return 'Akun Saya';
    }
  });

  readonly accessCards = computed<MobileCardItem[]>(() =>
    this.state.filteredEntries().map((entry) => ({
      id: entry.id,
      title: entry.code,
      subtitle: entry.description,
      badge: entry.role,
      meta: `${entry.module} · ${entry.endpointHint}`,
    })),
  );

  readonly securityCards = computed<MobileCardItem[]>(() =>
    this.state.securityControls.map((ctrl) => ({
      id: ctrl.id,
      title: ctrl.title,
      subtitle: ctrl.detail,
      badge: ctrl.tag,
      meta: ctrl.id,
    })),
  );

  onContentScroll(event: Event): void {
    const el = event.target as HTMLElement | null;
    if (!el) return;
    const current = el.scrollTop;
    if (current > 24 && current > this.lastScrollTop) {
      this.headerCompact.set(true);
    } else if (current < this.lastScrollTop || current <= 12) {
      this.headerCompact.set(false);
    }
    this.lastScrollTop = current;
  }

  selectTab(id: NavSectionId): void {
    this.state.setSection(id);
    this.headerCompact.set(false);
  }

  onAccessCardAction(item: MobileCardItem): void {
    const found = this.state.accessEntries().find((e) => e.id === item.id);
    if (found) {
      this.state.openDetail(found);
    }
  }

  triggerRefresh(): void {
    this.state.quickSheetOpen.set(false);
    this.state.profileSheetOpen.set(false);
    this.refreshRequested.emit();
  }

  triggerLogout(): void {
    this.state.quickSheetOpen.set(false);
    this.state.profileSheetOpen.set(false);
    this.logoutRequested.emit();
  }
}
