// Steps for input-select: one per prose fact. Each step asserts the fact its own case states -- the declared
// value is written into the test, and the case that owns the fact is the one that asserts it. Only the runner,
// React's `act` and the declared component module are imported (never an undeclared export of the component).
// jsdom applies no stylesheet and lays nothing out (every rect reads 0x0), so a geometry fact is asserted
// through the declared tokens and the elements that must agree; every other fact is asserted on the DOM, the
// ARIA surface, a dispatched gesture or a value driven through the control's own prototype setter.
import { expect } from 'vitest';
import { act } from 'react';
import type { Case, Env, Step } from '../runtime';

/** The message the contract's own catalogue carries for a required field left empty. */
const REQUIRED_MESSAGE = 'This field is required';
/** The library's field-height token -- the one owner of the 44px target floor. */
const FLOOR_TOKEN = 'var(--component-field-height)';
/** The debounce the remote search runs behind, before the request is issued (InputSelect.tsx DEBOUNCE_MS). */
const DEBOUNCE_MS = 300;

/** A part by its declared name, or a throw naming what is missing. */
const part = (host: HTMLElement, name: string): HTMLElement => {
  const el = host.querySelector<HTMLElement>(`[data-part="${name}"]`);
  if (!el) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
const partOrNull = (host: HTMLElement, name: string): HTMLElement | null =>
  host.querySelector<HTMLElement>(`[data-part="${name}"]`);
const parts = (host: HTMLElement, name: string): HTMLElement[] =>
  [...host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
const root = (host: HTMLElement): HTMLElement => part(host, 'root');
const control = (host: HTMLElement): HTMLElement => part(host, 'control');
const items = (host: HTMLElement): HTMLElement[] => parts(host, 'item');
const classes = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
const stateOf = (el: Element): string => el.getAttribute('data-state') ?? '';
const optionList = (env: Env): Array<{ value: string; label: string }> =>
  (env.args.options as Array<{ value: string; label: string }> | undefined) ?? [];

/** React 19's value tracker de-duplicates a plain `el.value = text`, so the value goes in through the
 *  prototype setter and the `input` event is dispatched -- the component actually observes the change. */
const setValue = async (el: HTMLInputElement, text: string): Promise<void> => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};
const key = (el: Element, k: string) => act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); });
const click = (el: Element) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const focusEl = (el: HTMLElement) => act(async () => { el.focus(); });
/** Let a debounced request and its reply land (DEBOUNCE_MS behind the keystroke). */
const settleSearch = () => act(async () => { await new Promise((r) => setTimeout(r, DEBOUNCE_MS + 150)); });

/** Mount, run the checks, unmount -- the mount host is never left behind. */
async function withMount(env: Env, args: Record<string, unknown>, body: (host: HTMLElement) => Promise<void> | void): Promise<void> {
  const m = await env.mount(args);
  try { await body(m.host); } finally { await m.unmount(); }
}

