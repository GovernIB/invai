import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  AdministrativeUnitSync,
  AdministrativeUnitSyncResult,
  AdministrativeUnitSyncType,
} from '../../administrative-units.model';
import { AdministrativeUnitsSyncSummary } from './administrative-units-sync-summary';

const LAST: AdministrativeUnitSync = {
  id: 7,
  type: AdministrativeUnitSyncType.MANUAL,
  startedAt: '2026-11-26T16:45:12',
  finishedAt: '2026-11-26T16:45:40',
  result: AdministrativeUnitSyncResult.OK,
  failureReason: null,
  addedCount: 0,
  modifiedCount: 3,
  removedCount: 1,
  executedBy: 'u12345',
};

describe('AdministrativeUnitsSyncSummary', () => {
  let fixture: ComponentFixture<AdministrativeUnitsSyncSummary>;
  const root = () => fixture.nativeElement as HTMLElement;
  const text = (element: Element | null | undefined) =>
    element?.textContent?.replace(/\s+/g, ' ').trim();
  const lastLine = () => root().querySelector('.administrative-units-sync-summary__last');

  function render(last: AdministrativeUnitSync | null, loadFailed = false): void {
    fixture.componentRef.setInput('last', last);
    fixture.componentRef.setInput('loadFailed', loadFailed);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdministrativeUnitsSyncSummary],
    }).compileComponents();
    fixture = TestBed.createComponent(AdministrativeUnitsSyncSummary);
  });

  it('explains the synchronization under its own heading', () => {
    render(LAST);

    const section = root().querySelector('section')!;
    const heading = section.querySelector('h2')!;
    expect(text(heading)).toBe('Sincronització amb DIR3CAIB');
    expect(section.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(
      [...section.querySelectorAll('p:not(.administrative-units-sync-summary__last)')].map(text),
    ).toEqual([
      'Invai treballa amb una còpia local de les unitats orgàniques del directori comú DIR3CAIB. ' +
        'La sincronització compara aquesta còpia amb DIR3CAIB i hi aplica els canvis: unitats noves, ' +
        'unitats modificades (denominació, unitat superior, estat…) i unitats que DIR3CAIB ja no té.',
      "És important tenir-la al dia perquè les aplicacions s'assignen a aquestes unitats: amb una " +
        "còpia antiga, el selector d'unitats pot oferir unitats extingides i no oferir les noves.",
    ]);
  });

  it('dates the last run and tells its result in words', () => {
    render(LAST);

    expect(text(lastLine())).toBe('Última sincronització: 26/11/2026 16:45 Correcta');
    expect(lastLine()?.querySelector('time')?.getAttribute('datetime')).toBe('2026-11-26T16:45:12');
    expect(lastLine()?.querySelector('.invai-status-tag--active')).not.toBeNull();

    render({ ...LAST, result: AdministrativeUnitSyncResult.KO });
    expect(text(lastLine())).toBe('Última sincronització: 26/11/2026 16:45 Fallida');
    expect(lastLine()?.querySelector('.invai-status-tag--active')).toBeNull();
  });

  it('tells when no run has been made or the last one could not be read', () => {
    render(null);
    expect(text(lastLine())).toBe("Encara no s'ha fet cap sincronització.");

    render(null, true);
    expect(text(lastLine())).toBe("No s'ha pogut consultar l'última sincronització.");
  });

  describe('sync button', () => {
    const button = () =>
      root().querySelector<HTMLButtonElement>('.administrative-units-sync-summary__header button')!;
    const status = () => root().querySelector('[role="status"]');

    it('asks its owner for a run', () => {
      render(LAST);
      const requested = vi.fn();
      fixture.componentInstance.synchronize.subscribe(requested);

      expect(text(button())).toBe('Sincronitzar ara');
      expect(button().querySelector('.pi-spin')).toBeNull();
      expect(text(status())).toBe('');
      button().click();

      expect(requested).toHaveBeenCalledTimes(1);
    });

    it('spins its sync icon while the run goes on, busy and announced once', () => {
      render(LAST);
      fixture.componentRef.setInput('synchronizing', true);
      fixture.detectChanges();

      const icon = button().querySelector('.p-button-loading-icon');
      expect(icon?.classList).toContain('pi-sync');
      expect(icon?.classList).toContain('pi-spin');
      expect(icon?.getAttribute('aria-hidden')).toBe('true');
      expect(text(button())).toBe('Sincronitzant…');
      expect(button().disabled).toBe(true);
      expect(text(status())).toBe(
        'Sincronitzant les unitats orgàniques amb DIR3CAIB. Pot tardar uns segons.',
      );
    });
  });
});
