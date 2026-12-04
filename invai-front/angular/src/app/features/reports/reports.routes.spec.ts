import { HELP_TOPICS, helpTopic } from '@core/components/help-modal/help-topics';

import { REPORTS_ROUTES } from './reports.routes';

describe('REPORTS_ROUTES', () => {
  it('gives the report its help topic, so its header shows the help button', () => {
    expect(REPORTS_ROUTES[0].data).toEqual(
      expect.objectContaining(helpTopic(HELP_TOPICS.reportsApplications)),
    );
  });
});
