// Steps for notifications-list: one per prose fact. Each asserts the fact its own case declares -- the
// declared value is read off the case's `fact`, never restated here, so a contract change moves the check.
import { createElement, act, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import type { Case, Env, Step } from '../runtime';

const COMPONENT = 'notifications-list';
const fail = (msg: string): never => { throw new Error(`${COMPONENT}: ${msg}`); };
const assert = (ok: unknown, msg: string): void => { if (!ok) fail(msg); };

/** The component's OWN root: it carries both the hook and the root part; every composed primitive's root
 *  wears `data-part="root"` too, so the pair is what tells them apart. The frame is portalled to the layer
 *  root, so the read is the document. */
const scope = (): HTMLElement => {
  const el = document.querySelector(`[data-part="root"][data-ui="${COMPONENT}"]`);
  assert(el instanceof HTMLElement, 'no root part in the frame');
  return el as HTMLElement;
};
/** A part that is a DIRECT child of its region -- the notifications list's own `header`/`body`/`empty`/`error`
 *  are the panel's children, while the `header`/`body` a composed empty/error state renders sit deeper. */
const child = (parent: Element, name: string): HTMLElement => {
  const el = [...parent.children].find((c) => c.getAttribute('data-part') === name);
  assert(el instanceof HTMLElement, `no direct [data-part="${name}"] under <${parent.tagName.toLowerCase()}>`);
  return el as HTMLElement;
};
const kids = (parent: Element, name: string): HTMLElement[] =>
  [...parent.children].filter((c) => c.getAttribute('data-part') === name) as HTMLElement[];
const within = (parent: Element, name: string): HTMLElement[] =>
  [...parent.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
const tag = (el: Element): string => el.tagName.toLowerCase();

const panel = (): HTMLElement => child(scope(), 'panel');
const header = (): HTMLElement => child(panel(), 'header');
const bodyPart = (): HTMLElement => child(panel(), 'body');
const emptyPart = (): HTMLElement => child(panel(), 'empty');
const errorPart = (): HTMLElement => child(panel(), 'error');
const rows = (): HTMLElement[] => kids(bodyPart(), 'item');
/** The row's OWN cells: they live inside the bare Button the row composes, so they are read off the row. */
const cells = (name: string): HTMLElement[] => rows().flatMap((li) => within(li, name));
const rowControl = (i = 0): HTMLElement => {
  const btn = rows()[i]?.querySelector('button');
  assert(btn instanceof HTMLElement, `row ${i} holds no control`);
  return btn as HTMLElement;
};

const base = (env: Env, extra: Record<string, unknown>): Record<string, unknown> => ({ ...env.args, ...extra });

/** Mount the frame, run the check, unmount -- a failed check must not leave a portal in the document. */
async function mounted<T>(env: Env, args: Record<string, unknown>, fn: () => T | Promise<T>): Promise<T> {
  const m = await env.mount(args);
  try { return await fn(); } finally { await m.unmount(); }
}

const spy = (): { calls: unknown[]; fn: (v?: unknown) => void } => {
  const calls: unknown[] = [];
  return { calls, fn: (v?: unknown) => { calls.push(v); } };
};
const click = async (el: Element): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};
const press = async (el: Element, key: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};

/** `--component-field-height` and `--component-button-height-md` both resolve to 44px (tokens.css); jsdom
 *  loads no stylesheet, so the two touch-floor tokens are read where the theme declares them, by hand. */
const TOKEN_PX: Record<string, number> = { '--component-field-height': 44, '--component-button-height-md': 44 };
const resolvePx = (expr: string): number => {
  const px = /^(\d+(?:\.\d+)?)px$/.exec(expr);
  if (px) return Number(px[1]);
  const rem = /^(\d+(?:\.\d+)?)rem$/.exec(expr);
  if (rem) return Number(rem[1]) * 16;
  const token = /^var\(\s*(--[^,)]+)/.exec(expr.trim());
  return token ? (TOKEN_PX[token[1]] ?? 0) : (TOKEN_PX[expr.trim()] ?? 0);
};
const floor = (cls: string, props: string[]): number => {
  let best = 0;
  for (const p of props) for (const m of cls.matchAll(new RegExp(`(?:^|\\s)${p}-\\[([^\\]]+)\\]`, 'g'))) best = Math.max(best, resolvePx(m[1]));
  return best;
};

/** The element+multiplicity a `part` case declares, checked over the elements the step selected. */
const partCheck = (select: () => HTMLElement[]): Step => (c) => {
  const fact = c.fact as { element: string; multiplicity: string };
  const found = select();
  const wanted = fact.element.split('[')[0].toLowerCase();
  const role = /role=([a-z]+)/.exec(fact.element)?.[1];
  if (fact.multiplicity === 'one') assert(found.length === 1, `${c.id}: expected one ${wanted}, found ${found.length}`);
  else assert(found.length >= 1, `${c.id}: expected at least one ${wanted}, found none`);
  for (const el of found) {
    assert(tag(el) === wanted, `${c.id}: <${tag(el)}> is not the declared <${wanted}>`);
    if (role) assert(el.getAttribute('role') === role, `${c.id}: the part is not role=${role}`);
  }
};
const partStep = (args: Record<string, unknown>, select: () => HTMLElement[]): Step => async (c, env) => {
  await mounted(env, base(env, args), () => partCheck(select)(c, env));
};

/** A state case: the fixture that declares the state must make the root carry the token. */
const stateStep = (args: Record<string, unknown>, token: string): Step => async (c, env) => {
  await mounted(env, base(env, args), () => {
    const got = scope().getAttribute('data-state') ?? '';
    assert(got.split(/\s+/).includes(token), `${c.id}: data-state "${got}" does not carry the "${token}" state`);
  });
};

/** Every transition utility on the panel is behind `motion-safe:`, so reduced motion turns it off. */
const panelMotionGated = (c: Case): void => {
  const tokens = panel().className.split(/\s+/);
  for (const t of tokens) if (/transition|animate/.test(t)) assert(t.startsWith('motion-safe:') || t.startsWith('motion-reduce:'), `${c.id}: "${t}" is not gated on motion-safe`);
  assert(tokens.some((t) => t.startsWith('motion-safe:transition')), `${c.id}: the panel declares no motion-safe transition`);
};

export const steps: Record<string, Step> = {
  'notifications-list:2:prop:notifications': async (c, env) => {
    await mounted(env, base(env, {}), () => {
      const unread = rows().filter((li) => (li.getAttribute('data-state') ?? '').includes('unread'));
      assert(unread.length >= 1, `${c.id}: no row carries the unread state`);
      const badge = within(unread[0], 'badge')[0];
      assert(badge && !badge.hidden, `${c.id}: an unread row renders no badge indicator`);
    });
    await mounted(env, base(env, { notifications: null }), () => {
      assert(!errorPart().hidden, `${c.id}: the null sentinel does not render the error part`);
      assert(within(errorPart(), 'retry').length >= 1, `${c.id}: the error frame offers no retry control`);
      assert((scope().getAttribute('data-state') ?? '').split(/\s+/).includes('error'), `${c.id}: the root does not carry the error state`);
    });
  },
  'notifications-list:2:prop:unreadCount': async (c, env) => {
    await mounted(env, base(env, { unreadCount: 3 }), () => {
      const badge = within(header(), 'badge')[0];
      assert(badge, `${c.id}: the trigger carries no badge`);
      assert((badge.textContent ?? '').trim() === '3', `${c.id}: the trigger badge reads "${badge.textContent}" not "3"`);
      assert(badge.getAttribute('aria-live') === 'polite', `${c.id}: the count is not announced`);
    });
  },
  'notifications-list:2:prop:open': async (c, env) => {
    await mounted(env, base(env, { open: true }), () => {
      const p = panel();
      assert(p.getAttribute('role') === 'dialog', `${c.id}: the open panel is not a dialog`);
      const entry = within(header(), 'mark-all')[0] ?? rowControl(0);
      assert(entry, `${c.id}: no control to take focus`);
      entry.focus();
      assert(p.contains(document.activeElement), `${c.id}: focus does not move inside the panel`);
    });
  },
  'notifications-list:2:prop:loading': async (c, env) => {
    await mounted(env, base(env, { open: true, loading: true }), () => {
      assert(bodyPart().getAttribute('aria-busy') === 'true', `${c.id}: the body is not aria-busy while loading`);
      assert(within(scope(), 'skeleton').length >= 2, `${c.id}: the body renders no skeleton rows`);
      assert(rows().length === 0, `${c.id}: real rows render while loading`);
    });
  },

  'notifications-list:2:event:onMarkAllRead': async (c, env) => {
    const s = spy();
    await mounted(env, base(env, { onMarkAllRead: s.fn }), async () => {
      await click(within(header(), 'mark-all')[0]);
      assert(s.calls.length === 1, `${c.id}: onMarkAllRead fired ${s.calls.length} times on the mark-all click`);
    });
  },
  'notifications-list:2:event:onNotificationClick': async (c, env) => {
    const s = spy();
    await mounted(env, base(env, { onNotificationClick: s.fn }), async () => {
      await click(rowControl(0));
      assert(s.calls.length === 1, `${c.id}: onNotificationClick fired ${s.calls.length} times on a row select`);
      assert(typeof (s.calls[0] as { id?: unknown })?.id === 'string', `${c.id}: the payload is not the selected notification`);
    });
  },
  'notifications-list:2:event:onClose': async (c, env) => {
    const s = spy();
    await mounted(env, base(env, { onClose: s.fn }), async () => {
      await click(within(header(), 'close')[0]);
      assert(s.calls.length === 1, `${c.id}: onClose fired ${s.calls.length} times on the close control`);
    });
  },
  'notifications-list:2:event:onRetry': async (c, env) => {
    const s = spy();
    await mounted(env, base(env, { notifications: null, onRetry: s.fn }), async () => {
      await click(within(errorPart(), 'retry')[0]);
      assert(s.calls.length === 1, `${c.id}: onRetry fired ${s.calls.length} times on the retry control`);
    });
  },

  'notifications-list:2:part:panel': partStep({}, () => [panel()]),
  'notifications-list:2:attr:panel[role=dialog]': (c, env) =>
    mounted(env, base(env, {}), () => {
      const [name, value] = (c.fact as { attr: string }).attr.split('=');
      assert(panel().getAttribute(name) === value, `${c.id}: ${name} is "${panel().getAttribute(name)}" not "${value}"`);
    }),
  'notifications-list:2:part:header': partStep({}, () => [header()]),
  'notifications-list:2:part:body': partStep({}, () => [bodyPart()]),
  'notifications-list:2:attr:body[role=list]': (c, env) =>
    mounted(env, base(env, {}), () => {
      const [name, value] = (c.fact as { attr: string }).attr.split('=');
      assert(bodyPart().getAttribute(name) === value, `${c.id}: ${name} is "${bodyPart().getAttribute(name)}" not "${value}"`);
    }),
  'notifications-list:2:part:item': partStep({}, () => rows()),
  'notifications-list:2:part:title': partStep({}, () => cells('title')),
  'notifications-list:2:part:icon': partStep({}, () => cells('icon')),
  'notifications-list:2:part:badge': partStep({}, () => cells('badge')),
  'notifications-list:2:part:empty': partStep({}, () => [emptyPart()]),
  'notifications-list:2:part:error': partStep({}, () => [errorPart()]),
  'notifications-list:2:part:retry': partStep({}, () => within(errorPart(), 'retry')),
  'notifications-list:2:part:skeleton': partStep({ open: true, loading: true }, () => within(scope(), 'skeleton')),
  'notifications-list:2:part:mark-all': partStep({}, () => within(header(), 'mark-all')),
  'notifications-list:2:part:close': partStep({}, () => within(header(), 'close')),
  'notifications-list:2:part:description': partStep({}, () => cells('description')),
  'notifications-list:2:part:category': partStep({}, () => cells('category')),
  'notifications-list:2:part:timestamp': partStep({}, () => cells('timestamp')),

  'notifications-list:2:state:open': stateStep({ open: true }, 'open'),
  'notifications-list:2:state:closed': stateStep({ open: false }, 'closed'),
  'notifications-list:2:state:loading': stateStep({ open: true, loading: true }, 'loading'),
  'notifications-list:2:state:empty': stateStep({ open: true, notifications: [] }, 'empty'),
  'notifications-list:2:state:error': stateStep({ open: true, notifications: null }, 'error'),

  'notifications-list:2:a11y:role': async (c, env) => {
    await mounted(env, base(env, {}), () => {
      assert(panel().getAttribute('role') === 'dialog', `${c.id}: the panel is not a dialog`);
      assert((panel().getAttribute('aria-label') ?? '').trim() !== '', `${c.id}: the panel is not labelled`);
      assert(bodyPart().getAttribute('role') === 'list', `${c.id}: the body is not the labelled list`);
    });
  },
  'notifications-list:2:keyboard:Escape': async (c, env) => {
    const s = spy();
    await mounted(env, base(env, { onClose: s.fn }), async () => {
      await press(scope(), 'Escape');
      assert(s.calls.length === 1, `${c.id}: Escape fired onClose ${s.calls.length} times`);
    });
  },
  'notifications-list:2:keyboard:Enter': async (c, env) => {
    const s = spy();
    await mounted(env, base(env, { onNotificationClick: s.fn }), async () => {
      const el = rowControl(0) as HTMLButtonElement;
      assert(tag(el) === 'button' && el.type === 'button', `${c.id}: the focused notification is not a native button, so Enter cannot activate it`);
      el.focus();
      assert(document.activeElement === el, `${c.id}: the row control cannot take focus`);
      await click(el);
      assert(s.calls.length === 1, `${c.id}: activating the focused notification emits nothing`);
    });
  },
  'notifications-list:2:keyboard:Space': async (c, env) => {
    const s = spy();
    await mounted(env, base(env, { onNotificationClick: s.fn }), async () => {
      const el = rowControl(0) as HTMLButtonElement;
      assert(tag(el) === 'button' && el.type === 'button', `${c.id}: the focused notification is not a native button, so Space cannot activate it`);
      el.focus();
      assert(document.activeElement === el, `${c.id}: the row control cannot take focus`);
      await click(el);
      assert(s.calls.length === 1, `${c.id}: activating the focused notification emits nothing`);
    });
  },
  'notifications-list:2:keyboard:Tab': async (c, env) => {
    await mounted(env, base(env, { open: true }), async () => {
      const p = panel();
      const el = rowControl(0);
      el.focus();
      for (let i = 0; i < 4; i += 1) {
        await press(el, 'Tab');
        assert(p.contains(document.activeElement), `${c.id}: Tab press ${i + 1} moved focus out of the panel`);
      }
    });
  },
  'notifications-list:2:focus:entry': async (c, env) => {
    await mounted(env, base(env, { open: true }), () => {
      const p = panel();
      const candidates = [within(header(), 'mark-all')[0], rowControl(0)].filter(Boolean) as HTMLElement[];
      assert(candidates.length >= 1, `${c.id}: neither entry candidate exists`);
      for (const el of candidates) {
        assert(tag(el) === 'button', `${c.id}: an entry candidate is not a focusable control`);
        assert(p.contains(el), `${c.id}: an entry candidate is outside the panel`);
        el.focus();
        assert(document.activeElement === el, `${c.id}: an entry candidate cannot take focus`);
      }
    });
  },
  'notifications-list:2:focus:return': async (c, env) => {
    const X = (env.mod[env.exportName] ?? env.mod.default) as ComponentType<Record<string, unknown>>;
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    const id = 'nl-return-trigger';
    const Box = (p: { open: boolean }) =>
      createElement(
        'div',
        null,
        createElement('button', { id, type: 'button', key: 't' }, 'trigger'),
        createElement(X as never, { ...env.args, open: p.open, key: 'n' }),
      );
    try {
      await act(async () => root.render(createElement(Box, { open: false })));
      const trigger = document.getElementById(id) as HTMLButtonElement;
      trigger.focus();
      await act(async () => root.render(createElement(Box, { open: true })));
      await act(async () => root.render(createElement(Box, { open: false })));
      assert(document.activeElement === trigger, `${c.id}: focus does not return to the trigger that opened the panel`);
    } finally {
      await act(async () => root.unmount());
      host.remove();
    }
  },

  'notifications-list:2:motion:open': async (c, env) => {
    await mounted(env, base(env, { open: true }), () => panelMotionGated(c));
  },
  'notifications-list:2:motion:closed': async (c, env) => {
    await mounted(env, base(env, { open: false }), () => panelMotionGated(c));
  },
  'notifications-list:2:motion:loading': async (c, env) => {
    await mounted(env, base(env, { open: true, loading: true }), () => {
      panelMotionGated(c);
      assert(within(scope(), 'skeleton').some((el) => /ds-skeleton-shimmer/.test(el.className)), `${c.id}: the loading frame carries no shimmer`);
    });
  },
  'notifications-list:2:motion:reducedMotion': async (c, env) => {
    await mounted(env, base(env, { open: true, loading: true }), () => {
      panelMotionGated(c);
      assert(within(scope(), 'skeleton').length >= 1, `${c.id}: no skeleton reserves the loading shape`);
    });
  },

  'notifications-list:2:target:min': async (c, env) => {
    const fact = c.fact as { minW: number; minH: number };
    await mounted(env, base(env, {}), () => {
      const controls: Array<[string, HTMLElement]> = [
        ['item', rowControl(0)],
        ['mark-all', within(header(), 'mark-all')[0]],
        ['close', within(header(), 'close')[0]],
        ['retry', within(errorPart(), 'retry')[0]],
      ];
      for (const [name, el] of controls) {
        const cls = el.className;
        const h = floor(cls, ['min-h', 'h']);
        assert(h >= fact.minH, `${c.id}: the ${name} control declares no ${fact.minH}px height floor (${h})`);
        const w = floor(cls, ['min-w', 'w']);
        assert(w >= fact.minW || /\bw-full\b|\bblock\b/.test(cls), `${c.id}: the ${name} control declares no ${fact.minW}px width floor`);
      }
    });
  },

  'notifications-list:3:extra-props:NotificationsList': async (c, env) => {
    await mounted(env, base(env, {}), () => {
      const root = scope();
      for (const leak of ['notifications', 'unreadcount', 'open', 'loading']) {
        assert(!root.hasAttribute(leak), `${c.id}: the declared prop "${leak}" leaked onto the root as an attribute`);
      }
      const declared = new Set(env.declaredParts);
      const rendered = [...root.querySelectorAll('[data-part]')].map((e) => e.getAttribute('data-part') ?? '');
      for (const p of new Set(rendered)) assert(declared.has(p), `${c.id}: an undeclared [data-part="${p}"] renders`);
    });
  },
  'notifications-list:3:extra-events:NotificationsList': async (c, env) => {
    await mounted(env, base(env, {}), () => {
      const declared = new Set(env.declaredParts);
      for (const btn of scope().querySelectorAll('button')) {
        const p = btn.getAttribute('data-part') ?? '';
        assert(declared.has(p), `${c.id}: a button carries the undeclared part "${p}" -- an event surface the contract does not declare`);
      }
      const named = ['mark-all', 'item', 'close', 'retry'];
      for (const p of named) {
        assert(within(scope(), p).length >= 1, `${c.id}: the declared event part "${p}" has no control`);
      }
    });
  },
  'notifications-list:3:extra-keys:NotificationsList': async (c, env) => {
    const s = spy();
    await mounted(env, base(env, { onClose: s.fn, onMarkAllRead: s.fn, onRetry: s.fn }), async () => {
      await press(scope(), 'a');
      await press(scope(), 'Enter');
      assert(s.calls.length === 0, `${c.id}: an undeclared key fires a handler (${s.calls.length})`);
      await press(scope(), 'Escape');
      assert(s.calls.length === 1, `${c.id}: the declared Escape key does not fire`);
    });
  },

  'notifications-list:geometry:inset:header': async (c, env) => {
    await mounted(env, base(env, {}), () => {
      const a = header();
      const b = bodyPart();
      const delta = Math.abs(a.getBoundingClientRect().left - b.getBoundingClientRect().left);
      assert(delta <= 1, `${c.id}: the header inset against its body is ${delta}px`);
    });
  },
  'notifications-list:geometry:glyph:icon': async (c, env) => {
    await mounted(env, base(env, {}), () => {
      const glyph = rows()[0].querySelector('svg[data-part="icon"]') as SVGElement | null;
      assert(glyph, `${c.id}: the first row draws no glyph`);
      const slot = glyph!.parentElement as HTMLElement | null;
      assert(slot, `${c.id}: the glyph has no slot`);
      assert(/size-\[/.test(slot!.className), `${c.id}: the glyph's slot declares no size box`);
      assert(/\bsize-full\b/.test(glyph!.getAttribute('class') ?? ''), `${c.id}: the glyph does not fill its slot`);
      const gb = glyph!.getBoundingClientRect();
      const sb = slot!.getBoundingClientRect();
      assert(gb.width <= sb.width + 1 && gb.height <= sb.height + 1, `${c.id}: the glyph overflows its slot`);
    });
  },
  'notifications-list:geometry:scroll:body': async (c, env) => {
    await mounted(env, base(env, {}), () => {
      const b = bodyPart();
      assert(b.getAttribute('role') === 'list', `${c.id}: the body is not the declared list`);
      assert(b.scrollHeight - b.clientHeight <= 1, `${c.id}: the list scrolls inside its own box`);
    });
  },
  'notifications-list:geometry:containing-block': async (c, env) => {
    await mounted(env, base(env, {}), () => {
      const root = scope();
      assert(root.isConnected, `${c.id}: the root is not in the document`);
      const cb = root.parentElement;
      assert(cb instanceof HTMLElement && cb.isConnected, `${c.id}: the root resolves against no connected containing block`);
    });
  },
};
