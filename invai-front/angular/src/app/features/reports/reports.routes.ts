import { Routes } from '@angular/router';
import { HELP_TOPICS, helpTopic } from '@core/components/help-modal/help-topics';

import { REPORTS_RESOLVE_KEY, reportsResolver } from './pages/reports/reports.resolver';

export const REPORTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/reports/reports').then((m) => m.Reports),
    data: helpTopic(HELP_TOPICS.reportsApplications),
    resolve: {
      [REPORTS_RESOLVE_KEY]: reportsResolver,
    },
  },
];
