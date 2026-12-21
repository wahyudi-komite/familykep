import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
  BatchDocumentType,
  BatchItem,
  BatchStatus,
  CreateBatchRequest,
} from '../../core/models/batch.models';
import {
  CreateRoleRequest,
  RoleSummary,
  UpdateRoleRequest,
} from '../../core/models/role.models';
import {
  CreateRundownRequest,
  CreateUserRequest,
  PlatformUserSummary,
  RundownItem,
  UpdateRundownRequest,
  UpdateUserRequest,
} from '../../core/models/rundown.models';
import {
  AttendanceCheckpoint,
  FamilyAttendanceSnapshot,
} from '../../core/models/attendance.models';
import { AuthService } from '../../core/services/auth.service';
import { AttendanceService } from '../../core/services/attendance.service';
import { BatchDocumentsService } from '../../core/services/batch-documents.service';
import { FamilyInfoService } from '../../core/services/family-info.service';
import { BatchParticipantsService } from '../../core/services/batch-participants.service';
import { BatchesService } from '../../core/services/batches.service';
import { MeRundownService } from '../../core/services/me-rundown.service';
import { RolesService } from '../../core/services/roles.service';
import { RundownService } from '../../core/services/rundown.service';
import { UsersService } from '../../core/services/users.service';
import { AppIconName } from '../../shared/ui/icon/app-icon.component';

export type NavSectionId =
  | 'beranda'
  | 'batch'
  | 'rundown'
  | 'dispensasi'
  | 'my-informasi'
  | 'my-rundown'
  | 'my-dispensasi'
  | 'qr'
  | 'scan'
  | 'reporting'
  | 'sos'
  | 'informasi'
  | 'users'
  | 'children'
  | 'roles'
  | 'akses'
  | 'keamanan'
  | 'akun';

export type BatchDetailTab = 'detail' | 'rundown' | 'peserta';

