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
