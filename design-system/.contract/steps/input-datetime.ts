// Steps for input-datetime: one per prose fact. Each asserts the fact its own case states -- the declared
// value is written into the test, and the case that owns the fact is the one that asserts it. Imports only
// the runner, React's `act` and the declared component surface (never an undeclared export of it).
import { expect, vi } from 'vitest';
import { act } from 'react';
import type { Env, Step } from '../runtime';

/** The declared fixture values this suite asserts against (InputDatetime.fixtures.ts). */
const AT = '2026-12-31T14:30';
const LABEL = 'Review opens';
const HELPER = 'The local time the review opens.';
const ERROR = 'That slot is already taken.';
const SUCCESS = 'Saved!';
/** `component-field-height` -- the touch floor the contract's `target` names (tokens.css: 44px). */
const FIELD_HEIGHT_TOKEN = '--component-field-height';

type Args = Record<string, unknown>;

const need = (host: HTMLElement, part: string): HTMLElement => {
  const el = host.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
  if (!el) throw new Error(`no [data-part="${part}"] in the frame`);
  return el;
};
const part = (host: HTMLElement, name: string): HTMLElement => need(host, name);
const root = (host: HTMLElement): HTMLElement => need(host, 'root');
const control = (host: HTMLElement): HTMLInputElement => need(host, 'control') as HTMLInputElement;
const trigger = (host: HTMLElement): HTMLButtonElement => need(host, 'trigger') as HTMLButtonElement;
const timeField = (host: HTMLElement): HTMLInputElement => need(host, 'time') as HTMLInputElement;
const confirm = (host: HTMLElement): HTMLButtonElement => need(host, 'confirm') as HTMLButtonElement;
const statesOf = (host: HTMLElement): string[] =>
  (root(host).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const carries = (host: HTMLElement, token: string): boolean => statesOf(host).includes(token);
const dayCell = (host: HTMLElement, day: string): HTMLElement => {
  const el = host.querySelector(`[data-day="${day}"]`) as HTMLElement | null;
  if (!el) throw new Error(`no day cell for ${day}`);
  return el;
};

const fire = async (el: Element, event: Event): Promise<void> => { await act(async () => { el.dispatchEvent(event); }); };
const click = (el: Element): Promise<void> => fire(el, new MouseEvent('click', { bubbles: true, cancelable: true }));
const keyOn = (el: Element, key: string): Promise<void> => fire(el, new KeyboardEvent('keydown', { key, bubbles: true }));

/** A control's value is set through the prototype setter, or React 19's value tracker de-duplicates it. */
const type = async (el: HTMLInputElement, text: string): Promise<void> => {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  await act(async () => { set.call(el, text); el.dispatchEvent(new Event('input', { bubbles: true })); });
};

/** Open the panel the way a reader does, through the calendar trigger. */
const openPanel = async (host: HTMLElement): Promise<void> => { await click(trigger(host)); };
/** Pick a day in the open calendar: the cell moves the focus onto itself and then picks. */
const pick = (host: HTMLElement, day: string): Promise<void> => click(dayCell(host, day));
/** `confirm` commits the draft the panel edits -- the datetime picker's explicit commit. */
const commit = (host: HTMLElement): Promise<void> => click(confirm(host));

const addDays = (iso: string, n: number): string => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const x = new Date(Date.UTC(y, m - 1, d) + n * 86_400_000);
  return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, '0')}-${String(x.getUTCDate()).padStart(2, '0')}`;
};

const mount = (env: Env, args: Args) => env.mount(args);

/**
 * The phone frame: `isPhone` needs the `breakpoint.sm` token, which jsdom cannot resolve (no stylesheet →
 * `getComputedStyle` yields '' → the token reads NaN, and a length probe measures 0). This stub makes the
 * token readable and pins the frame to the narrow width, so the component's own sheet branch is reached --
 * no component behaviour is faked, only the environment the component is entitled to read.
 */
const withPhone = async (run: () => Promise<void>): Promise<void> => {
  const realGCS = window.getComputedStyle;
  window.getComputedStyle = ((_el: Element) => ({ getPropertyValue: (name: string) => (name === '--breakpoint-sm' ? '640px' : '') })) as unknown as typeof window.getComputedStyle;
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 0 });
  try { await run(); }
  finally {
    window.getComputedStyle = realGCS;
    // Defined configurable above, so deleting the own property restores the prototype's own accessor.
    delete (window as unknown as { innerWidth?: number }).innerWidth;
  }
};

export const steps: Record<string, Step> = {
  // {"when":"a date and time are selected","observe":"onChange fires with the typed value while the control's text follows the active locale format"}
  'input-datetime:2:prop:value': async (_c, env) => {
    const onChange = vi.fn();
    const m = await mount(env, { value: AT, country: 'US', onChange });
    try {
      expect(control(m.host).value, "the control's text follows the active locale format").toBe('12/31/2026 14:30');
      await openPanel(m.host);
      await pick(m.host, '2026-12-10');
      await commit(m.host);
      expect(onChange, 'selecting on the panel fires onChange').toHaveBeenCalled();
      expect(String(onChange.mock.calls.at(-1)![0]), 'the emitted value is the typed ISO instant').toMatch(/^2026-12-10T14:30[+-]\d{2}:\d{2}$/);
    } finally { await m.unmount(); }
  },
  // {"when":"value is before min","observe":"aria-invalid=true and the red error state renders"}
  'input-datetime:2:prop:min': async (_c, env) => {
    const m = await mount(env, { value: '2026-01-05T09:00', min: '2026-06-01', max: '2026-12-31' });
    try {
      const c = control(m.host);
      expect(c.getAttribute('aria-invalid'), 'a value before min is invalid').toBe('true');
      expect(part(m.host, 'helper').getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
      expect(c.className, 'the control takes the error border').toContain('border-error');
      expect(carries(m.host, 'invalid'), 'the invalid state is on the root').toBe(true);
    } finally { await m.unmount(); }
  },
  // {"when":"value is after max","observe":"aria-invalid=true and the red error state renders"}
  'input-datetime:2:prop:max': async (_c, env) => {
    const m = await mount(env, { value: AT, min: '2026-01-01', max: '2026-06-01' });
    try {
      const c = control(m.host);
      expect(c.getAttribute('aria-invalid'), 'a value after max is invalid').toBe('true');
      expect(part(m.host, 'helper').getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
      expect(c.className, 'the control takes the error border').toContain('border-error');
      expect(carries(m.host, 'invalid'), 'the invalid state is on the root').toBe(true);
    } finally { await m.unmount(); }
  },
  // {"when":"force_locale is unset","observe":"the display format follows country's locale while the wire value stays the typed Date/ISO value"}
  'input-datetime:2:prop:force_locale': async (_c, env) => {
    const following = await mount(env, { country: 'BR', value: AT });
    try {
      // BR -> pt-BR -> DD/MM/YYYY; with force_locale unset the country's locale drives the display.
      expect(control(following.host).value, 'the display follows the country locale').toBe('31/12/2026 14:30');
    } finally { await following.unmount(); }
    // The wire value is the typed instant, never the locale-formatted string (typed in BR's own order).
    const onChange = vi.fn();
    const typed = await mount(env, { country: 'BR', value: AT, onChange });
    try {
      await type(control(typed.host), '10122026');
      expect(String(onChange.mock.calls.at(-1)![0]), 'the emitted value stays the typed ISO instant').toMatch(/^2026-12-10T14:30[+-]\d{2}:\d{2}$/);
    } finally { await typed.unmount(); }
  },
  // {"when":"country='CA' and force_locale is unset","observe":"the control masks and renders in en-CA order (2026-12-31) and the calendar week starts on the locale's first day; force_locale, when set, wins over country's locale; the wire value is unchanged"}
  'input-datetime:2:prop:country': async (_c, env) => {
    const ca = await mount(env, { country: 'CA', value: AT });
    try {
      expect(control(ca.host).value, 'en-CA renders YYYY-MM-DD').toBe('2026-12-31 14:30');
      // The calendar week starts on the locale's first day: en-CA's week begins on Sunday.
      const first = new Intl.DateTimeFormat('en-CA', { weekday: 'narrow', timeZone: 'UTC' }).format(Date.UTC(2024, 0, 7));
      expect(m_head(ca.host), 'the first column is the locale week start').toBe(first);
    } finally { await ca.unmount(); }
    // force_locale, when set, wins over the country's locale.
    const forced = await mount(env, { country: 'CA', force_locale: 'en-US', value: AT });
    try {
      expect(control(forced.host).value, 'force_locale overrides the country locale').toBe('12/31/2026 14:30');
    } finally { await forced.unmount(); }
    // The wire value is unchanged by the locale.
    const onChange = vi.fn();
    const typed = await mount(env, { country: 'CA', value: AT, onChange });
    try {
      await type(control(typed.host), '20260102');
      expect(String(onChange.mock.calls.at(-1)![0]), 'the emitted value is the ISO instant, not a locale string').toMatch(/^2026-01-02T14:30[+-]\d{2}:\d{2}$/);
    } finally { await typed.unmount(); }
  },
  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'input-datetime:2:prop:label': async (_c, env) => {
    const m = await mount(env, { label: LABEL, value: AT });
    try {
      const label = need(m.host, 'label');
      expect(label.tagName).toBe('LABEL');
      expect(label.getAttribute('for'), "the label's for points at the control's id").toBe(control(m.host).id);
      expect(label.textContent, 'the label carries the declared name').toContain(LABEL);
    } finally { await m.unmount(); }
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-datetime:2:prop:helper': async (_c, env) => {
    const m = await mount(env, { helper: HELPER, value: AT });
    try {
      const helper = need(m.host, 'helper');
      expect(helper.textContent, 'the helper renders its text').toContain(HELPER);
      expect((control(m.host).getAttribute('aria-describedby') ?? '').split(/\s+/), 'aria-describedby points at the helper').toContain(helper.id);
    } finally { await m.unmount(); }
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-datetime:2:prop:error': async (_c, env) => {
    const m = await mount(env, { error: ERROR, value: AT });
    try {
      expect(control(m.host).getAttribute('aria-invalid'), 'the control carries aria-invalid=true').toBe('true');
      const helper = need(m.host, 'helper');
      expect(helper.getAttribute('data-tone'), 'the helper paints the error tone').toBe('error');
      expect(helper.textContent, 'the helper renders the message').toContain(ERROR);
    } finally { await m.unmount(); }
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-datetime:2:prop:success': async (_c, env) => {
    // No `status` part is declared (parts: root,label,control,trigger,icon,panel,helper,confirm,time), so the helper renders it.
    const m = await mount(env, { success: SUCCESS, value: AT });
    try {
      const helper = need(m.host, 'helper');
      expect(helper.getAttribute('data-tone'), 'the helper paints the success tone').toBe('success');
      expect(helper.textContent, 'the helper renders the success message').toContain(SUCCESS);
      expect(helper.getAttribute('aria-live'), 'the success message is announced').toBe('polite');
      expect((control(m.host).getAttribute('aria-describedby') ?? '').split(/\s+/), 'aria-describedby points at it while it shows').toContain(helper.id);
    } finally { await m.unmount(); }
  },
  // {"when":"disabled=true","observe":"the control and its trigger are not focusable and the picker does not open"}
  'input-datetime:2:prop:disabled': async (_c, env) => {
    const m = await mount(env, { disabled: true, value: AT });
    try {
      const c = control(m.host);
      expect(c.disabled, 'the control is not focusable').toBe(true);
      const t = trigger(m.host);
      expect(t.disabled, 'the trigger is not focusable').toBe(true);
      c.focus();
      expect(document.activeElement, 'the control cannot take focus').not.toBe(c);
      await click(t);
      expect(carries(m.host, 'closed'), 'a disabled picker never opens').toBe(true);
    } finally { await m.unmount(); }
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-datetime:2:prop:required': async (_c, env) => {
    const m = await mount(env, { required: true, value: null });
    try {
      const c = control(m.host);
      // Blur marks the field touched, which is when a required-empty value validates.
      await act(async () => { c.focus(); });
      await act(async () => { c.blur(); });
      expect(c.getAttribute('aria-invalid'), 'the touched empty required control is invalid').toBe('true');
      const helper = need(m.host, 'helper');
      expect(helper.getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
      expect(helper.textContent, 'the helper states the required message').toContain('This field is required');
      expect(carries(m.host, 'invalid'), 'the invalid state is on the root').toBe(true);
      // The native validity blocks the form it sits in, so a submit handler never runs.
      expect(c.checkValidity(), 'the invalid field blocks submission').toBe(false);
    } finally { await m.unmount(); }
  },
  // {"via":"select","on":"panel"}
  'input-datetime:2:event:onChange': async (_c, env) => {
    const onChange = vi.fn();
    const m = await mount(env, { value: AT, onChange });
    try {
      await openPanel(m.host);
      await pick(m.host, '2026-12-05');
      await commit(m.host);
      expect(onChange, 'selecting on the panel fires onChange').toHaveBeenCalledTimes(1);
      const payload = String(onChange.mock.calls[0]![0]);
      expect(payload, 'the payload is the typed ISO instant').toMatch(/^2026-12-05T14:30[+-]\d{2}:\d{2}$/);
    } finally { await m.unmount(); }
  },
  // {"element":"label","multiplicity":"one"}
  'input-datetime:2:part:label': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      const els = [...m.host.querySelectorAll('[data-part="label"]')];
      expect(els.length, 'exactly one node carries data-part="label"').toBe(1);
      expect(els[0]!.tagName, 'the label part is a label element').toBe('LABEL');
    } finally { await m.unmount(); }
  },
  // {"element":"input[type=text][inputmode=numeric]","multiplicity":"one"}
  'input-datetime:2:part:control': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      const els = m.host.querySelectorAll<HTMLElement>('[data-part="control"]');
      expect(els.length, 'exactly one control').toBe(1);
      expect(els[0]!.matches('input[type=text][inputmode=numeric]'), 'the control is input[type=text][inputmode=numeric]').toBe(true);
    } finally { await m.unmount(); }
  },
  // {"part":"control","element":"input[type=text][inputmode=numeric]","attr":"type=text"}
  'input-datetime:2:attr:control[type=text]': async (_c, env) => {
    const m = await mount(env, env.args);
    try { expect(control(m.host).getAttribute('type')).toBe('text'); } finally { await m.unmount(); }
  },
  // {"part":"control","element":"input[type=text][inputmode=numeric]","attr":"inputmode=numeric"}
  'input-datetime:2:attr:control[inputmode=numeric]': async (_c, env) => {
    const m = await mount(env, env.args);
    try { expect(control(m.host).getAttribute('inputmode')).toBe('numeric'); } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"one"}
  'input-datetime:2:part:trigger': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      const els = m.host.querySelectorAll('[data-part="trigger"]');
      expect(els.length, 'a picker carries exactly one trigger').toBe(1);
      expect(els[0]!.tagName, 'the trigger is a button').toBe('BUTTON');
    } finally { await m.unmount(); }
  },
  // {"element":"svg","multiplicity":"one"}
  'input-datetime:2:part:icon': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      // The composed month-nav `icon-button`s carry a `[data-part="icon"]` span of their own; the component's
      // own icon part is the one svg glyph, inside its calendar trigger.
      const svgs = m.host.querySelectorAll('svg[data-part="icon"]');
      expect(svgs.length, 'exactly one svg carries data-part="icon"').toBe(1);
      expect(trigger(m.host).contains(svgs[0]!), 'the glyph is inside the calendar trigger').toBe(true);
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'input-datetime:2:part:panel': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      const els = m.host.querySelectorAll('[data-part="panel"]');
      expect(els.length, 'exactly one panel').toBe(1);
      expect(els[0]!.tagName, 'the panel is a div').toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"p","multiplicity":"one"}
  'input-datetime:2:part:helper': async (_c, env) => {
    const m = await mount(env, { helper: HELPER, value: AT });
    try {
      const els = m.host.querySelectorAll('[data-part="helper"]');
      expect(els.length, 'exactly one helper').toBe(1);
      expect(els[0]!.tagName, 'the helper is a p').toBe('P');
    } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"one"}
  'input-datetime:2:part:confirm': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      const els = m.host.querySelectorAll('[data-part="confirm"]');
      expect(els.length, 'exactly one confirm control').toBe(1);
      expect(els[0]!.tagName, 'the confirm control is a button').toBe('BUTTON');
    } finally { await m.unmount(); }
  },
  // {"element":"input[type=text][inputmode=numeric]","multiplicity":"one"}
  'input-datetime:2:part:time': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      const els = m.host.querySelectorAll<HTMLElement>('[data-part="time"]');
      expect(els.length, 'exactly one time field').toBe(1);
      expect(els[0]!.matches('input[type=text][inputmode=numeric]'), 'the time field is input[type=text][inputmode=numeric]').toBe(true);
    } finally { await m.unmount(); }
  },
  // {"part":"time","element":"input[type=text][inputmode=numeric]","attr":"type=text"}
  'input-datetime:2:attr:time[type=text]': async (_c, env) => {
    const m = await mount(env, env.args);
    try { expect(timeField(m.host).getAttribute('type')).toBe('text'); } finally { await m.unmount(); }
  },
  // {"part":"time","element":"input[type=text][inputmode=numeric]","attr":"inputmode=numeric"}
  'input-datetime:2:attr:time[inputmode=numeric]': async (_c, env) => {
    const m = await mount(env, env.args);
    try { expect(timeField(m.host).getAttribute('inputmode')).toBe('numeric'); } finally { await m.unmount(); }
  },
  // null -- the `open` state is carried while the panel is open.
  'input-datetime:2:state:open': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      await openPanel(m.host);
      expect(carries(m.host, 'open'), 'the opened picker says so').toBe(true);
    } finally { await m.unmount(); }
  },
  // null -- the `closed` state is carried at rest.
  'input-datetime:2:state:closed': async (_c, env) => {
    const m = await mount(env, env.args);
    try { expect(carries(m.host, 'closed'), 'the resting picker is closed').toBe(true); } finally { await m.unmount(); }
  },
  // null -- the `disabled` state is carried while disabled=true.
  'input-datetime:2:state:disabled': async (_c, env) => {
    const m = await mount(env, { disabled: true, value: AT });
    try { expect(carries(m.host, 'disabled'), 'the disabled state is on the root').toBe(true); } finally { await m.unmount(); }
  },
  // null -- the `invalid` state is carried while the value is out of bounds.
  'input-datetime:2:state:invalid': async (_c, env) => {
    const m = await mount(env, { value: '2026-01-05T09:00', min: '2026-06-01', max: '2026-12-31' });
    try { expect(carries(m.host, 'invalid'), 'the invalid state is on the root').toBe(true); } finally { await m.unmount(); }
  },
  // null -- the `error` state is carried while a consumer error is set.
  'input-datetime:2:state:error': async (_c, env) => {
    const m = await mount(env, { error: ERROR, value: AT });
    try { expect(carries(m.host, 'error'), 'the error state is on the root').toBe(true); } finally { await m.unmount(); }
  },
  // null -- the `sheet` state is carried at <= breakpoint.sm, reached here through the phone frame.
  'input-datetime:2:state:sheet': async (_c, env) => {
    await withPhone(async () => {
      const m = await mount(env, env.args);
      try {
        await openPanel(m.host);
        expect(carries(m.host, 'sheet'), 'a phone frame carries the sheet state').toBe(true);
      } finally { await m.unmount(); }
    });
  },
  // "textbox with a calendar dialog" -- the control is a textbox and the panel is its dialog.
  'input-datetime:2:a11y:role': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      const c = control(m.host);
      const role = c.getAttribute('role') ?? (c.tagName.toLowerCase() === 'input' && c.getAttribute('type') === 'text' ? 'textbox' : '');
      expect(role, 'the control is a textbox').toBe('textbox');
      expect(need(m.host, 'panel').getAttribute('role'), 'the calendar is a dialog').toBe('dialog');
      expect(trigger(m.host).getAttribute('aria-haspopup'), 'the trigger opens that dialog').toBe('dialog');
    } finally { await m.unmount(); }
  },
  // "opens the picker and confirms the focused value" -- Enter opens the closed control, then commits the focused day.
  'input-datetime:2:keyboard:Enter': async (_c, env) => {
    const onChange = vi.fn();
    const m = await mount(env, { value: AT, onChange });
    try {
      await keyOn(control(m.host), 'Enter');
      expect(carries(m.host, 'open'), 'Enter opens the picker').toBe(true);
      const focused = document.activeElement as HTMLElement;
      expect(focused?.hasAttribute('data-day'), 'the opened picker focuses a day').toBe(true);
      // Enter confirms the FOCUSED day: move the focus onto a day that differs from the saved value so the
      // commit is observable, then Enter commits exactly that focused day.
      await keyOn(focused, 'ArrowRight');
      const moved = document.activeElement as HTMLElement;
      const confirmed = moved.getAttribute('data-day')!;
      await keyOn(moved, 'Enter');
      expect(carries(m.host, 'closed'), 'Enter confirms and closes').toBe(true);
      expect(String(onChange.mock.calls.at(-1)![0]), 'Enter confirms the focused value').toMatch(new RegExp(`^${confirmed}T14:30[+-]\\d{2}:\\d{2}$`));
    } finally { await m.unmount(); }
  },
  // "closes the picker and returns focus to the control" -- Escape on the open picker.
  'input-datetime:2:keyboard:Escape': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      await openPanel(m.host);
      expect(carries(m.host, 'open'), 'the picker is open before Escape').toBe(true);
      await keyOn(root(m.host), 'Escape');
      expect(carries(m.host, 'closed'), 'Escape closes the picker').toBe(true);
      expect(document.activeElement, 'focus returns to the control').toBe(control(m.host));
    } finally { await m.unmount(); }
  },
  // "moves to the previous day" -- ArrowLeft on the focused day in the open picker.
  'input-datetime:2:keyboard:ArrowLeft': async (_c, env) => {
    const m = await mount(env, { value: AT });
    try {
      await openPanel(m.host);
      const focused = document.activeElement as HTMLElement;
      const day = focused.getAttribute('data-day')!;
      await keyOn(focused, 'ArrowLeft');
      const after = document.activeElement as HTMLElement;
      expect(after.getAttribute('data-day'), 'the focus moves to the previous day').toBe(addDays(day, -1));
    } finally { await m.unmount(); }
  },
  // "moves to the next day" -- ArrowRight on the focused day in the open picker.
  'input-datetime:2:keyboard:ArrowRight': async (_c, env) => {
    const m = await mount(env, { value: AT });
    try {
      await openPanel(m.host);
      const focused = document.activeElement as HTMLElement;
      const day = focused.getAttribute('data-day')!;
      await keyOn(focused, 'ArrowRight');
      const after = document.activeElement as HTMLElement;
      expect(after.getAttribute('data-day'), 'the focus moves to the next day').toBe(addDays(day, 1));
    } finally { await m.unmount(); }
  },
  // "moves to the previous week" -- ArrowUp on the focused day in the open picker.
  'input-datetime:2:keyboard:ArrowUp': async (_c, env) => {
    const m = await mount(env, { value: AT });
    try {
      await openPanel(m.host);
      const focused = document.activeElement as HTMLElement;
      const day = focused.getAttribute('data-day')!;
      await keyOn(focused, 'ArrowUp');
      const after = document.activeElement as HTMLElement;
      expect(after.getAttribute('data-day'), 'the focus moves to the previous week').toBe(addDays(day, -7));
    } finally { await m.unmount(); }
  },
  // "moves to the next week" -- ArrowDown on the focused day in the open picker.
  'input-datetime:2:keyboard:ArrowDown': async (_c, env) => {
    const m = await mount(env, { value: AT });
    try {
      await openPanel(m.host);
      const focused = document.activeElement as HTMLElement;
      const day = focused.getAttribute('data-day')!;
      await keyOn(focused, 'ArrowDown');
      const after = document.activeElement as HTMLElement;
      expect(after.getAttribute('data-day'), 'the focus moves to the next week').toBe(addDays(day, 7));
    } finally { await m.unmount(); }
  },
  // "the focused day in the opened picker"
  'input-datetime:2:focus:entry': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      await openPanel(m.host);
      const active = document.activeElement as HTMLElement;
      expect(active.hasAttribute('data-day'), 'focus enters on a day').toBe(true);
      expect(need(m.host, 'panel').contains(active), 'the focused day is inside the opened picker').toBe(true);
    } finally { await m.unmount(); }
  },
  // "the control that opened the picker"
  'input-datetime:2:focus:return': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      await openPanel(m.host);
      await keyOn(root(m.host), 'Escape');
      expect(document.activeElement, 'focus returns to the control that opened the picker').toBe(control(m.host));
    } finally { await m.unmount(); }
  },
  // null -- the `open` end of the entrance transition.
  'input-datetime:2:motion:open': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      await openPanel(m.host);
      expect(carries(m.host, 'open'), 'the open frame is the transition end').toBe(true);
      expect(need(m.host, 'panel').className, 'the open panel declares the entrance transition').toContain('motion-safe:transition');
    } finally { await m.unmount(); }
  },
  // null -- the `closed` end of the entrance transition.
  'input-datetime:2:motion:closed': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      expect(carries(m.host, 'closed'), 'the closed frame is the transition end').toBe(true);
      expect(need(m.host, 'panel').className, 'the closed panel declares the transition too').toContain('motion-safe:transition');
      expect(need(m.host, 'panel').hasAttribute('hidden'), 'the closed panel is out of the tree while it transitions').toBe(true);
    } finally { await m.unmount(); }
  },
  // "the picker's entrance transition is disabled" -- every motion utility is motion-safe guarded.
  'input-datetime:2:motion:reducedMotion': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      const tokens = need(m.host, 'panel').className.split(/\s+/).filter((t) => /(transition|animate|duration|ease)/.test(t));
      expect(tokens.length, 'the panel declares its entrance motion').toBeGreaterThan(0);
      for (const t of tokens) {
        expect(t.startsWith('motion-safe:'), `the motion utility "${t}" is disabled when motion is reduced`).toBe(true);
      }
    } finally { await m.unmount(); }
  },
  // {"minW":44,"minH":44}
  'input-datetime:2:target:min': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      expect(control(m.host).className, 'the field clears the 44px floor').toContain(`min-h-[var(${FIELD_HEIGHT_TOKEN})]`);
      // The trigger and Done are the component's 44x44 square targets, bound to the same field-height token.
      expect(trigger(m.host).className, 'the trigger is a 44x44 square').toContain(`size-[var(${FIELD_HEIGHT_TOKEN})]`);
      expect(confirm(m.host).className, 'the Done control clears the 44px floor').toContain(`min-h-[var(${FIELD_HEIGHT_TOKEN})]`);
    } finally { await m.unmount(); }
  },
  // null -- no prop beyond props[] is required: the declared props are consumed, never spread onto the frame.
  'input-datetime:3:extra-props:InputDatetime': async (_c, env) => {
    const m = await mount(env, {
      value: AT, min: '2026-01-01', max: '2026-12-31', force_locale: 'en-US', country: 'US',
      label: LABEL, helper: HELPER, error: null, success: null, disabled: false, required: false, onChange: () => {},
    });
    try {
      const r = root(m.host);
      for (const p of ['label', 'helper', 'error', 'success', 'min', 'max', 'force_locale', 'country']) {
        expect(r.hasAttribute(p), `the declared prop "${p}" is consumed, not spread onto the root`).toBe(false);
      }
    } finally { await m.unmount(); }
  },
  // null -- record every callback the component invokes while driven; the set equals events[] (onChange).
  'input-datetime:3:extra-events:InputDatetime': async (_c, env) => {
    const fired: string[] = [];
    const probes: string[] = [];
    const probe = (name: string) => () => { probes.push(name); };
    const m = await mount(env, {
      value: AT, onChange: () => { fired.push('onChange'); },
      onToggle: probe('onToggle'), onReset: probe('onReset'), onSubmit: probe('onSubmit'),
      onInvalid: probe('onInvalid'), onDrop: probe('onDrop'), onAuxClick: probe('onAuxClick'),
    });
    try {
      await openPanel(m.host);
      await pick(m.host, '2026-12-10');
      await commit(m.host);
      expect(fired, 'the declared onChange fired from its trigger').toContain('onChange');
      expect(probes, `only the declared events may fire (got: ${probes.join(', ') || 'none'})`).toEqual([]);
    } finally { await m.unmount(); }
  },
  // null -- keys[] is empty: a driven run writes no storage key.
  'input-datetime:3:extra-keys:InputDatetime': async (_c, env) => {
    const writes: string[] = [];
    const proto = Storage.prototype;
    const orig = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { writes.push(String(k)); return orig.call(this, k, v); };
    try {
      const m = await mount(env, { value: AT });
      try {
        await openPanel(m.host);
        await pick(m.host, '2026-12-10');
        await commit(m.host);
      } finally { await m.unmount(); }
    } finally { proto.setItem = orig; }
    expect(writes, 'the component declares no keys, so a driven run writes none').toEqual([]);
  },
  // {"kind":"glyph","a":"icon"} -- the calendar glyph fills its declared size box.
  'input-datetime:geometry:glyph:icon': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      const glyph = m.host.querySelector('svg[data-part="icon"]') as SVGElement | null;
      expect(glyph, 'the icon part renders its svg glyph').not.toBeNull();
      expect(glyph!.getAttribute('class'), 'the glyph fills its declared icon.size box').toContain('w-[var(--icon-size-md)]');
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"} -- the absolutely-positioned panel resolves against the root.
  'input-datetime:geometry:containing-block': async (_c, env) => {
    const m = await mount(env, env.args);
    try {
      const r = root(m.host);
      const panel = need(m.host, 'panel');
      expect(r.className, 'the root is a positioning context').toContain('relative');
      expect(panel.className, 'the panel is a fixed layer out of flow').toContain('fixed');
      expect(r.contains(panel), 'the panel is portaled out of the root').toBe(false);
      expect(document.body.contains(panel), 'the panel is portaled to the document body').toBe(true);
    } finally { await m.unmount(); }
  },
};

/** The first columnheader of the current month grid -- the locale's own week start. */
function m_head(host: HTMLElement): string {
  const headers = host.querySelectorAll('[data-part="panel"] [role="columnheader"]');
  return (headers[0]?.textContent ?? '').trim();
}
