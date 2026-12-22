// Steps for input-date: one per prose fact. Each check states the declared value it asserts; an unfilled
// step FAILS, so every step below is the fact the case owns. Values read from contract.json: parts
// (root, label, control, trigger, icon, panel, helper), states (open, closed, disabled, invalid, error,
// sheet), the country->locale table, the keyboard map and the 44px target floor.
import { expect } from 'vitest';
import { act } from 'react';
import type { Env, Step } from '../runtime';

/** The message the contract's own catalogue carries for a required field left empty (core/input-date/core.ts MESSAGES.required). */
const REQUIRED_MESSAGE = 'This field is required';
/** The declared target floor (contract.json target.minW/minH); the field cluster builds its box from the token that carries it. */
const FLOOR = { minW: 44, minH: 44 };
/** The library's field-height token -- the one owner of the 44px floor the control and trigger are built from. */
const FLOOR_TOKEN = 'var(--component-field-height)';
/** A motion-bearing utility: everything that animates carries one, and reduced motion must disable it. */
const MOTION = /transition|animation|animate/;
/** The two length tokens the phone `sheet` form is decided from, in px. */
const TOKEN_PX: Record<string, number> = { '--breakpoint-sm': 640, '--component-sheet-height-max': 480 };

const inFrame = <T extends HTMLElement>(host: HTMLElement, name: string): T => {
  const el = host.querySelector<T>(`[data-part="${name}"]`);
  if (!el) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
const allParts = (host: HTMLElement, name: string): NodeListOf<HTMLElement> => host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`);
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

const click = async (el: Element): Promise<void> => {
  await act(async () => { (el as HTMLElement).click(); });
};
const keydown = async (el: Element, key: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};
/** Open the calendar through the one control the user has -- the trigger's own click. */
const open = async (host: HTMLElement): Promise<void> => { await click(inFrame<HTMLElement>(host, 'trigger')); };
const dayCell = (host: HTMLElement, iso: string): HTMLButtonElement => {
  const el = host.querySelector<HTMLButtonElement>(`[data-day="${iso}"]`);
  if (!el) throw new Error(`no [data-day="${iso}"] in the calendar`);
  return el;
};
const addDaysIso = (iso: string, n: number): string => {
  const d = new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000);
  const p = (x: number, w = 2): string => String(x).padStart(w, '0');
  return `${p(d.getUTCFullYear(), 4)}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
};
const utcWeekday = (iso: string): number => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};
/** The locale's first day of the week, 0 = Sunday -- the same Intl source the date core reads (firstDayOfWeek). */
const localeFirstDay = (locale: string): number => {
  const loc = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
  const info = loc.getWeekInfo?.() ?? loc.weekInfo;
  return info ? info.firstDay % 7 : 0;
};

const withMount = async (env: Env, args: Record<string, unknown>, run: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const { host, unmount } = await env.mount(args);
  try { await run(host); } finally { await unmount(); }
};

/**
 * A phone viewport. `sheet` is decided from the visual viewport against `--breakpoint-sm`, and the binding
 * resolves that token through layout (`readTokenPx`) -- the one browser API jsdom leaves at zero for every
 * element. The two length tokens are declared and the one probe the binding measures is given the height it
 * declares, so the frame is a real phone frame and nothing about it is faked.
 */
const withPhoneViewport = async (run: () => Promise<void>): Promise<void> => {
  const root = document.documentElement;
  const win = window as unknown as { innerWidth: number };
  const priorWidth = win.innerWidth;
  const prior = Object.fromEntries(Object.keys(TOKEN_PX).map((t) => [t, root.style.getPropertyValue(t)]));
  const origRect = Element.prototype.getBoundingClientRect;
  for (const [token, px] of Object.entries(TOKEN_PX)) root.style.setProperty(token, `${px}px`);
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const declared = /^var\((--[a-z0-9-]+)\)$/.exec((this as HTMLElement).style?.height ?? '');
    if (declared) {
      const h = TOKEN_PX[declared[1]!] ?? 0;
      return { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: h, width: 0, height: h, toJSON: () => ({}) } as DOMRect;
    }
    return origRect.call(this);
  };
  win.innerWidth = 400;
  try { await run(); } finally {
    Element.prototype.getBoundingClientRect = origRect;
    win.innerWidth = priorWidth;
    for (const [token, value] of Object.entries(prior)) root.style.setProperty(token, value);
  }
};

