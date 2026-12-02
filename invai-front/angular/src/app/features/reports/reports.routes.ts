import { Routes } from '@angular/router';

import { REPORTS_RESOLVE_KEY, reportsResolver } from './pages/reports/reports.resolver';

export const REPORTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/reports/reports').then((m) => m.Reports),
    resolve: {
      [REPORTS_RESOLVE_KEY]: reportsResolver,
    },
  },
];
