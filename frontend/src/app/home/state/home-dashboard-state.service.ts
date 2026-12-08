import { computed, inject, Injectable, signal } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { AppIconName } from '../../shared/ui/icon/app-icon.component';

export type NavSectionId = 'beranda' | 'akses' | 'keamanan' | 'akun';

export interface NavItem {
  id: NavSectionId;
  label: string;
  shortLabel: string;
  icon: AppIconName;
}

export interface AccessEntry {
  id: string;
  code: string;
  module: string;
  action: string;
  role: string;
  scope: string;
  status: 'AKTIF' | 'TERPROTEKSI';
  description: string;
  endpointHint: string;
}

export interface ChipItem {
  id: string;
  label: string;
  count?: number;
}

@Injectable()
export class HomeDashboardStateService {
  private readonly authService = inject(AuthService);

  readonly navItems: NavItem[] = [
    { id: 'beranda', label: 'Ringkasan', shortLabel: 'Beranda', icon: 'home' },
    { id: 'akses', label: 'Matriks Akses', shortLabel: 'Akses', icon: 'key' },
    { id: 'keamanan', label: 'Keamanan', shortLabel: 'Aman', icon: 'shield' },
    { id: 'akun', label: 'Profil & Sesi', shortLabel: 'Akun', icon: 'user' },
  ];

  readonly activeSection = signal<NavSectionId>('beranda');
  readonly selectedCategory = signal<string>('all');
  readonly searchQuery = signal<string>('');
  readonly selectedEntry = signal<AccessEntry | null>(null);
  readonly quickSheetOpen = signal<boolean>(false);
  readonly profileSheetOpen = signal<boolean>(false);

  readonly user = this.authService.user;

  readonly userInitials = computed(() => {
    const name = this.user()?.name.trim() ?? '';
    if (!name) return 'U';
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  });

  readonly accessEntries = computed<AccessEntry[]>(() => {
    const u = this.user();
    if (!u) return [];

    return u.permissions.map((perm) => {
      const [mod = 'system', act = 'read'] = perm.split('.');
      const actionLabel =
        act === 'write'
          ? 'Baca & Ubah'
          : act === 'read'
            ? 'Baca Data'
            : act.toUpperCase();

      return {
        id: perm,
        code: perm,
        module: mod.charAt(0).toUpperCase() + mod.slice(1),
        action: actionLabel,
        role: u.role.name,
        scope: mod,
        status: 'AKTIF',
        description: `Memberikan hak ${actionLabel.toLowerCase()} pada resource ${mod} melalui guard RBAC.`,
        endpointHint: `/api/v1/${mod}`,
      };
    });
  });

  readonly categoryChips = computed<ChipItem[]>(() => {
    const entries = this.accessEntries();
    const counts = new Map<string, number>();

    for (const entry of entries) {
      counts.set(entry.scope, (counts.get(entry.scope) ?? 0) + 1);
    }

    const chips: ChipItem[] = [
      { id: 'all', label: 'Semua', count: entries.length },
    ];
    for (const [scope, count] of counts.entries()) {
      chips.push({
        id: scope,
        label: scope.charAt(0).toUpperCase() + scope.slice(1),
        count,
      });
    }
    return chips;
  });

  readonly filteredEntries = computed<AccessEntry[]>(() => {
    const category = this.selectedCategory();
    const query = this.searchQuery().trim().toLowerCase();

    return this.accessEntries().filter((entry) => {
      const matchCat = category === 'all' || entry.scope === category;
      const matchQuery =
        !query ||
        entry.code.toLowerCase().includes(query) ||
        entry.module.toLowerCase().includes(query) ||
        entry.action.toLowerCase().includes(query);
      return matchCat && matchQuery;
    });
  });

  readonly securityControls = [
    {
      id: 'SEC-01',
      title: 'Cookie httpOnly & SameSite lax',
      detail: 'Access & refresh token tidak pernah disentuh JavaScript.',
      tag: 'COOKIE',
    },
    {
      id: 'SEC-02',
      title: 'Rotasi Refresh Token',
      detail: 'Setiap /auth/refresh menerbitkan token baru & mencabut versi lama.',
      tag: 'JWT',
    },
    {
      id: 'SEC-03',
      title: 'Rate Limit Login',
      detail: 'Maksimal 10 percobaan masuk per menit per alamat IP.',
      tag: 'THROTTLE',
    },
    {
      id: 'SEC-04',
      title: 'Global JWT & Permission Guard',
      detail: 'Validasi DTO ketat dengan whitelist dan transform aktif.',
      tag: 'RBAC',
    },
  ];

  setSection(section: NavSectionId): void {
    this.activeSection.set(section);
  }

  openDetail(entry: AccessEntry): void {
    this.selectedEntry.set(entry);
  }

  closeDetail(): void {
    this.selectedEntry.set(null);
  }
}
