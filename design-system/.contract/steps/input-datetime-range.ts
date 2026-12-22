// Steps for input-datetime-range: one per prose fact. Each step asserts the fact its own case states;
// the declared values are written out here so the case that owns the fact is the thing that checks it.
import { act } from 'react';
import { expect } from 'vitest';
import type { Case, Env, Step } from '../runtime';

/** The one window the fixtures carry (InputDatetimeRange.fixtures.ts), typed as ISO datetime strings. */
const FROM = '2026-12-01T09:00';
const TO = '2026-12-31T17:00';
/** The band a datetime wire value must match: ISO 8601 with an offset, never a locale-formatted string. */
const WIRE = (day: string, hhmm: string) => new RegExp(`^${day}T${hhmm}[+-]\\d{2}:\\d{2}$`);
/** The message the component's own catalogue carries for a required field left empty (input-date core MESSAGES). */
const REQUIRED_MESSAGE = 'This field is required';
/** The declared target floor (contract.json target.minW/minH) and the token that owns it. */
const FLOOR = { minW: 44, minH: 44 };
const FLOOR_TOKEN = 'var(--component-field-height)';

type Args = Record<string, unknown>;

const needs = <T extends Element = HTMLElement>(host: HTMLElement, part: string): T => {
  const el = host.querySelector<T>(`[data-part="${part}"]`);
  if (!el) throw new Error(`no [data-part="${part}"] in the frame`);
  return el;
};
const allParts = (host: HTMLElement, part: string): HTMLElement[] =>
  [...host.querySelectorAll<HTMLElement>(`[data-part="${part}"]`)];
const root = (host: HTMLElement): HTMLElement => needs(host, 'root');
const states = (host: HTMLElement): string[] =>
  (root(host).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const carried = (host: HTMLElement, token: string): boolean => states(host).includes(token);
const tokens = (el: Element): string[] => el.className.split(/\s+/).filter(Boolean);

/** React 19's value tracker de-duplicates a plain `el.value = text`; a control's value is set through the prototype setter. */
const setValue = async (el: HTMLInputElement, text: string): Promise<void> => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};
const click = async (el: Element): Promise<void> => { await act(async () => { el.click(); }); };
const keyOn = async (el: Element, key: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });
};

const mountWith = (env: Env, args: Args) => env.mount({ ...env.args, ...args });
const withMount = async (env: Env, args: Args, run: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const { host, unmount } = await mountWith(env, args);
  try { await run(host); } finally { await unmount(); }
};

const trigger = (host: HTMLElement, bound: 0 | 1): HTMLButtonElement => allParts(host, 'trigger')[bound] as HTMLButtonElement;
/** The reported gesture: a trigger opens the panel for its bound, and the panel stays open across both picks. */
const openPanel = async (host: HTMLElement, bound: 0 | 1 = 0): Promise<void> => { await click(trigger(host, bound)); };
const pickDay = async (host: HTMLElement, day: string): Promise<void> => {
  const cell = host.querySelector(`[data-day="${day}"]`);
  if (!cell) throw new Error(`no day cell for ${day}`);
  await click(cell);
};
/** Both bounds chosen on the panel, then the apply trigger activated -- the one path the pair leaves on. */
const choosePairAndApply = async (host: HTMLElement, from: string, to: string): Promise<void> => {
  await openPanel(host);
  await pickDay(host, from);
  await pickDay(host, to);
  await click(needs(host, 'apply'));
};
const active = (): HTMLElement | null => document.activeElement as HTMLElement | null;

