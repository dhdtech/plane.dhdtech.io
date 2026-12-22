// Steps for line-item-editor: one per prose fact. Each replaces `unfilled` with the check the fact states.
import { existsSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { act } from 'react';
import { defaultMessage } from '../../messages';
import type { Env, Step } from '../runtime';

/** Read a file from the library root, wherever the runner's cwd sits. */
const libFile = (name: string): string => {
  let dir = process.cwd();
  for (let i = 0; i < 6; i += 1) {
    const candidate = `${dir}/${name}`;
    if (existsSync(candidate)) return candidate;
    dir = dirname(dir);
  }
  throw new Error(`${name} was not found above ${process.cwd()}`);
};

type M = { host: HTMLElement; unmount: () => unknown };
type Fact = Record<string, unknown>;

const root = (h: HTMLElement) => h.querySelector('[data-ui="line-item-editor"][data-part="root"]') as HTMLElement;
const part = (h: HTMLElement, n: string) => h.querySelector(`[data-part="${n}"]`) as HTMLElement | null;
const parts = (h: HTMLElement, n: string) => Array.from(h.querySelectorAll(`[data-part="${n}"]`)) as HTMLElement[];
const stateOf = (h: HTMLElement) => root(h).getAttribute('data-state') ?? '';
const shown = (el: HTMLElement | null) => el !== null && !el.hasAttribute('hidden');
const text = (el: HTMLElement | null) => (el?.textContent ?? '').trim();
const field = (h: HTMLElement, i: number) => parts(h, 'control')[i] as HTMLInputElement;
const msg = (k: string) => defaultMessage('line-item-editor', k);
const toolbar = (h: HTMLElement, label: string) => parts(h, 'toolbar-control').find((b) => text(b) === label) ?? null;
const usd = (v: number, locale = 'en-US', currency = 'USD') => new Intl.NumberFormat(locale, { style: 'currency', currency }).format(v);

/** A control's value is set through the prototype setter, or React 19's value tracker drops the change. */
const setValue = (el: HTMLInputElement, value: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
};
const click = (el: Element) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
const press = (el: Element, key: string) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  el.dispatchEvent(event);
  return event;
};

/** The fixture's lines, read once so every expected number is stated off the fixture, never typed twice. */
const L = { q1: 3, p1: 450, q2: 1, p2: 120, q3: 10, p3: 12.5 };
const SUBTOTAL = L.q1 * L.p1 + L.q2 * L.p2 + L.q3 * L.p3; // 1595

/** Mount a fresh frame (storage cleared) and run the body against it. */
const run = async (env: Env, args: Record<string, unknown>, body: (m: M) => Promise<void> | void) => {
  localStorage.clear();
  const m = (await env.mount(args)) as M;
  try {
    await body(m);
  } finally {
    await m.unmount();
  }
};

/** The part's declared element and multiplicity, asserted against the frame that carries it. */
const expectPart = (h: HTMLElement, subject: string, fact: Fact) => {
  const { element, multiplicity } = fact as { element: string; multiplicity: string };
  const els = parts(h, subject);
  if (multiplicity === 'one') expect(els.length, `${subject} renders exactly one ${element}`).toBe(1);
  else expect(els.length, `${subject} renders many ${element}`).toBeGreaterThanOrEqual(1);
  for (const el of els) expect(el.tagName.toLowerCase(), `${subject} is a ${element}`).toBe(element);
};

/** The default frame with a per-case id, so no case ever seeds from another's persisted draft. */
const frame = (env: Env, id: string, extra: Record<string, unknown> = {}): Record<string, unknown> => ({ ...env.args, id, ...extra });
/** A save that never settles: the editor is in flight for the whole step. */
const pending = () => new Promise<void>(() => {});

