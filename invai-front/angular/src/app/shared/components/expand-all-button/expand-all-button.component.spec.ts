import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExpandAllButtonComponent } from './expand-all-button.component';

describe('ExpandAllButtonComponent', () => {
  let fixture: ComponentFixture<ExpandAllButtonComponent>;

  const button = () => fixture.nativeElement.querySelector('button') as HTMLButtonElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(ExpandAllButtonComponent);
    fixture.componentRef.setInput('expandLabel', 'Desplega-ho tot');
    fixture.componentRef.setInput('collapseLabel', 'Plega-ho tot');
  });

  it('is named after unfolding while something is folded', () => {
    fixture.detectChanges();

    expect(button().getAttribute('aria-label')).toBe('Desplega-ho tot');
    expect(button().querySelector('.pi-angle-double-down')).not.toBeNull();
    expect(button().disabled).toBe(false);
    // Its name tells what pressing it does next, so it carries no expanded or pressed state.
    expect(button().hasAttribute('aria-expanded')).toBe(false);
    expect(button().hasAttribute('aria-pressed')).toBe(false);
  });

  it('is named after folding once everything is unfolded', () => {
    fixture.componentRef.setInput('expanded', true);
    fixture.detectChanges();

    expect(button().getAttribute('aria-label')).toBe('Plega-ho tot');
    expect(button().querySelector('.pi-angle-double-up')).not.toBeNull();
  });

  it('asks to toggle everything when pressed, and cannot be pressed with nothing to unfold', () => {
    const toggled = vi.fn();
    fixture.componentInstance.toggleAll.subscribe(toggled);
    fixture.detectChanges();

    button().click();
    expect(toggled).toHaveBeenCalledTimes(1);

    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    button().click();
    expect(button().disabled).toBe(true);
    expect(toggled).toHaveBeenCalledTimes(1);
  });
});
