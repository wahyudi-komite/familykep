import { DatePipe, formatDate } from '@angular/common';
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
import { BatchDetailTabsComponent } from '../shared/batch-detail-tabs/batch-detail-tabs.component';
import { BatchFormComponent } from '../shared/batch-form/batch-form.component';
import { DispensasiDisplayComponent } from '../shared/dispensasi-display/dispensasi-display.component';
import { FamilyInfoAdminComponent } from '../shared/family-info-admin/family-info-admin.component';
import { FamilyInfoBookletComponent } from '../shared/family-info-booklet/family-info-booklet.component';
import { MobileAppMenuGridComponent } from '../shared/mobile-app-menu-grid/mobile-app-menu-grid.component';
import { ParticipantBatchStatusComponent } from '../shared/participant-batch-status/participant-batch-status.component';
import { ParticipantChildrenCardComponent } from '../shared/participant-children-card/participant-children-card.component';
import { BatchReportingPanelComponent } from '../shared/batch-reporting-panel/batch-reporting-panel.component';
import { EmployeeChildrenPanelComponent } from '../shared/employee-children-panel/employee-children-panel.component';
import { QrFamilyDisplayComponent } from '../shared/qr-family-display/qr-family-display.component';
import { QrScannerPanelComponent } from '../shared/qr-scanner-panel/qr-scanner-panel.component';
import { RundownDisplayComponent } from '../shared/rundown-display/rundown-display.component';
import { SosPanelComponent } from '../shared/sos-panel/sos-panel.component';
import { RoleFormComponent } from '../shared/role-form/role-form.component';
import { UserFormComponent } from '../shared/user-form/user-form.component';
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
    BatchDetailTabsComponent,
    BatchFormComponent,
    BottomSheetComponent,
    HorizontalChipsComponent,
    MobileCardListComponent,
    MobileFabComponent,
    DispensasiDisplayComponent,
    FamilyInfoAdminComponent,
    FamilyInfoBookletComponent,
    MobileAppMenuGridComponent,
    ParticipantBatchStatusComponent,
    ParticipantChildrenCardComponent,
    BatchReportingPanelComponent,
    EmployeeChildrenPanelComponent,
    QrFamilyDisplayComponent,
    QrScannerPanelComponent,
    RundownDisplayComponent,
    SosPanelComponent,
    RoleFormComponent,
    UserFormComponent,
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
      case 'batch':
        return this.state.canManageBatches()
          ? 'Kelola Batch'
          : 'Jadwal Kunjungan';
      case 'rundown':
        return this.state.canManageBatches()
          ? 'Kelola Rundown'
          : 'Rundown Saya';
      case 'dispensasi':
        return 'Dispensasi';
      case 'my-informasi':
        return 'Family Informasi';
      case 'my-rundown':
        return 'Rundown View';
      case 'my-dispensasi':
        return 'Dispensasi View';
      case 'qr':
        return 'QR & Keluarga';
      case 'sos':
        return 'SOS Panitia';
      case 'informasi':
        return 'Family Informasi';
      case 'scan':
        return 'Scan QR';
      case 'reporting':
        return 'Reporting Batch';
      case 'users':
        return 'Kelola User';
      case 'children':
        return 'Anak Karyawan';
      case 'roles':
        return 'Kelola Roles';
      case 'akses':
        return 'Matriks Akses';
      case 'keamanan':
        return 'Keamanan';
      case 'akun':
        return 'Akun Saya';
    }
  });

  readonly batchCards = computed<MobileCardItem[]>(() =>
    this.state.filteredBatches().map((batch) => ({
      id: String(batch.id),
      title: `${batch.code} · ${batch.name}`,
      subtitle: `${formatDate(batch.visitDate, 'dd MMM yyyy', 'id-ID')} (${batch.startTime}–${batch.endTime} WIB) · Kuota ${batch.quota}`,
      badge: batch.status,
      meta: batch.location,
    })),
  );

  readonly rundownCards = computed<MobileCardItem[]>(() =>
    this.state.rundownBatches().map((batch) => ({
      id: String(batch.id),
      title: `${batch.code} · ${batch.name}`,
      subtitle: `${formatDate(batch.visitDate, 'dd MMM yyyy', 'id-ID')} (${batch.startTime}–${batch.endTime} WIB)`,
      badge: batch.status,
      meta: batch.location,
    })),
  );

  readonly userCards = computed<MobileCardItem[]>(() =>
    this.state.paginatedUsers().map((item) => ({
      id: String(item.id),
      title: `${item.username} · ${item.name.toUpperCase()}`,
      subtitle: [
        item.role.toUpperCase(),
        item.batchCode ?? 'Tanpa Batch',
        item.familyStatus ?? null,
        item.wa ?? null,
      ]
        .filter(Boolean)
        .join(' · '),
      badge: item.isActive ? 'Aktif' : 'Nonaktif',
      meta: item.cpasswd === 0 ? 'Wajib ganti password saat login' : 'Password aktif',
    })),
  );

  readonly roleCards = computed<MobileCardItem[]>(() =>
    this.state.filteredRoles().map((role) => ({
      id: String(role.id),
      title: role.name.toUpperCase(),
      subtitle: role.description || 'Tidak ada deskripsi.',
      badge: `${role.userCount} user`,
      meta:
        role.permissions.length > 0
          ? role.permissions.map((p) => p.name).join(', ')
          : 'Belum ada permission',
    })),
  );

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

  onBatchCardAction(item: MobileCardItem): void {
    const found = this.state.batches().find((b) => String(b.id) === item.id);
    if (found) {
      this.state.openBatchDetail(found);
    }
  }

  onRundownCardAction(item: MobileCardItem): void {
    const found = this.state.batches().find((b) => String(b.id) === item.id);
    if (found) {
      this.state.openRundownManager(found);
    }
  }

  onUserCardAction(item: MobileCardItem): void {
    const found = this.state.users().find((u) => String(u.id) === item.id);
    if (found) {
      this.state.openEditUser(found);
    }
  }

  onRoleCardAction(item: MobileCardItem): void {
    const found = this.state.roles().find((r) => String(r.id) === item.id);
    if (found) {
      this.state.openEditRole(found);
    }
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
