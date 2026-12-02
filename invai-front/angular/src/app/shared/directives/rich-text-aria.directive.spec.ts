import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { Editor } from 'primeng/editor';
import type { EditorInitEvent } from 'primeng/types/editor';
import { RichTextAria } from './rich-text-aria.directive';

@Component({
  standalone: true,
  imports: [Editor, ReactiveFormsModule, RichTextAria],
  template: `
    <p-editor
      [formControl]="control"
      [invalid]="invalid()"
      [appRichTextAria]="describedBy()"
      [appRichTextLabelledBy]="labelledBy()"
    />
  `,
})
class HostComponent {
  readonly control = new FormControl('');
  readonly invalid = signal(false);
  readonly describedBy = signal<string | null>(null);
  readonly labelledBy = signal<string | null>(null);
}

describe('RichTextAria', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

  const initQuill = () => {
    const editor = fixture.debugElement.query(By.directive(Editor)).injector.get(Editor);
    editor.onEditorInit.emit({ editor: { root } } as unknown as EditorInitEvent);
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    root = document.createElement('div');
    fixture.detectChanges();
  });

  it('exposes the invalid state and the visible error on the editable root', () => {
    initQuill();
    expect(root.hasAttribute('aria-invalid')).toBe(false);
    expect(root.hasAttribute('aria-describedby')).toBe(false);

    host.invalid.set(true);
    host.describedBy.set('observations-error');
    fixture.detectChanges();

    expect(root.getAttribute('aria-invalid')).toBe('true');
    expect(root.getAttribute('aria-describedby')).toBe('observations-error');

    host.invalid.set(false);
    host.describedBy.set(null);
    fixture.detectChanges();

    expect(root.hasAttribute('aria-invalid')).toBe(false);
    expect(root.hasAttribute('aria-describedby')).toBe(false);
  });

  it('applies a state set before Quill finished loading', () => {
    host.invalid.set(true);
    host.describedBy.set('observations-error');
    fixture.detectChanges();

    initQuill();

    expect(root.getAttribute('aria-invalid')).toBe('true');
    expect(root.getAttribute('aria-describedby')).toBe('observations-error');
  });

  it('labels the root as a multi-line textbox only when asked to', () => {
    initQuill();
    expect(root.hasAttribute('role')).toBe(false);

    host.labelledBy.set('observations-label');
    fixture.detectChanges();

    expect(root.getAttribute('role')).toBe('textbox');
    expect(root.getAttribute('aria-multiline')).toBe('true');
    expect(root.getAttribute('aria-labelledby')).toBe('observations-label');
  });

  describe('with the toolbar Quill builds', () => {
    let toolbar: HTMLElement;

    const label = (format: string) =>
      toolbar.querySelector<HTMLElement>(`.ql-picker.${format} .ql-picker-label`)!;
    const items = (format: string) =>
      Array.from(toolbar.querySelectorAll<HTMLElement>(`.ql-picker.${format} .ql-picker-item`));

    beforeEach(async () => {
      toolbar = fixture.nativeElement.querySelector('.p-editor-toolbar');
      await vi.waitFor(() => expect(toolbar.querySelector('.ql-picker-label')).not.toBeNull());
    });

    it('gives every toolbar command an accessible name', () => {
      const commands = Array.from(toolbar.querySelectorAll<HTMLElement>('button, [role="button"]'));

      expect(commands.length).toBeGreaterThan(70);
      expect(commands.filter((command) => !command.getAttribute('aria-label'))).toEqual([]);
    });

    it('names each picker after its purpose and current value, in the active locale', () => {
      expect(label('ql-header').getAttribute('aria-label')).toBe('Estil de paràgraf: Normal');
      expect(label('ql-font').getAttribute('aria-label')).toBe('Tipus de lletra: Sans serif');
      expect(label('ql-color').getAttribute('aria-label')).toBe('Color del text: #000000');
      expect(label('ql-background').getAttribute('aria-label')).toBe('Color de fons: #ffffff');
      expect(label('ql-align').getAttribute('aria-label')).toBe('Alineació: Esquerra');

      expect(items('ql-header').map((item) => item.getAttribute('aria-label'))).toEqual([
        'Títol',
        'Subtítol',
        'Normal',
      ]);
      expect(items('ql-align').map((item) => item.getAttribute('aria-label'))).toEqual([
        'Esquerra',
        'Centre',
        'Dreta',
        'Justificat',
      ]);
      expect(items('ql-color')[1].getAttribute('aria-label')).toBe('#e60000');
      expect(toolbar.querySelector('button.ql-bold')?.getAttribute('aria-label')).toBe('Negreta');
    });

    it('keeps the visible value and the name in sync with the chosen item', async () => {
      expect(label('ql-header').getAttribute('data-label')).toBe('Normal');
      expect(items('ql-font').map((item) => item.getAttribute('data-label'))).toEqual([
        'Sans serif',
        'Serif',
        'Monoespaiada',
      ]);

      items('ql-header')[0].click();

      await vi.waitFor(() =>
        expect(label('ql-header').getAttribute('aria-label')).toBe('Estil de paràgraf: Títol'),
      );
      expect(label('ql-header').getAttribute('data-label')).toBe('Títol');
    });
  });
});
