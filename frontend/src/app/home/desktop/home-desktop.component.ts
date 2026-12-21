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
    const xlsxMod = await import('xlsx');
    const XLSX = xlsxMod.default ?? xlsxMod;
    const sampleRows = [
      {
        'NPK :': '15090',
        'Nama Karyawan :': 'CONTOH KARYAWAN 1',
        'No. WA :': '081234567890',
        'Status Keluarga': 'K02',
        '1. Nama Lengkap Anak :': 'ANAK PERTAMA',
        '2. Nama Lengkap Anak :': 'ANAK KEDUA',
        '1. Usia Anak Karyawan yang akan mengikuti Famili Visit ?': '11 - 15 Tahun',
        '2. Usia Anak Karyawan yang akan mengikuti Famili Visit ?': '6 - 10 Tahun',
        'Moda transportasi yang digunakan untuk acara family visit ?': 'Mobil pribadi',
      },
      {
        'NPK :': '24144',
        'Nama Karyawan :': 'CONTOH KARYAWAN 2',
        'No. WA :': '085200001111',
        'Status Keluarga': 'K01',
        '1. Nama Lengkap Anak :': 'ANAK SATU',
        '2. Nama Lengkap Anak :': '',
        '1. Usia Anak Karyawan yang akan mengikuti Famili Visit ?': '1 - 5 Tahun',
        '2. Usia Anak Karyawan yang akan mengikuti Famili Visit ?': '',
        'Moda transportasi yang digunakan untuk acara family visit ?': 'Sepeda Motor',
      },
    ];
    const worksheet = XLSX.utils.json_to_sheet(sampleRows);
    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 24 },
      { wch: 16 },
      { wch: 16 },
      { wch: 24 },
      { wch: 24 },
      { wch: 22 },
      { wch: 22 },
      { wch: 18 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Template Peserta');
    XLSX.writeFile(workbook, 'template-import-peserta.xlsx');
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
