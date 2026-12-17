import { Component, computed, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';
import {
  AppIconComponent,
  AppIconName,
} from '../../../shared/ui/icon/app-icon.component';
import {
  HomeDashboardStateService,
  NavSectionId,
} from '../../state/home-dashboard-state.service';

interface MobileMenuTile {
  id: string;
  label: string;
  icon: AppIconName;
  circleClass: string;
  action: 'section' | 'password' | 'refresh' | 'logout';
  sectionId?: NavSectionId;
}

@Component({
  selector: 'app-mobile-app-menu-grid',
  imports: [AppIconComponent],
  template: `
    <section
      [class]="
        embedded()
          ? ''
          : 'rounded-2xl border border-black/10 bg-white p-4'
      "
      aria-label="Menu Utama"
    >
      <div class="mb-3 flex items-center justify-between gap-2">
        <span
          class="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.16em] text-[#5C636A]"
        >
          Menu Cepat
        </span>
        <span
          class="font-mono-tabular rounded-full bg-[#F7F8F5] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#5C636A]"
        >
          {{ state.user()?.role?.name }}
        </span>
      </div>

      <div class="grid grid-cols-4 gap-x-2 gap-y-4">
        @for (item of menuItems(); track item.id) {
          <button
            type="button"
            class="group flex flex-col items-center gap-2 rounded-xl p-1 text-center focus:outline-none active:scale-95"
            (click)="handleTileClick(item)"
          >
            <span
              class="flex h-13 w-13 items-center justify-center rounded-full text-white transition-transform duration-150 group-hover:scale-105"
              [class]="item.circleClass"
            >
              <app-icon [name]="item.icon" [size]="22" [strokeWidth]="2" />
            </span>
            <span
              class="line-clamp-2 text-[11px] font-semibold leading-tight text-[#14171A]"
            >
              {{ item.label }}
            </span>
          </button>
        }
      </div>
    </section>
  `,
})
export class MobileAppMenuGridComponent {
  readonly state = inject(HomeDashboardStateService);
  private readonly router = inject(Router);
  readonly embedded = input<boolean>(false);
  readonly logoutRequested = output<void>();

  readonly menuItems = computed<MobileMenuTile[]>(() => {
    if (this.state.canManageBatches() && this.state.isSuperAdmin()) {
      return [
        {
          id: 'batch',
          label: 'Batch',
          icon: 'layers',
          circleClass:
            'bg-gradient-to-br from-[#0EA5E9] to-[#0284C7] shadow-[0_8px_18px_-4px_rgba(14,165,233,0.65)]',
          action: 'section',
          sectionId: 'batch',
        },
        {
          id: 'rundown',
          label: 'Rundown',
          icon: 'calendar',
          circleClass:
            'bg-gradient-to-br from-[#F97316] to-[#EA580C] shadow-[0_8px_18px_-4px_rgba(249,115,22,0.65)]',
          action: 'section',
          sectionId: 'rundown',
        },
        {
          id: 'dispensasi',
          label: 'Dispensasi',
          icon: 'file-text',
          circleClass:
            'bg-gradient-to-br from-[#14B8A6] to-[#0D9488] shadow-[0_8px_18px_-4px_rgba(20,184,166,0.65)]',
          action: 'section',
          sectionId: 'dispensasi',
        },
        {
          id: 'scan',
          label: 'Scan QR',
          icon: 'qr-code',
          circleClass:
            'bg-gradient-to-br from-[#F43F5E] to-[#E11D48] shadow-[0_8px_18px_-4px_rgba(244,63,94,0.65)]',
          action: 'section',
          sectionId: 'scan',
        },
        {
          id: 'reporting',
          label: 'Reporting',
          icon: 'activity',
          circleClass:
            'bg-gradient-to-br from-[#0EA5E9] to-[#0284C7] shadow-[0_8px_18px_-4px_rgba(14,165,233,0.65)]',
          action: 'section',
          sectionId: 'reporting',
        },
        {
          id: 'users',
          label: 'User',
          icon: 'users',
          circleClass:
            'bg-gradient-to-br from-[#8B5CF6] to-[#7C3AED] shadow-[0_8px_18px_-4px_rgba(139,92,246,0.65)]',
          action: 'section',
          sectionId: 'users',
        },
        {
          id: 'children',
          label: 'Anak',
          icon: 'users',
          circleClass:
            'bg-gradient-to-br from-[#EC4899] to-[#DB2777] shadow-[0_8px_18px_-4px_rgba(236,72,153,0.65)]',
          action: 'section',
          sectionId: 'children',
        },
        {
          id: 'roles',
          label: 'Roles',
          icon: 'shield',
          circleClass:
            'bg-gradient-to-br from-[#6366F1] to-[#4F46E5] shadow-[0_8px_18px_-4px_rgba(99,102,241,0.65)]',
          action: 'section',
          sectionId: 'roles',
        },
        {
          id: 'akses',
          label: 'Akses',
          icon: 'key',
          circleClass:
            'bg-gradient-to-br from-[#10B981] to-[#059669] shadow-[0_8px_18px_-4px_rgba(16,185,129,0.65)]',
          action: 'section',
          sectionId: 'akses',
        },
        {
          id: 'akun',
          label: 'Profil',
          icon: 'user',
          circleClass:
            'bg-gradient-to-br from-[#F59E0B] to-[#D97706] shadow-[0_8px_18px_-4px_rgba(245,158,11,0.65)]',
          action: 'section',
          sectionId: 'akun',
        },
      ];
    }

    if (this.state.canManageBatches()) {
      return [
        {
          id: 'batch',
          label: 'Batch',
          icon: 'layers',
          circleClass:
            'bg-gradient-to-br from-[#0EA5E9] to-[#0284C7] shadow-[0_8px_18px_-4px_rgba(14,165,233,0.65)]',
          action: 'section',
          sectionId: 'batch',
        },
        {
          id: 'rundown',
          label: 'Rundown',
          icon: 'calendar',
          circleClass:
            'bg-gradient-to-br from-[#F97316] to-[#EA580C] shadow-[0_8px_18px_-4px_rgba(249,115,22,0.65)]',
          action: 'section',
          sectionId: 'rundown',
        },
        {
          id: 'dispensasi',
          label: 'Dispensasi',
          icon: 'file-text',
          circleClass:
            'bg-gradient-to-br from-[#14B8A6] to-[#0D9488] shadow-[0_8px_18px_-4px_rgba(20,184,166,0.65)]',
          action: 'section',
          sectionId: 'dispensasi',
        },
        {
          id: 'scan',
          label: 'Scan QR',
          icon: 'qr-code',
          circleClass:
            'bg-gradient-to-br from-[#F43F5E] to-[#E11D48] shadow-[0_8px_18px_-4px_rgba(244,63,94,0.65)]',
          action: 'section',
          sectionId: 'scan',
        },
        {
          id: 'reporting',
          label: 'Reporting',
          icon: 'activity',
          circleClass:
            'bg-gradient-to-br from-[#0EA5E9] to-[#0284C7] shadow-[0_8px_18px_-4px_rgba(14,165,233,0.65)]',
          action: 'section',
          sectionId: 'reporting',
        },
        {
          id: 'users',
          label: 'User',
          icon: 'users',
          circleClass:
            'bg-gradient-to-br from-[#8B5CF6] to-[#7C3AED] shadow-[0_8px_18px_-4px_rgba(139,92,246,0.65)]',
          action: 'section',
          sectionId: 'users',
        },
        {
          id: 'children',
          label: 'Anak',
          icon: 'users',
          circleClass:
            'bg-gradient-to-br from-[#EC4899] to-[#DB2777] shadow-[0_8px_18px_-4px_rgba(236,72,153,0.65)]',
          action: 'section',
          sectionId: 'children',
        },
        {
          id: 'akun',
          label: 'Profil',
          icon: 'user',
          circleClass:
            'bg-gradient-to-br from-[#F59E0B] to-[#D97706] shadow-[0_8px_18px_-4px_rgba(245,158,11,0.65)]',
          action: 'section',
          sectionId: 'akun',
        },
        {
          id: 'password',
          label: 'Password',
          icon: 'lock',
          circleClass:
            'bg-gradient-to-br from-[#6366F1] to-[#4F46E5] shadow-[0_8px_18px_-4px_rgba(99,102,241,0.65)]',
          action: 'password',
        },
        {
          id: 'logout',
          label: 'Keluar',
          icon: 'log-out',
          circleClass:
            'bg-gradient-to-br from-[#64748B] to-[#475569] shadow-[0_8px_18px_-4px_rgba(100,116,139,0.55)]',
          action: 'logout',
        },
      ];
    }

    return [
      {
        id: 'informasi',
        label: 'Family Informasi',
        icon: 'book-open',
        circleClass:
          'bg-gradient-to-br from-[#F59E0B] to-[#D97706] shadow-[0_8px_18px_-4px_rgba(245,158,11,0.65)]',
        action: 'section',
        sectionId: 'informasi',
      },
      {
        id: 'batch',
        label: 'Jadwal',
        icon: 'layers',
        circleClass:
          'bg-gradient-to-br from-[#0EA5E9] to-[#0284C7] shadow-[0_8px_18px_-4px_rgba(14,165,233,0.65)]',
        action: 'section',
        sectionId: 'batch',
      },
      {
        id: 'rundown',
        label: 'Rundown',
        icon: 'calendar',
        circleClass:
          'bg-gradient-to-br from-[#F97316] to-[#EA580C] shadow-[0_8px_18px_-4px_rgba(249,115,22,0.65)]',
        action: 'section',
        sectionId: 'rundown',
      },
      {
        id: 'dispensasi',
        label: 'Dispensasi',
        icon: 'file-text',
        circleClass:
          'bg-gradient-to-br from-[#14B8A6] to-[#0D9488] shadow-[0_8px_18px_-4px_rgba(20,184,166,0.65)]',
        action: 'section',
        sectionId: 'dispensasi',
      },
      {
        id: 'qr',
        label: 'QR Saya',
        icon: 'qr-code',
        circleClass:
          'bg-gradient-to-br from-[#F43F5E] to-[#E11D48] shadow-[0_8px_18px_-4px_rgba(244,63,94,0.65)]',
        action: 'section',
        sectionId: 'qr',
      },
      {
        id: 'akun',
        label: 'Profil',
        icon: 'user',
        circleClass:
          'bg-gradient-to-br from-[#8B5CF6] to-[#7C3AED] shadow-[0_8px_18px_-4px_rgba(139,92,246,0.65)]',
        action: 'section',
        sectionId: 'akun',
      },
      {
        id: 'password',
        label: 'Password',
        icon: 'lock',
        circleClass:
          'bg-gradient-to-br from-[#6366F1] to-[#4F46E5] shadow-[0_8px_18px_-4px_rgba(99,102,241,0.65)]',
        action: 'password',
      },
      {
        id: 'sos',
        label: 'SOS Panitia',
        icon: 'phone-call',
        circleClass:
          'bg-gradient-to-br from-[#EF4444] to-[#B91C1C] shadow-[0_8px_18px_-4px_rgba(239,68,68,0.7)]',
        action: 'section',
        sectionId: 'sos',
      },
    ];
  });

  handleTileClick(item: MobileMenuTile): void {
    if (item.action === 'section' && item.sectionId) {
      this.state.setSection(item.sectionId);
    } else if (item.action === 'password') {
      void this.router.navigateByUrl('/change-password');
    } else if (item.action === 'refresh') {
      this.state.loadMeRundown();
      this.state.loadMeFamily();
    } else if (item.action === 'logout') {
      this.logoutRequested.emit();
    }
  }
}