export type UserSortKey =
  | 'username'
  | 'name'
  | 'wa'
  | 'familyStatus'
  | 'role'
  | 'batchCode'
  | 'isActive';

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
  private readonly attendanceService = inject(AttendanceService);
  private readonly batchesService = inject(BatchesService);
  private readonly batchDocumentsService = inject(BatchDocumentsService);
  private readonly familyInfoService = inject(FamilyInfoService);
  private readonly rundownService = inject(RundownService);
  private readonly batchParticipantsService = inject(BatchParticipantsService);
  private readonly rolesService = inject(RolesService);
  private readonly usersService = inject(UsersService);
  private readonly meRundownService = inject(MeRundownService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly user = this.authService.user;
  readonly canManageBatches = computed(() =>
    this.authService.hasPermission('users.write'),
  );
  readonly canManageRoles = computed(() =>
    this.authService.hasPermission('roles.write'),
  );
  readonly isSuperAdmin = computed(
    () => this.user()?.role.name.toLowerCase() === 'superadmin',
  );
  readonly isPanitia = computed(
    () => this.user()?.role.name.toLowerCase() === 'panitia',
  );
  readonly canViewReporting = computed(
    () =>
      this.authService.hasPermission('reporting.read') ||
      this.authService.hasPermission('users.write'),
  );

  readonly navItems = computed<NavItem[]>(() => {
    const isAdmin = this.canManageBatches();

    if (!isAdmin && this.isPanitia()) {
      const items: NavItem[] = [];
      if (this.canViewReporting()) {
        items.push({
          id: 'reporting',
          label: 'Reporting Batch',
          shortLabel: 'Report',
          icon: 'activity',
        });
      }
      items.push({
        id: 'akun',
        label: 'Profil & Sesi',
        shortLabel: 'Akun',
        icon: 'user',
      });
      return items;
    }

    const items: NavItem[] = [
      { id: 'beranda', label: 'Dashboard', shortLabel: 'Beranda', icon: 'home' },
    ];

    if (isAdmin) {
      items.push(
        {
          id: 'my-informasi',
          label: 'Family Informasi',
          shortLabel: 'Info',
          icon: 'book-open',
        },
        {
          id: 'my-rundown',
          label: 'Rundown Saya',
          shortLabel: 'Rundown',
          icon: 'calendar',
        },
        {
          id: 'my-dispensasi',
          label: 'Dispensasi',
          shortLabel: 'Dispensasi',
          icon: 'file-text',
        },
        {
          id: 'qr',
          label: 'QR Saya',
          shortLabel: 'QR',
          icon: 'qr-code',
        },
        {
          id: 'sos',
          label: 'SOS Panitia',
          shortLabel: 'SOS',
          icon: 'phone-call',
        },
        {
          id: 'batch',
          label: 'Kelola Batch',
          shortLabel: 'Batch',
          icon: 'layers',
        },
        {
          id: 'rundown',
          label: 'Kelola Rundown',
          shortLabel: 'Rundown',
          icon: 'calendar',
        },
        {
          id: 'dispensasi',
          label: 'Kelola Dispensasi',
          shortLabel: 'Dispensasi',
          icon: 'file-text',
        },
        {
          id: 'scan',
          label: 'Scan QR',
          shortLabel: 'Scan',
          icon: 'qr-code',
        },
        {
          id: 'reporting',
          label: 'Reporting Batch',
          shortLabel: 'Report',
          icon: 'activity',
        },
        {
          id: 'informasi',
          label: 'Family Informasi',
          shortLabel: 'Informasi',
          icon: 'book-open',
        },
        {
          id: 'users',
          label: 'Kelola User',
          shortLabel: 'User',
          icon: 'users',
        },
        {
          id: 'children',
          label: 'Anak Karyawan',
          shortLabel: 'Anak',
          icon: 'smile',
        },
      );

      if (this.isSuperAdmin()) {
        items.push({
          id: 'akses',
          label: 'Superadmin',
          shortLabel: 'Super',
          icon: 'shield',
        });
      }
    } else {
      items.push(
        {
          id: 'batch',
          label: 'Jadwal Kunjungan',
          shortLabel: 'Jadwal',
          icon: 'layers',
        },
        {
          id: 'informasi',
          label: 'Family Informasi',
          shortLabel: 'Informasi',
          icon: 'book-open',
        },
        {
          id: 'rundown',
          label: 'Rundown Saya',
          shortLabel: 'Rundown',
          icon: 'calendar',
        },
        {
          id: 'dispensasi',
          label: 'Dispensasi',
          shortLabel: 'Dispensasi',
          icon: 'file-text',
        },
        {
          id: 'sos',
          label: 'SOS Panitia',
          shortLabel: 'SOS',
          icon: 'phone-call',
        },
        {
          id: 'qr',
          label: 'QR Saya',
          shortLabel: 'QR',
          icon: 'qr-code',
        },
      );
    }

    items.push({
      id: 'akun',
      label: 'Profil & Sesi',
      shortLabel: 'Akun',
      icon: 'user',
    });
    return items;
  });

  readonly activeSection = signal<NavSectionId>('beranda');
  readonly adminMenuOpen = signal<boolean>(true);
  readonly adminSheetOpen = signal<boolean>(false);
  readonly isAdminSubSection = computed(() =>
    ['batch', 'rundown', 'dispensasi', 'scan', 'reporting', 'informasi', 'users', 'children'].includes(
      this.activeSection(),
    ),
  );
  readonly adminSubItems: NavItem[] = [
    {
      id: 'batch',
      label: 'Batch',
      shortLabel: 'Batch',
      icon: 'layers',
    },
    {
      id: 'rundown',
      label: 'Rundown',
      shortLabel: 'Rundown',
      icon: 'calendar',
    },
    {
      id: 'dispensasi',
      label: 'Dispensasi',
      shortLabel: 'Dispensasi',
      icon: 'file-text',
    },
    {
      id: 'scan',
      label: 'Scan QR',
      shortLabel: 'Scan',
      icon: 'qr-code',
    },
    {
      id: 'reporting',
      label: 'Reporting',
      shortLabel: 'Report',
      icon: 'activity',
    },
    {
      id: 'informasi',
      label: 'Informasi',
      shortLabel: 'Informasi',
      icon: 'book-open',
    },
    {
      id: 'users',
      label: 'User',
      shortLabel: 'User',
      icon: 'users',
    },
    {
      id: 'children',
      label: 'Anak Karyawan',
      shortLabel: 'Anak',
      icon: 'smile',
    },
  ];

  readonly superAdminMenuOpen = signal<boolean>(false);
  readonly superAdminSheetOpen = signal<boolean>(false);
  readonly pesertaMenuOpen = signal<boolean>(true);
  readonly isPesertaSubSection = computed(() =>
    ['my-informasi', 'my-rundown', 'my-dispensasi', 'qr', 'sos'].includes(
      this.activeSection(),
    ),
  );
  readonly pesertaSubItems: NavItem[] = [
    {
      id: 'my-informasi',
      label: 'Family Informasi',
      shortLabel: 'Informasi',
      icon: 'book-open',
    },
    {
      id: 'my-rundown',
      label: 'Rundown View',
      shortLabel: 'Rundown',
      icon: 'calendar',
    },
    {
      id: 'my-dispensasi',
      label: 'Dispensasi View',
      shortLabel: 'Dispensasi',
      icon: 'file-text',
    },
    {
      id: 'qr',
      label: 'QR Saya',
      shortLabel: 'QR',
      icon: 'qr-code',
    },
    {
      id: 'sos',
      label: 'SOS Panitia',
      shortLabel: 'SOS',
      icon: 'phone-call',
    },
  ];
  readonly isSuperAdminSubSection = computed(() =>
    ['roles', 'akses'].includes(this.activeSection()),
  );
  readonly superAdminSubItems: NavItem[] = [
    {
      id: 'roles',
      label: 'Roles',
      shortLabel: 'Roles',
      icon: 'shield',
    },
    {
      id: 'akses',
      label: 'Matriks Akses',
      shortLabel: 'Akses',
      icon: 'key',
    },
  ];
  readonly selectedCategory = signal<string>('all');
  readonly searchQuery = signal<string>('');
  readonly selectedEntry = signal<AccessEntry | null>(null);
  readonly quickSheetOpen = signal<boolean>(false);
  readonly profileSheetOpen = signal<boolean>(false);

  // User management state (admin)
  readonly users = this.usersService.users;
  readonly usersLoading = this.usersService.loading;
  readonly usersSaving = this.usersService.saving;
  readonly userSearchQuery = signal<string>('');
  readonly userRoleFilter = signal<
    'all' | 'participant' | 'admin' | 'superadmin' | 'panitia'
  >('all');
  readonly userStatusFilter = signal<'all' | 'active' | 'inactive'>('all');
  readonly userBatchFilter = signal<'all' | 'unassigned' | number>('all');
  readonly userSortKey = signal<UserSortKey>('username');
  readonly userSortDir = signal<'asc' | 'desc'>('asc');
  readonly userPage = signal<number>(1);
  readonly userPageSize = signal<number>(10);
  readonly userDrawerOpen = signal<boolean>(false);
  readonly editingUser = signal<PlatformUserSummary | null>(null);
  readonly userError = signal<string | null>(null);
  readonly userFeedback = signal<string | null>(null);

  // Role management state (admin)
  readonly roles = this.rolesService.roles;
  readonly rolePermissions = this.rolesService.permissions;
  readonly rolesLoading = this.rolesService.loading;
  readonly rolesSaving = this.rolesService.saving;
  readonly roleSearchQuery = signal<string>('');
  readonly roleDrawerOpen = signal<boolean>(false);
  readonly editingRole = signal<RoleSummary | null>(null);
  readonly roleError = signal<string | null>(null);
  readonly roleFeedback = signal<string | null>(null);

  readonly filteredRoles = computed<RoleSummary[]>(() => {
    const query = this.roleSearchQuery().trim().toLowerCase();
    return this.roles().filter((role) => {
      if (!query) return true;
      return (
        role.name.toLowerCase().includes(query) ||
        (role.description ?? '').toLowerCase().includes(query) ||
        role.permissions.some((p) => p.name.toLowerCase().includes(query))
      );
    });
  });

  readonly userRoleChips = computed<ChipItem[]>(() => {
    const all = this.users();
    return [
      { id: 'all', label: 'Semua', count: all.length },
      {
        id: 'participant',
        label: 'Peserta',
        count: all.filter((u) => u.role.toLowerCase() === 'participant').length,
      },
      {
        id: 'admin',
        label: 'Admin',
        count: all.filter((u) => u.role.toLowerCase() === 'admin').length,
      },
      {
        id: 'panitia',
        label: 'Panitia',
        count: all.filter((u) => u.role.toLowerCase() === 'panitia').length,
      },
      {
        id: 'superadmin',
        label: 'Superadmin',
        count: all.filter((u) => u.role.toLowerCase() === 'superadmin').length,
      },
    ];
  });

  readonly filteredUsers = computed<PlatformUserSummary[]>(() => {
    const role = this.userRoleFilter();
    const status = this.userStatusFilter();
    const batchFilter = this.userBatchFilter();
    const query = this.userSearchQuery().trim().toLowerCase();
    const sortKey = this.userSortKey();
    const sortFactor = this.userSortDir() === 'asc' ? 1 : -1;

    const filtered = this.users().filter((item) => {
      const matchRole = role === 'all' || item.role.toLowerCase() === role;
      const matchStatus =
        status === 'all' ||
        (status === 'active' ? item.isActive : !item.isActive);
      const matchBatch =
        batchFilter === 'all' ||
        (batchFilter === 'unassigned'
          ? item.batchId === null
          : item.batchId === batchFilter);
      const matchQuery =
        !query ||
        item.username.toLowerCase().includes(query) ||
        item.name.toLowerCase().includes(query) ||
        (item.wa ?? '').toLowerCase().includes(query) ||
        (item.familyStatus ?? '').toLowerCase().includes(query) ||
        (item.batchCode ?? '').toLowerCase().includes(query);
      return matchRole && matchStatus && matchBatch && matchQuery;
    });

    return [...filtered].sort((a, b) => {
      if (sortKey === 'isActive') {
        const cmp = Number(b.isActive) - Number(a.isActive);
        return (cmp !== 0 ? cmp : a.username.localeCompare(b.username, 'id', { numeric: true })) * sortFactor;
      }

      const av = (a[sortKey] ?? '').toString().trim();
      const bv = (b[sortKey] ?? '').toString().trim();
      if (!av && !bv) {
        return a.username.localeCompare(b.username, 'id', { numeric: true });
      }
      if (!av) return 1;
      if (!bv) return -1;

      const cmp = av.localeCompare(bv, 'id', {
        numeric: true,
        sensitivity: 'base',
      });
      return (cmp !== 0 ? cmp : a.username.localeCompare(b.username, 'id', { numeric: true })) * sortFactor;
    });
  });

  readonly totalUserPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredUsers().length / this.userPageSize())),
  );
  readonly currentUserPage = computed(() =>
    Math.min(Math.max(1, this.userPage()), this.totalUserPages()),
  );
  readonly paginatedUsers = computed<PlatformUserSummary[]>(() => {
    const page = this.currentUserPage();
    const size = this.userPageSize();
    return this.filteredUsers().slice((page - 1) * size, page * size);
  });
  readonly userPageStart = computed(() =>
    this.filteredUsers().length === 0
      ? 0
      : (this.currentUserPage() - 1) * this.userPageSize() + 1,
  );
  readonly userPageEnd = computed(() =>
    Math.min(
      this.currentUserPage() * this.userPageSize(),
      this.filteredUsers().length,
    ),
  );

  setUserPage(page: number): void {
    const clamped = Math.min(Math.max(1, page), this.totalUserPages());
    this.userPage.set(clamped);
  }

  setUserPageSize(raw: string): void {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) {
      this.userPageSize.set(parsed);
      this.userPage.set(1);
    }
  }

  setUserBatchFilter(raw: string): void {
    if (raw === 'all' || raw === 'unassigned') {
      this.userBatchFilter.set(raw);
      return;
    }
    const parsed = Number(raw);
    this.userBatchFilter.set(
      Number.isFinite(parsed) && parsed > 0 ? parsed : 'all',
    );
  }

  toggleUserSort(key: UserSortKey): void {
    if (this.userSortKey() === key) {
      this.userSortDir.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.userSortKey.set(key);
      this.userSortDir.set('asc');
    }
  }

  // Batch state
  readonly batches = this.batchesService.batches;
  readonly batchesLoading = this.batchesService.loading;
  readonly batchesSaving = this.batchesService.saving;
  readonly batchStatusFilter = signal<'all' | BatchStatus>('all');
  readonly batchSearchQuery = signal<string>('');
  readonly batchCreateOpen = signal<boolean>(false);
  readonly selectedBatch = signal<BatchItem | null>(null);
  readonly batchDetailTab = signal<BatchDetailTab>('detail');
  readonly confirmDeleteBatchId = signal<number | null>(null);
  readonly batchError = signal<string | null>(null);

  // Rundown admin state
  readonly rundownItems = this.rundownService.items;
  readonly rundownLoading = this.rundownService.loading;
  readonly rundownSaving = this.rundownService.saving;
  readonly rundownError = signal<string | null>(null);

  // Batch participants admin state
  readonly participants = this.batchParticipantsService.participants;
  readonly participantCount = this.batchParticipantsService.count;
  readonly participantQuota = this.batchParticipantsService.quota;
  readonly participantsLoading = this.batchParticipantsService.loading;
  readonly participantsSaving = this.batchParticipantsService.saving;
  readonly participantsError = signal<string | null>(null);
  readonly participantNotice = signal<string | null>(null);
  readonly availableParticipants = this.usersService.activeParticipants;

  // Participant personal rundown (/me/rundown)
  readonly meRundown = this.meRundownService.data;
  readonly meBatch = computed(() => this.meRundown()?.batch ?? null);
  readonly meRundownLoading = this.meRundownService.loading;
  readonly meRundownError = signal<string | null>(null);

  // Batch documents (Dispensasi & Undangan)
  readonly documentsSaving = this.batchDocumentsService.saving;
  readonly documentsError = signal<string | null>(null);
  readonly documentsFeedback = signal<string | null>(null);
  readonly meDocuments = this.batchDocumentsService.meData;
  readonly meDocumentsLoading = this.batchDocumentsService.meLoading;
  readonly meDocumentsError = signal<string | null>(null);

  // Family QR & Attendance Scanner state
  readonly meFamily = this.attendanceService.meFamily;
  readonly meFamilyLoading = this.attendanceService.meLoading;
  readonly meFamilyError = signal<string | null>(null);
  readonly scannedPreview = signal<FamilyAttendanceSnapshot | null>(null);
  readonly attendanceScanning = this.attendanceService.scanning;
  readonly scanError = signal<string | null>(null);
  readonly scanFeedback = signal<string | null>(null);
  readonly attendanceSummary = this.attendanceService.summary;
  readonly excelImporting = this.attendanceService.importing;
  readonly excelImportFeedback = signal<string | null>(null);
  readonly excelImportError = signal<string | null>(null);

  // Family Informasi Booklet state
  readonly familyInfoPages = this.familyInfoService.pages;
  readonly familyInfoLoading = this.familyInfoService.loading;
  readonly familyInfoSaving = this.familyInfoService.saving;
  readonly familyInfoError = signal<string | null>(null);
  readonly familyInfoFeedback = signal<string | null>(null);

  readonly userInitials = computed(() => {
    const name = this.user()?.name.trim() ?? '';
    if (!name) return 'U';
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  });

  readonly visibleBatches = computed<BatchItem[]>(() => {
    const all = this.batches();
    if (this.canManageBatches()) {
      return all;
    }
    return all.filter((b) => b.status === 'open');
  });

  readonly batchStatusChips = computed<ChipItem[]>(() => {
    const all = this.visibleBatches();
    return [
      { id: 'all', label: 'Semua', count: all.length },
      {
        id: 'open',
        label: 'Dibuka',
        count: all.filter((b) => b.status === 'open').length,
      },
      {
        id: 'draft',
        label: 'Draf',
        count: all.filter((b) => b.status === 'draft').length,
      },
      {
        id: 'closed',
        label: 'Ditutup',
        count: all.filter((b) => b.status === 'closed').length,
      },
    ];
  });

  readonly filteredBatches = computed<BatchItem[]>(() => {
    const status = this.batchStatusFilter();
    const query = this.batchSearchQuery().trim().toLowerCase();

    return this.visibleBatches().filter((batch) => {
      const matchStatus = status === 'all' || batch.status === status;
      const matchQuery =
        !query ||
        batch.code.toLowerCase().includes(query) ||
        batch.name.toLowerCase().includes(query) ||
        batch.location.toLowerCase().includes(query);
      return matchStatus && matchQuery;
    });
  });

  readonly rundownBatches = computed<BatchItem[]>(() => {
    const query = this.batchSearchQuery().trim().toLowerCase();

    return this.visibleBatches().filter(
      (batch) =>
        !query ||
        batch.code.toLowerCase().includes(query) ||
        batch.name.toLowerCase().includes(query) ||
        batch.location.toLowerCase().includes(query),
    );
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

  constructor() {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const tab = params.get('tab') as NavSectionId | null;
        const allowed = this.canOpenSection(tab);
        const fallback: NavSectionId =
          this.isPanitia() && !this.canManageBatches()
            ? 'reporting'
            : 'beranda';
        const resolved: NavSectionId = tab && allowed ? tab : fallback;
        this.activeSection.set(resolved);
        if (resolved === 'beranda') {
          if (!this.meRundown()) {
            this.loadMeRundown();
          }
          if (!this.canManageBatches() && !this.meFamily()) {
            this.loadMeFamily();
          }
        } else if (resolved === 'batch') {
          if (this.canManageBatches()) {
            this.loadBatches();
          } else {
            this.loadMeFamily();
          }
        } else if (resolved === 'rundown') {
          if (this.canManageBatches()) {
            this.loadBatches();
          } else {
            this.loadMeRundown();
          }
        } else if (resolved === 'dispensasi') {
          if (this.canManageBatches()) {
            this.loadBatches();
          } else {
            this.loadMeDocuments();
          }
        } else if (resolved === 'qr') {
          this.loadMeFamily();
        } else if (resolved === 'scan' && this.canManageBatches()) {
          this.loadAttendanceSummary();
        } else if (resolved === 'reporting' && this.canViewReporting()) {
          this.loadBatchReport();
        } else if (resolved === 'informasi' || resolved === 'my-informasi') {
          this.loadFamilyInfo();
        } else if (resolved === 'my-rundown') {
          this.loadMeRundown();
        } else if (resolved === 'my-dispensasi') {
          this.loadMeDocuments();
        } else if ((resolved === 'users' || resolved === 'children') && this.canManageBatches()) {
          this.loadUsers();
          if (this.batches().length === 0) {
            this.loadBatches();
          }
        } else if (resolved === 'roles' && this.isSuperAdmin()) {
          this.loadRoles();
        } else if (resolved === 'akun' && !this.meFamily() && !this.isPanitia()) {
          this.loadMeFamily();
        }
      });
  }

  private canOpenSection(section: NavSectionId | null): boolean {
    if (!section) return false;
    if (this.navItems().some((item) => item.id === section)) {
      return true;
    }
    return (
      this.isSuperAdmin() &&
      this.superAdminSubItems.some((item) => item.id === section)
    );
  }

  toggleAdminMenu(): void {
    const next = !this.adminMenuOpen();
    this.adminMenuOpen.set(next);
    if (next) {
      this.superAdminMenuOpen.set(false);
    }
  }

  toggleSuperAdminMenu(): void {
    const next = !this.superAdminMenuOpen();
    this.superAdminMenuOpen.set(next);
    if (next) {
      this.adminMenuOpen.set(false);
    }
  }

  setSection(section: NavSectionId): void {
    const allowed = this.canOpenSection(section);
    const target: NavSectionId = allowed
      ? section
      : this.isPanitia() && !this.canManageBatches()
        ? 'reporting'
        : 'beranda';
    this.activeSection.set(target);
    this.confirmDeleteBatchId.set(null);
    this.adminSheetOpen.set(false);
    this.superAdminSheetOpen.set(false);
    if (
      ['batch', 'rundown', 'dispensasi', 'scan', 'informasi', 'users'].includes(
        target,
      )
    ) {
      this.adminMenuOpen.set(true);
    }
    if (['roles', 'akses'].includes(target)) {
      this.superAdminMenuOpen.set(true);
    }

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: target === 'beranda' ? null : target },
      queryParamsHandling: 'merge',
    });

    if (target === 'beranda') {
      if (!this.meRundown()) {
        this.loadMeRundown();
      }
      if (!this.canManageBatches() && !this.meFamily()) {
        this.loadMeFamily();
      }
    } else if (target === 'batch') {
      if (this.canManageBatches()) {
        this.loadBatches();
      } else {
        this.loadMeFamily();
      }
    } else if (target === 'rundown') {
      if (this.canManageBatches()) {
        this.loadBatches();
      } else {
        this.loadMeRundown();
      }
    } else if (target === 'dispensasi') {
      if (this.canManageBatches()) {
        this.loadBatches();
      } else {
        this.loadMeDocuments();
      }
    } else if (target === 'qr') {
      this.loadMeFamily();
    } else if (target === 'scan' && this.canManageBatches()) {
      this.loadAttendanceSummary();
    } else if (target === 'reporting' && this.canViewReporting()) {
      this.loadBatchReport();
    } else if (target === 'informasi' || target === 'my-informasi') {
      this.loadFamilyInfo();
    } else if (target === 'my-rundown') {
      this.loadMeRundown();
    } else if (target === 'my-dispensasi') {
      this.loadMeDocuments();
    } else if ((target === 'users' || target === 'children') && this.canManageBatches()) {
      this.loadUsers();
      if (this.batches().length === 0) {
        this.loadBatches();
      }
    } else if (target === 'roles' && this.canManageBatches()) {
      this.loadRoles();
    } else if (target === 'akun' && !this.meFamily() && !this.isPanitia()) {
      this.loadMeFamily();
    }
  }

  loadRoles(): void {
    this.roleError.set(null);
    this.rolesService.loadAll().subscribe({
      error: (err: { error?: { message?: string } }) => {
        this.roleError.set(
          err?.error?.message ?? 'Gagal memuat daftar role.',
        );
      },
    });
    if (this.rolePermissions().length === 0) {
      this.rolesService.loadPermissions().subscribe();
    }
  }

  openCreateRole(): void {
    if (!this.canManageRoles()) return;
    this.roleError.set(null);
    this.roleFeedback.set(null);
    this.editingRole.set(null);
    this.roleDrawerOpen.set(true);
    if (this.rolePermissions().length === 0) {
      this.rolesService.loadPermissions().subscribe();
    }
  }

  openEditRole(role: RoleSummary): void {
    if (!this.canManageBatches()) return;
    this.roleError.set(null);
    this.roleFeedback.set(null);
    this.editingRole.set(role);
    this.roleDrawerOpen.set(true);
    if (this.rolePermissions().length === 0) {
      this.rolesService.loadPermissions().subscribe();
    }
  }

  closeRoleDrawer(): void {
    this.roleDrawerOpen.set(false);
    this.editingRole.set(null);
    this.roleError.set(null);
  }

  createRole(payload: CreateRoleRequest): void {
    this.roleError.set(null);
    this.roleFeedback.set(null);
    this.rolesService.create(payload).subscribe({
      next: (created) => {
        this.roleDrawerOpen.set(false);
        this.roleFeedback.set(`Role "${created.name}" berhasil dibuat.`);
      },
      error: (err: { error?: { message?: string | string[] } }) => {
        const msg = err?.error?.message;
        this.roleError.set(
          Array.isArray(msg) ? msg.join(', ') : (msg ?? 'Gagal membuat role.'),
        );
      },
    });
  }

  updateRole(id: number, payload: UpdateRoleRequest): void {
    this.roleError.set(null);
    this.roleFeedback.set(null);
    this.rolesService.update(id, payload).subscribe({
      next: (updated) => {
        this.roleDrawerOpen.set(false);
        this.editingRole.set(null);
        this.roleFeedback.set(
          `Role "${updated.name}" dan permission berhasil diperbarui.`,
        );
      },
      error: (err: { error?: { message?: string | string[] } }) => {
        const msg = err?.error?.message;
        this.roleError.set(
          Array.isArray(msg)
            ? msg.join(', ')
            : (msg ?? 'Gagal memperbarui role.'),
        );
      },
    });
  }

  deleteRole(role: RoleSummary): void {
    this.roleError.set(null);
    this.roleFeedback.set(null);
    this.rolesService.remove(role.id).subscribe({
      next: (res) => {
        this.roleDrawerOpen.set(false);
        this.editingRole.set(null);
        this.roleFeedback.set(res.message);
      },
      error: (err: { error?: { message?: string } }) => {
        this.roleError.set(
          err?.error?.message ?? 'Gagal menghapus role.',
        );
      },
    });
  }

  loadUsers(): void {
    this.userError.set(null);
    this.usersService.loadAll().subscribe({
      error: (err: { error?: { message?: string } }) => {
        this.userError.set(
          err?.error?.message ?? 'Gagal memuat daftar user.',
        );
      },
    });
  }

  openCreateUser(): void {
    if (!this.canManageBatches()) return;
    this.userError.set(null);
    this.userFeedback.set(null);
    this.editingUser.set(null);
    this.userDrawerOpen.set(true);
    if (this.batches().length === 0) {
      this.loadBatches();
    }
  }

  openEditUser(user: PlatformUserSummary): void {
    if (!this.canManageBatches()) return;
    this.userError.set(null);
    this.userFeedback.set(null);
    this.editingUser.set(user);
    this.userDrawerOpen.set(true);
    if (this.batches().length === 0) {
      this.loadBatches();
    }
  }

  closeUserDrawer(): void {
    this.userDrawerOpen.set(false);
    this.editingUser.set(null);
    this.userError.set(null);
  }

  createUser(payload: CreateUserRequest): void {
    this.userError.set(null);
    this.userFeedback.set(null);
    this.usersService.create(payload).subscribe({
      next: (created) => {
        this.userDrawerOpen.set(false);
        this.userFeedback.set(
          `User ${created.username} (${created.name}) berhasil dibuat.`,
        );
      },
      error: (err: { error?: { message?: string | string[] } }) => {
        const msg = err?.error?.message;
        this.userError.set(
          Array.isArray(msg) ? msg.join(', ') : (msg ?? 'Gagal membuat user.'),
        );
      },
    });
  }

  updateUser(id: number, payload: UpdateUserRequest): void {
    this.userError.set(null);
    this.userFeedback.set(null);
    this.usersService.update(id, payload).subscribe({
      next: (updated) => {
        this.userDrawerOpen.set(false);
        this.editingUser.set(null);
        this.userFeedback.set(
          `Data user ${updated.username} berhasil diperbarui.`,
        );
      },
      error: (err: { error?: { message?: string | string[] } }) => {
        const msg = err?.error?.message;
        this.userError.set(
          Array.isArray(msg)
            ? msg.join(', ')
            : (msg ?? 'Gagal memperbarui data user.'),
        );
      },
    });
  }

  toggleUserActive(user: PlatformUserSummary): void {
    this.userError.set(null);
    this.userFeedback.set(null);
    this.usersService.update(user.id, { isActive: !user.isActive }).subscribe({
      next: (updated) => {
        this.userFeedback.set(
          `User ${updated.username} ${updated.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`,
        );
      },
      error: (err: { error?: { message?: string } }) => {
        this.userError.set(
          err?.error?.message ?? 'Gagal mengubah status user.',
        );
      },
    });
  }

  resetUserPassword(user: PlatformUserSummary): void {
    this.userError.set(null);
    this.userFeedback.set(null);
    this.usersService.resetPassword(user.id, {}).subscribe({
      next: (res) => {
        this.userFeedback.set(res.message);
      },
      error: (err: { error?: { message?: string } }) => {
        this.userError.set(
          err?.error?.message ?? 'Gagal mereset password user.',
        );
      },
    });
  }

  loadBatches(): void {
    this.batchError.set(null);
    this.batchesService.loadAll().subscribe({
      error: (err: { error?: { message?: string } }) => {
        this.batchError.set(
          err?.error?.message ?? 'Gagal memuat daftar jadwal batch.',
        );
      },
    });
  }

  loadMeRundown(): void {
    this.meRundownError.set(null);
    this.meRundownService.load().subscribe({
      error: (err: { error?: { message?: string } }) => {
        this.meRundownError.set(
          err?.error?.message ?? 'Gagal memuat rundown kunjungan Anda.',
        );
      },
    });
  }

  openCreateBatch(): void {
    if (!this.canManageBatches()) return;
    this.batchError.set(null);
    this.selectedBatch.set(null);
    this.batchDetailTab.set('detail');
    this.confirmDeleteBatchId.set(null);
    this.batchCreateOpen.set(true);
    if (this.batches().length === 0) {
      this.loadBatches();
    }
  }

  closeCreateBatch(): void {
    this.batchCreateOpen.set(false);
    this.batchError.set(null);
  }

  createBatch(
    payload: CreateBatchRequest,
    copyFromBatchId: number | null = null,
  ): void {
    this.batchError.set(null);
    this.batchesService.create(payload).subscribe({
      next: (created) => {
        this.batchCreateOpen.set(false);
        if (copyFromBatchId) {
          this.rundownService.copy(created.id, copyFromBatchId).subscribe({
            error: (err: { error?: { message?: string } }) => {
              this.openBatchDetail(created);
              this.batchDetailTab.set('rundown');
              this.rundownError.set(
                err?.error?.message ??
                  'Batch dibuat, tetapi gagal menyalin rundown dari batch sumber.',
              );
            },
          });
        }
      },
      error: (err: { error?: { message?: string | string[] } }) => {
        const msg = err?.error?.message;
        this.batchError.set(
          Array.isArray(msg)
            ? msg.join(', ')
            : (msg ?? 'Gagal menyimpan batch baru.'),
        );
      },
    });
  }

  updateBatchStatus(id: number, status: BatchStatus): void {
    this.batchError.set(null);
    this.batchesService.update(id, { status }).subscribe({
      next: (updated) => {
        if (this.selectedBatch()?.id === id) {
          this.selectedBatch.set(updated);
        }
      },
      error: (err: { error?: { message?: string } }) => {
        this.batchError.set(
          err?.error?.message ?? 'Gagal memperbarui status batch.',
        );
      },
    });
  }

  requestDeleteBatch(id: number): void {
    this.confirmDeleteBatchId.set(id);
  }

  cancelDeleteBatch(): void {
    this.confirmDeleteBatchId.set(null);
  }

  confirmDeleteBatch(id: number): void {
    this.batchError.set(null);
    this.batchesService.remove(id).subscribe({
      next: () => {
        this.confirmDeleteBatchId.set(null);
        if (this.selectedBatch()?.id === id) {
          this.selectedBatch.set(null);
        }
      },
      error: (err: { error?: { message?: string } }) => {
        this.batchError.set(err?.error?.message ?? 'Gagal menghapus batch.');
      },
    });
  }

  openBatchDetail(batch: BatchItem, tab: BatchDetailTab = 'detail'): void {
    this.confirmDeleteBatchId.set(null);
    this.batchDetailTab.set(tab);
    this.rundownError.set(null);
    this.participantsError.set(null);
    this.participantNotice.set(null);
    this.selectedBatch.set(batch);

    if (this.canManageBatches()) {
      this.rundownService.load(batch.id).subscribe({
        error: (err: { error?: { message?: string } }) => {
          this.rundownError.set(
            err?.error?.message ?? 'Gagal memuat rundown batch.',
          );
        },
      });
      this.batchParticipantsService.load(batch.id).subscribe({
        error: (err: { error?: { message?: string } }) => {
          this.participantsError.set(
            err?.error?.message ?? 'Gagal memuat daftar peserta.',
          );
        },
      });
      this.usersService.loadAll().subscribe();
    }
  }

  openRundownManager(batch: BatchItem): void {
    this.openBatchDetail(batch, 'rundown');
  }

  closeBatchDetail(): void {
    this.confirmDeleteBatchId.set(null);
    this.batchDetailTab.set('detail');
    this.selectedBatch.set(null);
  }

  // Admin Rundown actions
  createRundownItem(batchId: number, payload: CreateRundownRequest): void {
    this.rundownError.set(null);
    this.rundownService.create(batchId, payload).subscribe({
      error: (err: { error?: { message?: string | string[] } }) => {
        const msg = err?.error?.message;
        this.rundownError.set(
          Array.isArray(msg)
            ? msg.join(', ')
            : (msg ?? 'Gagal menambahkan item rundown.'),
        );
      },
    });
  }

  updateRundownItem(
    batchId: number,
    rundownId: number,
    payload: UpdateRundownRequest,
  ): void {
    this.rundownError.set(null);
    this.rundownService.update(batchId, rundownId, payload).subscribe({
      error: (err: { error?: { message?: string | string[] } }) => {
        const msg = err?.error?.message;
        this.rundownError.set(
          Array.isArray(msg)
            ? msg.join(', ')
            : (msg ?? 'Gagal memperbarui item rundown.'),
        );
      },
    });
  }

  deleteRundownItem(batchId: number, rundownId: number): void {
    this.rundownError.set(null);
    this.rundownService.remove(batchId, rundownId).subscribe({
      error: (err: { error?: { message?: string } }) => {
        this.rundownError.set(
          err?.error?.message ?? 'Gagal menghapus item rundown.',
        );
      },
    });
  }

  copyRundown(targetBatchId: number, sourceBatchId: number): void {
    this.rundownError.set(null);
    this.rundownService.copy(targetBatchId, sourceBatchId).subscribe({
      error: (err: { error?: { message?: string } }) => {
        this.rundownError.set(
          err?.error?.message ?? 'Gagal menyalin rundown dari batch sumber.',
        );
      },
    });
  }

  // Admin Participant actions
  assignParticipant(batchId: number, userId: number): void {
    this.participantsError.set(null);
    this.participantNotice.set(null);
    this.batchParticipantsService.assign(batchId, userId).subscribe({
      next: (res) => {
        if (res.previousBatchId) {
          this.participantNotice.set(
            `${res.name} dipindahkan dari batch sebelumnya ke batch ini.`,
          );
        }
        this.usersService.loadAll().subscribe();
      },
      error: (err: { status?: number; error?: { message?: string } }) => {
        this.participantsError.set(
          err.status === 409
            ? 'Kuota batch penuh. Tidak dapat menambahkan peserta lagi.'
            : (err?.error?.message ?? 'Gagal menugaskan peserta.'),
        );
      },
    });
  }

  unassignParticipant(batchId: number, userId: number): void {
    this.participantsError.set(null);
    this.participantNotice.set(null);
    this.batchParticipantsService.unassign(batchId, userId).subscribe({
      next: () => {
        this.usersService.loadAll().subscribe();
      },
      error: (err: { error?: { message?: string } }) => {
        this.participantsError.set(
          err?.error?.message ?? 'Gagal melepas peserta dari batch.',
        );
      },
    });
  }

  loadMeDocuments(): void {
    this.meDocumentsError.set(null);
    this.batchDocumentsService.loadMeDocuments().subscribe({
      error: (err: { error?: { message?: string } }) => {
        this.meDocumentsError.set(
          err?.error?.message ?? 'Gagal memuat dokumen dispensasi Anda.',
        );
      },
    });
  }

  onDocumentFileSelected(
    batchId: number,
    docType: BatchDocumentType,
    event: Event,
  ): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (input) {
      input.value = '';
    }
    if (!file) return;
    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      this.documentsError.set('Hanya file PDF (.pdf) yang diperbolehkan.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.documentsError.set('Ukuran file maksimal 5 MB.');
      return;
    }
    this.uploadBatchDocument(batchId, docType, file);
  }

  uploadBatchDocument(
    batchId: number,
    docType: BatchDocumentType,
    file: File,
  ): void {
    this.documentsError.set(null);
    this.documentsFeedback.set(null);
    this.batchDocumentsService.upload(batchId, docType, file).subscribe({
      next: () => {
        const label = docType === 'dispensasi' ? 'Surat Dispensasi' : 'Surat Undangan';
        this.documentsFeedback.set(`${label} berhasil diunggah.`);
        this.loadBatches();
      },
      error: (err: { error?: { message?: string | string[] } }) => {
        const msg = err?.error?.message;
        this.documentsError.set(
          Array.isArray(msg)
            ? msg.join(', ')
            : (msg ?? 'Gagal mengunggah dokumen PDF.'),
        );
      },
    });
  }

  deleteBatchDocument(batchId: number, docType: BatchDocumentType): void {
    this.documentsError.set(null);
    this.documentsFeedback.set(null);
    this.batchDocumentsService.remove(batchId, docType).subscribe({
      next: () => {
        const label = docType === 'dispensasi' ? 'Surat Dispensasi' : 'Surat Undangan';
        this.documentsFeedback.set(`${label} berhasil dihapus.`);
        this.loadBatches();
      },
      error: (err: { error?: { message?: string } }) => {
        this.documentsError.set(
          err?.error?.message ?? 'Gagal menghapus dokumen PDF.',
        );
      },
    });
  }

  getAdminDocumentUrl(
    batchId: number,
    docType: BatchDocumentType,
    download = false,
  ): string {
    return this.batchDocumentsService.getAdminDocumentUrl(
      batchId,
      docType,
      download,
    );
  }

  getMeDocumentUrl(docType: BatchDocumentType, download = false): string {
    return this.batchDocumentsService.getMeDocumentUrl(docType, download);
  }

  loadMeFamily(): void {
    this.meFamilyError.set(null);
    this.attendanceService.loadMeFamily().subscribe({
      error: (err: { error?: { message?: string } }) => {
        this.meFamilyError.set(
          err?.error?.message ?? 'Gagal memuat QR Code & data keluarga.',
        );
      },
    });
  }

  readonly activeScanBatchId = signal<number | null>(null);

  setActiveScanBatch(batchId: number | null): void {
    this.activeScanBatchId.set(batchId);
    this.scannedPreview.set(null);
    this.scanError.set(null);
    this.scanFeedback.set(null);
    this.loadAttendanceSummary(batchId ?? undefined);
  }

  previewAttendanceCode(code: string, batchId?: number | null): void {
    const effectiveBatchId = batchId ?? this.activeScanBatchId();
    this.scanError.set(null);
    this.scanFeedback.set(null);
    this.attendanceService.previewByCode(code, effectiveBatchId).subscribe({
      next: (res) => {
        this.scannedPreview.set(res);
      },
      error: (err: { error?: { message?: string } }) => {
        this.scannedPreview.set(null);
        this.scanError.set(
          err?.error?.message ?? 'Peserta tidak ditemukan dari kode QR/NPK.',
        );
      },
    });
  }

  recordAttendanceScan(
    code: string,
    checkpoint: AttendanceCheckpoint,
    batchId?: number | null,
  ): void {
    const effectiveBatchId = batchId ?? this.activeScanBatchId();
    this.scanError.set(null);
    this.scanFeedback.set(null);
    this.attendanceService
      .recordScan(code, checkpoint, effectiveBatchId)
      .subscribe({
        next: (res) => {
          this.scannedPreview.set(res.snapshot);
          const label =
            checkpoint === 'registrasi' ? 'Registrasi & Snack' : 'Makan Siang';
          this.scanFeedback.set(
            `${label} untuk ${res.snapshot.user.name} (${res.scan.adultCount} Dewasa, ${res.scan.childCount} Anak) berhasil dicatat.`,
          );
          this.loadAttendanceSummary(effectiveBatchId ?? undefined);
        },
        error: (err: { error?: { message?: string } }) => {
          this.scanError.set(
            err?.error?.message ?? 'Gagal mencatat scan peserta.',
          );
        },
      });
  }

  readonly batchReport = this.attendanceService.batchReport;
  readonly batchReportLoading = this.attendanceService.batchReportLoading;
  readonly batchReportError = signal<string | null>(null);

  loadAttendanceSummary(batchId?: number): void {
    this.attendanceService.loadSummary(batchId).subscribe();
  }

  loadBatchReport(): void {
    this.batchReportError.set(null);
    this.attendanceService.loadBatchReport().subscribe({
      error: (err: { error?: { message?: string } }) => {
        this.batchReportError.set(
          err?.error?.message ?? 'Gagal memuat laporan per batch.',
        );
      },
    });
  }

  onExcelFileSelected(batchId: number | null, event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (input) input.value = '';
    if (!file) return;

    this.excelImportError.set(null);
    this.excelImportFeedback.set(null);
    this.attendanceService.importExcel(file, batchId).subscribe({
      next: (res) => {
        this.excelImportFeedback.set(
          `Import Excel selesai: ${res.importedCount} peserta (${res.createdCount} baru, ${res.updatedCount} diperbarui, ${res.childrenCount} anak).`,
        );
        this.loadUsers();
      },
      error: (err: { error?: { message?: string | string[] } }) => {
        const msg = err?.error?.message;
        this.excelImportError.set(
          Array.isArray(msg)
            ? msg.join(', ')
            : (msg ?? 'Gagal mengimpor file Excel.'),
        );
      },
    });
  }

  loadFamilyInfo(): void {
    this.familyInfoError.set(null);
    this.familyInfoService.loadPages().subscribe({
      error: (err: { error?: { message?: string } }) => {
        this.familyInfoError.set(
          err?.error?.message ?? 'Gagal memuat halaman booklet informasi.',
        );
      },
    });
  }

  uploadFamilyInfoFiles(files: File[]): void {
    this.familyInfoError.set(null);
    this.familyInfoFeedback.set(null);
    const uploadNext = (index: number, uploaded: number) => {
      if (index >= files.length) {
        if (uploaded > 0) {
          this.familyInfoFeedback.set(
            `${uploaded} gambar booklet berhasil diunggah.`,
          );
        }
        return;
      }
      this.familyInfoService.uploadPage(files[index]).subscribe({
        next: () => uploadNext(index + 1, uploaded + 1),
        error: (err: { error?: { message?: string | string[] } }) => {
          const msg = err?.error?.message;
          this.familyInfoError.set(
            Array.isArray(msg)
              ? msg.join(', ')
              : (msg ?? 'Gagal mengunggah gambar booklet.'),
          );
        },
      });
    };
    uploadNext(0, 0);
  }

  moveFamilyInfoPage(id: number, direction: 'up' | 'down'): void {
    this.familyInfoError.set(null);
    this.familyInfoFeedback.set(null);
    this.familyInfoService.updatePage(id, { direction }).subscribe({
      error: (err: { error?: { message?: string } }) => {
        this.familyInfoError.set(
          err?.error?.message ?? 'Gagal mengubah urutan halaman.',
        );
      },
    });
  }

  updateFamilyInfoTitle(id: number, title: string): void {
    this.familyInfoError.set(null);
    this.familyInfoFeedback.set(null);
    this.familyInfoService.updatePage(id, { title }).subscribe({
      next: () => {
        this.familyInfoFeedback.set('Judul halaman berhasil disimpan.');
      },
      error: (err: { error?: { message?: string } }) => {
        this.familyInfoError.set(
          err?.error?.message ?? 'Gagal menyimpan judul halaman.',
        );
      },
    });
  }

  deleteFamilyInfoPage(id: number): void {
    this.familyInfoError.set(null);
    this.familyInfoFeedback.set(null);
    this.familyInfoService.deletePage(id).subscribe({
      next: () => {
        this.familyInfoFeedback.set('Halaman booklet berhasil dihapus.');
      },
      error: (err: { error?: { message?: string } }) => {
        this.familyInfoError.set(
          err?.error?.message ?? 'Gagal menghapus halaman booklet.',
        );
      },
    });
  }

  openDetail(entry: AccessEntry): void {
    this.selectedEntry.set(entry);
  }

  closeDetail(): void {
    this.selectedEntry.set(null);
  }
}