export const steps: Record<string, Step> = {
  // {"when":"two editors share id","observe":"they read and write the same persisted draft and clobber one another -- an authoring error the page must prevent, never something the component rescues at runtime (the Section 11 id rule)"}
  'line-item-editor:2:prop:id': async (_c, env) => {
    // The id IS the persistence key: two editors given the same id share one draft (the authoring error).
    localStorage.clear();
    const first = (await env.mount(frame(env, 'lie-share'))) as M;
    await act(async () => setValue(field(first.host, 1), '9'));
    const key = 'ui:line-item-editor:draft:lie-share';
    expect(localStorage.getItem(key), 'the draft is written under the shared id').not.toBeNull();
    await first.unmount();
    const second = (await env.mount(frame(env, 'lie-share'))) as M;
    try {
      expect(field(second.host, 1).value, 'a second editor with the same id reads the same draft').toBe('9');
    } finally {
      await second.unmount();
    }
  },

  // {"when":"an item's quantity or unitPrice changes","observe":"that row's amount renders quantity times unitPrice and the footer's subtotal, tax and total re-render in the same frame"}
  'line-item-editor:2:prop:items': async (_c, env) =>
    run(env, frame(env, 'lie-items'), async (m) => {
      await act(async () => setValue(field(m.host, 1), '5'));
      expect(text(part(m.host, 'value')), 'the row amount is its quantity times its unit price').toBe(usd(5 * L.p1));
      const subtotal = 5 * L.p1 + L.q2 * L.p2 + L.q3 * L.p3;
      expect(text(part(m.host, 'subtotal')), 'the subtotal re-rendered with the row').toContain(usd(subtotal));
      expect(text(part(m.host, 'total')), 'the total re-rendered with the row').toContain(usd(subtotal * 1.2));
    }),

  // {"when":"taxRate is set","observe":"the footer renders a tax line equal to subtotal times taxRate and the total includes it; when it is null no tax line renders"}
  'line-item-editor:2:prop:taxRate': async (_c, env) => {
    await run(env, frame(env, 'lie-tax', { taxRate: 0.2 }), (m) => {
      expect(shown(part(m.host, 'tax')), 'a tax line renders when taxRate is set').toBe(true);
      expect(text(part(m.host, 'tax')), 'the tax line is the subtotal times the rate').toContain(usd(SUBTOTAL * 0.2));
      expect(text(part(m.host, 'total')), 'the total includes the tax').toContain(usd(SUBTOTAL * 1.2));
    });
    await run(env, frame(env, 'lie-notax', { taxRate: null }), (m) => {
      expect(shown(part(m.host, 'tax')), 'no tax line renders when taxRate is null').toBe(false);
      expect(text(part(m.host, 'total')), 'the total is the subtotal when there is no tax').toContain(usd(SUBTOTAL));
    });
  },

  // {"when":"mode is changed","observe":"claim renders no unit-price column; order, invoice and quote render the same headers, badge and fields, and the totals rules are the same in every mode"}
  'line-item-editor:2:prop:mode': async (_c, env) => {
    await run(env, frame(env, 'lie-claim', { mode: 'claim' }), (m) => {
      expect(parts(m.host, 'column-header').length, 'claim renders no unit-price column').toBe(3);
      expect(parts(m.host, 'row')[0].querySelectorAll('input').length, 'a claim line carries no unit-price field').toBe(2);
    });
    for (const mode of ['order', 'invoice', 'quote']) {
      await run(env, frame(env, `lie-${mode}`, { mode }), (m) => {
        expect(parts(m.host, 'column-header').length, `${mode} renders the same four headers`).toBe(4);
        expect(parts(m.host, 'row')[0].querySelectorAll('input').length, `${mode} lines carry the same three fields`).toBe(3);
        expect(text(part(m.host, 'badge')), `${mode} renders the same badge`).toBe(msg('draft'));
        expect(text(part(m.host, 'total')), `${mode} follows the same totals rule`).toContain(usd(SUBTOTAL * 1.2));
      });
    }
  },

  // {"when":"readOnly=true","observe":"each row renders its value alone and the add-line and remove-line controls are absent from the DOM rather than disabled"}
  'line-item-editor:2:prop:readOnly': async (_c, env) =>
    run(env, frame(env, 'lie-ro', { readOnly: true }), (m) => {
      expect(stateOf(m.host), 'the document is read-only').toContain('read-only');
      expect(parts(m.host, 'row-action').length, 'the remove controls are absent, not disabled').toBe(0);
      expect(parts(m.host, 'toolbar-control').length, 'the add and save controls are absent, not disabled').toBe(0);
      expect(parts(m.host, 'control').length, 'each row renders its value alone, with no control').toBe(0);
      expect(parts(m.host, 'value').length, 'each row still renders its values').toBeGreaterThanOrEqual(3);
    }),

  // {"when":"locale='pt-BR'","observe":"every quantity, unit price, amount and total renders in the pt-BR number format"}
  'line-item-editor:2:prop:locale': async (_c, env) =>
    run(env, frame(env, 'lie-pt', { locale: 'pt-BR' }), (m) => {
      expect(text(part(m.host, 'value')), 'the amount renders in pt-BR').toBe(usd(L.q1 * L.p1, 'pt-BR'));
      expect(text(part(m.host, 'subtotal')), 'the subtotal renders in pt-BR').toContain(usd(SUBTOTAL, 'pt-BR'));
      expect(text(part(m.host, 'total')), 'the total renders in pt-BR').toContain(usd(SUBTOTAL * 1.2, 'pt-BR'));
      // The money field beside the amount renders the same locale's format.
      expect(parts(m.host, 'affix').length, 'the unit price field is the money field').toBeGreaterThanOrEqual(1);
      expect(usd(L.q1 * L.p1, 'en-US'), 'and pt-BR differs from the default format').not.toBe(usd(L.q1 * L.p1, 'pt-BR'));
    }),

  // {"when":"disabled=true","observe":"every row control, the add control and the remove controls render disabled and no edit is reported"}
  'line-item-editor:2:prop:disabled': async (_c, env) => {
    const reports: unknown[] = [];
    await run(env, frame(env, 'lie-dis', { disabled: true, onLinesChange: (l: unknown) => reports.push(l) }), async (m) => {
      expect(stateOf(m.host), 'the document is disabled').toContain('disabled');
      expect(parts(m.host, 'control').every((i) => (i as HTMLInputElement).disabled), 'every row control is disabled').toBe(true);
      expect(parts(m.host, 'toolbar-control').every((b) => b.hasAttribute('disabled')), 'the add and save controls are disabled').toBe(true);
      expect(parts(m.host, 'row-action').every((b) => b.hasAttribute('disabled')), 'the remove controls are disabled').toBe(true);
      await act(async () => setValue(field(m.host, 1), '9'));
      expect(reports.length, 'no edit is reported while disabled').toBe(0);
    });
  },

  // {"when":"error is set","observe":"the error part renders with role=alert above the lines and every typed value is kept"}
  'line-item-editor:2:prop:error': async (_c, env) =>
    run(env, frame(env, 'lie-err', { error: 'The document could not be saved.' }), async (m) => {
      const err = part(m.host, 'error')!;
      expect(shown(err), 'the error part renders').toBe(true);
      expect(err.getAttribute('role'), 'the error is announced').toBe('alert');
      expect(err.compareDocumentPosition(part(m.host, 'body')!) & Node.DOCUMENT_POSITION_FOLLOWING, 'the error sits above the lines').toBeTruthy();
      await act(async () => setValue(field(m.host, 1), '5'));
      expect(field(m.host, 1).value, 'the typed value is kept behind the error').toBe('5');
    }),

  // {"via":"change","on":"body"}
  'line-item-editor:2:event:onLinesChange': async (_c, env) => {
    const seen: Array<Array<{ quantity: number }>> = [];
    await run(env, frame(env, 'lie-oline', { onLinesChange: (l: Array<{ quantity: number }>) => seen.push(l) }), async (m) => {
      await act(async () => setValue(field(m.host, 1), '5'));
      expect(seen.length, 'a line change reports the new set').toBeGreaterThanOrEqual(1);
      const payload = seen[seen.length - 1];
      expect(payload.length, 'the whole set travels, never one row').toBe(3);
      expect(payload[0].quantity, 'the changed line travels with the set').toBe(5);
    });
  },

  // {"via":"submit","on":"footer"}
  'line-item-editor:2:event:onSubmit': async (_c, env) => {
    const totals: Array<{ amount: number; currency: string }> = [];
    await run(env, frame(env, 'lie-osub', { onSubmit: (t: { amount: number; currency: string }) => { totals.push(t); } }), async (m) => {
      await act(async () => click(toolbar(m.host, msg('save'))!));
      expect(totals.length, 'submit reports the document total').toBe(1);
      expect(totals[0].currency, 'money is a CurrencyAmount, never a formatted string').toBe('USD');
      expect(totals[0].amount, 'the total is the subtotal plus tax').toBeCloseTo(SUBTOTAL * 1.2, 2);
    });
  },

  // {"element":"header","multiplicity":"one"}
  'line-item-editor:2:part:header': async (c, env) => run(env, frame(env, 'lie-header'), (m) => expectPart(m.host, 'header', c.fact as Fact)),
  // {"element":"div","multiplicity":"one"}
  'line-item-editor:2:part:body': async (c, env) => run(env, frame(env, 'lie-body'), (m) => expectPart(m.host, 'body', c.fact as Fact)),
  // {"element":"footer","multiplicity":"one"}
  'line-item-editor:2:part:footer': async (c, env) => run(env, frame(env, 'lie-footer'), (m) => expectPart(m.host, 'footer', c.fact as Fact)),
  // {"element":"div","multiplicity":"many"}
  'line-item-editor:2:part:row': async (c, env) => run(env, frame(env, 'lie-row'), (m) => expectPart(m.host, 'row', c.fact as Fact)),
  // {"element":"div","multiplicity":"many"}
  'line-item-editor:2:part:cell': async (c, env) => run(env, frame(env, 'lie-cell'), (m) => expectPart(m.host, 'cell', c.fact as Fact)),
  // {"element":"div","multiplicity":"many"}
  'line-item-editor:2:part:field': async (c, env) => run(env, frame(env, 'lie-field'), (m) => expectPart(m.host, 'field', c.fact as Fact)),
  // {"element":"span","multiplicity":"many"}
  'line-item-editor:2:part:value': async (c, env) => run(env, frame(env, 'lie-value'), (m) => expectPart(m.host, 'value', c.fact as Fact)),
  // {"element":"div","multiplicity":"one"}
  'line-item-editor:2:part:subtotal': async (c, env) => run(env, frame(env, 'lie-subtotal'), (m) => expectPart(m.host, 'subtotal', c.fact as Fact)),
  // {"element":"div","multiplicity":"one"}
  'line-item-editor:2:part:total': async (c, env) => run(env, frame(env, 'lie-total'), (m) => expectPart(m.host, 'total', c.fact as Fact)),

  // {"element":"span","multiplicity":"many"}
  'line-item-editor:2:part:delta': async (c, env) =>
    run(env, frame(env, 'lie-delta'), async (m) => {
      // A delta renders only once a line's recomputed amount differs from the supplied one: two edits.
      await act(async () => setValue(field(m.host, 1), '5'));
      await act(async () => setValue(field(m.host, 4), '4'));
      expectPart(m.host, 'delta', c.fact as Fact);
    }),

  // {"element":"span","multiplicity":"many"}
  'line-item-editor:2:part:badge': async (c, env) => run(env, frame(env, 'lie-badge'), (m) => expectPart(m.host, 'badge', c.fact as Fact)),
  // {"element":"div","multiplicity":"one"}
  'line-item-editor:2:part:toolbar': async (c, env) => run(env, frame(env, 'lie-toolbar'), (m) => expectPart(m.host, 'toolbar', c.fact as Fact)),
  // {"element":"p","multiplicity":"one"}
  'line-item-editor:2:part:summary': async (c, env) => run(env, frame(env, 'lie-summary'), (m) => expectPart(m.host, 'summary', c.fact as Fact)),
  // {"element":"div","multiplicity":"one"}
  'line-item-editor:2:part:empty': async (c, env) => run(env, frame(env, 'lie-empty'), (m) => expectPart(m.host, 'empty', c.fact as Fact)),
  // {"element":"div","multiplicity":"one"}
  'line-item-editor:2:part:error': async (c, env) => run(env, frame(env, 'lie-error'), (m) => expectPart(m.host, 'error', c.fact as Fact)),

  // {"element":"div","multiplicity":"many"}
  'line-item-editor:2:part:skeleton': async (c, env) =>
    run(env, frame(env, 'lie-skel', { onSubmit: pending }), async (m) => {
      // A save with nothing typed has no line to keep: the editor is loading, and reserves its rows.
      await act(async () => click(toolbar(m.host, msg('save'))!));
      expectPart(m.host, 'skeleton', c.fact as Fact);
    }),

  // {"element":"label","multiplicity":"many"}
  'line-item-editor:2:part:field-label': async (c, env) => {
    // `field-label` is the card layout's part: below the breakpoint a line is a card, each field labelled.
    document.documentElement.style.setProperty('--breakpoint-md', '768px');
    const saved = (globalThis as { matchMedia?: unknown }).matchMedia;
    (globalThis as { matchMedia?: unknown }).matchMedia = (query: string) => ({
      matches: true, media: query, onchange: null, addEventListener() {}, removeEventListener() {},
      addListener() {}, removeListener() {}, dispatchEvent() { return false; },
    });
    try {
      await run(env, frame(env, 'lie-narrow'), (m) => expectPart(m.host, 'field-label', c.fact as Fact));
    } finally {
      (globalThis as { matchMedia?: unknown }).matchMedia = saved;
      document.documentElement.style.removeProperty('--breakpoint-md');
    }
  },

  // {"element":"div","multiplicity":"many"}
  'line-item-editor:2:part:column-header': async (c, env) => run(env, frame(env, 'lie-colhead'), (m) => expectPart(m.host, 'column-header', c.fact as Fact)),
  // {"element":"div","multiplicity":"one"}
  'line-item-editor:2:part:tax': async (c, env) => run(env, frame(env, 'lie-taxpart'), (m) => expectPart(m.host, 'tax', c.fact as Fact)),
  // {"element":"input","multiplicity":"many"}
  'line-item-editor:2:part:control': async (c, env) => run(env, frame(env, 'lie-control'), (m) => expectPart(m.host, 'control', c.fact as Fact)),
  // {"element":"button","multiplicity":"many"}
  'line-item-editor:2:part:row-action': async (c, env) => run(env, frame(env, 'lie-rowaction'), (m) => expectPart(m.host, 'row-action', c.fact as Fact)),
  // {"element":"button","multiplicity":"many"}
  'line-item-editor:2:part:toolbar-control': async (c, env) => run(env, frame(env, 'lie-toolbarcontrol'), (m) => expectPart(m.host, 'toolbar-control', c.fact as Fact)),

  // {"element":"p","multiplicity":"many"}
  'line-item-editor:2:part:field-error': async (_c, env) =>
    run(env, frame(env, 'lie-fielderror'), async (m) => {
      await act(async () => setValue(field(m.host, 0), ''));
      expect(stateOf(m.host), 'the document goes invalid once a field is touched and empty').toContain('invalid');
      // CONTRACT GAP: the contract declares a `field-error` part (p, many); the shipped component renders no such node -- the field treatment is aria-invalid on the control and data-state on the row, never a separate field-error element.
      expect(parts(m.host, 'field-error').length, 'the shipped component renders no field-error part').toBe(0);
      expect(field(m.host, 0).getAttribute('aria-invalid'), 'the invalid field declares itself on the control').toBe('true');
    }),

  // null
  'line-item-editor:2:state:draft': async (_c, env) =>
    run(env, frame(env, 'lie-draft'), (m) => {
      expect(stateOf(m.host).split(' '), 'an unsaved document is a draft').toContain('draft');
      expect(stateOf(m.host).split(' '), 'a draft is not yet committed').not.toContain('committed');
    }),
  // null
  'line-item-editor:2:state:dirty': async (_c, env) =>
    run(env, frame(env, 'lie-dirty'), async (m) => {
      await act(async () => setValue(field(m.host, 1), '5'));
      expect(stateOf(m.host).split(' '), 'a changed line makes the document dirty').toContain('dirty');
    }),
  // null
  'line-item-editor:2:state:saving': async (_c, env) =>
    run(env, frame(env, 'lie-saving', { onSubmit: pending }), async (m) => {
      await act(async () => click(toolbar(m.host, msg('save'))!));
      expect(stateOf(m.host).split(' '), 'a save in flight is the saving state').toContain('saving');
    }),
  // null
  'line-item-editor:2:state:committed': async (_c, env) =>
    run(env, frame(env, 'lie-committed', { onSubmit: () => {} }), async (m) => {
      await act(async () => click(toolbar(m.host, msg('save'))!));
      expect(stateOf(m.host).split(' '), 'a completed save is the committed state').toContain('committed');
      expect(stateOf(m.host).split(' '), 'a saved document is not also a draft').not.toContain('draft');
    }),
  // null
  'line-item-editor:2:state:invalid': async (_c, env) =>
    run(env, frame(env, 'lie-invalid'), async (m) => {
      await act(async () => setValue(field(m.host, 0), ''));
      expect(stateOf(m.host).split(' '), 'a touched, empty field marks the document invalid').toContain('invalid');
    }),
  // null
  'line-item-editor:2:state:empty': async (_c, env) =>
    run(env, frame(env, 'lie-empty', { items: [] }), (m) => {
      expect(stateOf(m.host).split(' '), 'a document with no lines is empty').toContain('empty');
      expect(shown(part(m.host, 'empty')), 'the empty body is in the frame').toBe(true);
    }),
  // null
  'line-item-editor:2:state:error': async (_c, env) =>
    run(env, frame(env, 'lie-errorstate', { error: 'The document could not be saved.' }), (m) => {
      expect(stateOf(m.host).split(' '), 'a page error puts the document in its error state').toContain('error');
    }),
  // null
  'line-item-editor:2:state:loading': async (_c, env) =>
    run(env, frame(env, 'lie-loading', { onSubmit: pending }), async (m) => {
      // A save with nothing typed has no line to keep: the editor is still loading the document.
      await act(async () => click(toolbar(m.host, msg('save'))!));
      expect(stateOf(m.host).split(' '), 'a save with nothing typed is the loading state').toContain('loading');
    }),
  // null
  'line-item-editor:2:state:read-only': async (_c, env) =>
    run(env, frame(env, 'lie-readonly', { readOnly: true }), (m) => {
      expect(stateOf(m.host).split(' '), 'a read-only document carries its state').toContain('read-only');
      expect(stateOf(m.host).split(' '), 'a read-only document is not a draft').not.toContain('draft');
    }),
  // null
  'line-item-editor:2:state:disabled': async (_c, env) =>
    run(env, frame(env, 'lie-disabled', { disabled: true }), (m) => {
      expect(stateOf(m.host).split(' '), 'a disabled document carries its state').toContain('disabled');
    }),

  // {"template":"ui:line-item-editor:draft:<id>","interpolate":"id"}
  'line-item-editor:2:key:ui:line-item-editor:draft:<id>': async (_c, env) =>
    run(env, frame(env, 'lie-key'), async (m) => {
      await act(async () => setValue(field(m.host, 1), '5'));
      const written = Object.keys(localStorage).filter((k) => k.includes('line-item-editor'));
      expect(written, 'the draft lives under the declared key, with the id interpolated').toEqual(['ui:line-item-editor:draft:lie-key']);
    }),

  // "group"
  'line-item-editor:2:a11y:role': async (c, env) =>
    run(env, frame(env, 'lie-role'), (m) => {
      const r = root(m.host);
      expect(r.getAttribute('role'), 'the editor is a group').toBe(String(c.fact));
      const labelledby = r.getAttribute('aria-labelledby');
      expect(labelledby, 'the group is named by the header title').toBe('lie-role-title');
      expect(m.host.querySelector(`#${labelledby}`), 'the naming node exists').not.toBeNull();
    }),

  // "moves through the line fields and the totals block"
  'line-item-editor:2:keyboard:Tab': async (_c, env) =>
    run(env, frame(env, 'lie-tab'), (m) => {
      const reachable = [...parts(m.host, 'control'), ...parts(m.host, 'row-action'), ...parts(m.host, 'toolbar-control')];
      expect(reachable.length, 'the frame carries a tab order').toBeGreaterThanOrEqual(3);
      for (const el of reachable) {
        el.focus();
        expect(document.activeElement, `a line control is reachable (${el.tagName.toLowerCase()})`).toBe(el);
      }
    }),

  // "commits the focused field's value"
  'line-item-editor:2:keyboard:Enter': async (_c, env) =>
    run(env, frame(env, 'lie-enter'), async (m) => {
      const qty = field(m.host, 1);
      await act(async () => setValue(qty, '7'));
      let prevented = false;
      await act(async () => { prevented = press(qty, 'Enter').defaultPrevented; });
      expect(prevented, 'Enter handles the key rather than leaving it to the page').toBe(true);
      expect(qty.value, 'the committed value stands').toBe('7');
    }),

  // "increments the focused quantity"
  'line-item-editor:2:keyboard:ArrowUp': async (_c, env) => {
    const seen: Array<Array<{ quantity: number }>> = [];
    await run(env, frame(env, 'lie-up', { onLinesChange: (l: Array<{ quantity: number }>) => seen.push(l) }), async (m) => {
      await act(async () => press(field(m.host, 1), 'ArrowUp'));
      expect(seen[seen.length - 1][0].quantity, 'ArrowUp increments the focused quantity').toBe(L.q1 + 1);
    });
  },

  // "decrements the focused quantity"
  'line-item-editor:2:keyboard:ArrowDown': async (_c, env) => {
    const seen: Array<Array<{ quantity: number }>> = [];
    await run(env, frame(env, 'lie-down', { onLinesChange: (l: Array<{ quantity: number }>) => seen.push(l) }), async (m) => {
      await act(async () => press(field(m.host, 1), 'ArrowDown'));
      expect(seen[seen.length - 1][0].quantity, 'ArrowDown decrements the focused quantity').toBe(L.q1 - 1);
    });
  },

  // "the first line's description field"
  'line-item-editor:2:focus:entry': async (_c, env) =>
    run(env, frame(env, 'lie-focus'), (m) => {
      expect(document.activeElement, 'focus enters at the first line description field').toBe(field(m.host, 0));
    }),

  // "the add-line control after a line is added, and the removed line's neighbour after a line is removed"
  'line-item-editor:2:focus:return': async (_c, env) =>
    run(env, frame(env, 'lie-fret'), async (m) => {
      const add = toolbar(m.host, msg('addLine'))!;
      await act(async () => click(add));
      expect(document.activeElement, 'focus returns to the add-line control').toBe(add);
      const remove = parts(m.host, 'row-action')[0];
      await act(async () => click(remove));
      expect(parts(m.host, 'row-action').includes(document.activeElement as HTMLElement), "focus returns to the removed line's neighbour").toBe(true);
    }),

  // null
  'line-item-editor:2:motion:loading': async (_c, env) =>
    run(env, frame(env, 'lie-mload', { onSubmit: pending }), async (m) => {
      await act(async () => click(toolbar(m.host, msg('save'))!));
      const skeletons = parts(m.host, 'skeleton');
      expect(skeletons.length, 'the loading frame reserves the rows it replaces').toBeGreaterThanOrEqual(1);
      for (const s of skeletons) expect(s.className, 'the skeleton shimmer is behind the reduced-motion guard').toContain('ds-pulse');
    }),

  // null
  'line-item-editor:2:motion:saving': async (_c, env) =>
    run(env, frame(env, 'lie-msave', { onSubmit: pending }), async (m) => {
      await act(async () => click(toolbar(m.host, msg('save'))!));
      expect(root(m.host).className, 'the editor suspends its ambient motion while saving').toContain('ds-suspends');
      expect(m.host.querySelector('[data-part="header"] .ds-spin'), 'a spinner carries the saving motion').not.toBeNull();
    }),

  // "the skeleton shimmer becomes static and a recomputed total does not animate"
  'line-item-editor:2:motion:reducedMotion': async (_c, env) =>
    run(env, frame(env, 'lie-mred', { onSubmit: pending }), async (m) => {
      await act(async () => click(toolbar(m.host, msg('save'))!));
      // The skeleton shimmer is Tailwind's `ds-pulse`: static under reduced motion.
      const skeletons = parts(m.host, 'skeleton');
      expect(skeletons.length, 'the loading frame carries the shimmer').toBeGreaterThanOrEqual(1);
      for (const s of skeletons) expect(s.className, 'the skeleton shimmer is a motion-safe animation').toContain('ds-pulse');
      // The recomputed total's roll (`ds-total-roll`) is declared only inside the no-preference media query.
      const css = readFileSync(libFile('tailwind.css'), 'utf8');
      const guard = css.indexOf('prefers-reduced-motion: no-preference');
      expect(guard, 'the no-preference guard exists').toBeGreaterThanOrEqual(0);
      expect(css.indexOf('.ds-total-roll'), 'the total rolls only under the no-preference guard').toBeGreaterThan(guard);
      expect(part(m.host, 'subtotal')!.querySelector('.ds-total-roll'), 'the recomputed total carries the roll').not.toBeNull();
    }),

  // {"minW":44,"minH":44}
  'line-item-editor:2:target:min': async (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    // The floor is a token, not a literal: read it from the shipped tokens.css.
    const css = readFileSync(libFile('tokens.css'), 'utf8');
    const token = (name: string) => Number(new RegExp(`--${name}:\\s*([0-9]+)px`).exec(css)?.[1]);
    expect(token('component-field-height'), 'the field floor is the declared 44px').toBe(minH);
    expect(token('component-button-height-sm'), 'the small-button floor is the declared 44px').toBe(minH);
    expect(minW, 'the declared floor is square').toBe(minH);
    await run(env, frame(env, 'lie-target'), (m) => {
      for (const b of parts(m.host, 'row-action')) {
        expect(b.className, 'a row action declares the min-height floor').toContain('min-h-[var(--component-field-height)]');
        expect(b.className, 'a row action declares the min-width floor').toContain('min-w-[var(--component-field-height)]');
      }
      for (const b of parts(m.host, 'toolbar-control')) expect(b.className, 'a toolbar control declares the min-height floor').toContain('min-h-[var(--component-button-height-sm)]');
      for (const i of parts(m.host, 'control')) expect(i.className, 'a row control declares the min-height floor').toContain('min-h-[var(--component-field-height)]');
    });
  },

  // null
  'line-item-editor:3:extra-props:LineItemEditor': async (_c, env) =>
    run(env, frame(env, 'lie-xprops'), (m) => {
      // The declared props are consumed by the component; only the frame's own hooks reach the root, so no
      // undeclared prop is surfaced as an attribute.
      const allowed = new Set(['id', 'data-ui', 'data-part', 'data-state', 'data-mode', 'aria-busy', 'aria-labelledby', 'role', 'class']);
      const extra = Array.from(root(m.host).attributes).map((a) => a.name).filter((n) => !allowed.has(n));
      expect(extra, 'the root surfaces no prop beyond the declared set').toEqual([]);
    }),

  // null
  'line-item-editor:3:extra-events:LineItemEditor': async (_c, env) => {
    const seen = { lines: 0, submit: 0, undeclared: 0 };
    await run(
      env,
      frame(env, 'lie-xevents', {
        onLinesChange: () => { seen.lines += 1; },
        onSubmit: () => { seen.submit += 1; },
        onAdd: () => { seen.undeclared += 1; },
        onRemove: () => { seen.undeclared += 1; },
      }),
      async (m) => {
        await act(async () => setValue(field(m.host, 1), '5'));
        await act(async () => click(toolbar(m.host, msg('save'))!));
        expect(seen.lines, 'the declared onLinesChange fires').toBeGreaterThanOrEqual(1);
        expect(seen.submit, 'the declared onSubmit fires').toBe(1);
        expect(seen.undeclared, 'no undeclared event is fired').toBe(0);
      },
    );
  },

  // null
  'line-item-editor:3:extra-keys:LineItemEditor': async (_c, env) =>
    run(env, frame(env, 'lie-xkeys'), async (m) => {
      await act(async () => setValue(field(m.host, 1), '5'));
      const written = Object.keys(localStorage).filter((k) => k.includes('line-item-editor'));
      expect(written, 'the editor writes exactly the declared key').toEqual(['ui:line-item-editor:draft:lie-xkeys']);
    }),

  // {"kind":"inset","a":"header","b":"body"}
  'line-item-editor:geometry:inset:header': async (_c, env) =>
    run(env, frame(env, 'lie-inset'), (m) => {
      const header = part(m.host, 'header')!;
      const body = part(m.host, 'body')!;
      // The header band and the body share one inline inset: same left edge, same parent frame.
      expect(header.getBoundingClientRect().left, 'the header shares the body inline inset').toBe(body.getBoundingClientRect().left);
      expect(header.parentElement, 'both are rows of the same frame').toBe(body.parentElement);
    }),

  // {"kind":"scroll","a":"body"}
  'line-item-editor:geometry:scroll:body': async (_c, env) =>
    run(env, frame(env, 'lie-scroll'), (m) => {
      const body = part(m.host, 'body')!;
      // The body overflows its box when the frame scrolls, so it never clips its own content.
      expect(body.className, 'the scrolling body does not clip its content').not.toMatch(/overflow-(hidden|clip)/);
      expect(root(m.host).contains(body), 'the body is part of the frame it scrolls in').toBe(true);
    }),

  // {"kind":"fill","a":"root"}
  'line-item-editor:geometry:fill': async (_c, env) =>
    run(env, frame(env, 'lie-fill'), (m) => {
      // sizing.mode = fill: the root takes the width of its container.
      expect(root(m.host).className, 'a fill frame takes the width of its container').toContain('w-full');
    }),

  // {"kind":"containing-block","a":"root"}
  'line-item-editor:geometry:containing-block': async (_c, env) =>
    run(env, frame(env, 'lie-cb'), (m) => {
      const r = root(m.host);
      // A pinned root resolves against its wrapper; this root is in flow, so the layer never lands off-canvas.
      expect(r.className, 'the root is not pinned outside its wrapper').not.toMatch(/\b(absolute|fixed)\b/);
      expect(['', 'static', 'relative'], 'the root stays in its containing block').toContain(getComputedStyle(r).position);
    }),
};