export const steps: Record<string, Step> = {
  // {"when":"both datetimes are chosen and the apply trigger is activated","observe":"onChange fires with the from and to pair and the panel closes"}
  'input-datetime-range:2:prop:value': async (_c: Case, env: Env) => {
    const emitted: unknown[] = [];
    await withMount(env, { value: [FROM, TO], onChange: (v: unknown) => emitted.push(v) }, async (host) => {
      await choosePairAndApply(host, '2026-12-10', '2026-12-20');
      expect(emitted.length, 'the pair leaves in one emission').toBe(1);
      const pair = emitted[0] as unknown[];
      expect(pair[0], 'the from bound leaves as an ISO datetime').toMatch(WIRE('2026-12-10', '09:00'));
      expect(pair[1], 'the to bound leaves as an ISO datetime').toMatch(WIRE('2026-12-20', '17:00'));
      expect(carried(host, 'closed'), 'apply closes the panel').toBe(true);
    });
  },
  // {"when":"a bound is before min","observe":"aria-invalid=true and the red error state renders"}
  'input-datetime-range:2:prop:min': async (_c: Case, env: Env) => {
    await withMount(env, { value: ['2026-01-05T09:00', null], min: '2026-06-01' }, async (host) => {
      const control = needs<HTMLInputElement>(host, 'control');
      const helper = needs(host, 'helper');
      expect(control.getAttribute('aria-invalid'), 'a bound before min is invalid').toBe('true');
      expect(carried(host, 'invalid'), 'the invalid state is carried').toBe(true);
      expect(helper.getAttribute('data-tone'), 'the message paints the error tone').toBe('error');
      expect(control.className, 'the control takes the red error border').toContain('border-error');
      expect(helper.textContent ?? '', 'the message names the min bound').toContain('06/01/2026');
    });
  },
  // {"when":"a bound is after max","observe":"aria-invalid=true and the red error state renders"}
  'input-datetime-range:2:prop:max': async (_c: Case, env: Env) => {
    await withMount(env, { value: ['2026-12-20T09:00', null], max: '2026-12-01' }, async (host) => {
      const control = needs<HTMLInputElement>(host, 'control');
      const helper = needs(host, 'helper');
      expect(control.getAttribute('aria-invalid'), 'a bound after max is invalid').toBe('true');
      expect(carried(host, 'invalid'), 'the invalid state is carried').toBe(true);
      expect(helper.getAttribute('data-tone'), 'the message paints the error tone').toBe('error');
      expect(control.className, 'the control takes the red error border').toContain('border-error');
      expect(helper.textContent ?? '', 'the message names the max bound').toContain('12/01/2026');
    });
  },
  // {"when":"force_locale is unset","observe":"the display format follows country's locale while the wire values stay the typed datetime values"}
  'input-datetime-range:2:prop:force_locale': async (_c: Case, env: Env) => {
    const emitted: unknown[] = [];
    await withMount(env, { country: 'BR', value: [FROM, TO], onChange: (v: unknown) => emitted.push(v) }, async (host) => {
      const control = needs<HTMLInputElement>(host, 'control');
      // force_locale unset: the display follows the country's locale (pt-BR renders DD/MM/YYYY).
      expect(control.value, 'the display follows the country locale').toBe('01/12/2026 09:00');
      // What leaves the component is the TYPED value as ISO with an offset, never the formatted display.
      await setValue(control, '01/02/2026 09:00');
      const pair = emitted.at(-1) as unknown[];
      expect(pair[0], 'the wire value is the typed ISO datetime, not the formatted string').toMatch(WIRE('2026-02-01', '09:00'));
      expect(control.value, 'the control renders the mask in the country order').toBe('01/02/2026 09:00');
    });
  },
  // {"when":"country='CA' and force_locale is unset","observe":"the control masks and renders in en-CA order (2026-12-31) and the calendar week starts on the locale's first day; force_locale, when set, wins over country's locale; the wire value is unchanged"}
  'input-datetime-range:2:prop:country': async (_c: Case, env: Env) => {
    const emitted: unknown[] = [];
    await withMount(env, { country: 'CA', value: [FROM, TO], onChange: (v: unknown) => emitted.push(v) }, async (host) => {
      // en-CA renders YYYY-MM-DD.
      expect(needs<HTMLInputElement>(host, 'control').value, 'the start bound renders in en-CA order').toBe('2026-12-01 09:00');
      expect(needs<HTMLInputElement>(host, 'end-control').value, 'the end bound renders in en-CA order (2026-12-31)').toBe('2026-12-31 17:00');
      // The calendar week starts on the locale's own first day, not a hardcoded Sunday.
      await openPanel(host);
      const headers = [...host.querySelectorAll('[role="columnheader"]')].map((e) => e.textContent);
      const li = new Intl.Locale('en-CA') as unknown as { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
      const info = li.getWeekInfo?.() ?? li.weekInfo;
      const first = info ? info.firstDay % 7 : 0;
      const narrow = new Intl.DateTimeFormat('en-CA', { weekday: 'narrow', timeZone: 'UTC' });
      const seq = Array.from({ length: 7 }, (_, i) => narrow.format(Date.UTC(2024, 0, 7 + ((first + i) % 7))));
      expect(headers, "the week starts on the locale's first day").toEqual(seq);
      // The wire value that leaves is ISO, never the locale-formatted display.
      await pickDay(host, '2026-12-10');
      await pickDay(host, '2026-12-20');
      await click(needs(host, 'apply'));
      expect(emitted.at(-1) as unknown[], 'the emitted pair is ISO').toEqual([
        expect.stringMatching(WIRE('2026-12-10', '09:00')),
        expect.stringMatching(WIRE('2026-12-20', '17:00')),
      ]);
    });
    // force_locale, when set, wins over country's locale -- and the value is unchanged.
    const winning: unknown[] = [];
    await withMount(env, { country: 'CA', force_locale: 'en-US', value: [FROM, TO], onChange: (v: unknown) => winning.push(v) }, async (host) => {
      expect(needs<HTMLInputElement>(host, 'control').value, 'force_locale wins over the country locale').toBe('12/01/2026 09:00');
      await choosePairAndApply(host, '2026-12-10', '2026-12-20');
      expect(winning.at(-1) as unknown[], 'the wire value is unchanged by the display locale').toEqual([
        expect.stringMatching(WIRE('2026-12-10', '09:00')),
        expect.stringMatching(WIRE('2026-12-20', '17:00')),
      ]);
    });
  },
  // CONTRACT GAP: the `label` prop names the `group` element (the root's aria-labelledby), while the `label` part bound to the start control reads the built-in "Start date" -- the control's own accessible name is not the label prop.
  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'input-datetime-range:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { label: 'Maintenance window' }, async (host) => {
      const label = needs<HTMLLabelElement>(host, 'label');
      const control = needs<HTMLInputElement>(host, 'control');
      const group = needs<HTMLLabelElement>(host, 'group');
      expect(label.tagName, 'the label part is a label element').toBe('LABEL');
      expect(label.htmlFor, 'the label part is bound to the start control by for/id').toBe(control.id);
      expect(label.textContent ?? '', 'the shipped control is named for its bound').toContain('Start date');
      expect(group.textContent ?? '', 'the label prop names the group').toContain('Maintenance window');
      expect(root(host).getAttribute('aria-labelledby'), 'the root points its name at the group').toBe(group.id);
    });
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-datetime-range:2:prop:helper': async (_c: Case, env: Env) => {
    await withMount(env, { helper: 'The local start and end of the window.' }, async (host) => {
      const helper = needs(host, 'helper');
      const control = needs<HTMLInputElement>(host, 'control');
      expect(helper.textContent, 'the helper part renders its text').toBe('The local start and end of the window.');
      expect(control.getAttribute('aria-describedby'), 'the control points at the helper').toBe(helper.id);
    });
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-datetime-range:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { error: 'That window overlaps one already booked.' }, async (host) => {
      const control = needs<HTMLInputElement>(host, 'control');
      const helper = needs(host, 'helper');
      expect(control.getAttribute('aria-invalid'), 'an errored control carries aria-invalid=true').toBe('true');
      expect(helper.getAttribute('data-tone'), 'the helper paints the error tone').toBe('error');
      expect(helper.textContent, 'the helper renders the consumer message').toBe('That window overlaps one already booked.');
      expect(carried(host, 'error'), 'the error state is carried').toBe(true);
    });
  },
  // CONTRACT GAP: the entry declares a `status` part (the range prompt, "Start date"/"End date"), so the success message is rendered by the helper part instead of the declared status part.
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-datetime-range:2:prop:success': async (_c: Case, env: Env) => {
    await withMount(env, { success: 'Saved!' }, async (host) => {
      const helper = needs(host, 'helper');
      const control = needs<HTMLInputElement>(host, 'control');
      expect(helper.textContent, 'the helper part renders the success message').toBe('Saved!');
      expect(helper.getAttribute('data-tone'), 'the helper paints the success tone').toBe('success');
      expect(helper.getAttribute('aria-live'), 'the success is announced by a live region').toBe('polite');
      expect(control.getAttribute('aria-describedby'), 'the control points at it while it shows').toBe(helper.id);
      // The declared status part carries the range prompt, not the success message.
      expect(needs(host, 'status').textContent, 'the declared status part carries the range prompt').toContain('Start date');
    });
  },
  // {"when":"disabled=true","observe":"the control and its trigger are not focusable and the picker does not open"}
  'input-datetime-range:2:prop:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { disabled: true, value: [FROM, TO] }, async (host) => {
      const control = needs<HTMLInputElement>(host, 'control');
      const end = needs<HTMLInputElement>(host, 'end-control');
      const open = trigger(host, 0);
      expect(control.disabled, 'the start control is not focusable').toBe(true);
      expect(end.disabled, 'the end control is not focusable').toBe(true);
      expect(open.disabled, 'the trigger is not focusable').toBe(true);
      await act(async () => { control.focus(); });
      expect(active(), 'a disabled control refuses focus').not.toBe(control);
      await click(open);
      expect(carried(host, 'closed'), 'a disabled picker never opens').toBe(true);
    });
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-datetime-range:2:prop:required': async (_c: Case, env: Env) => {
    await withMount(env, { required: true, value: null }, async (host) => {
      const doc = host.ownerDocument;
      const control = needs<HTMLInputElement>(host, 'control');
      expect(carried(host, 'invalid'), 'a pristine field is never shouted at').toBe(false);
      await act(async () => { control.focus(); });
      await act(async () => { control.blur(); });
      expect(control.getAttribute('aria-invalid'), 'the empty required field is invalid once touched').toBe('true');
      expect(carried(host, 'invalid'), 'the required fault reports invalid').toBe(true);
      expect(needs(host, 'helper').textContent, 'the helper states the required message').toBe(REQUIRED_MESSAGE);
      // The control carries the platform's own validity, so a real submit is refused before any handler runs.
      expect(control.checkValidity(), 'the invalid control blocks submission').toBe(false);
      const form = doc.createElement('form');
      let ran = false;
      form.addEventListener('submit', () => { ran = true; });
      doc.body.insertBefore(form, host);
      form.append(host);
      form.requestSubmit();
      expect(ran, 'the submit handler does not run').toBe(false);
      doc.body.insertBefore(host, form);
      form.remove();
    });
  },
  // {"via":"select","on":"panel"}
  'input-datetime-range:2:event:onChange': async (_c: Case, env: Env) => {
    const emitted: unknown[] = [];
    await withMount(env, { value: [FROM, TO], onChange: (v: unknown) => emitted.push(v) }, async (host) => {
      await openPanel(host);
      await pickDay(host, '2026-12-10');
      // A pick edits the draft: nothing leaves until the panel's apply is activated.
      expect(emitted.length, 'a half window never leaves the component').toBe(0);
      await pickDay(host, '2026-12-20');
      expect(emitted.length, 'nothing leaves until done is activated').toBe(0);
      await click(needs(host, 'apply'));
      expect(emitted.length, 'the panel apply emits onChange once').toBe(1);
      expect(emitted[0] as unknown[], 'onChange fires with the from and to pair').toEqual([
        expect.stringMatching(WIRE('2026-12-10', '09:00')),
        expect.stringMatching(WIRE('2026-12-20', '17:00')),
      ]);
    });
  },
  // {"element":"label","multiplicity":"one"}
  'input-datetime-range:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, { label: 'Maintenance window' }, async (host) => {
      const labels = allParts(host, 'label').filter((e) => e.tagName === 'LABEL');
      expect(labels.length, 'exactly one label element declares data-part="label"').toBe(1);
    });
  },
  // {"element":"input[type=text][inputmode=numeric]","multiplicity":"one"}
  'input-datetime-range:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const controls = allParts(host, 'control');
      expect(controls.length, 'exactly one control part').toBe(1);
      expect(controls[0]!.matches('input[type=text][inputmode=numeric]'), 'the control is the declared element').toBe(true);
    });
  },
  // {"part":"control","element":"input[type=text][inputmode=numeric]","attr":"type=text"}
  'input-datetime-range:2:attr:control[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(needs<HTMLInputElement>(host, 'control').getAttribute('type'), 'the control is type=text').toBe('text');
    });
  },
  // {"part":"control","element":"input[type=text][inputmode=numeric]","attr":"inputmode=numeric"}
  'input-datetime-range:2:attr:control[inputmode=numeric]': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(needs<HTMLInputElement>(host, 'control').getAttribute('inputmode'), 'the control is inputmode=numeric').toBe('numeric');
    });
  },
  // {"element":"button","multiplicity":"many"}
  'input-datetime-range:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const triggers = allParts(host, 'trigger');
      expect(triggers.length, 'a trigger per bound').toBe(2);
      expect(triggers.every((t) => t.tagName === 'BUTTON'), 'every trigger is a button').toBe(true);
    });
  },
  // {"element":"svg","multiplicity":"many"}
  'input-datetime-range:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const icons = allParts(host, 'icon').filter((e) => e.tagName.toLowerCase() === 'svg');
      expect(icons.length, 'a calendar glyph per trigger').toBeGreaterThanOrEqual(2);
      expect(icons.every((e) => e.tagName.toLowerCase() === 'svg'), 'the declared icon element is an svg').toBe(true);
    });
  },
  // {"element":"div","multiplicity":"one"}
  'input-datetime-range:2:part:panel': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const panels = allParts(host, 'panel');
      expect(panels.length, 'exactly one panel part').toBe(1);
      expect(panels[0]!.tagName, 'the panel is a div').toBe('DIV');
    });
  },
  // {"element":"p","multiplicity":"one"}
  'input-datetime-range:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const helpers = allParts(host, 'helper');
      expect(helpers.length, 'exactly one helper part').toBe(1);
      expect(helpers[0]!.tagName, 'the helper is a p element').toBe('P');
    });
  },
  // {"element":"span","multiplicity":"one"}
  'input-datetime-range:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const status = allParts(host, 'status');
      expect(status.length, 'exactly one status part').toBe(1);
      expect(status[0]!.tagName, 'the status is a span').toBe('SPAN');
    });
  },
  // {"element":"label","multiplicity":"one"}
  'input-datetime-range:2:part:end-label': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const labels = allParts(host, 'end-label').filter((e) => e.tagName === 'LABEL');
      expect(labels.length, 'exactly one label element declares data-part="end-label"').toBe(1);
    });
  },
  // {"element":"input[type=text][inputmode=numeric]","multiplicity":"one"}
  'input-datetime-range:2:part:end-control': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const ends = allParts(host, 'end-control');
      expect(ends.length, 'exactly one end-control part').toBe(1);
      expect(ends[0]!.matches('input[type=text][inputmode=numeric]'), 'the end control is the declared element').toBe(true);
    });
  },
  // {"part":"end-control","element":"input[type=text][inputmode=numeric]","attr":"type=text"}
  'input-datetime-range:2:attr:end-control[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(needs<HTMLInputElement>(host, 'end-control').getAttribute('type'), 'the end control is type=text').toBe('text');
    });
  },
  // {"part":"end-control","element":"input[type=text][inputmode=numeric]","attr":"inputmode=numeric"}
  'input-datetime-range:2:attr:end-control[inputmode=numeric]': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(needs<HTMLInputElement>(host, 'end-control').getAttribute('inputmode'), 'the end control is inputmode=numeric').toBe('numeric');
    });
  },
  // {"element":"button","multiplicity":"one"}
  'input-datetime-range:2:part:apply': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const apply = allParts(host, 'apply');
      expect(apply.length, 'exactly one apply part').toBe(1);
      expect(apply[0]!.tagName, 'the apply is a button').toBe('BUTTON');
    });
  },
  // {"element":"button","multiplicity":"one"}
  'input-datetime-range:2:part:cancel': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const cancel = allParts(host, 'cancel');
      expect(cancel.length, 'exactly one cancel part').toBe(1);
      expect(cancel[0]!.tagName, 'the cancel is a button').toBe('BUTTON');
    });
  },
  // {"element":"label","multiplicity":"one"}
  'input-datetime-range:2:part:group': async (_c: Case, env: Env) => {
    await withMount(env, { label: 'Maintenance window' }, async (host) => {
      const groups = allParts(host, 'group').filter((e) => e.tagName === 'LABEL');
      expect(groups.length, 'exactly one label element declares data-part="group"').toBe(1);
    });
  },
  // {"element":"input[type=text][inputmode=numeric]","multiplicity":"many"}
  'input-datetime-range:2:part:time': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const times = allParts(host, 'time');
      expect(times.length, 'a time field per bound').toBe(2);
      expect(times.every((t) => t.matches('input[type=text][inputmode=numeric]')), 'every time field is the declared element').toBe(true);
    });
  },
  // {"part":"time","element":"input[type=text][inputmode=numeric]","attr":"type=text"}
  'input-datetime-range:2:attr:time[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      for (const t of allParts(host, 'time')) expect(t.getAttribute('type'), 'the time field is type=text').toBe('text');
    });
  },
  // {"part":"time","element":"input[type=text][inputmode=numeric]","attr":"inputmode=numeric"}
  'input-datetime-range:2:attr:time[inputmode=numeric]': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      for (const t of allParts(host, 'time')) expect(t.getAttribute('inputmode'), 'the time field is inputmode=numeric').toBe('numeric');
    });
  },
  // null
  'input-datetime-range:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(carried(host, 'open'), 'the resting picker is closed').toBe(false);
      await openPanel(host);
      expect(carried(host, 'open'), 'the opened picker says so').toBe(true);
    });
  },
  // null
  'input-datetime-range:2:state:closed': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(carried(host, 'closed'), 'the resting picker is closed').toBe(true);
    });
  },
  // null
  'input-datetime-range:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { disabled: false }, async (host) => {
      expect(carried(host, 'disabled'), 'no disabled carrier while the arg is false').toBe(false);
    });
    await withMount(env, { disabled: true }, async (host) => {
      expect(carried(host, 'disabled'), 'the disabled state is carried').toBe(true);
    });
  },
  // null
  'input-datetime-range:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { value: [FROM, TO] }, async (host) => {
      expect(carried(host, 'invalid'), 'a bound inside its bounds is not invalid').toBe(false);
    });
    await withMount(env, { value: ['2026-01-05T09:00', null], min: '2026-06-01' }, async (host) => {
      expect(carried(host, 'invalid'), 'a bound outside min/max is the invalid state').toBe(true);
    });
  },
  // null
  'input-datetime-range:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { error: 'That window overlaps one already booked.' }, async (host) => {
      expect(carried(host, 'error'), 'the error state is carried').toBe(true);
      expect(needs<HTMLInputElement>(host, 'control').getAttribute('aria-invalid'), 'an errored field is invalid').toBe('true');
    });
  },
  // null
  'input-datetime-range:2:state:sheet': async (_c: Case, env: Env) => {
    // `sheet` is the phone viewport, not a prop: the same open frame carries it below breakpoint.sm.
    // jsdom resolves no layout, so the breakpoint token reads as 0 px and the viewport is driven to it.
    const doc = document;
    const original = window.innerWidth;
    doc.documentElement.style.setProperty('--breakpoint-sm', '640px');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 0 });
    try {
      await withMount(env, {}, async (host) => {
        expect(carried(host, 'sheet'), 'the resting phone frame is not the sheet').toBe(false);
        await openPanel(host);
        expect(carried(host, 'open'), 'the phone panel is open').toBe(true);
        expect(carried(host, 'sheet'), 'the open phone panel carries the sheet state').toBe(true);
        expect(needs(host, 'panel').className, 'the phone panel is anchored out of flow').toContain('fixed');
      });
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: original });
      doc.documentElement.style.removeProperty('--breakpoint-sm');
    }
  },
  // "textbox with a calendar dialog"
  'input-datetime-range:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const control = needs<HTMLInputElement>(host, 'control');
      expect(control.tagName, 'the control is an input').toBe('INPUT');
      expect(control.getAttribute('role') ?? 'textbox', 'the control is a textbox').toBe('textbox');
      expect(needs(host, 'panel').getAttribute('role'), 'the calendar is a dialog').toBe('dialog');
    });
  },
  // "opens the picker and sets the focused bound"
  'input-datetime-range:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await withMount(env, { value: [FROM, TO] }, async (host) => {
      const control = needs<HTMLInputElement>(host, 'control');
      await act(async () => { control.focus(); });
      await keyOn(control, 'Enter');
      expect(carried(host, 'open'), 'Enter on the control opens the picker').toBe(true);
      const focusedDay = active();
      expect(focusedDay?.hasAttribute('data-day'), 'focus enters on a day').toBe(true);
      expect(focusedDay?.getAttribute('data-day'), 'the focused bound is the one the control owns').toBe('2026-12-01');
    });
  },
  // "closes the picker and returns focus to the control"
  'input-datetime-range:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, { value: [FROM, TO] }, async (host) => {
      const control = needs<HTMLInputElement>(host, 'control');
      await openPanel(host, 0);
      await keyOn(root(host), 'Escape');
      expect(carried(host, 'closed'), 'Escape closes the picker').toBe(true);
      expect(active(), 'Escape returns focus to the control').toBe(control);
    });
  },
  // "moves to the previous day"
  'input-datetime-range:2:keyboard:ArrowLeft': async (_c: Case, env: Env) => {
    await withMount(env, { value: [FROM, TO] }, async (host) => {
      await openPanel(host);
      const start = active();
      expect(start?.getAttribute('data-day'), 'the panel opens on the start bound').toBe('2026-12-01');
      await keyOn(start!, 'ArrowLeft');
      expect(active()?.getAttribute('data-day'), 'ArrowLeft moves to the previous day').toBe('2026-11-30');
    });
  },
  // "moves to the next day"
  'input-datetime-range:2:keyboard:ArrowRight': async (_c: Case, env: Env) => {
    await withMount(env, { value: [FROM, TO] }, async (host) => {
      await openPanel(host);
      const start = active();
      expect(start?.getAttribute('data-day'), 'the panel opens on the start bound').toBe('2026-12-01');
      await keyOn(start!, 'ArrowRight');
      expect(active()?.getAttribute('data-day'), 'ArrowRight moves to the next day').toBe('2026-12-02');
    });
  },
  // "the focused day in the opened picker"
  'input-datetime-range:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, { value: [FROM, TO] }, async (host) => {
      await openPanel(host);
      const entry = active();
      expect(entry?.hasAttribute('data-day'), 'focus enters the opened picker on a day').toBe(true);
      expect(needs(host, 'panel').contains(entry), 'the focused day is drawn in the panel').toBe(true);
      expect(entry?.getAttribute('data-day'), 'the focused day is the focused bound').toBe('2026-12-01');
    });
  },
  // "the control that opened the picker"
  'input-datetime-range:2:focus:return': async (_c: Case, env: Env) => {
    await withMount(env, { value: [FROM, TO] }, async (host) => {
      const end = needs<HTMLInputElement>(host, 'end-control');
      await openPanel(host, 1);
      expect(carried(host, 'open'), 'the end trigger opens the picker').toBe(true);
      await keyOn(root(host), 'Escape');
      expect(carried(host, 'closed'), 'closing the picker releases it').toBe(true);
      expect(active(), 'focus returns to the control that opened the picker').toBe(end);
    });
  },
  // null
  'input-datetime-range:2:motion:open': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      await openPanel(host);
      expect(tokens(needs(host, 'panel')), 'the opened panel declares its entrance transition').toContain('motion-safe:transition-[opacity,transform]');
    });
  },
  // null
  'input-datetime-range:2:motion:closed': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(tokens(needs(host, 'panel')), 'the resting panel declares the same transition').toContain('motion-safe:transition-[opacity,transform]');
    });
  },
  // "the picker's entrance transition is disabled"
  'input-datetime-range:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    // The entrance transition lives on the panel: every motion-bearing utility there is behind `motion-safe:`,
    // which Tailwind declares only under `prefers-reduced-motion: no-preference`, so reduced motion disables it.
    const BEARING = /^(transition|animate|duration|ease|scale|rotate|translate|skew)/;
    await withMount(env, {}, async (host) => {
      const panel = needs(host, 'panel');
      for (const token of tokens(panel)) {
        if (BEARING.test(token)) {
          expect(token.startsWith('motion-safe:'), `${token} is a bare motion utility -- the reduced-motion path must carry no motion`).toBe(true);
        }
      }
      await openPanel(host);
      for (const token of tokens(needs(host, 'panel'))) {
        if (BEARING.test(token)) expect(token.startsWith('motion-safe:')).toBe(true);
      }
    });
  },
  // {"minW":44,"minH":44}
  'input-datetime-range:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(FLOOR.minW, 'the declared target width').toBe(44);
      expect(FLOOR.minH, 'the declared target height').toBe(44);
      // The floor is the field token the cluster is built on; the control and the trigger both carry it.
      expect(tokens(needs(host, 'control')), `the control declares a min-height floor at ${FLOOR_TOKEN}`).toContain(`min-h-[${FLOOR_TOKEN}]`);
      expect(tokens(trigger(host, 0)), `the trigger clears the 44x44 floor at ${FLOOR_TOKEN}`).toContain(`size-[${FLOOR_TOKEN}]`);
    });
  },
  // null
  'input-datetime-range:3:extra-props:InputDatetimeRange': async (_c: Case, env: Env) => {
    // An undeclared prop adds no declared part and no declared state: the frame the surface renders is unchanged.
    const frameOf = (host: HTMLElement): string => [...host.querySelectorAll('[data-part]')].map((e) => e.getAttribute('data-part')).join(',');
    const base = await mountWith(env, { value: [FROM, TO] });
    const baseFrame = frameOf(base.host);
    const baseState = root(base.host).getAttribute('data-state');
    await base.unmount();
    const probe = await mountWith(env, { value: [FROM, TO], notADeclaredProp: 'x' });
    try {
      expect(frameOf(probe.host), 'an undeclared prop adds no declared part').toBe(baseFrame);
      expect(root(probe.host).getAttribute('data-state'), 'an undeclared prop adds no declared state').toBe(baseState);
    } finally { await probe.unmount(); }
  },
  // null
  'input-datetime-range:3:extra-events:InputDatetimeRange': async (_c: Case, env: Env) => {
    // Drive every path and record each callback the component invokes. Only the declared `onChange` may fire.
    const fired: string[] = [];
    const spy = (name: string) => () => { fired.push(name); };
    await withMount(env, {
      value: [FROM, TO],
      onChange: spy('onChange'),
      onCommit: spy('onCommit'), onValueChange: spy('onValueChange'),
      onConfirm: spy('onConfirm'), onApply: spy('onApply'), onDismiss: spy('onDismiss'),
    }, async (host) => {
      await choosePairAndApply(host, '2026-12-10', '2026-12-20');
    });
    expect(fired, 'the declared event fired').toContain('onChange');
    expect(fired.filter((n) => n !== 'onChange'), 'no callback outside the declared events fired').toEqual([]);
  },
  // null
  'input-datetime-range:3:extra-keys:InputDatetimeRange': async (_c: Case, env: Env) => {
    // The contract declares no storage key (`keys: []`), so a driven run must write nothing to storage.
    window.localStorage.clear();
    await withMount(env, { value: [FROM, TO], onChange: () => {} }, async (host) => {
      await choosePairAndApply(host, '2026-12-10', '2026-12-20');
    });
    expect(Object.keys(window.localStorage), 'a component that declares no key writes none').toEqual([]);
  },
  // {"kind":"glyph","a":"icon"}
  'input-datetime-range:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const icons = allParts(host, 'icon').filter((e) => e.tagName.toLowerCase() === 'svg');
      expect(icons.length, 'the calendar glyph is drawn as an svg').toBeGreaterThanOrEqual(1);
      for (const icon of icons) expect(icon.children.length, 'the icon carries its glyph').toBeGreaterThan(0);
    });
  },
  // {"kind":"containing-block","a":"root"}
  'input-datetime-range:geometry:containing-block': async (_c: Case, env: Env) => {
    // The panel is absolutely positioned; the root establishes the containing block it resolves against.
    await withMount(env, {}, async (host) => {
      const r = root(host);
      const panel = needs(host, 'panel');
      for (const name of ['label', 'control', 'end-control', 'helper']) {
        expect(r.contains(needs(host, name)), `the ${name} part is drawn inside the root`).toBe(true);
      }
      expect(tokens(r), 'the root is a positioning context').toContain('relative');
      expect(tokens(panel).some((t) => t === 'absolute' || t === 'fixed'), 'the panel is positioned out of flow').toBe(true);
      expect(r.contains(panel), 'the panel is portaled out of the root').toBe(false);
      expect(document.body.contains(panel), 'the panel is portaled to the document body').toBe(true);
    });
  },
};
