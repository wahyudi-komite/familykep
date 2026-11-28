import { Routes } from '@angular/router';
import { adminAuthGuard } from './core/guards/admin-auth.guard';
import { superAdminGuard } from './core/guards/super-admin.guard';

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
          import('./admin/dashboard/admin-dashboard.component').then(
            (m) => m.AdminDashboardComponent,
          ),
      },
      {
        path: 'batches',
        loadComponent: () =>
          import('./admin/batches/admin-batches.component').then(
            (m) => m.AdminBatchesComponent,
          ),
      },
      {
        path: 'active-control',
        loadComponent: () =>
          import('./admin/active-control/admin-active-control.component').then(
            (m) => m.AdminActiveControlComponent,
          ),
      },
      {
        path: 'participants',
        loadComponent: () =>
          import('./admin/participants/admin-participants.component').then(
            (m) => m.AdminParticipantsComponent,
          ),
      },
      {
        path: 'content',
        loadComponent: () =>
          import('./admin/content/admin-content.component').then(
            (m) => m.AdminContentComponent,
          ),
      },
      {
        path: 'media',
        loadComponent: () =>
          import('./admin/media/admin-media.component').then(
            (m) => m.AdminMediaComponent,
          ),
      },
      {
        path: 'settings',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./admin/settings/admin-settings.component').then(
            (m) => m.AdminSettingsComponent,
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
          import('./public/home/public-home.component').then(
            (m) => m.PublicHomeComponent,
          ),
      },
      {
        path: 'batches',
        loadComponent: () =>
          import('./public/batches/batches-list.component').then(
            (m) => m.BatchesListComponent,
          ),
      },
      {
        path: 'batches/:batchId',
        loadComponent: () =>
          import('./public/batches/batch-detail.component').then(
            (m) => m.BatchDetailComponent,
          ),
      },
      {
        path: 'sub-batches/:subBatchId',
        loadComponent: () =>
          import('./public/sub-batches/sub-batch-detail.component').then(
            (m) => m.SubBatchDetailComponent,
          ),
      },
      {
        path: 'information',
        loadComponent: () =>
          import('./public/information/public-information.component').then(
            (m) => m.PublicInformationComponent,
          ),
      },
      {
        path: 'activities',
        loadComponent: () =>
          import('./public/activities/public-activities.component').then(
            (m) => m.PublicActivitiesComponent,
          ),
      },
      {
        path: 'my-schedule',
        loadComponent: () =>
          import('./participant/my-schedule/my-schedule.component').then(
            (m) => m.MyScheduleComponent,
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
