import { Component, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { BreadcrumbService } from '@core/components/breadcrumbs/breadcrumb.service';
import { BehaviorSubject } from 'rxjs';

import { AdministrativeUnit, AdministrativeUnitDetail } from '../../administrative-units.model';
import { AdministrativeUnitApplications } from '../../components/administrative-unit-applications/administrative-unit-applications';
import { AdministrativeUnitDetailPage, departmentOf } from './administrative-unit-detail';
import {
  ADMINISTRATIVE_UNIT_DETAIL_RESOLVE_KEY,
  AdministrativeUnitDetailResolvedData,
} from './administrative-unit-detail.resolver';

@Component({ selector: 'app-administrative-unit-applications', template: '' })
class AdministrativeUnitApplicationsStub {
  title = input<string>();
  unitCode = input<string>();
  initialPage = input<unknown>();
  initialLoadFailed = input<boolean>();
  options = input<unknown>();
  infrastructureOptions = input<unknown>();
}

const unit = (code: string, name: string, level: number, version = 1): AdministrativeUnit => ({
  code,
  name,
  parentCode: null,
  level,
  version,
  state: { code: 'V', name: 'Vigent' },
});
const GOVERN = unit('A04003003', 'Govern de les Illes Balears', 1);
const CONSELLERIA = unit('A04031579', 'Conselleria de Medi Ambient i Territori', 2);
const DIRECCIO = unit('A04032001', 'Direcció General de Medi Natural', 3, 2);
const BIT: AdministrativeUnitDetail = {
  ...unit('A04019281', 'Fundació Bit', 4),
  parentCode: DIRECCIO.code,
  ancestors: [GOVERN, CONSELLERIA, DIRECCIO],
  children: [],
};

function resolved(overrides: Partial<AdministrativeUnitDetailResolvedData> = {}) {
  return {
    code: BIT.code,
    unit: BIT,
    applications: null,
    applicationsLoadFailed: false,
    options: { categories: [], informationSystems: [], scopes: [], commissions: [] },
    infrastructureOptions: { servers: [], databases: [], environments: [] },
    ...overrides,
  } satisfies AdministrativeUnitDetailResolvedData;
}

describe('AdministrativeUnitDetailPage', () => {
  let fixture: ComponentFixture<AdministrativeUnitDetailPage>;
  let data: BehaviorSubject<Record<string, unknown>>;
  const navigate = vi.fn();
  const breadcrumbs = { setCustomBreadcrumbs: vi.fn(), clear: vi.fn() };

  const root = () => fixture.nativeElement as HTMLElement;
  const text = (element: Element | null | undefined) =>
    element?.textContent?.replace(/\s+/g, ' ').trim();
  // Every term of the page with its value, as a screen reader reads them (hidden text included).
  const fields = () =>
    [...root().querySelectorAll('dt')].map((term) => [text(term), text(term.nextElementSibling)]);

  async function render(value = resolved()): Promise<void> {
    data = new BehaviorSubject<Record<string, unknown>>({
      [ADMINISTRATIVE_UNIT_DETAIL_RESOLVE_KEY]: value,
    });
    await TestBed.configureTestingModule({
      imports: [AdministrativeUnitDetailPage],
      providers: [
        { provide: ActivatedRoute, useValue: { data } },
        { provide: Router, useValue: { navigate } },
        { provide: BreadcrumbService, useValue: breadcrumbs },
      ],
    })
      .overrideComponent(AdministrativeUnitDetailPage, {
        remove: { imports: [AdministrativeUnitApplications] },
        add: { imports: [AdministrativeUnitApplicationsStub] },
      })
      .compileComponents();
    fixture = TestBed.createComponent(AdministrativeUnitDetailPage);
    fixture.detectChanges();
  }

  beforeEach(() => {
    navigate.mockReset();
    breadcrumbs.setCustomBreadcrumbs.mockReset();
    breadcrumbs.clear.mockReset();
  });

  it('titles the page with the unit name and shows its basic data and hierarchy', async () => {
    await render();

    expect(text(root().querySelector('h1'))).toBe('Fundació Bit');
    expect([...root().querySelectorAll('h2')].map(text)).toEqual(['Dades bàsiques', 'Jerarquia']);
    expect(fields()).toEqual([
      ['Codi', 'A04019281 v1versió 1'],
      ['Denominació', 'Fundació Bit'],
      ['Estat', 'Vigent'],
      ['Nivell jeràrquic', '4'],
      ['Unitat orgànica arrel', 'A04031579 v1versió 1 - Conselleria de Medi Ambient i Territori'],
      ['Unitat orgànica superior', 'A04032001 v2versió 2 - Direcció General de Medi Natural'],
    ]);
    expect(root().querySelector('dd .invai-status-tag--active')).not.toBeNull();
    expect(
      root().querySelector('.administrative-unit-detail__version')?.getAttribute('aria-hidden'),
    ).toBe('true');
  });

  it('hands the applications section the unit and its resolved first page', async () => {
    const page = { content: [], totalElements: 0 };
    await render(resolved({ applications: page as never, applicationsLoadFailed: true }));

    const section = fixture.debugElement.query(By.directive(AdministrativeUnitApplicationsStub))
      .componentInstance as AdministrativeUnitApplicationsStub;
    expect(section.title()).toBe('Aplicacions associades');
    expect(section.unitCode()).toBe('A04019281');
    expect(section.initialPage()).toBe(page);
    expect(section.initialLoadFailed()).toBe(true);
  });

  it('puts the unit code and version in the breadcrumbs, under the list, and clears them on leave', async () => {
    await render();

    expect(breadcrumbs.setCustomBreadcrumbs).toHaveBeenLastCalledWith([
      { label: 'Manteniments', routerLink: ['/', 'manteniments'] },
      { label: 'Ut. Orgànica', routerLink: ['/', 'manteniments', 'unitats-organiques'] },
      { label: 'A04019281 v1' },
    ]);

    fixture.destroy();
    expect(breadcrumbs.clear).toHaveBeenCalledOnce();
  });

  it('goes back to the tree of units', async () => {
    await render();

    const tree = [...root().querySelectorAll<HTMLButtonElement>('button')].find(
      (button) => text(button) === "Arbre d'unitats orgàniques",
    )!;
    tree.click();

    expect(navigate).toHaveBeenCalledWith(['/', 'manteniments', 'unitats-organiques']);
  });

  it('shows the root with itself as root unit and no superior unit', async () => {
    await render(resolved({ code: GOVERN.code, unit: { ...GOVERN, ancestors: [], children: [] } }));

    expect(fields().slice(3)).toEqual([
      ['Nivell jeràrquic', '1'],
      ['Unitat orgànica arrel', 'A04003003 v1versió 1 - Govern de les Illes Balears'],
      ['Unitat orgànica superior', 'Cap'],
    ]);
  });

  it('reports a unit that could not be read, keeping the way back', async () => {
    await render(resolved({ code: 'NOT-A-UNIT', unit: null }));

    expect(text(root().querySelector('h1'))).toBe('Unitat orgànica');
    expect(text(root().querySelector('[role="alert"]'))).toBe(
      "No s'ha pogut carregar la unitat orgànica.",
    );
    expect(root().querySelector('dl, app-administrative-unit-applications')).toBeNull();
    expect(breadcrumbs.setCustomBreadcrumbs).toHaveBeenLastCalledWith([
      expect.anything(),
      expect.anything(),
      { label: 'NOT-A-UNIT' },
    ]);
    expect(root().querySelector('button')?.textContent).toContain("Arbre d'unitats orgàniques");
  });

  it('follows the route to another unit', async () => {
    await render();

    data.next({
      [ADMINISTRATIVE_UNIT_DETAIL_RESOLVE_KEY]: resolved({
        code: DIRECCIO.code,
        unit: { ...DIRECCIO, ancestors: [GOVERN, CONSELLERIA], children: [] },
      }),
    });
    fixture.detectChanges();

    expect(text(root().querySelector('h1'))).toBe('Direcció General de Medi Natural');
    expect(breadcrumbs.setCustomBreadcrumbs).toHaveBeenLastCalledWith([
      expect.anything(),
      expect.anything(),
      { label: 'A04032001 v2' },
    ]);
  });
});

describe('departmentOf', () => {
  it('is the level-2 ancestor of a deeper unit, and the unit itself from level 2 up', () => {
    expect(departmentOf(BIT)).toBe(CONSELLERIA);
    const conselleria = { ...CONSELLERIA, ancestors: [GOVERN], children: [] };
    expect(departmentOf(conselleria)).toBe(conselleria);
    expect(departmentOf({ ...BIT, ancestors: [GOVERN] })).toBeNull();
  });
});
