import { DatePipe } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthUser } from '../../core/models/auth.models';
import { BottomSheetComponent } from '../../shared/mobile/bottom-sheet/bottom-sheet.component';
import {
  ChipOption,
  HorizontalChipsComponent,
} from '../../shared/mobile/horizontal-chips/horizontal-chips.component';
import {
  MobileCardItem,
  MobileCardListComponent,
} from '../../shared/mobile/mobile-card-list/mobile-card-list.component';
import { MobileFabComponent } from '../../shared/mobile/mobile-fab/mobile-fab.component';

export type MobileTabId = 'beranda' | 'akses' | 'keamanan' | 'akun';

@Component({
  selector: 'app-home-mobile',
  imports: [
    DatePipe,
    RouterLink,
    BottomSheetComponent,
    HorizontalChipsComponent,
    MobileCardListComponent,
    MobileFabComponent,
  ],
  templateUrl: './home-mobile.component.html',
  styleUrl: './home-mobile.component.scss',
})
export class HomeMobileComponent {
  readonly user = input.required<AuthUser>();
  readonly logoutRequested = output<void>();
  readonly refreshRequested = output<void>();

  readonly activeTab = signal<MobileTabId>('beranda');
  readonly selectedPermissionCategory = signal<string>('all');
  readonly quickSheetOpen = signal<boolean>(false);
  readonly profileSheetOpen = signal<boolean>(false);
  readonly selectedCardItem = signal<MobileCardItem | null>(null);

  readonly pageTitle = computed(() => {
    switch (this.activeTab()) {
      case 'beranda':
        return 'ADM Family Visit';
      case 'akses':
        return 'Hak Akses';
      case 'keamanan':
        return 'Keamanan';
      case 'akun':
        return 'Akun Saya';
    }
  });

  readonly userInitials = computed(() => {
    const name = this.user().name.trim();
    if (!name) return 'U';
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  });

  readonly permissionChips = computed<ChipOption[]>(() => {
    const permissions = this.user().permissions;
    const groups = new Map<string, number>();

    for (const perm of permissions) {
      const prefix = perm.split('.')[0] || 'lainnya';
      groups.set(prefix, (groups.get(prefix) ?? 0) + 1);
    }

    const chips: ChipOption[] = [
      { id: 'all', label: 'Semua', count: permissions.length },
    ];
    for (const [group, count] of groups.entries()) {
      chips.push({
        id: group,
        label: group.charAt(0).toUpperCase() + group.slice(1),
        count,
      });
    }
    return chips;
  });

  readonly permissionCards = computed<MobileCardItem[]>(() => {
    const category = this.selectedPermissionCategory();
    const roleName = this.user().role.name;

    return this.user()
      .permissions.filter(
        (perm) => category === 'all' || perm.startsWith(`${category}.`),
      )
      .map((perm) => {
        const [scope, action] = perm.split('.');
        return {
          id: perm,
          title: perm,
          subtitle: `Izin ${action ?? 'akses'} untuk modul ${scope ?? 'umum'}`,
          badge: roleName,
          meta: 'Aktif pada sesi ini',
        };
      });
  });

  readonly securityItems: MobileCardItem[] = [
    {
      id: 'httponly',
      title: 'Cookie httpOnly & SameSite lax',
      subtitle: 'Access & refresh token tidak disimpan di localStorage.',
      badge: 'Aktif',
    },
    {
      id: 'rotation',
      title: 'Rotasi Refresh Token',
      subtitle: 'Token diperbarui otomatis pada setiap /auth/refresh.',
      badge: 'Aktif',
    },
    {
      id: 'ratelimit',
      title: 'Rate Limit Login',
      subtitle: 'Maksimal 10 permintaan/menit per alamat IP.',
      badge: 'Aktif',
    },
    {
      id: 'guards',
      title: 'Global JWT & Permission Guard',
      subtitle: 'Validasi DTO dengan whitelist dan transform aktif.',
      badge: 'Aktif',
    },
  ];

  selectTab(tab: MobileTabId): void {
    this.activeTab.set(tab);
  }

  openCardActions(item: MobileCardItem): void {
    this.selectedCardItem.set(item);
  }

  closeCardActions(): void {
    this.selectedCardItem.set(null);
  }

  triggerRefresh(): void {
    this.quickSheetOpen.set(false);
    this.profileSheetOpen.set(false);
    this.refreshRequested.emit();
  }

  triggerLogout(): void {
    this.quickSheetOpen.set(false);
    this.profileSheetOpen.set(false);
    this.logoutRequested.emit();
  }
}