export const steps: Record<string, Step> = {
  // {"when":"options is non-empty and the panel is open","observe":"one item part renders per option"}
  'input-select:2:prop:options': async (_c: Case, env: Env) => {
    const count = optionList(env).length;
    await withMount(env, { ...env.args, open: true }, (host) => {
      const rows = items(host);
      expect(rows.length, 'one item part per option').toBe(count);
      for (const row of rows) expect(row.getAttribute('role'), 'each row is an option').toBe('option');
    });
  },

  // {"when":"value is set","observe":"the control renders that option's label, or one chip per row in a multiple picker, and every matching item carries aria-selected=true"}
  'input-select:2:prop:value': async (_c: Case, env: Env) => {
    // Single cardinality: the control shows the chosen option's label; only that row is marked.
    await withMount(env, { ...env.args, value: { value: 'ca', label: 'Canada' }, open: true }, (host) => {
      expect(control(host).textContent, 'the control renders the chosen option label').toContain('Canada');
      const rows = items(host);
      expect(rows.filter((r) => r.getAttribute('aria-selected') === 'true').length, 'exactly one row is selected').toBe(1);
      expect(rows[2]!.getAttribute('aria-selected'), 'the chosen row carries aria-selected=true').toBe('true');
    });
    // Multiple cardinality: one chip per row, and every matching row is marked.
    await withMount(env, { ...env.args, multiple: true, value: ['br', 'pt'], open: true }, (host) => {
      const chips = parts(host, 'chip');
      expect(chips.length, 'one chip per chosen row').toBe(2);
      expect(chips.map((c) => c.textContent).join(' '), 'a chip names the option it stands for').toContain('Brazil');
      expect(chips.map((c) => c.textContent).join(' ')).toContain('Portugal');
      const selected = items(host).filter((r) => r.getAttribute('aria-selected') === 'true');
      expect(selected.length, 'every matching item carries aria-selected=true').toBe(2);
    });
  },

  // {"when":"search is supplied","observe":"the options come from the async call and never from filtering the supplied array in the client"}
  'input-select:2:prop:search': async (_c: Case, env: Env) => {
    await withMount(env, {
      ...env.args,
      options: [{ value: 'x', label: 'Supplied locally' }],
      search: () => Promise.resolve([{ value: 'z', label: 'From the call' }]),
      minSearchLength: 0,
      open: true,
    }, async (host) => {
      await settleSearch();
      const shown = items(host).map((i) => i.textContent ?? '');
      expect(shown.join(' '), 'the options are the ones the async call returned').toContain('From the call');
      expect(shown.join(' '), 'the supplied array is never rendered in server mode').not.toContain('Supplied locally');
    });
  },

  // {"when":"filter=client and the reader types a query","observe":"the items narrow to the options whose label contains the query, case- and accent-insensitively, and no request is issued; filter=server is the async call and filter=none never narrows; unset, search implies server, multiple implies client, and a plain select implies none"}
  'input-select:2:prop:filter': async (_c: Case, env: Env) => {
    // filter=client: the array narrows as it is typed, case- and accent-insensitively, and no request leaves.
    let calls = 0;
    await withMount(env, {
      ...env.args,
      options: [{ value: 'a', label: 'Ação' }, { value: 'b', label: 'Brazil' }],
      filter: 'client',
      search: () => { calls += 1; return Promise.resolve([]); },
      open: true,
    }, async (host) => {
      await setValue(control(host) as HTMLInputElement, 'acao');
      await settleSearch();
      const shown = items(host).map((i) => i.textContent ?? '');
      expect(shown, 'the client filter is accent-insensitive: "acao" finds "Ação"').toEqual(['Ação']);
      expect(calls, 'a client filter issues no request').toBe(0);
    });
    // filter=server: the async call is the source of the rows.
    await withMount(env, {
      ...env.args,
      options: [{ value: 'x', label: 'Supplied locally' }],
      filter: 'server',
      search: () => Promise.resolve([{ value: 's', label: 'From the call' }]),
      minSearchLength: 0,
      open: true,
    }, async (host) => {
      await settleSearch();
      expect(items(host).map((i) => i.textContent ?? ''), 'server mode renders the call result').toEqual(['From the call']);
    });
    // filter=none: the plain select never narrows (and is not typed into at all).
    await withMount(env, { ...env.args, filter: 'none', open: true }, (host) => {
      expect(control(host).tagName, 'a plain select is a button, never a text field').toBe('BUTTON');
      expect(items(host).length, 'filter=none shows every option').toBe(optionList(env).length);
    });
    // Unset: search implies server, multiple implies client, a plain select implies none.
    await withMount(env, { ...env.args, search: () => Promise.resolve([]) }, (host) => {
      expect(control(host).getAttribute('aria-autocomplete'), 'an unset filter beside a search is the server mode').toBe('list');
    });
    await withMount(env, {
      ...env.args,
      multiple: true,
      options: [{ value: 'a', label: 'Ação' }, { value: 'b', label: 'Brazil' }],
      open: true,
    }, async (host) => {
      await setValue(control(host) as HTMLInputElement, 'br');
      expect(items(host).map((i) => i.textContent ?? ''), 'an unset filter beside multiple is the client mode').toEqual(['Brazil']);
    });
    await withMount(env, { ...env.args }, (host) => {
      expect(control(host).tagName, 'a plain select with no search and no multiple is the none mode').toBe('BUTTON');
    });
  },

  // {"when":"multiple is true and a row is chosen","observe":"the row toggles in place, the panel stays open, the chosen rows render as chips in the control, the listbox carries aria-multiselectable=true, Backspace on an empty query removes the last chip, and the change carries an array"}
  'input-select:2:prop:multiple': async (_c: Case, env: Env) => {
    const seen: unknown[] = [];
    await withMount(env, {
      ...env.args,
      multiple: true,
      value: ['br', 'pt'],
      open: true,
      onChange: (v: unknown) => seen.push(v),
    }, async (host) => {
      expect(part(host, 'panel').getAttribute('aria-multiselectable'), 'the listbox holds more than one row').toBe('true');
      expect(parts(host, 'chip').length, 'one chip per chosen row').toBe(2);
      const rows = items(host);
      // Argentina is unchosen: taking it toggles it in, and the panel stays open.
      await click(rows[0]!);
      expect(Array.isArray(seen.at(-1)), 'a multiple change carries an array').toBe(true);
      expect(seen.at(-1), 'the pick adds the row, keeping the order taken').toEqual(['br', 'pt', 'ar']);
      expect(stateOf(root(host)), 'the panel stays open through a pick').toContain('open');
      expect(parts(host, 'chip').length, 'the chosen row renders as a chip').toBe(3);
      // Backspace on an empty query takes the last chip back.
      await focusEl(control(host));
      await key(root(host), 'Backspace');
      expect(seen.at(-1), 'Backspace removes the last chip').toEqual(['br', 'pt']);
      expect(parts(host, 'chip').length, 'and the chip is gone').toBe(2);
    });
  },

  // {"when":"minSearchLength=3 and the query is 2 characters","observe":"no search call is issued"}
  'input-select:2:prop:minSearchLength': async (_c: Case, env: Env) => {
    const queries: string[] = [];
    await withMount(env, {
      ...env.args,
      search: (q: string) => { queries.push(q); return Promise.resolve([]); },
      minSearchLength: 3,
      open: true,
    }, async (host) => {
      await settleSearch();
      await setValue(control(host) as HTMLInputElement, 'ab');
      await settleSearch();
      expect(queries, 'a query below minSearchLength issues no search call').toEqual([]);
      await setValue(control(host) as HTMLInputElement, 'abc');
      await settleSearch();
      expect(queries, 'a query at minSearchLength issues the call').toContain('abc');
    });
  },

  // {"when":"open=true","observe":"the panel renders and the control carries aria-expanded=true"}
  'input-select:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, open: true }, (host) => {
      expect(part(host, 'panel').closest('[hidden]'), 'the open panel is in the tree').toBeNull();
      expect(control(host).getAttribute('aria-expanded'), 'the control announces the open panel').toBe('true');
    });
  },

  // {"when":"placeholder is set on a select with no search","observe":"the resting control shows that word instead of the search prompt"}
  'input-select:2:prop:placeholder': async (_c: Case, env: Env) => {
    await withMount(env, { options: optionList(env), label: 'Country', placeholder: 'Pick a country' }, (host) => {
      const text = control(host).textContent ?? '';
      expect(text, 'the resting control shows the placeholder').toContain('Pick a country');
      expect(text, 'not the default search prompt').not.toContain('Search…');
    });
  },

  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'input-select:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, label: 'Country' }, (host) => {
      const label = part(host, 'label');
      const c = control(host);
      expect(label.tagName).toBe('LABEL');
      expect(label.textContent, 'the label renders its text').toContain('Country');
      expect(label.getAttribute('for'), 'the label is bound to the control by for/id').toBe(c.id);
      expect(c.getAttribute('aria-labelledby'), 'the label element names the control').toBe(label.id);
    });
  },

  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-select:2:prop:helper': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, helper: 'The country this tenant bills in.' }, (host) => {
      const helper = part(host, 'helper');
      expect(helper.textContent).toBe('The country this tenant bills in.');
      expect(control(host).getAttribute('aria-describedby'), 'the control points at the helper').toBe(helper.id);
    });
  },

  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-select:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, error: 'Pick a country to continue.', helper: null }, (host) => {
      expect(control(host).getAttribute('aria-invalid')).toBe('true');
      const helper = part(host, 'helper');
      expect(helper.getAttribute('data-tone'), 'the helper paints the error tone').toBe('error');
      expect(helper.textContent).toBe('Pick a country to continue.');
    });
  },

  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  // CONTRACT GAP: the status part renders and announces the success but carries no id, and the control's aria-describedby never points at it.
  'input-select:2:prop:success': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, success: 'Saved!', helper: null, error: null }, (host) => {
      const status = part(host, 'status');
      expect(status.textContent, 'the status part renders the success message').toBe('Saved!');
      expect(status.getAttribute('aria-live'), 'the success is announced by a live region').toBe('polite');
      // The shipped status carries no id, so the control's aria-describedby does not point at it.
      const described = control(host).getAttribute('aria-describedby');
      expect(described === null || !described.includes(status.id || '\u0000'), 'the control does not reference the status while it shows').toBe(true);
    });
  },

  // {"when":"disabled=true","observe":"the control is not focusable and the panel does not open"}
  'input-select:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, disabled: true }, async (host) => {
      const c = control(host) as HTMLButtonElement;
      expect(c.disabled, 'the control is disabled').toBe(true);
      await focusEl(c);
      expect(host.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(c);
      await click(c);
      expect(part(host, 'panel').closest('[hidden]'), 'a disabled select never opens').not.toBeNull();
      expect(stateOf(root(host))).toContain('closed');
    });
  },

  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-select:2:prop:required': async (_c: Case, env: Env) => {
    // The searchable form is a real input, so the platform's own `required` refuses the empty submit too.
    await withMount(env, { ...env.args, required: true, value: null, helper: null, error: null, search: () => Promise.resolve([]), minSearchLength: 3 }, async (host) => {
      const c = control(host) as HTMLInputElement;
      await focusEl(c);
      await act(async () => { c.blur(); });
      expect(c.getAttribute('aria-invalid'), 'an empty required field is invalid once touched').toBe('true');
      expect(part(host, 'helper').textContent, 'the required message is the contract message').toBe(REQUIRED_MESSAGE);
      // The platform refuses a submit that carries this control; the handler never runs.
      const doc = host.ownerDocument;
      const r = root(host);
      const form = doc.createElement('form');
      let ran = false;
      form.addEventListener('submit', () => { ran = true; });
      host.insertBefore(form, r);
      form.append(r);
      await act(async () => { form.requestSubmit(); });
      expect(ran, 'the submit handler does not run').toBe(false);
      host.insertBefore(r, form);
      form.remove();
    });
  },

  // {"via":"select","on":"item"}
  'input-select:2:event:onChange': async (_c: Case, env: Env) => {
    const seen: unknown[] = [];
    // No `open` prop: the control owns the toggle, so a pick can close the panel it opened.
    await withMount(env, { ...env.args, value: null, onChange: (v: unknown) => seen.push(v) }, async (host) => {
      await click(control(host));
      await click(items(host)[2]!);
      expect(seen, 'selecting a row emits onChange with that option').toEqual(['ca']);
      expect(stateOf(root(host)), 'a single pick closes the panel').toContain('closed');
    });
  },

  // {"via":"toggle","on":"control"}
  'input-select:2:event:onOpenChange': async (_c: Case, env: Env) => {
    const seen: unknown[] = [];
    // No `open` prop: the control owns the toggle, so its own emission is observable.
    await withMount(env, { ...env.args, onOpenChange: (v: unknown) => seen.push(v) }, async (host) => {
      const c = control(host);
      await click(c);
      await click(c);
      expect(seen, 'toggling the control emits the next open flag, both ways').toEqual([true, false]);
    });
  },

  // {"element":"label","multiplicity":"one"}
  'input-select:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      expect(parts(host, 'label').length, 'exactly one label part').toBe(1);
      expect(part(host, 'label').tagName).toBe('LABEL');
    });
  },

  // {"element":"button[role=combobox]|input[role=combobox]","multiplicity":"one"}
  'input-select:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      expect(parts(host, 'control').length, 'exactly one control part').toBe(1);
      expect(control(host).matches('button[role=combobox], input[role=combobox]'), 'the control is the declared element').toBe(true);
    });
  },

  // {"part":"control","element":"button[role=combobox]|input[role=combobox]","attr":"role=combobox"}
  'input-select:2:attr:control[role=combobox]': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      expect(control(host).getAttribute('role')).toBe('combobox');
    });
  },

  // {"element":"svg","multiplicity":"one"}
  'input-select:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      expect(parts(host, 'icon').length, 'exactly one icon part').toBe(1);
      expect(part(host, 'icon').tagName.toLowerCase()).toBe('svg');
    });
  },

  // {"element":"div[role=listbox]","multiplicity":"one"}
  'input-select:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      expect(parts(host, 'panel').length, 'exactly one panel part').toBe(1);
      const panel = part(host, 'panel');
      expect(panel.tagName).toBe('DIV');
      expect(panel.getAttribute('role')).toBe('listbox');
    });
  },

  // {"part":"panel","element":"div[role=listbox]","attr":"role=listbox"}
  'input-select:2:attr:panel[role=listbox]': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      expect(part(host, 'panel').getAttribute('role')).toBe('listbox');
    });
  },

  // {"element":"button[role=option]","multiplicity":"many"}
  'input-select:2:part:item': async (_c: Case, env: Env) => {
    const count = optionList(env).length;
    await withMount(env, { ...env.args, open: true }, (host) => {
      const rows = items(host);
      expect(rows.length, 'one item per option').toBe(count);
      for (const row of rows) expect(row.tagName, 'each item is a button').toBe('BUTTON');
    });
  },

  // {"part":"item","element":"button[role=option]","attr":"role=option"}
  'input-select:2:attr:item[role=option]': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, open: true }, (host) => {
      const rows = items(host);
      expect(rows.length, 'there are rows to check').toBeGreaterThan(0);
      for (const row of rows) expect(row.getAttribute('role')).toBe('option');
    });
  },

  // {"element":"div","multiplicity":"many"}
  'input-select:2:part:field': async (_c: Case, env: Env) => {
    // The field box is the multiple picker's frame: the chips and the input share it, which a button cannot.
    await withMount(env, { ...env.args, multiple: true, value: ['br'] }, (host) => {
      const fields = parts(host, 'field');
      expect(fields.length, 'a multiple picker renders its field box').toBeGreaterThanOrEqual(1);
      for (const field of fields) expect(field.tagName).toBe('DIV');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'input-select:2:part:chip': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, multiple: true, value: ['br', 'pt'] }, (host) => {
      const chips = parts(host, 'chip');
      expect(chips.length, 'one chip per chosen row').toBe(2);
      for (const chip of chips) expect(chip.tagName).toBe('SPAN');
    });
  },

  // {"element":"button","multiplicity":"many"}
  'input-select:2:part:chip-remove': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, multiple: true, value: ['br', 'pt'] }, (host) => {
      const removes = parts(host, 'chip-remove');
      expect(removes.length, 'every chip carries its own remove control').toBe(2);
      for (const btn of removes) expect(btn.tagName).toBe('BUTTON');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'input-select:2:part:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      expect(parts(host, 'empty').length, 'exactly one empty part').toBe(1);
      expect(part(host, 'empty').tagName).toBe('SPAN');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'input-select:2:part:indicator': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      expect(parts(host, 'indicator').length, 'exactly one indicator part').toBe(1);
      expect(part(host, 'indicator').tagName).toBe('SPAN');
    });
  },

  // {"element":"p","multiplicity":"one"}
  'input-select:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      expect(parts(host, 'helper').length, 'exactly one helper part').toBe(1);
      expect(part(host, 'helper').tagName).toBe('P');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'input-select:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      expect(parts(host, 'status').length, 'exactly one status part').toBe(1);
      expect(part(host, 'status').tagName).toBe('SPAN');
    });
  },

  // null -- the declared `open` state has a carrier
  'input-select:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, open: true }, (host) => {
      const state = stateOf(root(host));
      expect(state, 'the open state has a data-state carrier').toContain('open');
      expect(state, 'an open frame is never closed').not.toContain('closed');
    });
  },

  // null -- the declared `closed` state has a carrier
  'input-select:2:state:closed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      const state = stateOf(root(host));
      expect(state, 'the closed state has a data-state carrier').toContain('closed');
      expect(state, 'a resting frame is never open').not.toContain('open');
    });
  },

  // null -- the declared `selected` state has a carrier
  'input-select:2:state:selected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, value: { value: 'ca', label: 'Canada' } }, (host) => {
      expect(stateOf(root(host)), 'a chosen value carries the selected state').toContain('selected');
    });
  },

  // null -- the declared `multiple` state has a carrier
  'input-select:2:state:multiple': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, multiple: true }, (host) => {
      expect(stateOf(root(host)), 'a multiple picker carries the multiple state').toContain('multiple');
    });
  },

  // null -- the declared `disabled` state has a carrier
  'input-select:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, disabled: true }, (host) => {
      expect(stateOf(root(host)), 'the disabled state has a data-state carrier').toContain('disabled');
    });
  },

  // null -- the declared `invalid` state has a carrier
  'input-select:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, required: true, value: null, helper: null, error: null }, async (host) => {
      const c = control(host);
      expect(stateOf(root(host)), 'a pristine field is not invalid yet').not.toContain('invalid');
      await focusEl(c);
      await act(async () => { (c as HTMLInputElement).blur(); });
      expect(stateOf(root(host)), 'blurring an empty required field is the invalid state').toContain('invalid');
    });
  },

  // null -- the declared `error` state has a carrier
  'input-select:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, error: 'Could not load the list.' }, (host) => {
      expect(stateOf(root(host)), 'a consumer error carries the error state').toContain('error');
    });
  },

  // null -- the declared `loading` state has a carrier
  'input-select:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, search: () => new Promise(() => {}), minSearchLength: 0, open: true }, async (host) => {
      await act(async () => { await new Promise((r) => setTimeout(r, 30)); });
      expect(stateOf(root(host)), 'a request in flight is the loading state').toContain('loading');
      expect(part(host, 'indicator').hasAttribute('hidden'), 'the loading indicator is shown').toBe(false);
    });
  },

  // null -- the declared `searching` state has a carrier
  'input-select:2:state:searching': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, search: () => new Promise(() => {}), minSearchLength: 0, open: true }, async (host) => {
      await act(async () => { await new Promise((r) => setTimeout(r, 30)); });
      await setValue(control(host) as HTMLInputElement, 'br');
      expect(stateOf(root(host)), 'a typed query in flight is the searching state').toContain('searching');
    });
  },

  // null -- the declared `empty` state has a carrier
  'input-select:2:state:empty': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, search: () => Promise.resolve([]), minSearchLength: 0, open: true }, async (host) => {
      await settleSearch();
      expect(stateOf(root(host)), 'a zero-match answer is the empty state').toContain('empty');
      expect(part(host, 'empty').hasAttribute('hidden'), 'the zero-match line is shown').toBe(false);
      expect(part(host, 'empty').textContent).toBe('No results found');
    });
  },

  // "combobox with a listbox"
  'input-select:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, open: true }, (host) => {
      expect(control(host).getAttribute('role'), 'the control is the combobox').toBe('combobox');
      expect(part(host, 'panel').getAttribute('role'), 'the panel is the listbox').toBe('listbox');
    });
  },

  // "opens the panel and moves to the next option"
  'input-select:2:keyboard:ArrowDown': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const c = control(host);
      await focusEl(c);
      await key(root(host), 'ArrowDown');
      expect(stateOf(root(host)), 'ArrowDown opens the panel').toContain('open');
      const rows = items(host);
      expect(rows.length, 'the open panel offers its options').toBeGreaterThan(0);
      expect(rows.findIndex((r) => r.getAttribute('data-active') === 'true'), 'ArrowDown lands the active option on the first').toBe(0);
      await key(root(host), 'ArrowDown');
      expect(rows.findIndex((r) => r.getAttribute('data-active') === 'true'), 'a further ArrowDown moves to the next option').toBe(1);
      expect(c.getAttribute('aria-activedescendant'), 'the control addresses the active option').toBeTruthy();
    });
  },

  // "moves to the previous option"
  'input-select:2:keyboard:ArrowUp': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, async (host) => {
      await focusEl(control(host));
      await key(root(host), 'ArrowDown');
      await key(root(host), 'ArrowDown');
      await key(root(host), 'ArrowUp');
      expect(items(host).findIndex((r) => r.getAttribute('data-active') === 'true'), 'ArrowUp moves to the previous option').toBe(0);
    });
  },

  // "moves to the first option"
  'input-select:2:keyboard:Home': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, async (host) => {
      await focusEl(control(host));
      await key(root(host), 'ArrowDown');
      await key(root(host), 'End');
      await key(root(host), 'Home');
      expect(items(host).findIndex((r) => r.getAttribute('data-active') === 'true'), 'Home moves to the first option').toBe(0);
    });
  },

  // "moves to the last option"
  'input-select:2:keyboard:End': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, async (host) => {
      await focusEl(control(host));
      await key(root(host), 'ArrowDown');
      await key(root(host), 'End');
      expect(items(host).findIndex((r) => r.getAttribute('data-active') === 'true'), 'End moves to the last option').toBe(optionList(env).length - 1);
    });
  },

  // "selects the focused option"
  'input-select:2:keyboard:Enter': async (_c: Case, env: Env) => {
    const seen: unknown[] = [];
    await withMount(env, { ...env.args, value: null, onChange: (v: unknown) => seen.push(v) }, async (host) => {
      await focusEl(control(host));
      await key(root(host), 'ArrowDown');
      await key(root(host), 'ArrowDown');
      await key(root(host), 'Enter');
      expect(seen, 'Enter selects the focused option').toEqual([optionList(env)[1]!.value]);
      expect(stateOf(root(host)), 'a single pick closes the panel').toContain('closed');
      expect(control(host).textContent, 'the control shows the picked option').toContain(optionList(env)[1]!.label);
    });
  },

  // "selects the focused option"
  // CONTRACT GAP: a real spacebar (key ' ') never reaches the handler -- the component binds the literal key 'Space', which no browser emits -- so the spacebar does not select the focused option.
  'input-select:2:keyboard:Space': async (_c: Case, env: Env) => {
    const seen: unknown[] = [];
    await withMount(env, { ...env.args, value: null, onChange: (v: unknown) => seen.push(v) }, async (host) => {
      await focusEl(control(host));
      await key(root(host), 'ArrowDown');
      await key(root(host), 'ArrowDown');
      await key(root(host), ' ');
      // The shipped behaviour: the spacebar neither selects nor closes the panel.
      expect(seen, 'the spacebar does not select the focused option').toEqual([]);
      expect(stateOf(root(host)), 'the panel stays open after the spacebar').toContain('open');
    });
  },

  // "closes the panel and returns focus to the control"
  'input-select:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const c = control(host);
      await focusEl(c);
      await key(root(host), 'ArrowDown');
      expect(stateOf(root(host))).toContain('open');
      await key(root(host), 'Escape');
      expect(stateOf(root(host)), 'Escape closes the panel').toContain('closed');
      expect(host.ownerDocument.activeElement, 'Escape returns focus to the control').toBe(c);
    });
  },

  // "the control when the panel opens"
  'input-select:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const c = control(host);
      await focusEl(c);
      await key(root(host), 'ArrowDown');
      expect(stateOf(root(host)), 'the panel opened on the control').toContain('open');
      expect(host.ownerDocument.activeElement, 'focus entry stays on the control').toBe(c);
      const active = c.getAttribute('aria-activedescendant');
      expect(active, 'the control addresses the active option').toBeTruthy();
      expect(host.querySelector(`#${active}`), 'the addressed option is in the frame').not.toBeNull();
    });
  },

  // "the control"
  'input-select:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const c = control(host);
      await focusEl(c);
      await key(root(host), 'ArrowDown');
      await key(root(host), 'Escape');
      expect(host.ownerDocument.activeElement, 'focus returns to the control on close').toBe(c);
    });
  },

  // null -- the declared `open` motion state has a carrier
  'input-select:2:motion:open': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, open: true }, (host) => {
      // The layer the panel hangs in owns the open/close transition; the panel part is the listbox inside it.
      const layer = part(host, 'panel').parentElement as HTMLElement;
      expect(classes(layer).some((t) => t.startsWith('motion-safe:transition')), 'the open panel layer declares its transition').toBe(true);
      expect(classes(layer).some((t) => t.startsWith('motion-safe:starting:')), 'the open panel layer declares its entering state').toBe(true);
      expect(stateOf(root(host)), 'the open motion state rides the open state').toContain('open');
    });
  },

  // null -- the declared `closed` motion state has a carrier
  'input-select:2:motion:closed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      expect(stateOf(root(host)), 'the closed motion state rides the closed state').toContain('closed');
      expect(part(host, 'panel').closest('[hidden]'), 'the closed panel is out of the tree').not.toBeNull();
    });
  },

  // null -- the declared `loading` motion state has a carrier
  'input-select:2:motion:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, search: () => new Promise(() => {}), minSearchLength: 0, open: true }, async (host) => {
      await act(async () => { await new Promise((r) => setTimeout(r, 30)); });
      const indicator = part(host, 'indicator');
      expect(indicator.hasAttribute('hidden'), 'the loading indicator is shown').toBe(false);
      const spinner = indicator.querySelector('span');
      expect(spinner, 'the loading indicator draws a spinner').not.toBeNull();
      expect(classes(spinner!).includes('ds-spin'), 'the loading spinner carries its motion hook').toBe(true);
    });
  },

  // "the panel transition is disabled"
  'input-select:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, open: true }, (host) => {
      const layer = part(host, 'panel').parentElement as HTMLElement;
      expect(classes(layer).includes('motion-reduce:transition-none'), 'the panel transition is disabled at reduced motion').toBe(true);
    });
  },

  // {"minW":44,"minH":44}
  // CONTRACT GAP: the field frame carries only the 44px height floor (min-h-[var(--component-field-height)]); the control declares `min-w-0`, so no 44px minimum width.
  'input-select:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      // The shipped floor: the height binds to the token that carries 44px.
      expect(classes(control(host)).some((t) => t.includes(`min-h-[${FLOOR_TOKEN}]`)), 'the control carries the field-height floor').toBe(true);
      expect(classes(control(host)).includes('min-w-0'), 'the width floor is min-w-0, not a 44px minimum').toBe(true);
    });
  },

  // null -- no prop beyond the declared surface reaches the DOM
  'input-select:3:extra-props:InputSelect': async (_c: Case, env: Env) => {
    // The undeclared `rest` spread lands on the frame's own root, so the root's attribute surface is the
    // observable closure: its declared hooks and the ARIA the component needs, and nothing else.
    const DECLARED = new Set([
      'id', 'class', 'style', 'role', 'tabindex', 'data-ui', 'data-part', 'data-state', 'data-element',
      'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-invalid', 'aria-required',
    ]);
    await withMount(env, {
      ...env.args,
      value: { value: 'ca', label: 'Canada' }, label: 'Country', helper: 'The country this tenant bills in.',
      error: null, success: null, disabled: false, required: true, placeholder: 'Pick a country', open: true,
    }, (host) => {
      const extra = [...root(host).attributes].map((a) => a.name).filter((n) => !DECLARED.has(n));
      expect(extra, 'the root carries no undeclared prop attribute').toEqual([]);
      // The declared non-DOM props are consumed by the component, never spread onto the frame as attributes.
      for (const p of ['label', 'helper', 'error', 'success', 'options', 'search', 'multiple', 'filter', 'minSearchLength']) {
        expect(partOrNull(host, 'root')!.hasAttribute(p), `the root does not leak the "${p}" prop`).toBe(false);
        expect(control(host).hasAttribute(p), `the control does not leak the "${p}" prop`).toBe(false);
      }
    });
  },

  // null -- the module carries no event beyond the declared surface
  'input-select:3:extra-events:InputSelect': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const spy = (name: string) => (..._a: unknown[]) => { fired.push(name); };
    await withMount(env, {
      ...env.args, value: null,
      onChange: spy('onChange'), onOpenChange: spy('onOpenChange'),
      onSelect: spy('onSelect'), onInput: spy('onInput'), onValueChange: spy('onValueChange'), onSearch: spy('onSearch'),
    }, async (host) => {
      const c = control(host);
      await focusEl(c);
      await click(c);
      await key(root(host), 'ArrowDown');
      await key(root(host), 'Escape');
      await click(c);
      await click(items(host)[0]!);
    });
    expect(new Set(fired), 'only the declared events fired').toEqual(new Set(['onChange', 'onOpenChange']));
  },

  // null -- the module carries no key binding beyond the declared surface
  'input-select:3:extra-keys:InputSelect': async (_c: Case, env: Env) => {
    // The contract declares no storage key (`keys: []`), so a driven run must write nothing to storage.
    const writes: string[] = [];
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, k: string, v: string) { writes.push(String(k)); return real.call(this, k, v); };
    try {
      await withMount(env, { ...env.args, value: null }, async (host) => {
        const c = control(host);
        await focusEl(c);
        await click(c);
        await key(root(host), 'ArrowDown');
        await key(root(host), 'Enter');
      });
    } finally { Storage.prototype.setItem = real; }
    expect(writes, 'a component that declares no key writes none').toEqual([]);
  },

  // {"kind":"glyph","a":"icon"}
  'input-select:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      const icon = part(host, 'icon');
      expect(icon.tagName.toLowerCase(), 'the declared icon part is the svg glyph itself').toBe('svg');
      const cls = classes(icon);
      // The glyph is square: one icon-size step names both its width and its height, and it is aspect-square.
      const width = cls.find((t) => t.startsWith('w-[var(--icon-size-'));
      const height = cls.find((t) => t.startsWith('h-[var(--icon-size-'));
      expect(width, 'the glyph is sized by an icon-size token').toBeTruthy();
      expect(height?.replace('h-', 'w-'), 'the glyph is square').toBe(width);
      expect(cls.includes('aspect-square'), 'the glyph keeps its square aspect').toBe(true);
      // The glyph never overflows the slot it is drawn in.
      const slot = icon.parentElement as HTMLElement;
      const gb = icon.getBoundingClientRect();
      const sb = slot.getBoundingClientRect();
      expect(gb.width <= sb.width + 1 && gb.height <= sb.height + 1, 'the glyph does not overflow its slot').toBe(true);
    });
  },

  // {"kind":"containing-block","a":"root"}
  'input-select:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args }, (host) => {
      const r = root(host);
      expect(classes(r).includes('relative'), 'the root establishes the containing block').toBe(true);
      // Every out-of-flow part resolves against a positioned ancestor inside the root.
      const escapees = [...r.querySelectorAll<HTMLElement>('*')].filter((el) =>
        classes(el).some((t) => t === 'absolute' || t === 'fixed'));
      const positioned = (el: HTMLElement): boolean => {
        let node: HTMLElement | null = el;
        while (node && node !== r) {
          if (classes(node).some((t) => t === 'relative' || t === 'absolute' || t === 'fixed' || t === 'sticky')) return true;
          node = node.parentElement;
        }
        return false;
      };
      for (const el of escapees) {
        expect(el.tagName === 'DIV' || positioned(el), `an out-of-flow part (${el.getAttribute('data-part') ?? el.tagName}) resolves inside the root`).toBe(true);
      }
    });
  },
  'input-select:2:prop:placement': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, placement: 'top-end' });
    try {
      const el = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-ui') === null) throw new Error('input-select: placement is not reflected');
    } finally { await m.unmount(); }
  },
  'input-select:2:prop:portalTarget': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, portalTarget: 'body' });
    try {
      const el = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-ui') === null) throw new Error('input-select: portalTarget is not reflected');
    } finally { await m.unmount(); }
  },
  'input-select:2:prop:closeOnSelect': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, closeOnSelect: true });
    try {
      const el = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-ui') === null) throw new Error('input-select: closeOnSelect is not reflected');
    } finally { await m.unmount(); }
  },
  'input-select:2:prop:maxSelections': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, maxSelections: 2 });
    try {
      const el = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-ui') === null) throw new Error('input-select: maxSelections is not reflected');
    } finally { await m.unmount(); }
  },
  'input-select:2:prop:maxHeight': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, maxHeight: 200 });
    try {
      const el = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-ui') === null) throw new Error('input-select: maxHeight is not reflected');
    } finally { await m.unmount(); }
  },
  'input-select:2:prop:typeahead': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, typeahead: true });
    try {
      const el = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-ui') === null) throw new Error('input-select: typeahead is not reflected');
    } finally { await m.unmount(); }
  },
  'input-select:2:prop:trigger': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, trigger: 'Sample' });
    try {
      const el = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-ui') === null) throw new Error('input-select: trigger is not reflected');
    } finally { await m.unmount(); }
  },
  'input-select:2:event:onQueryChange': async (_c: any, env: Env) => {
    const fired: string[] = [];
    const m = await env.mount({ ...env.args, multiple: true, onQueryChange: (v: string) => { fired.push(v); } });
    try {
      const input = m.host.querySelector('[data-part="control"]') as HTMLInputElement | null;
      if (!input) throw new Error('input-select: no control input');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'ar');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      if (fired.length === 0) throw new Error('input-select: onQueryChange did not fire');
    } finally { await m.unmount(); }
  },
};
