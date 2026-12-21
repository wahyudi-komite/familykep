import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthUser } from '../../core/models/auth.models';
import { SlideOverDrawerComponent } from '../../shared/desktop/slide-over-drawer.component';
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
import { HomeDashboardStateService } from '../state/home-dashboard-state.service';

@Component({
  selector: 'app-home-desktop',
  imports: [
    DatePipe,
    RouterLink,
    AppIconComponent,
    BatchDetailTabsComponent,
    BatchFormComponent,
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
    SlideOverDrawerComponent,
    RoleFormComponent,
    UserFormComponent,
  ],
  templateUrl: './home-desktop.component.html',
  styleUrl: './home-desktop.component.scss',
})
export class HomeDesktopComponent {
  readonly state = inject(HomeDashboardStateService);
  readonly user = input.required<AuthUser>();
  readonly logoutRequested = output<void>();
  readonly refreshRequested = output<void>();

  readonly sidebarCollapsed = signal<boolean>(
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false,
  );
  readonly selectedImportBatchId = signal<number | null>(null);

  async downloadExcelTemplate(): Promise<void> {
    const { default: writeXlsxFile } = await import('write-excel-file/browser');
    const headerRow = [
      'NPK :',
      'Nama Karyawan :',
      'No. WA :',
      'Status Keluarga',
      '1. Nama Lengkap Anak :',
      '2. Nama Lengkap Anak :',
      '1. Usia Anak Karyawan yang akan mengikuti Famili Visit ?',
      '2. Usia Anak Karyawan yang akan mengikuti Famili Visit ?',
      'Moda transportasi yang digunakan untuk acara family visit ?',
    ];
    const dataRows = [
      [
        '15090',
        'CONTOH KARYAWAN 1',
        '081234567890',
        'K02',
        'ANAK PERTAMA',
        'ANAK KEDUA',
        '11 - 15 Tahun',
        '6 - 10 Tahun',
        'Mobil pribadi',
      ],
      [
        '24144',
        'CONTOH KARYAWAN 2',
        '085200001111',
        'K01',
        'ANAK SATU',
        '',
        '1 - 5 Tahun',
        '',
        'Sepeda Motor',
      ],
    ];
    const columnWidths = [12, 24, 16, 16, 24, 24, 22, 22, 18];
    await writeXlsxFile([headerRow, ...dataRows], {
      sheet: 'Template Peserta',
      columns: columnWidths.map((width) => ({ width })),
    }).toFile('template-import-peserta.xlsx');
  }

  readonly activeNavIndex = computed(() => {
    const id = this.state.activeSection();
    return Math.max(
      0,
      this.state.navItems().findIndex((item) => item.id === id),
    );
  });

  readonly activeTitle = computed(() => {
    const current = this.state.navItems().find(
      (item) => item.id === this.state.activeSection(),
    );
    return current?.label ?? 'Dashboard';
  });

  toggleSidebar(): void {
    this.sidebarCollapsed.update((v) => !v);
  }

  onCardMouseMove(event: MouseEvent): void {
    const el = event.currentTarget as HTMLElement | null;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    el.style.setProperty('--my', `${event.clientY - rect.top}px`);
  }
}