export const steps: Record<string, Step> = {
  // {"when":"a day is selected","observe":"onChange fires with the typed value while the control's text follows the active locale format"}
  'input-date:2:prop:value': async (_c, env) => {
    const emitted: unknown[] = [];
    await withMount(env, { value: '2026-12-31', label: 'Close date', onChange: (v: unknown) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.value, "the control renders the value in the active locale's order (en-US: MM/DD/YYYY)").toBe('12/31/2026');
      await open(host);
      await click(dayCell(host, '2026-12-15'));
      expect(emitted.at(-1), 'onChange fires with the wire (ISO) value the day names').toBe('2026-12-15');
      expect(control.value, "the control's text follows the active locale format").toBe('12/15/2026');
    });
  },
  // {"when":"value is before min","observe":"aria-invalid=true and the red error state renders"}
  'input-date:2:prop:min': async (_c, env) => {
    await withMount(env, { value: '2026-01-05', min: '2026-06-01' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.getAttribute('aria-invalid'), 'a value before min is invalid').toBe('true');
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'the invalid state renders').toContain('invalid');
      expect(control.className, 'the red error border renders').toContain('border-error');
      expect(inFrame<HTMLElement>(host, 'helper').getAttribute('data-tone'), 'the message is the error tone').toBe('error');
    });
  },
  // {"when":"value is after max","observe":"aria-invalid=true and the red error state renders"}
  'input-date:2:prop:max': async (_c, env) => {
    await withMount(env, { value: '2026-12-31', max: '2026-06-01' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.getAttribute('aria-invalid'), 'a value after max is invalid').toBe('true');
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'the invalid state renders').toContain('invalid');
      expect(control.className, 'the red error border renders').toContain('border-error');
      expect(inFrame<HTMLElement>(host, 'helper').getAttribute('data-tone'), 'the message is the error tone').toBe('error');
    });
  },
  // {"when":"force_locale='us'","observe":"the control's text renders MM/DD/YYYY while the wire value stays the typed Date/ISO value"}
  'input-date:2:prop:force_locale': async (_c, env) => {
    const emitted: unknown[] = [];
    await withMount(env, { value: '2026-12-31', country: 'BR' }, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').value, "the country alone renders pt-BR's DD/MM/YYYY").toBe('31/12/2026');
    });
    await withMount(env, { value: '2026-12-31', country: 'BR', force_locale: 'us', label: 'Close date', onChange: (v: unknown) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.value, "force_locale='us' wins and renders MM/DD/YYYY").toBe('12/31/2026');
      await open(host);
      await click(dayCell(host, '2026-12-15'));
      expect(emitted.at(-1), 'the wire value stays the typed ISO value, never a locale-formatted string').toBe('2026-12-15');
    });
  },
  // {"when":"country='CA' and force_locale is unset","observe":"the control masks and renders in en-CA order (2026-12-31) and the calendar week starts on the locale's first day; force_locale, when set, wins over country's locale; the wire value is unchanged"}
  'input-date:2:prop:country': async (_c, env) => {
    const emitted: unknown[] = [];
    await withMount(env, { value: '2026-12-31', country: 'CA', label: 'Close date', onChange: (v: unknown) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.value, 'en-CA renders the year-first order').toBe('2026-12-31');
      expect(control.getAttribute('placeholder'), 'the mask placeholder is the en-CA order').toBe('YYYY-MM-DD');
      await open(host);
      const first = host.querySelector('[data-day]')!;
      expect(utcWeekday(first.getAttribute('data-day')!), "the calendar's first column is en-CA's first day of the week").toBe(localeFirstDay('en-CA'));
      await click(dayCell(host, '2026-12-15'));
      expect(emitted.at(-1), 'the wire value is unchanged by the locale: the ISO day, not the display string').toBe('2026-12-15');
    });
    await withMount(env, { value: '2026-12-31', country: 'CA', force_locale: 'us' }, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').value, "force_locale wins over the country's locale").toBe('12/31/2026');
    });
  },
  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'input-date:2:prop:label': async (_c, env) => {
    await withMount(env, { label: 'Close date' }, async (host) => {
      const label = inFrame<HTMLLabelElement>(host, 'label');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(label.tagName).toBe('LABEL');
      expect(control.id, 'the control carries a stable id').not.toBe('');
      expect(label.htmlFor, 'the label is bound to the control by for/id').toBe(control.id);
      expect(accessibleName(label), "the label's own text is the control's accessible name").toBe('Close date');
    });
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-date:2:prop:helper': async (_c, env) => {
    await withMount(env, { helper: 'The day this period closes.' }, async (host) => {
      const helper = inFrame<HTMLElement>(host, 'helper');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(helper.textContent).toBe('The day this period closes.');
      expect(helper.getAttribute('data-tone'), 'the helper paints the helper tone').toBe('helper');
      expect(control.getAttribute('aria-describedby'), 'the control points at the helper').toBe(helper.id);
    });
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-date:2:prop:error': async (_c, env) => {
    await withMount(env, { error: 'That day is already closed.' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const helper = inFrame<HTMLElement>(host, 'helper');
      expect(control.getAttribute('aria-invalid')).toBe('true');
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'the error state renders').toContain('error');
      expect(helper.getAttribute('data-tone'), 'the helper paints the error tone').toBe('error');
      expect(helper.textContent).toBe('That day is already closed.');
    });
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-date:2:prop:success': async (_c, env) => {
    await withMount(env, { success: 'Date accepted.' }, async (host) => {
      // input-date declares no `status` part, so the helper part is what renders the success message.
      expect(allParts(host, 'status').length, 'no status part is declared').toBe(0);
      const control = inFrame<HTMLInputElement>(host, 'control');
      const helper = inFrame<HTMLElement>(host, 'helper');
      expect(helper.textContent).toBe('Date accepted.');
      expect(helper.getAttribute('data-tone'), 'the helper paints the success tone').toBe('success');
      expect(helper.getAttribute('aria-live'), 'the success is announced by a live region').toBe('polite');
      expect(control.getAttribute('aria-describedby'), 'the control points at it while it shows').toBe(helper.id);
    });
  },
  // {"when":"disabled=true","observe":"the control and its trigger are not focusable and the calendar does not open"}
  'input-date:2:prop:disabled': async (_c, env) => {
    const emitted: unknown[] = [];
    await withMount(env, { disabled: true, onChange: (v: unknown) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const trigger = inFrame<HTMLButtonElement>(host, 'trigger');
      const panel = inFrame<HTMLElement>(host, 'panel');
      expect(control.disabled, 'the control is not focusable').toBe(true);
      expect(trigger.disabled, 'the trigger is not focusable').toBe(true);
      await act(async () => { control.focus(); });
      expect(host.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(control);
      await click(trigger);
      expect(panel.hasAttribute('hidden'), 'the calendar does not open').toBe(true);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(emitted.length, 'no change escapes a disabled picker').toBe(0);
    });
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-date:2:prop:required': async (_c, env) => {
    await withMount(env, { required: true, label: 'Close date' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await act(async () => { control.focus(); });
      await act(async () => { control.blur(); });
      expect(control.getAttribute('aria-invalid'), 'the empty required field is invalid once touched').toBe('true');
      expect(inFrame<HTMLElement>(host, 'helper').textContent).toBe(REQUIRED_MESSAGE);
      expect(control.required, 'the control carries the native required hook').toBe(true);
      // The platform refuses a submit that carries this control, so the submit handler never runs.
      expect(control.checkValidity(), 'the platform refuses the submit').toBe(false);
    });
  },
  // {"via":"select","on":"panel"}
  'input-date:2:event:onChange': async (_c, env) => {
    const emitted: unknown[] = [];
    await withMount(env, { value: '2026-12-31', label: 'Close date', onChange: (v: unknown) => emitted.push(v) }, async (host) => {
      await open(host);
      await click(dayCell(host, '2026-12-15'));
      expect(emitted, 'selecting a day on the panel fires onChange with the ISO day').toEqual(['2026-12-15']);
    });
  },
  // {"element":"label","multiplicity":"one"}
  'input-date:2:part:label': async (_c, env) => {
    await withMount(env, { label: 'Close date' }, async (host) => {
      expect(allParts(host, 'label').length, 'exactly one label part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'label').tagName).toBe('LABEL');
    });
  },
  // {"element":"input[type=text][inputmode=numeric]","multiplicity":"one"}
  'input-date:2:part:control': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'control').length, 'exactly one control part').toBe(1);
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.tagName).toBe('INPUT');
      expect(control.matches('input[type=text][inputmode=numeric]'), 'the control is the declared element').toBe(true);
    });
  },
  // {"part":"control","element":"input[type=text][inputmode=numeric]","attr":"type=text"}
  'input-date:2:attr:control[type=text]': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('type')).toBe('text');
    });
  },
  // {"part":"control","element":"input[type=text][inputmode=numeric]","attr":"inputmode=numeric"}
  'input-date:2:attr:control[inputmode=numeric]': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('inputmode')).toBe('numeric');
    });
  },
  // {"element":"button","multiplicity":"one"}
  'input-date:2:part:trigger': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'trigger').length, 'exactly one trigger part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'trigger').tagName).toBe('BUTTON');
    });
  },
  // {"element":"svg","multiplicity":"one"}
  'input-date:2:part:icon': async (_c, env) => {
    // The declared `icon` is the one the picker owns: the calendar glyph, a child of the slot that sizes it
    // (the trigger). The calendar's month-nav buttons are composed `icon-button`s whose own `icon` part is
    // theirs, not this component's -- the same split input-datetime and input-date-range declare `icon` one.
    await withMount(env, {}, async (host) => {
      const trigger = inFrame<HTMLElement>(host, 'trigger');
      const own = trigger.querySelectorAll<SVGElement>('[data-part="icon"]');
      expect(own.length, "the picker's own icon part hangs once on the slot that sizes it").toBe(1);
      expect(own[0].tagName.toLowerCase(), 'the declared element is an svg').toBe('svg');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'input-date:2:part:panel': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'panel').length, 'exactly one panel part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'panel').tagName).toBe('DIV');
    });
  },
  // {"element":"p","multiplicity":"one"}
  'input-date:2:part:helper': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'helper').length, 'exactly one helper part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'helper').tagName).toBe('P');
    });
  },
  // null
  'input-date:2:state:open': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      const panel = inFrame<HTMLElement>(host, 'panel');
      const trigger = inFrame<HTMLElement>(host, 'trigger');
      await open(host);
      expect((root.getAttribute('data-state') ?? '').split(/\s+/), 'the open state reaches the root').toContain('open');
      expect(panel.getAttribute('data-state')).toBe('open');
      expect(panel.hasAttribute('hidden'), 'the open panel is revealed').toBe(false);
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
    });
  },
  // null
  'input-date:2:state:closed': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      const panel = inFrame<HTMLElement>(host, 'panel');
      expect(root.getAttribute('data-state'), 'the resting root carries closed').toBe('closed');
      expect(panel.getAttribute('data-state')).toBe('closed');
      expect(panel.hasAttribute('hidden'), 'the closed panel is hidden').toBe(true);
      expect(inFrame<HTMLElement>(host, 'trigger').getAttribute('aria-expanded')).toBe('false');
    });
  },
  // null
  'input-date:2:state:disabled': async (_c, env) => {
    await withMount(env, { disabled: false }, async (host) => {
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'no disabled carrier while the arg is false').not.toContain('disabled');
    });
    await withMount(env, { disabled: true }, async (host) => {
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'the disabled arg carries the disabled state').toContain('disabled');
      expect(inFrame<HTMLInputElement>(host, 'control').disabled).toBe(true);
    });
  },
  // null
  'input-date:2:state:invalid': async (_c, env) => {
    await withMount(env, { value: '2026-12-31' }, async (host) => {
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'an in-bounds value is never invalid').not.toContain('invalid');
    });
    await withMount(env, { value: '2026-01-05', min: '2026-06-01' }, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      expect(root.getAttribute('data-state') ?? '', 'a value outside the bounds is the invalid state').toContain('invalid');
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('aria-invalid')).toBe('true');
    });
  },
  // null
  'input-date:2:state:error': async (_c, env) => {
    await withMount(env, { error: 'That day is already closed.' }, async (host) => {
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'the error arg carries the error state').toContain('error');
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('aria-invalid')).toBe('true');
    });
  },
  // null
  'input-date:2:state:sheet': async (_c, env) => {
    await withPhoneViewport(async () => {
      await withMount(env, {}, async (host) => {
        const root = inFrame<HTMLElement>(host, 'root');
        expect(root.getAttribute('data-state') ?? '', 'a closed frame is never a sheet').not.toContain('sheet');
        await open(host);
        expect(root.getAttribute('data-state') ?? '', 'the open panel at a phone width is the sheet state').toContain('sheet');
        expect(tokens(inFrame<HTMLElement>(host, 'panel')), 'the sheet form is the fixed panel').toContain('fixed');
      });
    });
  },
  // "textbox with a calendar dialog"
  'input-date:2:a11y:role': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.tagName, 'the control is a textbox').toBe('INPUT');
      expect(control.getAttribute('type'), 'an input[type=text]: the implicit textbox role').toBe('text');
      expect(inFrame<HTMLElement>(host, 'panel').getAttribute('role'), 'the calendar is a dialog').toBe('dialog');
    });
  },
  // "opens the calendar and selects the focused day"
  'input-date:2:keyboard:Enter': async (_c, env) => {
    const emitted: unknown[] = [];
    await withMount(env, { onChange: (v: unknown) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const panel = inFrame<HTMLElement>(host, 'panel');
      await keydown(control, 'Enter');
      expect(panel.hasAttribute('hidden'), 'Enter opens the calendar').toBe(false);
      const focused = host.ownerDocument.activeElement as HTMLElement;
      const day = focused.getAttribute('data-day');
      expect(day, 'the focused cell is a day in the opened calendar').not.toBeNull();
      await keydown(focused, 'Enter');
      expect(emitted, 'Enter selects the focused day').toEqual([day]);
      expect(panel.hasAttribute('hidden'), 'the pick commits and closes').toBe(true);
    });
  },
  // "closes the calendar and returns focus to the control"
  'input-date:2:keyboard:Escape': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const panel = inFrame<HTMLElement>(host, 'panel');
      await open(host);
      await keydown(host.ownerDocument.activeElement as Element, 'Escape');
      expect(panel.hasAttribute('hidden'), 'Escape closes the calendar').toBe(true);
      expect(host.ownerDocument.activeElement, 'Escape returns focus to the control').toBe(control);
    });
  },
  // "moves to the previous day"
  'input-date:2:keyboard:ArrowLeft': async (_c, env) => {
    await withMount(env, { value: '2026-12-31' }, async (host) => {
      await open(host);
      const focused = host.ownerDocument.activeElement as HTMLElement;
      expect(focused.getAttribute('data-day'), 'the calendar opens on the focused day').toBe('2026-12-31');
      await keydown(focused, 'ArrowLeft');
      expect((host.ownerDocument.activeElement as HTMLElement).getAttribute('data-day'), 'ArrowLeft moves to the previous day').toBe(addDaysIso('2026-12-31', -1));
    });
  },
  // "moves to the next day"
  'input-date:2:keyboard:ArrowRight': async (_c, env) => {
    await withMount(env, { value: '2026-12-31' }, async (host) => {
      await open(host);
      await keydown(host.ownerDocument.activeElement as Element, 'ArrowRight');
      expect((host.ownerDocument.activeElement as HTMLElement).getAttribute('data-day'), 'ArrowRight moves to the next day').toBe(addDaysIso('2026-12-31', 1));
    });
  },
  // "moves to the previous week"
  'input-date:2:keyboard:ArrowUp': async (_c, env) => {
    await withMount(env, { value: '2026-12-31' }, async (host) => {
      await open(host);
      await keydown(host.ownerDocument.activeElement as Element, 'ArrowUp');
      expect((host.ownerDocument.activeElement as HTMLElement).getAttribute('data-day'), 'ArrowUp moves to the previous week').toBe(addDaysIso('2026-12-31', -7));
    });
  },
  // "moves to the next week"
  'input-date:2:keyboard:ArrowDown': async (_c, env) => {
    await withMount(env, { value: '2026-12-31' }, async (host) => {
      await open(host);
      await keydown(host.ownerDocument.activeElement as Element, 'ArrowDown');
      expect((host.ownerDocument.activeElement as HTMLElement).getAttribute('data-day'), 'ArrowDown moves to the next week').toBe(addDaysIso('2026-12-31', 7));
    });
  },
  // "the focused day in the opened calendar"
  'input-date:2:focus:entry': async (_c, env) => {
    await withMount(env, { value: '2026-12-31' }, async (host) => {
      await open(host);
      expect(host.ownerDocument.activeElement, 'focus enters on the focused day cell').toBe(host.querySelector('[data-day][tabindex="0"]'));
      expect((host.ownerDocument.activeElement as HTMLElement).getAttribute('data-day')).toBe('2026-12-31');
    });
  },
  // "the control that opened the calendar"
  'input-date:2:focus:return': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await open(host);
      await keydown(host.ownerDocument.activeElement as Element, 'Escape');
      expect(host.ownerDocument.activeElement, 'closing returns focus to the control that opened the calendar').toBe(control);
    });
  },
  // null
  'input-date:2:motion:open': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const panel = inFrame<HTMLElement>(host, 'panel');
      await open(host);
      const bearing = tokens(panel).filter((t) => MOTION.test(t));
      expect(bearing.length, 'the open calendar declares an entrance transition').toBeGreaterThan(0);
      for (const token of bearing) expect(token, `${token} is behind motion-safe:`).toMatch(/^motion-safe:/);
      expect(panel.style.animation, 'no inline animation').toBe('');
    });
  },
  // null
  'input-date:2:motion:closed': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const panel = inFrame<HTMLElement>(host, 'panel');
      expect(panel.hasAttribute('hidden'), 'the resting calendar is the closed one').toBe(true);
      for (const token of tokens(panel).filter((t) => MOTION.test(t))) {
        expect(token, `${token} carries no motion that reduced motion cannot disable`).toMatch(/^motion-safe:/);
      }
      expect(panel.style.animation, 'no inline animation at rest').toBe('');
      expect(panel.style.transition, 'no inline transition at rest').toBe('');
    });
  },
  // "the calendar's entrance transition is disabled"
  'input-date:2:motion:reducedMotion': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const panel = inFrame<HTMLElement>(host, 'panel');
      await open(host);
      const bearing = tokens(panel).filter((t) => MOTION.test(t));
      expect(bearing.length, "the calendar declares an entrance transition").toBeGreaterThan(0);
      for (const token of bearing) expect(token, `${token} is behind motion-safe:, so reduced motion disables it`).toMatch(/^motion-safe:/);
      expect(panel.style.animation, 'no inline animation survives reduced motion').toBe('');
      expect(panel.style.transition, 'no inline transition survives reduced motion').toBe('');
    });
  },
  // {"minW":44,"minH":44}
  'input-date:2:target:min': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const trigger = inFrame<HTMLElement>(host, 'trigger');
      expect(FLOOR.minH, 'the declared target height').toBe(44);
      expect(FLOOR.minW, 'the declared target width').toBe(44);
      expect(tokens(control), `the control declares the ${FLOOR_TOKEN} floor`).toContain(`min-h-[${FLOOR_TOKEN}]`);
      expect(tokens(trigger), `the trigger is the ${FLOOR_TOKEN} square`).toContain(`size-[${FLOOR_TOKEN}]`);
    });
  },
  // null
  'input-date:3:extra-props:InputDate': async (_c, env) => {
    // Every declared prop is honoured.
    await withMount(
      env,
      {
        value: '2026-12-31', min: '2026-01-01', max: '2027-01-01', force_locale: 'us', country: 'CA',
        label: 'Close date', helper: 'The day this period closes.', error: null, success: null,
        disabled: false, required: true, onChange: () => {},
      },
      async (host) => {
        expect(inFrame<HTMLInputElement>(host, 'control').value, 'force_locale wins over country: MM/DD/YYYY').toBe('12/31/2026');
        expect(inFrame<HTMLElement>(host, 'label').textContent, 'the label prop is honoured').toContain('Close date');
        expect(inFrame<HTMLElement>(host, 'helper').textContent).toBe('The day this period closes.');
      },
    );
    // A prop the contract does not declare changes no declared behaviour.
    await withMount(env, { placeholder: 'none', defaultValue: '2026-01-01' } as Record<string, unknown>, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').value, 'an undeclared prop sets no value').toBe('');
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state'), 'an undeclared prop opens nothing').toBe('closed');
    });
  },
  // null
  'input-date:3:extra-events:InputDate': async (_c, env) => {
    // Drive every path and record each callback the component invokes. Only the declared `onChange` may fire;
    // a callback the contract does not declare is an extra the component invented.
    const fired: string[] = [];
    const spy = (name: string) => (..._a: unknown[]) => { fired.push(name); };
    await withMount(
      env,
      {
        value: '2026-12-31', label: 'Close date',
        onChange: spy('onChange'), onValueChange: spy('onValueChange'), onDayChange: spy('onDayChange'),
        onPick: spy('onPick'), onOpen: spy('onOpen'), onClose: spy('onClose'), onCommit: spy('onCommit'),
      },
      async (host) => {
        const control = inFrame<HTMLInputElement>(host, 'control');
        await act(async () => { control.focus(); });
        await act(async () => { setValue(control, '11/02/2026'); });
        await act(async () => { control.blur(); });
        await open(host);
        await click(host.querySelector('[data-day][tabindex="0"]')!);
        await keydown(control, 'Escape');
      },
    );
    expect(fired, 'the declared event fired').toContain('onChange');
    expect(fired.filter((n) => n !== 'onChange'), 'no callback outside the declared events fired').toEqual([]);
  },
  // null
  'input-date:3:extra-keys:InputDate': async (_c, env) => {
    // The contract declares no persistence key (`keys: []`), so a driven run must write nothing to storage.
    const writes: string[] = [];
    await withMount(env, { value: '2026-12-31', label: 'Close date', onChange: () => {} }, async (host) => {
      const win = host.ownerDocument.defaultView as (Window & typeof globalThis) | null;
      const proto = win?.Storage?.prototype;
      const orig = proto?.setItem;
      if (proto && orig) proto.setItem = function (this: Storage, key: string, value: string) { writes.push(String(key)); return orig.call(this, key, value); };
      try {
        await open(host);
        await click(dayCell(host, '2026-12-15'));
        await keydown(dayCell(host, '2026-12-15'), 'ArrowRight');
      } finally {
        if (proto && orig) proto.setItem = orig;
      }
    });
    expect(writes, 'a component that declares no key writes none').toEqual([]);
  },
  // {"kind":"glyph","a":"icon"}
  'input-date:geometry:glyph:icon': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const trigger = inFrame<HTMLElement>(host, 'trigger');
      const icon = trigger.querySelector<SVGElement>('[data-part="icon"]');
      expect(icon, 'the glyph is the child of the slot that sizes it (the trigger)').not.toBeNull();
      expect(icon!.tagName.toLowerCase(), 'the glyph is an svg').toBe('svg');
      expect(tokens(icon!), 'the glyph keeps its aspect').toContain('aspect-square');
      expect(tokens(icon!).some((t) => t.startsWith('w-[var(--icon-size')), 'the glyph takes the icon-size box').toBe(true);
    });
  },
  // {"kind":"containing-block","a":"root"}
  'input-date:geometry:containing-block': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      const panel = inFrame<HTMLElement>(host, 'panel');
      expect(tokens(root), 'the root establishes the containing block').toContain('relative');
      expect(tokens(panel), 'the panel is a fixed layer out of flow').toContain('fixed');
      expect(root.contains(panel), 'the panel escapes the root subtree').toBe(false);
      expect(document.body.contains(panel), 'the panel is portaled to the document body').toBe(true);
    });
  },
};
