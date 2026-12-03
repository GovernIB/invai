import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { HELP_TOPICS, helpTopic } from '@core/components/help-modal/help-topics';

import { routes } from '../../app.routes';
import {
  ADMINISTRATIVE_UNITS_LEGACY_ROUTES,
  ADMINISTRATIVE_UNITS_LIST_ROUTE,
  ADMINISTRATIVE_UNITS_PAGE_ROUTES,
} from './administrative-units.routes';
import { ADMINISTRATIVE_UNITS_ROUTES_LOC } from './administrative-units.routes.i18n';

@Component({ template: '' })
class Blank {}

describe('administrative units routes', () => {
  const pageData = (path: string) =>
    ADMINISTRATIVE_UNITS_PAGE_ROUTES.find((route) => route.path === path)?.data;

  it('gives each screen its own help topic, so its header shows the help button', () => {
    expect(ADMINISTRATIVE_UNITS_LIST_ROUTE.data).toEqual(
      expect.objectContaining(helpTopic(HELP_TOPICS.administrativeUnitsList)),
    );
    expect(
      pageData(`${ADMINISTRATIVE_UNITS_ROUTES_LOC.BASE}/${ADMINISTRATIVE_UNITS_ROUTES_LOC.SYNC}`),
    ).toEqual(expect.objectContaining(helpTopic(HELP_TOPICS.administrativeUnitsSync)));
    expect(pageData(`${ADMINISTRATIVE_UNITS_ROUTES_LOC.BASE}/:code`)).toEqual(
      expect.objectContaining(helpTopic(HELP_TOPICS.administrativeUnitDetail)),
    );
  });

  it('keeps the old top-level route only to redirect to the maintenances', () => {
    const appRoute = routes.find(({ path }) => path === ADMINISTRATIVE_UNITS_ROUTES_LOC.BASE);

    expect(appRoute?.loadChildren).toBeDefined();
    expect(appRoute?.data).toBeUndefined();
  });

  describe('previous URLs', () => {
    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          provideRouter([
            { path: 'unitats-organiques', children: ADMINISTRATIVE_UNITS_LEGACY_ROUTES },
            {
              path: 'manteniments',
              children: [
                { path: 'unitats-organiques', component: Blank },
                { path: 'unitats-organiques/sincronitzacio', component: Blank },
                { path: 'unitats-organiques/:code', component: Blank },
              ],
            },
          ]),
        ],
      });
    });

    it.each([
      ['/unitats-organiques', '/manteniments/unitats-organiques'],
      ['/unitats-organiques?search=salut', '/manteniments/unitats-organiques?search=salut'],
      ['/unitats-organiques/sincronitzacio', '/manteniments/unitats-organiques/sincronitzacio'],
      [
        '/unitats-organiques/A04019281#jerarquia',
        '/manteniments/unitats-organiques/A04019281#jerarquia',
      ],
    ])('take %s to %s', async (previous, current) => {
      const router = TestBed.inject(Router);

      expect(await router.navigateByUrl(previous)).toBe(true);
      expect(router.url).toBe(current);
    });
  });
});
