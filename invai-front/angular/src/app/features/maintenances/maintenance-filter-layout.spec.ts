import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormBuilder, FormGroup } from '@angular/forms';
import { searchFilterDesktopRows } from '@components/search-filters/search-filter-grid.testing';

import { CategoryFiltersForm } from '@features/categories/components/category-filters-form/category-filters-form';
import { createCategoryFiltersForm } from '@features/categories/forms/category-filters-form.factory';
import { CommissionFiltersForm } from '@features/commissions/components/commission-filters-form/commission-filters-form';
import { createCommissionFiltersForm } from '@features/commissions/forms/commission-filters-form.factory';
import { DocumentCategoryFiltersForm } from '@features/document-categories/components/document-category-filters-form/document-category-filters-form';
import { createDocumentCategoryFiltersForm } from '@features/document-categories/forms/document-category-filters-form.factory';
import { EnvironmentFiltersForm } from '@features/environments/components/environment-filters-form/environment-filters-form';
import { createEnvironmentFiltersForm } from '@features/environments/forms/environment-filters-form.factory';
import { ExternalSystemFiltersForm } from '@features/external-systems/components/external-system-filters-form/external-system-filters-form';
import { createExternalSystemFiltersForm } from '@features/external-systems/forms/external-system-filters-form.factory';
import { FieldFiltersForm } from '@features/fields/components/field-filters-form/field-filters-form';
import { createFieldFiltersForm } from '@features/fields/forms/field-filters-form.factory';
import { LayerFiltersForm } from '@features/layers/components/layer-filters-form/layer-filters-form';
import { createLayerFiltersForm } from '@features/layers/forms/layer-filters-form.factory';
import { AccessibilityResourceFilters } from '@features/maintenances/accessibility/components/accessibility-resource-filters/accessibility-resource-filters';
import { createAccessibilityResourceFiltersForm } from '@features/maintenances/accessibility/forms/accessibility-resource-forms.factory';
import { ResponsibleAuthorizationFiltersForm } from '@features/maintenances/responsibles/components/responsible-authorization-filters-form/responsible-authorization-filters-form';
import { ResponsibleNameFiltersForm } from '@features/maintenances/responsibles/components/responsible-name-filters-form/responsible-name-filters-form';
import { ResponsiblePersonFiltersForm } from '@features/maintenances/responsibles/components/responsible-person-filters-form/responsible-person-filters-form';
import {
  createResponsibleAuthorizationFiltersForm,
  createResponsibleCompanyFiltersForm,
  createResponsiblePersonFiltersForm,
} from '@features/maintenances/responsibles/forms/responsible-forms.factory';
import { SecurityResourceFilters } from '@features/maintenances/security/components/security-resource-filters/security-resource-filters';
import { createSecurityResourceFiltersForm } from '@features/maintenances/security/forms/security-resource-forms.factory';
import { RoleFiltersForm } from '@features/roles/components/role-filters-form/role-filters-form';
import { createRoleFiltersForm } from '@features/roles/forms/role-filters-form.factory';
import { SystemTypeFiltersForm } from '@features/system-types/components/system-type-filters-form/system-type-filters-form';
import { createSystemTypeFiltersForm } from '@features/system-types/forms/system-type-filters-form.factory';
import { DatabaseFiltersForm } from '@features/systems/components/database-filters-form/database-filters-form';
import { DatabaseVendorFiltersForm } from '@features/systems/components/database-vendor-filters-form/database-vendor-filters-form';
import { PhysicalServerFiltersForm } from '@features/systems/components/physical-server-filters-form/physical-server-filters-form';
import { ServerFiltersForm } from '@features/systems/components/server-filters-form/server-filters-form';
import { createDatabaseFiltersForm } from '@features/systems/forms/database-filters-form.factory';
import { createDatabaseVendorFiltersForm } from '@features/systems/forms/database-vendor-filters-form.factory';
import { createPhysicalServerFiltersForm } from '@features/systems/forms/physical-server-filters-form.factory';
import { createServerFiltersForm } from '@features/systems/forms/server-filters-form.factory';
import { TechnologyFiltersForm } from '@features/technologies/components/technology-filters-form/technology-filters-form';
import { createTechnologyFiltersForm } from '@features/technologies/forms/technology-filters-form.factory';

interface FilterPanel {
  name: string;
  component: Type<unknown>;
  createForm: (formBuilder: FormBuilder) => FormGroup;
  inputs?: Record<string, unknown>;
  /** The panel translates its own labels instead of taking them from its page. */
  ownLabels?: boolean;
  /** Desktop rows, for the panels whose layout was worked out field by field. */
  rows?: number[][];
}

// Every label reads as its key, so a panel renders without its page.
const labels = new Proxy(
  {},
  { get: (_target, key) => (typeof key === 'string' ? key : undefined) },
);

