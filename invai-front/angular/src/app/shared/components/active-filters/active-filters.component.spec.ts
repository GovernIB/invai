import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActiveFilterChip } from '@models/active-filter.model';
import { ActiveFiltersComponent } from './active-filters.component';

@Component({
  standalone: true,
  imports: [ActiveFiltersComponent],
  // The toolbar before the chips and the table after them, as in the lists.
  template: `
    <button type="button">Filtres</button>
    <app-active-filters [chips]="chips()" (remove)="onRemove($event)" />
    <div aria-hidden="true"><button type="button">Amagat</button></div>
    <button type="button" disabled>Desactivat</button>
    <span id="table-header" tabindex="0">Nom</span>
  `,
})
class HostComponent {
  readonly chips = signal<ActiveFilterChip[]>([]);
  readonly removed: string[] = [];

  // The owner clears the filter and searches again at once, as the lists do.
  onRemove(key: string): void {
    this.removed.push(key);
    this.chips.update((chips) => chips.filter((chip) => chip.key !== key));
  }
}

describe('ActiveFiltersComponent', () => {
  const chips: ActiveFilterChip[] = [
    { key: 'categoryIds', label: 'Categories', values: ['Habitatge i Territori'], removable: true },
    { key: 'status', label: 'Estat', values: ['Actiu'], removable: true },
    { key: 'incomplete', label: 'Dades incompletes', values: [], removable: true },
  ];

  function render(initial: ActiveFilterChip[] = chips) {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.chips.set(initial);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    return { fixture, element, host: fixture.componentInstance };
  }

  const chipTexts = (element: HTMLElement) =>
    [...element.querySelectorAll('.active-filters__text')].map((text) =>
      text.textContent!.replace(/\s+/g, ' ').trim(),
    );

  it('lists each applied filter with its values in a group named by its visible title', () => {
    const { element } = render();

    const group = element.querySelector('[role="group"]')!;
    const title = element.querySelector(`#${group.getAttribute('aria-labelledby')}`);
    expect(title?.textContent?.trim()).toBe('Filtres aplicats');
    expect(group.querySelectorAll('ul > li')).toHaveLength(3);
    expect(chipTexts(element)).toEqual([
      'Categories: Habitatge i Territori',
      'Estat: Actiu',
      'Dades incompletes',
    ]);
  });

  it('names each remove button after the filter it takes out', () => {
    const { element } = render();

    const buttons = [...element.querySelectorAll<HTMLButtonElement>('app-active-filters button')];
    expect(buttons.map((button) => button.type)).toEqual(['button', 'button', 'button']);
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Treu el filtre Categories: Habitatge i Territori',
      'Treu el filtre Estat: Actiu',
      'Treu el filtre Dades incompletes',
    ]);
    expect(buttons[0].querySelector('i')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('counts the values beyond the third and still reads all of them', () => {
    const { element } = render([
      { key: 'serverIds', label: 'Servidors', values: ['A', 'B', 'C', 'D', 'E'], removable: true },
    ]);

    expect(element.querySelector('.active-filters__value')?.textContent).toBe('A, B, C');
    const more = element.querySelector('.active-filters__more')!;
    expect(more.textContent).toBe('+2');
    expect(more.getAttribute('aria-hidden')).toBe('true');
    expect(element.querySelector('.active-filters__text .sr-only')?.textContent).toBe(', D, E');
    expect(element.querySelector('li')?.getAttribute('title')).toBe('Servidors: A, B, C, D, E');
    expect(element.querySelector('app-active-filters button')?.getAttribute('aria-label')).toBe(
      'Treu el filtre Servidors: A, B, C, D, E',
    );
  });

  it('emits the key of the removed filter and announces it', async () => {
    const { fixture, element, host } = render();

    element.querySelectorAll<HTMLButtonElement>('app-active-filters button')[1].click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.removed).toEqual(['status']);
    expect(element.querySelector('[role="status"]')?.textContent?.trim()).toBe(
      "S'ha tret el filtre Estat",
    );
  });

  it('moves focus to the chip that takes the place of the removed one', async () => {
    const { fixture, element } = render();

    element.querySelectorAll<HTMLButtonElement>('app-active-filters button')[1].click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Treu el filtre Dades incompletes',
    );
  });

  it('moves focus to the previous chip when the last one is removed', async () => {
    const { fixture, element } = render();

    element.querySelectorAll<HTMLButtonElement>('app-active-filters button')[2].click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Treu el filtre Estat: Actiu',
    );
  });

  it('shows nothing once the last chip goes, and takes focus to what follows it', async () => {
    const { fixture, element } = render([chips[1]]);

    element.querySelector<HTMLButtonElement>('app-active-filters button')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(element.querySelector('[role="group"]')).toBeNull();
    expect(element.querySelector('app-active-filters')?.textContent?.trim()).toBe(
      "S'ha tret el filtre Estat",
    );
    expect(document.activeElement).toBe(element.querySelector('#table-header'));
  });

  it('shows nothing when no filter applies', () => {
    const { element } = render([]);

    expect(element.querySelector('[role="group"]')).toBeNull();
    expect(element.querySelector('.active-filters__title')).toBeNull();
    expect(element.querySelector('app-active-filters [role="status"]')?.textContent).toBe('');
  });

  it('shows a filter the list cannot do without, with no button to take it out', async () => {
    const { fixture, element } = render([
      { ...chips[1], removable: false },
      chips[0],
    ]);

    expect(chipTexts(element)).toEqual(['Estat: Actiu', 'Categories: Habitatge i Territori']);
    const buttons = element.querySelectorAll<HTMLButtonElement>('app-active-filters button');
    expect(buttons).toHaveLength(1);
    expect(element.querySelector('li')?.querySelector('button')).toBeNull();

    buttons[0].click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(chipTexts(element)).toEqual(['Estat: Actiu']);
    expect(document.activeElement).toBe(element.querySelector('#table-header'));
  });
});
