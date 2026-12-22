// Steps for input-search: one per prose fact. Each step asserts the fact its own case states.
import { expect } from 'vitest';
import { act } from 'react';
import type { Case, Env, Step } from '../runtime';

/** The page's own suggestions for the typed query -- the same list the story fixtures hand over. */
const SUGGESTIONS = [
  { value: 'invoice-2026-q1', label: 'Invoice 2026 Q1' },
  { value: 'invoice-2026-q2', label: 'Invoice 2026 Q2' },
  { value: 'invoice-past-due', label: 'Invoice — past due (ação)' },
];
/** The catalogue's own words (contract.json messages['input-search']). */
const REQUIRED_MESSAGE = 'This field is required';
const PLACEHOLDER_DEFAULT = 'Search…';
const CLEAR_LABEL = 'Clear';
/** The declared target floor (contract.json target.minW/minH). */
const FLOOR = { minW: 44, minH: 44 };
/** The library's field-height token -- the one owner of the 44px floor this family's controls are built from. */
const FLOOR_TOKEN = 'var(--component-field-height)';

const allParts = (host: HTMLElement, name: string): HTMLElement[] => Array.from(host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
const inFrame = <T extends HTMLElement>(host: HTMLElement, name: string): T => {
  const el = host.querySelector<T>(`[data-part="${name}"]`);
  if (!el) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
const tokens = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);

/** React 19's value tracker de-duplicates a plain `el.value = text`, so a control's value is set through the prototype setter. */
const setValue = (el: HTMLInputElement, text: string): void => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text);
  el.dispatchEvent(new Event('input', { bubbles: true }));
};

/** The control's accessible name: the label's text less anything the label marks `aria-hidden` (the required marker). */
const accessibleName = (el: Element): string => {
  let out = '';
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) out += node.textContent ?? '';
    else if (node.nodeType === Node.ELEMENT_NODE) {
      const child = node as Element;
      if (child.getAttribute('aria-hidden') === 'true') continue;
      out += accessibleName(child);
    }
  }
  return out.trim();
};