const PANELS: FilterPanel[] = [
  { name: 'Categories', component: CategoryFiltersForm, createForm: createCategoryFiltersForm },
  {
    name: "Tipus d'aplicació",
    component: SystemTypeFiltersForm,
    createForm: createSystemTypeFiltersForm,
  },
  {
    name: 'Entorns',
    component: EnvironmentFiltersForm,
    createForm: createEnvironmentFiltersForm,
    rows: [[2, 4, 4, 2]],
  },
  { name: 'Àmbits', component: FieldFiltersForm, createForm: createFieldFiltersForm },
  {
    name: 'Comissió informàtica',
    component: CommissionFiltersForm,
    createForm: createCommissionFiltersForm,
    rows: [
      [6, 6],
      [2, 4, 2, 2, 2],
    ],
  },
  {
    name: 'Servidors',
    component: ServerFiltersForm,
    createForm: createServerFiltersForm,
    inputs: { serverOptions: [] },
    rows: [[4, 4, 2, 2]],
  },
  {
    name: 'Bases de dades',
    component: DatabaseFiltersForm,
    createForm: createDatabaseFiltersForm,
    inputs: { serverOptions: [], databaseTypeOptions: [] },
    rows: [[4, 4, 2, 2]],
  },
  {
    name: 'Proveïdors de bases de dades',
    component: DatabaseVendorFiltersForm,
    createForm: createDatabaseVendorFiltersForm,
    ownLabels: true,
  },
  {
    name: 'Servidors físics',
    component: PhysicalServerFiltersForm,
    createForm: createPhysicalServerFiltersForm,
    inputs: { environmentOptions: [] },
    ownLabels: true,
  },
  { name: 'Rols', component: RoleFiltersForm, createForm: createRoleFiltersForm },
  { name: 'Capes', component: LayerFiltersForm, createForm: createLayerFiltersForm },
  {
    name: 'Tecnologies',
    component: TechnologyFiltersForm,
    createForm: createTechnologyFiltersForm,
    inputs: { layerOptions: [] },
  },
  {
    name: 'Categories de documents',
    component: DocumentCategoryFiltersForm,
    createForm: createDocumentCategoryFiltersForm,
  },
  {
    name: 'Sistemes externs',
    component: ExternalSystemFiltersForm,
    createForm: createExternalSystemFiltersForm,
    inputs: { companyOptions: [] },
  },
  {
    name: 'Accessibilitat',
    component: AccessibilityResourceFilters,
    createForm: createAccessibilityResourceFiltersForm,
    inputs: { bilingual: true, idPrefix: 'accessibility-filter' },
  },
  {
    name: 'Seguretat',
    component: SecurityResourceFilters,
    createForm: createSecurityResourceFiltersForm,
    inputs: { bilingual: true, idPrefix: 'security-filter' },
  },
  {
    name: 'Autoritzacions',
    component: ResponsibleAuthorizationFiltersForm,
    createForm: createResponsibleAuthorizationFiltersForm,
  },
  {
    name: 'Empreses',
    component: ResponsibleNameFiltersForm,
    createForm: createResponsibleCompanyFiltersForm,
    inputs: { idPrefix: 'responsible-companies-filter' },
    rows: [[5, 2, 2]],
  },
  {
    name: 'Persones',
    component: ResponsiblePersonFiltersForm,
    createForm: createResponsiblePersonFiltersForm,
    inputs: { companyOptions: [] },
    rows: [
      [4, 4, 4],
      [6, 4, 2],
    ],
  },
];

describe('maintenance filter panel layout', () => {
  async function renderGrid(panel: FilterPanel): Promise<Element> {
    await TestBed.configureTestingModule({ imports: [panel.component] }).compileComponents();
    const fixture = TestBed.createComponent(panel.component);
    fixture.componentRef.setInput('form', panel.createForm(TestBed.inject(FormBuilder)));
    const inputs = { ...(panel.ownLabels ? {} : { labels }), ...panel.inputs };
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector(
      '.invai-search-filter-grid--semantic',
    )!;
  }

  for (const panel of PANELS) {
    it(`closes the ${panel.name} panel with Estat and leaves no gap in a wrapped row`, async () => {
      const grid = await renderGrid(panel);
      const rows = searchFilterDesktopRows(grid);
      const total = (row: number[]) => row.reduce((sum, span) => sum + span, 0);

      expect(grid.lastElementChild?.querySelector('[formcontrolname="status"]')).not.toBeNull();
      if (rows.length > 1) {
        expect(rows.map(total)).toEqual(rows.map(() => 12));
      } else {
        expect(total(rows[0])).toBeLessThanOrEqual(12);
      }
      if (panel.rows) {
        expect(rows).toEqual(panel.rows);
      }
    });
  }
});
