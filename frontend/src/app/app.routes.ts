import { Routes } from '@angular/router';
import { adminAuthGuard } from './core/guards/admin-auth.guard';

export const routes: Routes = [
  {
    path: 'admin/login',
    loadComponent: () =>
      import('./admin/login/admin-login.component').then(
        (m) => m.AdminLoginComponent,
      ),
  },
  {
    path: 'admin',
    canActivate: [adminAuthGuard],
    loadComponent: () =>
      import('./admin/layout/admin-shell.component').then(
        (m) => m.AdminShellComponent,
      ),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./admin/dashboard/admin-dashboard-shell.component').then(
            (m) => m.AdminDashboardShellComponent,
          ),
      },
    ],
  },
  {
    path: '',
    loadComponent: () =>
      import('./public/layout/public-shell.component').then(
        (m) => m.PublicShellComponent,
      ),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./public/home/public-home-shell.component').then(
            (m) => m.PublicHomeShellComponent,
          ),
      },
      {
        path: 'batches',
        data: {
          title: 'All Batches',
          description:
            'Katalog seluruh Batch dan Sub-batch yang dipublikasikan akan tersedia pada Stage 5.',
          icon: 'grid',
        },
        loadComponent: () =>
          import('./public/shared/public-section-placeholder.component').then(
            (m) => m.PublicSectionPlaceholderComponent,
          ),
      },
      {
        path: 'information',
        data: {
          title: 'Event Information',
          description:
            'Informasi umum, FAQ, tata tertib, dan kontak resmi akan tersedia pada Stage 4 & 5.',
          icon: 'info',
        },
        loadComponent: () =>
          import('./public/shared/public-section-placeholder.component').then(
            (m) => m.PublicSectionPlaceholderComponent,
          ),
      },
      {
        path: 'activities',
        data: {
          title: 'Aktivitas Acara',
          description:
            'Daftar aktivitas per Batch dan Sub-batch akan tersedia pada Stage 4 & 5.',
          icon: 'sparkles',
        },
        loadComponent: () =>
          import('./public/shared/public-section-placeholder.component').then(
            (m) => m.PublicSectionPlaceholderComponent,
          ),
      },
      {
        path: 'my-schedule',
        data: {
          title: 'My Sub-batch / Jadwal Saya',
          description:
            'Login peserta menggunakan Participant Code + PIN dan tampilan jadwal pribadi akan tersedia pada Stage 3 & 5.',
          icon: 'user',
        },
        loadComponent: () =>
          import('./public/shared/public-section-placeholder.component').then(
            (m) => m.PublicSectionPlaceholderComponent,
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