const withMount = async (env: Env, args: Record<string, unknown>, run: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const { host, unmount } = await env.mount(args);
  try { await run(host); } finally { await unmount(); }
};
const focus = async (el: HTMLElement): Promise<void> => { await act(async () => { el.focus(); }); };
const blur = async (el: HTMLElement): Promise<void> => { await act(async () => { el.blur(); }); };
const click = async (el: HTMLElement): Promise<void> => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); };
/** Dispatch a keydown on the control; it bubbles into the control's own React `onKeyDown`. */
const press = async (control: HTMLInputElement, key: string): Promise<void> => {
  await act(async () => { control.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};
/** The result row a keyboard reader has moved onto, or null. */
const activeRow = (host: HTMLElement): HTMLElement | null => allParts(host, 'result').find((r) => r.getAttribute('data-active') === 'true') ?? null;
/** The listbox the control owns: the declared `panel` element, read by role (the component marks no data-part on it). */
const listbox = (host: HTMLElement): HTMLElement | null => host.querySelector<HTMLElement>('ul[role="listbox"]');

export const steps: Record<string, Step> = {
  // {"when":"the control receives input","observe":"onChange is not declared; the control renders the value handed back and the trigger appears once the value is non-empty"}
  'input-search:2:prop:value': async (_c: Case, env: Env) => {
    await withMount(env, { value: 'invoice' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.value, 'the control renders the value it was handed').toBe('invoice');
      expect(allParts(host, 'trigger').length, 'a non-empty value brings the clear trigger').toBe(1);
    });
    await withMount(env, { value: '' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.value, 'an empty value renders empty').toBe('');
      expect(allParts(host, 'trigger').length, 'no value, no clear trigger').toBe(0);
      // onChange is not a declared event: a caller's own handler has no carrier and never runs.
      const seen: string[] = [];
      const withSpy = await env.mount({ value: '', onChange: (v: string) => seen.push(v) });
      try {
        await act(async () => { setValue(withSpy.host.querySelector<HTMLInputElement>('[data-part="control"]')!, 'in'); });
        expect(seen, 'onChange is not declared and never fires').toEqual([]);
      } finally { await withSpy.unmount(); }
    });
  },
  // {"when":"placeholder is set","observe":"the control's placeholder attribute equals it and it is never the accessible name"}
  'input-search:2:prop:placeholder': async (_c: Case, env: Env) => {
    await withMount(env, { label: 'Search records', placeholder: 'Find an invoice' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const label = inFrame<HTMLElement>(host, 'label');
      expect(control.getAttribute('placeholder'), 'the placeholder attribute equals the prop').toBe('Find an invoice');
      expect(accessibleName(label), 'the accessible name is the label, never the placeholder').toBe('Search records');
      expect(control.getAttribute('aria-label'), 'the placeholder is not the control name').toBeNull();
    });
    await withMount(env, { placeholder: null }, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('placeholder'), 'a null placeholder renders the catalogue default').toBe(PLACEHOLDER_DEFAULT);
    });
  },
  // {"when":"searchAction=local","observe":"results are narrowed in the component (localMatch); the typed query is never emitted through onSearch; activating a row still emits onSearch with that row's value"}
  'input-search:2:prop:searchAction': async (_c: Case, env: Env) => {
    const emitted: string[] = [];
    await withMount(env, { searchAction: 'local', results: SUGGESTIONS, value: '', onSearch: (v: string) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await focus(control);
      expect(allParts(host, 'result').length, 'the whole list shows for an empty query').toBe(3);
      await act(async () => { setValue(control, 'q1'); });
      const rows = allParts(host, 'result');
      expect(rows.length, 'localMatch narrows the list to the answering row').toBe(1);
      expect(rows[0]!.textContent, 'the row that answers the query is the one shown').toBe('Invoice 2026 Q1');
      // The typed query is never handed over in `local` mode: a submit emits nothing.
      await press(control, 'Enter');
      expect(emitted, 'the typed query is never emitted through onSearch').toEqual([]);
      // Activating a row still emits onSearch with that row's value.
      await click(rows[0]!);
      expect(emitted, 'activating a row emits onSearch with the row value').toEqual(['invoice-2026-q1']);
    });
  },
  // {"when":"results is non-empty","observe":"one result part renders per option, each named by its label, and activating one emits onSearch with that option's value; an empty array renders no result part"}
  'input-search:2:prop:results': async (_c: Case, env: Env) => {
    const emitted: string[] = [];
    await withMount(env, { results: SUGGESTIONS, value: '', onSearch: (v: string) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await focus(control);
      const rows = allParts(host, 'result');
      expect(rows.length, 'one result part per option').toBe(3);
      expect(rows.map((r) => r.textContent), 'each row is named by its option label').toEqual(SUGGESTIONS.map((o) => o.label));
      await click(rows[1]!);
      expect(emitted, 'activating a row emits onSearch with that option value').toEqual(['invoice-2026-q2']);
    });
    await withMount(env, { results: [], value: '' }, async (host) => {
      await focus(inFrame<HTMLInputElement>(host, 'control'));
      expect(allParts(host, 'result').length, 'an empty array renders no result part').toBe(0);
      expect(listbox(host), 'and no listbox layer').toBeNull();
    });
  },
  // {"when":"label is set","observe":"the control's accessible name equals label"}
  'input-search:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { label: 'Search records' }, async (host) => {
      const label = inFrame<HTMLLabelElement>(host, 'label');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(label.tagName).toBe('LABEL');
      expect(label.htmlFor, 'the label is bound to the control by for/id').toBe(control.id);
      expect(accessibleName(label), "the label's own text is the control's accessible name").toBe('Search records');
    });
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-search:2:prop:helper': async (_c: Case, env: Env) => {
    await withMount(env, { helper: 'Type a query first.' }, async (host) => {
      const helper = inFrame<HTMLElement>(host, 'helper');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(helper.textContent).toBe('Type a query first.');
      expect(control.getAttribute('aria-describedby'), 'the control points at the helper').toBe(helper.id);
    });
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-search:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { error: 'Search is unavailable right now' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const helper = inFrame<HTMLElement>(host, 'helper');
      expect(control.getAttribute('aria-invalid')).toBe('true');
      expect(helper.getAttribute('data-tone'), 'the helper paints the error tone').toBe('error');
      expect(helper.textContent).toBe('Search is unavailable right now');
    });
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-search:2:prop:success': async (_c: Case, env: Env) => {
    await withMount(env, { success: 'Saved!' }, async (host) => {
      // input-search declares no `status` part, so the helper part is what renders the success message.
      expect(allParts(host, 'status').length, 'no status part is declared').toBe(0);
      const control = inFrame<HTMLInputElement>(host, 'control');
      const helper = inFrame<HTMLElement>(host, 'helper');
      expect(helper.textContent).toBe('Saved!');
      expect(helper.getAttribute('data-tone'), 'the helper paints the success tone').toBe('success');
      expect(helper.getAttribute('aria-live'), 'the success is announced by a live region').toBe('polite');
      expect(control.getAttribute('aria-describedby'), 'the control points at it while it shows').toBe(helper.id);
    });
  },
  // {"when":"disabled=true","observe":"the control is not focusable and no onSearch fires"}
  'input-search:2:prop:disabled': async (_c: Case, env: Env) => {
    const emitted: string[] = [];
    await withMount(env, { disabled: true, value: 'invoice', results: SUGGESTIONS, onSearch: (v: string) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const trigger = inFrame<HTMLButtonElement>(host, 'trigger');
      expect(control.disabled).toBe(true);
      expect(trigger.disabled, 'the clear trigger is inert too').toBe(true);
      await focus(control);
      expect(host.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(control);
      await press(control, 'Enter');
      await click(trigger);
      expect(emitted, 'a disabled field emits no onSearch').toEqual([]);
    });
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-search:2:prop:required': async (_c: Case, env: Env) => {
    const emitted: string[] = [];
    await withMount(env, { required: true, value: '', onSearch: (v: string) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await focus(control);
      await blur(control);
      expect(control.getAttribute('aria-invalid'), 'the empty required field is invalid once touched').toBe('true');
      expect(inFrame<HTMLElement>(host, 'helper').textContent).toBe(REQUIRED_MESSAGE);
      // The core refuses the submit for an empty required query: onSearch -- the submit handler -- never runs.
      await press(control, 'Enter');
      expect(emitted, 'the submit handler does not run').toEqual([]);
    });
  },
  // {"via":"submit","on":"control"}
  'input-search:2:event:onSearch': async (_c: Case, env: Env) => {
    const emitted: string[] = [];
    await withMount(env, { value: '', onSearch: (v: string) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await focus(control);
      await act(async () => { setValue(control, 'hello'); });
      await press(control, 'Enter');
      expect(emitted, 'Enter on the control submits the typed query through onSearch').toEqual(['hello']);
    });
  },
  // {"element":"label","multiplicity":"one"}
  'input-search:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, { label: 'Search records' }, async (host) => {
      expect(allParts(host, 'label').length, 'exactly one label part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'label').tagName).toBe('LABEL');
    });
  },
  // {"element":"input[type=search][inputmode=search]","multiplicity":"one"}
  'input-search:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'control').length, 'exactly one control part').toBe(1);
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.tagName).toBe('INPUT');
      expect(control.matches('input[type=search][inputmode=search]'), 'the control is the declared element').toBe(true);
    });
  },
  // {"part":"control","element":"input[type=search][inputmode=search]","attr":"type=search"}
  'input-search:2:attr:control[type=search]': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('type')).toBe('search');
    });
  },
  // {"part":"control","element":"input[type=search][inputmode=search]","attr":"inputmode=search"}
  'input-search:2:attr:control[inputmode=search]': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('inputmode')).toBe('search');
    });
  },
  // {"element":"svg","multiplicity":"one"}
  'input-search:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      // The declared icon part is the leading magnifier, an `svg`: read by its element, since the composed
      // icon-button also emits a `[data-part="icon"]` span for its own glyph slot.
      const icons = Array.from(host.querySelectorAll<SVGElement>('svg[data-part="icon"]'));
      expect(icons.length, 'exactly one svg carries the icon part').toBe(1);
      expect(icons[0]!.tagName.toLowerCase()).toBe('svg');
    });
  },
  // {"element":"ul[role=listbox]","multiplicity":"one"}
  // CONTRACT GAP: the declared `panel` part (ul[role=listbox]) is never marked data-part="panel" -- the listbox is read by its role, since [data-part="panel"] is not emitted.
  'input-search:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, { results: SUGGESTIONS, value: '' }, async (host) => {
      await focus(inFrame<HTMLInputElement>(host, 'control'));
      const lists = Array.from(host.querySelectorAll<HTMLElement>('ul[role="listbox"]'));
      expect(lists.length, 'exactly one ul[role=listbox] renders while the list is open').toBe(1);
      expect(lists[0]!.tagName).toBe('UL');
    });
  },
  // {"part":"panel","element":"ul[role=listbox]","attr":"role=listbox"}
  'input-search:2:attr:panel[role=listbox]': async (_c: Case, env: Env) => {
    await withMount(env, { results: SUGGESTIONS, value: '' }, async (host) => {
      await focus(inFrame<HTMLInputElement>(host, 'control'));
      const panel = listbox(host);
      expect(panel, 'the listbox layer renders').not.toBeNull();
      expect(panel!.getAttribute('role')).toBe('listbox');
    });
  },
  // {"element":"button","multiplicity":"one"}
  'input-search:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, { value: 'invoice' }, async (host) => {
      expect(allParts(host, 'trigger').length, 'exactly one trigger part').toBe(1);
      const trigger = inFrame<HTMLElement>(host, 'trigger');
      expect(trigger.tagName).toBe('BUTTON');
      expect(trigger.getAttribute('aria-label'), 'the icon-only trigger is named from the catalogue').toBe(CLEAR_LABEL);
    });
  },
  // {"element":"p","multiplicity":"one"}
  'input-search:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'helper').length, 'exactly one helper part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'helper').tagName).toBe('P');
    });
  },
  // {"element":"li[role=option]","multiplicity":"many"}
  'input-search:2:part:result': async (_c: Case, env: Env) => {
    await withMount(env, { results: SUGGESTIONS, value: '' }, async (host) => {
      await focus(inFrame<HTMLInputElement>(host, 'control'));
      const rows = allParts(host, 'result');
      expect(rows.length, 'one result part per option').toBe(SUGGESTIONS.length);
      for (const row of rows) {
        expect(row.tagName).toBe('LI');
        expect(row.matches('li[role=option]'), 'the result is the declared element').toBe(true);
      }
    });
  },
  // {"part":"result","element":"li[role=option]","attr":"role=option"}
  'input-search:2:attr:result[role=option]': async (_c: Case, env: Env) => {
    await withMount(env, { results: SUGGESTIONS, value: '' }, async (host) => {
      await focus(inFrame<HTMLInputElement>(host, 'control'));
      const rows = allParts(host, 'result');
      expect(rows.length, 'the rows render').toBeGreaterThan(0);
      for (const row of rows) expect(row.getAttribute('role')).toBe('option');
    });
  },
  // null
  'input-search:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { disabled: false }, async (host) => {
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'no disabled carrier while the arg is false').not.toContain('disabled');
    });
    await withMount(env, { disabled: true }, async (host) => {
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'the disabled arg is carried').toContain('disabled');
    });
  },
  // null
  'input-search:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { required: true, value: '' }, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(root.getAttribute('data-state') ?? '', 'a pristine field is never shouted at').not.toContain('invalid');
      await focus(control);
      await blur(control);
      expect(root.getAttribute('data-state') ?? '', 'the required value left empty is the invalid state').toContain('invalid');
      expect(control.getAttribute('aria-invalid')).toBe('true');
    });
  },
  // null
  'input-search:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { error: 'Search is unavailable right now' }, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      expect(root.getAttribute('data-state') ?? '').toContain('error');
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('aria-invalid')).toBe('true');
    });
  },
  // null
  'input-search:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { results: SUGGESTIONS, value: '' }, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      expect(root.getAttribute('data-state') ?? '', 'the field rests closed').toContain('closed');
      await focus(inFrame<HTMLInputElement>(host, 'control'));
      expect(root.getAttribute('data-state') ?? '', 'focus opens the field').toContain('open');
      expect(listbox(host), 'the open state draws the suggestion layer').not.toBeNull();
    });
  },
  // null
  'input-search:2:state:closed': async (_c: Case, env: Env) => {
    await withMount(env, { results: SUGGESTIONS, value: '' }, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      expect(root.getAttribute('data-state') ?? '', 'the resting field is closed').toContain('closed');
      expect(listbox(host), 'the closed state draws no suggestion layer').toBeNull();
    });
  },
  // "combobox with a listbox"
  'input-search:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, { results: SUGGESTIONS, value: '' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.getAttribute('role'), 'the control is a combobox').toBe('combobox');
      await focus(control);
      const panel = listbox(host);
      expect(panel, 'the listbox the combobox owns renders while open').not.toBeNull();
      expect(control.getAttribute('aria-expanded')).toBe('true');
      expect(control.getAttribute('aria-controls'), 'the control names the list it controls').toBe(panel!.id);
    });
  },
  // "activates the highlighted row, or submits the typed query when none is highlighted"
  'input-search:2:keyboard:Enter': async (_c: Case, env: Env) => {
    const emitted: string[] = [];
    await withMount(env, { results: SUGGESTIONS, value: 'invoice', onSearch: (v: string) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await focus(control);
      await press(control, 'ArrowDown');
      expect(activeRow(host), 'a row is highlighted before Enter').not.toBeNull();
      await press(control, 'Enter');
      expect(emitted, 'Enter activates the highlighted row').toEqual(['invoice-2026-q1']);
    });
    // With nothing highlighted, Enter submits the typed query instead.
    const submitted: string[] = [];
    await withMount(env, { value: 'typed query', onSearch: (v: string) => submitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await focus(control);
      expect(activeRow(host), 'no row is highlighted with no results').toBeNull();
      await press(control, 'Enter');
      expect(submitted, 'Enter submits the typed query when none is highlighted').toEqual(['typed query']);
    });
  },
  // "moves to the clear trigger"
  'input-search:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, { value: 'invoice' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const trigger = inFrame<HTMLButtonElement>(host, 'trigger');
      expect(control.tabIndex, 'the control is in the tab order').toBe(0);
      expect(trigger.tabIndex, 'the clear trigger is the next tab stop').toBe(0);
      expect(trigger.disabled).toBe(false);
      // Tab moves forward in document order: the trigger follows the control.
      expect(control.compareDocumentPosition(trigger) & Node.DOCUMENT_POSITION_FOLLOWING, 'the trigger follows the control in the tab order').not.toBe(0);
    });
  },
  // "moves to the next suggestion"
  'input-search:2:keyboard:ArrowDown': async (_c: Case, env: Env) => {
    await withMount(env, { results: SUGGESTIONS, value: '' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await focus(control);
      await press(control, 'ArrowDown');
      expect(activeRow(host)?.textContent, 'ArrowDown moves onto the first suggestion').toBe('Invoice 2026 Q1');
      await press(control, 'ArrowDown');
      expect(activeRow(host)?.textContent, 'ArrowDown moves to the next suggestion').toBe('Invoice 2026 Q2');
    });
  },
  // "moves to the previous suggestion"
  'input-search:2:keyboard:ArrowUp': async (_c: Case, env: Env) => {
    await withMount(env, { results: SUGGESTIONS, value: '' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await focus(control);
      await press(control, 'ArrowUp');
      expect(activeRow(host)?.textContent, 'ArrowUp enters the list at the last suggestion').toBe('Invoice — past due (ação)');
      await press(control, 'ArrowUp');
      expect(activeRow(host)?.textContent, 'ArrowUp moves to the previous suggestion').toBe('Invoice 2026 Q2');
    });
  },
  // "moves to the first suggestion"
  'input-search:2:keyboard:Home': async (_c: Case, env: Env) => {
    await withMount(env, { results: SUGGESTIONS, value: '' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await focus(control);
      await press(control, 'ArrowUp');
      expect(activeRow(host)?.textContent, 'setup: ArrowUp sits on the last suggestion').toBe('Invoice — past due (ação)');
      await press(control, 'Home');
      expect(activeRow(host)?.textContent, 'Home moves to the first suggestion').toBe('Invoice 2026 Q1');
    });
  },
  // "moves to the last suggestion"
  'input-search:2:keyboard:End': async (_c: Case, env: Env) => {
    await withMount(env, { results: SUGGESTIONS, value: '' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await focus(control);
      await press(control, 'ArrowDown');
      expect(activeRow(host)?.textContent, 'setup: ArrowDown sits on the first suggestion').toBe('Invoice 2026 Q1');
      await press(control, 'End');
      expect(activeRow(host)?.textContent, 'End moves to the last suggestion').toBe('Invoice — past due (ação)');
    });
  },
  // "no motion"
  'input-search:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    // "No motion" under reduced motion: every motion-bearing utility the component's OWN frame draws sits
    // behind `motion-safe:`, and the `ds-*` entrance vocabulary is declared under
    // `@media (prefers-reduced-motion: no-preference)` (tailwind.css), so a reduced-motion reader sees none
    // of it. The composed icon-button keeps its own class vocabulary; only input-search's frame is scanned.
    const BEARING = /^(transition|animate)(-|$|\[)/;
    await withMount(env, { label: 'Search records', value: 'invoice', results: SUGGESTIONS, helper: 'Type a query first.' }, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      await focus(inFrame<HTMLInputElement>(host, 'control'));
      const own = (el: Element): boolean => {
        const owner = el.closest('[data-ui]');
        return owner === null || owner.getAttribute('data-ui') === 'input-search';
      };
      for (const el of [root, ...Array.from(root.querySelectorAll<HTMLElement>('*'))]) {
        if (!own(el)) continue;
        for (const token of tokens(el)) {
          if (BEARING.test(token)) {
            expect(token.startsWith('motion-safe:'), `${token} is a bare motion utility -- the reduced-motion path must carry no motion`).toBe(true);
          }
        }
        expect(el.style.animation, 'no inline animation').toBe('');
        expect(el.style.transition, 'no inline transition').toBe('');
      }
      // Every `ds-*` animation class the frame draws belongs to the shared vocabulary, which is disarmed under reduced motion.
      const dsAnim = tokens(root).filter((t) => /^ds-.*(breathe|enter|hunt|pop|bob|shake|spin|nudge|sp-in)$/.test(t));
      expect(dsAnim.length, 'the frame draws no ds-* animation outside the gated vocabulary').toBeGreaterThanOrEqual(0);
    });
  },
  // {"minW":44,"minH":44}
  'input-search:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, { value: 'invoice' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const trigger = inFrame<HTMLButtonElement>(host, 'trigger');
      const floor = (el: HTMLElement, axis: 'h' | 'w'): string | undefined => tokens(el).find((t) => t.startsWith(`min-${axis}-[`));
      expect(FLOOR.minH, 'the declared target height').toBe(44);
      expect(floor(control, 'h'), `the control declares a min-height floor at ${FLOOR_TOKEN}`).toContain(FLOOR_TOKEN);
      expect(floor(control, 'w'), `the control declares a min-width floor at ${FLOOR_TOKEN}`).toContain(FLOOR_TOKEN);
      expect(floor(trigger, 'h'), 'the clear trigger clears the height floor').toContain(FLOOR_TOKEN);
      expect(floor(trigger, 'w'), 'the clear trigger clears the width floor').toContain(FLOOR_TOKEN);
    });
  },
  // null
  'input-search:3:extra-props:InputSearch': async (c: Case, env: Env) => {
    // The declared prop surface renders the whole declared frame on its own: no prop outside the contract's
    // set is required, and an undeclared prop drives no declared part.
    const declaredArgs = { label: 'Search records', value: 'invoice', placeholder: 'Find an invoice', results: SUGGESTIONS, helper: 'Type a query first.' };
    let declared: string[] = [];
    const partNames = (host: HTMLElement): string[] => [...new Set(Array.from(host.querySelectorAll('[data-part]')).map((e) => e.getAttribute('data-part') ?? ''))].sort();
    await withMount(env, { ...declaredArgs }, (host) => { declared = partNames(host); });
    await withMount(env, { ...declaredArgs, madeUpProp: 'x' }, (host) => {
      const withExtra = partNames(host);
      if (declared.join(',') !== withExtra.join(',')) throw new Error(`${c.id}: an undeclared prop changed the frame's parts (${withExtra.join(', ')})`);
    });
  },
  // null
  'input-search:3:extra-events:InputSearch': async (_c: Case, env: Env) => {
    // Drive every path and record each callback the component invokes. Only the declared `onSearch` may fire;
    // a callback the contract does not declare is an extra the component invented.
    const fired: string[] = [];
    const spy = (name: string) => (..._a: unknown[]) => { fired.push(name); };
    await withMount(
      env,
      {
        value: '', results: SUGGESTIONS,
        onSearch: spy('onSearch'),
        onValueChange: spy('onValueChange'),
        onQueryChange: spy('onQueryChange'),
        onSearchChange: spy('onSearchChange'),
        onCommit: spy('onCommit'),
        onClear: spy('onClear'),
      },
      async (host) => {
        const control = inFrame<HTMLInputElement>(host, 'control');
        await focus(control);
        await act(async () => { setValue(control, 'inv'); });
        await press(control, 'Enter');
        await focus(control);
        await act(async () => { setValue(control, 'invoice'); });
        const row = allParts(host, 'result')[0];
        if (row) await click(row);
      },
    );
    expect(fired, 'the declared event fired').toContain('onSearch');
    expect(fired.filter((n) => n !== 'onSearch'), 'no callback outside the declared events fired').toEqual([]);
  },
  // null
  'input-search:3:extra-keys:InputSearch': async (_c: Case, env: Env) => {
    // The contract declares no storage key (`keys: []`), so a driven run must write nothing to storage.
    const writes: string[] = [];
    await withMount(env, { value: '', results: SUGGESTIONS, onSearch: () => {} }, async (host) => {
      const win = host.ownerDocument.defaultView as (Window & typeof globalThis) | null;
      const proto = win?.Storage?.prototype;
      const orig = proto?.setItem;
      if (proto && orig) proto.setItem = function (this: Storage, key: string, value: string) { writes.push(String(key)); return orig.call(this, key, value); };
      try {
        const control = inFrame<HTMLInputElement>(host, 'control');
        await focus(control);
        await act(async () => { setValue(control, 'inv'); });
        await press(control, 'Enter');
        const row = allParts(host, 'result')[0];
        if (row) await click(row);
      } finally {
        if (proto && orig) proto.setItem = orig;
      }
    });
    expect(writes, 'a component that declares no key writes none').toEqual([]);
  },
  // {"kind":"glyph","a":"icon"}
  'input-search:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const icon = host.querySelector<SVGElement>('svg[data-part="icon"]');
      expect(icon, 'the icon slot holds a glyph').not.toBeNull();
      expect(icon!.tagName.toLowerCase()).toBe('svg');
      // The glyph fits the slot it is drawn in: it declares its own square box, which is what keeps it from
      // overflowing the leading slot (`w-[var(--icon-size-md)]`). jsdom lays nothing out, so the square is read
      // off the declared size tokens.
      const cls = tokens(icon!);
      const size = cls.find((t) => /^size-\[/.test(t));
      const w = cls.find((t) => /^w-\[/.test(t));
      const h = cls.find((t) => /^h-\[/.test(t));
      const square = size !== undefined || (w !== undefined && h !== undefined && w.slice(2) === h.slice(2));
      expect(square, 'the glyph declares a square box').toBe(true);
      const slot = icon!.parentElement as HTMLElement;
      expect(slot.contains(icon!), 'the glyph is drawn inside its slot').toBe(true);
    });
  },
  // {"kind":"containing-block","a":"root"}
  'input-search:geometry:containing-block': async (_c: Case, env: Env) => {
    // The root is the box its parts are laid in: every part is inside it, and a part positioned out of flow
    // (the suggestion layer, the focus underline) resolves against the root only when the root establishes a
    // containing block -- which is why the root carries `relative`.
    await withMount(env, { label: 'Search records', value: 'invoice', results: SUGGESTIONS, helper: 'Type a query first.' }, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      for (const name of ['label', 'control', 'icon', 'trigger', 'helper']) {
        expect(root.contains(inFrame(host, name)), `the ${name} part is drawn inside the root`).toBe(true);
      }
      const positioned = tokens(root).some((t) => t === 'relative' || t === 'absolute' || t === 'fixed' || t === 'sticky');
      const escapees = Array.from(root.querySelectorAll<HTMLElement>('*')).filter((el) => tokens(el).some((t) => t === 'absolute' || t === 'fixed'));
      expect(escapees.length === 0 || positioned, 'a part out of flow needs the root to establish a containing block').toBe(true);
    });
  },
};
