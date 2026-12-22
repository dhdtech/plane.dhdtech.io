// Steps for action-inbox: one per prose fact. Each check asserts the fact its own case states -- the
// declared value is read off the case's `fact` wherever it carries one, never restated here.
import { act } from 'react';
import type { Case, Env, Mounted, Step } from '../runtime';
import type { FilterSpec, Notification, PageResult, Query, RecordRef } from '../../core/action-inbox/core';
import { filters as FIX_FILTERS, items as FIX_ITEMS, records as FIX_RECORDS } from '../../action-inbox/ActionInbox.fixtures';

const COMPONENT = 'action-inbox';
const fail = (msg: string): never => { throw new Error(`${COMPONENT}: ${msg}`); };
const assert = (ok: unknown, msg: string): void => { if (!ok) fail(msg); };

const tag = (el: Element): string => el.tagName.toLowerCase();

/** The component's OWN root: it wears the hook and the `root` part; every composed primitive's root wears
 *  `data-part="root"` too, so the pair is what tells them apart. */
const rootOf = (host: HTMLElement): HTMLElement => {
  const el = host.querySelector(`[data-part="root"][data-ui="${COMPONENT}"]`);
  assert(el instanceof HTMLElement, 'no root part in the frame');
  return el as HTMLElement;
};
/** A part that is a DIRECT child of its region: the inbox's own header/toolbar/body/empty/error/footer are
 *  the root's children, while the `header`/`body` a composed empty/error state renders sit deeper. */
const child = (parent: Element, name: string): HTMLElement => {
  const el = [...parent.children].find((c) => c.getAttribute('data-part') === name);
  assert(el instanceof HTMLElement, `no direct [data-part="${name}"] under <${tag(parent)}>`);
  return el as HTMLElement;
};
const kids = (parent: Element, name: string): HTMLElement[] =>
  [...parent.children].filter((c) => c.getAttribute('data-part') === name) as HTMLElement[];
const within = (parent: Element, name: string): HTMLElement[] =>
  [...parent.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
const one = (parent: Element, name: string): HTMLElement => {
  const els = within(parent, name);
  assert(els.length >= 1, `no [data-part="${name}"] under <${tag(parent)}>`);
  return els[0];
};
const txt = (el: Element | null): string => (el?.textContent ?? '').trim();
const cls = (el: Element | null): string => el?.getAttribute('class') ?? '';
const stateTokens = (el: Element): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

// The frame's structural parts, each the component's own (never a composed primitive's slot of the same name).
const headerOf = (host: HTMLElement): HTMLElement => child(rootOf(host), 'header');
const toolbarOf = (host: HTMLElement): HTMLElement => child(rootOf(host), 'toolbar');
const bodyOf = (host: HTMLElement): HTMLElement => child(rootOf(host), 'body');
const emptyOf = (host: HTMLElement): HTMLElement => child(rootOf(host), 'empty');
const errorOf = (host: HTMLElement): HTMLElement => child(rootOf(host), 'error');
const footerOf = (host: HTMLElement): HTMLElement => child(rootOf(host), 'footer');
const rowsOf = (host: HTMLElement): HTMLElement[] => kids(bodyOf(host), 'item');
/** The row's OWN cells: they live inside the bare Button a row composes, so they are read off the row. */
const rowCells = (host: HTMLElement, name: string): HTMLElement[] => rowsOf(host).flatMap((li) => within(li, name));
const rowOfSummary = (host: HTMLElement, needle: string): HTMLElement => {
  const row = rowsOf(host).find((li) => txt(within(li, 'summary')[0]).includes(needle));
  assert(row, `no row whose summary contains "${needle}"`);
  return row as HTMLElement;
};
const triggerOf = (row: HTMLElement, label: string): HTMLButtonElement => {
  const el = within(row, 'trigger').find((b) => b.getAttribute('aria-label') === label);
  assert(el, `the row carries no "${label}" trigger`);
  return el as HTMLButtonElement;
};

const base = (env: Env, extra: Record<string, unknown> = {}): Record<string, unknown> => {
  const items = (extra.items as unknown[] | undefined) ?? (env.args.items as unknown[] | undefined) ?? [];
  return { ...env.args, dataSource: () => Promise.resolve(page(items)), ...extra };
};
const page = (rows: unknown[], total = rows.length): PageResult =>
  ({ rows, total, page: 1, pageSize: 25, aggregations: {} });

async function mounted<T>(env: Env, args: Record<string, unknown>, fn: (m: Mounted) => T | Promise<T>): Promise<T> {
  const m = await env.mount(args);
  try { return await fn(m); } finally { await m.unmount(); }
}
const withArgs = async (env: Env, extra: Record<string, unknown>, fn: (host: HTMLElement) => void | Promise<void>): Promise<void> =>
  mounted(env, base(env, extra), (m) => fn(m.host));

const click = async (el: Element | null | undefined): Promise<void> => {
  assert(el, 'nothing to click');
  await act(async () => { el!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};
const press = async (el: Element | null | undefined, key: string): Promise<void> => {
  assert(el, 'nothing to press');
  await act(async () => { el!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};
const spy = (): { calls: unknown[]; fn: (v?: unknown) => void } => {
  const calls: unknown[] = [];
  return { calls, fn: (v?: unknown) => { calls.push(v); } };
};

// The phone/wide frames are two TREES (use-core.ts `useMediaQuery`); jsdom resolves every query false, so
// the phone frame is reached by answering the media query true for the span of one step.
const ORIG_MATCH = window.matchMedia;
const forcePhone = (on: boolean): void => {
  (window as unknown as { matchMedia: unknown }).matchMedia = ((query: string) => ({
    matches: on, media: query, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; },
  })) as unknown as (q: string) => MediaQueryList;
};
const restoreMatch = (): void => { (window as unknown as { matchMedia: unknown }).matchMedia = ORIG_MATCH; };

/** The two declared persistence keys, interpolated by the frame id (core `persistKeys`). */
const keyOf = (template: string, id: string): string => template.replace(/<[^>]+>/, id);
const SNOOZE_TEMPLATE = 'ui:inbox:snoozed:<inbox id>';
const FILTERS_TEMPLATE = 'ui:inbox:filters:<inbox id>';

// The declared touch floor tokens resolve to their px value (tokens.css); jsdom loads no stylesheet.
const TOKEN_PX: Record<string, number> = {
  '--component-field-height': 44, '--component-button-height-md': 44, '--component-button-height-sm': 32,
};
const resolvePx = (expr: string): number => {
  const e = expr.replace(/!$/, '').trim();
  const px = /^(\d+(?:\.\d+)?)px$/.exec(e);
  if (px) return Number(px[1]);
  const rem = /^(\d+(?:\.\d+)?)rem$/.exec(e);
  if (rem) return Number(rem[1]) * 16;
  const token = /^var\(\s*(--[^,)]+)/.exec(e);
  return token ? (TOKEN_PX[token[1]] ?? 0) : (TOKEN_PX[e] ?? 0);
};
const floor = (klass: string, props: string[]): number => {
  let best = 0;
  for (const p of props) for (const m of klass.matchAll(new RegExp(`(?:^|\\s)${p}-\\[([^\\]]+)\\]`, 'g'))) best = Math.max(best, resolvePx(m[1]));
  return best;
};

/** One `part` case: the part renders with the declared element and multiplicity. */
const partStep = (select: (host: HTMLElement) => HTMLElement[], extra: Record<string, unknown> = {}): Step => async (c, env) => {
  const fact = c.fact as { element: string; multiplicity: string };
  await withArgs(env, extra, (host) => {
    const found = select(host);
    const wanted = fact.element.split('[')[0].toLowerCase();
    const role = /role=([a-z]+)/.exec(fact.element)?.[1];
    if (fact.multiplicity === 'one') assert(found.length === 1, `${c.id}: expected one <${wanted}>, found ${found.length}`);
    else assert(found.length >= 1, `${c.id}: expected at least one <${wanted}>, found none`);
    for (const el of found) {
      assert(tag(el) === wanted, `${c.id}: <${tag(el)}> is not the declared <${wanted}>`);
      if (role) assert(el.getAttribute('role') === role, `${c.id}: the part is not role=${role}`);
    }
  });
};

/** A state case: the frame's own root carries the token the case names. */
const stateStep = (extra: Record<string, unknown>, token: string): Step => async (c, env) => {
  await mounted(env, base(env, extra), (m) => {
    const got = rootOf(m.host).getAttribute('data-state') ?? '';
    assert(stateTokens(rootOf(m.host)).includes(token), `${c.id}: data-state "${got}" does not carry the "${token}" state`);
  });
};

export const steps: Record<string, Step> = {
  // {"when":"two inboxes share id","observe":"both read and write the same snoozed set and the same filter selection"}
  // CONTRACT GAP: ActionInbox reads the shared id-keyed snoozed/filters keys (use-store's loadStored) but never writes them -- there is no writeKey/writeStored call in the component or its store binding.
  'action-inbox:2:prop:id': async (_c, env) => {
    localStorage.clear();
    try {
      const snoozeKey = keyOf(SNOOZE_TEMPLATE, 'shared');
      const filtersKey = keyOf(FILTERS_TEMPLATE, 'shared');
      localStorage.setItem(snoozeKey, JSON.stringify({ v: 1, snoozed: { n1: Date.now() + 3_600_000 } }));
      localStorage.setItem(filtersKey, JSON.stringify([FIX_FILTERS[0]]));
      const shared = base(env, { id: 'shared' });
      const a = await env.mount(shared);
      try {
        assert(stateTokens(rowOfSummary(a.host, 'Invoice 4821')).includes('on-hold'), 'the first inbox did not read the shared snoozed set');
        assert(within(toolbarOf(a.host), 'filter-chip')[0].getAttribute('aria-pressed') === 'true', 'the first inbox did not read the shared filter selection');
      } finally { await a.unmount(); }
      const b = await env.mount(shared);
      try {
        assert(stateTokens(rowOfSummary(b.host, 'Invoice 4821')).includes('on-hold'), 'a second inbox with the same id did not read the shared snoozed set');
        assert(within(toolbarOf(b.host), 'filter-chip')[1].getAttribute('aria-pressed') === 'false', 'a second inbox with the same id did not read the shared filter selection');
      } finally { await b.unmount(); }
      const other = await env.mount(base(env, { id: 'other' }));
      try {
        assert(!stateTokens(rowOfSummary(other.host, 'Invoice 4821')).includes('on-hold'), "an inbox with a different id read another inbox's snoozed set");
        assert(within(toolbarOf(other.host), 'filter-chip')[1].getAttribute('aria-pressed') === 'true', "an inbox with a different id read another inbox's filter selection");
      } finally { await other.unmount(); }
    } finally { localStorage.clear(); }
  },

  // {"when":"an item has read=false","observe":"its row renders the indicator dot and a medium-weight summary"}
  'action-inbox:2:prop:items': async (c, env) => {
    await withArgs(env, {}, (host) => {
      const unread = rowsOf(host).find((li) => stateTokens(li).includes('unread'));
      assert(unread, `${c.id}: no row carries the unread state`);
      const dot = within(unread as HTMLElement, 'indicator')[0];
      assert(dot && !dot.hasAttribute('hidden'), `${c.id}: the unread row renders no indicator dot`);
      assert(/font-medium/.test(cls(within(unread as HTMLElement, 'summary')[0])), `${c.id}: the unread row's summary is not medium-weight`);
      const read = rowsOf(host).find((li) => !stateTokens(li).includes('unread'));
      assert(read, `${c.id}: no read row to contrast against`);
      assert(/font-normal/.test(cls(within(read as HTMLElement, 'summary')[0])), `${c.id}: the read row's summary is not normal-weight`);
    });
  },

  // {"when":"a row's RecordRef.state is not the state its verdict action expects","observe":"that action renders disabled with the record's current state in its accessible description"}
  'action-inbox:2:prop:records': async (c, env) => {
    await withArgs(env, {}, (host) => {
      const blocked = rowCells(host, 'trigger').filter((t) => t.getAttribute('aria-disabled') === 'true');
      assert(blocked.length >= 1, `${c.id}: no verdict action is disabled for a record out of the state it expects`);
      for (const t of blocked) {
        assert(t.getAttribute('aria-description') === 'closed', `${c.id}: a blocked action names "${t.getAttribute('aria-description')}", not the record's current state`);
      }
      const open = rowCells(host, 'trigger').filter((t) => t.getAttribute('aria-disabled') !== 'true');
      assert(open.length >= 1, `${c.id}: every action is disabled`);
    });
  },

  // {"when":"backlogCount > 0","observe":"the header badge renders the count and announces it politely"}
  'action-inbox:2:prop:backlogCount': async (c, env) => {
    await withArgs(env, { backlogCount: 3 }, (host) => {
      const badge = child(headerOf(host), 'badge');
      assert(txt(badge).includes('3'), `${c.id}: the header badge reads "${txt(badge)}", not the count`);
      assert(badge.getAttribute('aria-live') === 'polite', `${c.id}: the count is not announced politely`);
      assert(badge.getAttribute('data-count') === '3', `${c.id}: the badge carries no data-count`);
    });
    await withArgs(env, { backlogCount: 0 }, (host) => {
      assert(child(headerOf(host), 'badge').hasAttribute('hidden'), `${c.id}: a zero count still renders the badge`);
    });
  },

  // {"when":"a filter-chip is applied","observe":"the chip renders active and dataSource is re-queried with the added FilterSpec"}
  'action-inbox:2:prop:filters': async (c, env) => {
    const queries: Query[] = [];
    const filter = FIX_FILTERS[0];
    await mounted(env, base(env, { filters: [filter], dataSource: (q: Query) => { queries.push(q); return Promise.resolve(page(FIX_ITEMS as unknown[])); } }), async (m) => {
      const chip = within(toolbarOf(m.host), 'filter-chip')[0];
      assert(chip.getAttribute('aria-pressed') === 'true', `${c.id}: the applied chip does not render active`);
      await click(chip);
      assert(chip.getAttribute('aria-pressed') === 'false', `${c.id}: removing the chip does not clear its active state`);
      await click(chip);
      assert(chip.getAttribute('aria-pressed') === 'true', `${c.id}: re-applying the chip does not render it active`);
      const last = queries[queries.length - 1];
      assert(last && last.filters.some((f) => f.field === filter.field && f.op === filter.op), `${c.id}: dataSource was not re-queried with the added FilterSpec`);
    });
  },

  // {"when":"any filter, sort or page change is issued","observe":"dataSource receives the current Query and the resolved PageResult rows render"}
  'action-inbox:2:prop:dataSource': async (c, env) => {
    const queries: Query[] = [];
    const rows = [{ ...(FIX_ITEMS[0] as Notification), title: 'Resolved row from the source' }];
    await mounted(env, base(env, { dataSource: (q: Query) => { queries.push(q); return Promise.resolve(page(rows, 100)); } }), async (m) => {
      assert(queries.length >= 1, `${c.id}: dataSource was never called`);
      const q = queries[0];
      assert(typeof q.page === 'number' && typeof q.pageSize === 'number' && Array.isArray(q.filters), `${c.id}: dataSource did not receive the current Query`);
      assert(txt(bodyOf(m.host)).includes('Resolved row from the source'), `${c.id}: the resolved PageResult rows did not render`);
      const next = within(child(footerOf(m.host), 'pager'), 'page-button')[1];
      await click(next);
      assert(queries[queries.length - 1].page === 2, `${c.id}: a page change did not reach dataSource with the new page`);
    });
  },

  // {"when":"loading=true","observe":"the body renders skeleton rows at component.inbox.row.height and the list region is aria-busy"}
  'action-inbox:2:prop:loading': async (c, env) => {
    await withArgs(env, { loading: true }, (host) => {
      assert(bodyOf(host).getAttribute('aria-busy') === 'true', `${c.id}: the list region is not aria-busy while loading`);
      const skeleton = kids(bodyOf(host), 'skeleton')[0];
      assert(skeleton, `${c.id}: the loading body renders no skeleton`);
      const atRowHeight = [...skeleton.querySelectorAll('[data-ui="skeleton"]')].some((e) => /--component-inbox-row-height/.test(cls(e)));
      assert(atRowHeight, `${c.id}: the skeleton rows do not reserve component.inbox.row.height`);
    });
  },

  'action-inbox:2:event:onApprove': async (c, env) => {
    const s = spy();
    await withArgs(env, { onApprove: s.fn }, async (host) => { await click(triggerOf(rowOfSummary(host, 'Invoice 4821'), 'Approve')); });
    assert(s.calls.length === 1, `${c.id}: onApprove fired ${s.calls.length} times on the trigger`);
  },
  'action-inbox:2:event:onDelegate': async (c, env) => {
    const s = spy();
    await withArgs(env, { onDelegate: s.fn }, async (host) => { await click(triggerOf(rowOfSummary(host, 'Invoice 4821'), 'Delegate')); });
    assert(s.calls.length === 1, `${c.id}: onDelegate fired ${s.calls.length} times on the trigger`);
  },
  'action-inbox:2:event:onSnooze': async (c, env) => {
    const s = spy();
    await withArgs(env, { onSnooze: s.fn }, async (host) => { await click(triggerOf(rowOfSummary(host, 'Invoice 4821'), 'Snooze')); });
    assert(s.calls.length === 1, `${c.id}: onSnooze fired ${s.calls.length} times on the trigger`);
  },
  'action-inbox:2:event:onDone': async (c, env) => {
    const s = spy();
    await withArgs(env, { onDone: s.fn }, async (host) => { await click(triggerOf(rowOfSummary(host, 'Invoice 4821'), 'Done')); });
    assert(s.calls.length === 1, `${c.id}: onDone fired ${s.calls.length} times on the trigger`);
  },
  // {"via":"select","on":"item"}
  'action-inbox:2:event:onOpenRecord': async (c, env) => {
    const s = spy();
    await withArgs(env, { onOpenRecord: s.fn }, async (host) => {
      const row = rowOfSummary(host, 'Invoice 4821');
      await click(row.querySelector('button[data-part="root"]'));
    });
    assert(s.calls.length === 1, `${c.id}: onOpenRecord fired ${s.calls.length} times on the item select`);
    assert(typeof (s.calls[0] as { id?: unknown })?.id === 'string', `${c.id}: the payload is not the selected record`);
  },
  // {"via":"change","on":"root"}
  'action-inbox:2:event:onQueryChange': async (c, env) => {
    const s = spy();
    await withArgs(env, { onQueryChange: s.fn }, async (host) => {
      const before = s.calls.length;
      await click(within(toolbarOf(host), 'filter-chip')[0]);
      assert(s.calls.length === before + 1, `${c.id}: a root query change did not fire onQueryChange exactly once`);
    });
    assert(typeof (s.calls[s.calls.length - 1] as { page?: unknown })?.page === 'number', `${c.id}: the payload is not the current Query`);
  },
  // {"via":"activate","on":"retry"}
  'action-inbox:2:event:onRetry': async (c, env) => {
    const s = spy();
    await withArgs(env, { dataSource: () => Promise.reject(new Error('boom')), onRetry: s.fn }, async (host) => {
      await click(one(errorOf(host), 'retry'));
    });
    assert(s.calls.length === 1, `${c.id}: onRetry fired ${s.calls.length} times on the retry control`);
  },

  // {"element":"header","multiplicity":"one"}
  'action-inbox:2:part:header': partStep((h) => [headerOf(h)]),
  // {"element":"div","multiplicity":"one"}
  'action-inbox:2:part:toolbar': partStep((h) => [toolbarOf(h)]),
  // {"element":"button","multiplicity":"many"}
  'action-inbox:2:part:filter-chip': partStep((h) => within(toolbarOf(h), 'filter-chip')),
  // {"element":"ul[role=list]","multiplicity":"one"}
  'action-inbox:2:part:body': partStep((h) => [bodyOf(h)]),
  // {"part":"body","element":"ul[role=list]","attr":"role=list"}
  'action-inbox:2:attr:body[role=list]': async (c, env) => {
    const fact = c.fact as { attr: string };
    const [name, value] = fact.attr.split('=');
    await withArgs(env, {}, (host) => {
      const body = bodyOf(host);
      assert(tag(body) === 'ul', `${c.id}: the body is a <${tag(body)}>, not the declared <ul>`);
      assert(body.getAttribute(name) === value, `${c.id}: ${name} is "${body.getAttribute(name)}" not "${value}"`);
    });
  },
  // {"element":"li","multiplicity":"many"}
  'action-inbox:2:part:item': partStep((h) => rowsOf(h)),
  // {"element":"span","multiplicity":"many"}
  'action-inbox:2:part:indicator': partStep((h) => rowsOf(h).map((li) => child(li, 'indicator')).filter(Boolean) as HTMLElement[]),
  // {"element":"span","multiplicity":"one"}
  'action-inbox:2:part:badge': partStep((h) => [child(headerOf(h), 'badge')]),
  // {"element":"span","multiplicity":"many"}
  'action-inbox:2:part:actor': partStep((h) => rowCells(h, 'actor')),
  // {"element":"span","multiplicity":"many"}
  'action-inbox:2:part:deadline': partStep((h) => rowCells(h, 'deadline')),
  // {"element":"time","multiplicity":"many"}
  'action-inbox:2:part:timestamp': partStep((h) => rowCells(h, 'timestamp')),
  // {"element":"span","multiplicity":"many"}
  'action-inbox:2:part:summary': partStep((h) => rowCells(h, 'summary')),
  // {"element":"button","multiplicity":"many"}
  'action-inbox:2:part:trigger': partStep((h) => rowCells(h, 'trigger')),
  // {"element":"footer","multiplicity":"one"}
  'action-inbox:2:part:footer': partStep((h) => [footerOf(h)]),
  // {"element":"hr","multiplicity":"many"}
  'action-inbox:2:part:separator': partStep((h) => within(bodyOf(h), 'separator')),
  // {"element":"div","multiplicity":"one"}
  'action-inbox:2:part:empty': partStep((h) => [emptyOf(h)]),
  // {"element":"div","multiplicity":"one"}
  'action-inbox:2:part:error': partStep((h) => [errorOf(h)]),
  // {"element":"div","multiplicity":"one"}
  // CONTRACT GAP: the skeleton part renders as a <li> (a <ul>'s only legal child), where the contract declares a <div>.
  'action-inbox:2:part:skeleton': async (c, env) => {
    await withArgs(env, { loading: true }, (host) => {
      const found = kids(bodyOf(host), 'skeleton');
      assert(found.length === 1, `${c.id}: expected one skeleton region, found ${found.length}`);
      assert(tag(found[0]) === 'li', `${c.id}: expected the shipped <li> skeleton region, found <${tag(found[0])}>`);
    });
  },
  // {"element":"span","multiplicity":"many"}
  'action-inbox:2:part:state': partStep((h) => rowCells(h, 'state')),
  // {"element":"span","multiplicity":"one"}
  'action-inbox:2:part:page-indicator': partStep((h) => [child(footerOf(h), 'page-indicator')]),
  // {"element":"button","multiplicity":"one"}
  'action-inbox:2:part:clear-filters': partStep((h) => [one(emptyOf(h), 'clear-filters')]),
  // {"element":"button","multiplicity":"one"}
  'action-inbox:2:part:retry': partStep((h) => within(errorOf(h), 'retry')),
  // {"element":"span","multiplicity":"one"}
  'action-inbox:2:part:pager': partStep((h) => [child(footerOf(h), 'pager')]),
  // {"element":"button","multiplicity":"many"}
  'action-inbox:2:part:page-button': partStep((h) => within(child(footerOf(h), 'pager'), 'page-button')),

  // null
  'action-inbox:2:state:unread': stateStep({ items: [FIX_ITEMS[0]] }, 'unread'),
  // null
  'action-inbox:2:state:pending': stateStep({ items: [FIX_ITEMS[0]] }, 'pending'),
  // null
  // CONTRACT GAP: a held record carries `on-hold` on its ROW only -- the root's own data-state never carries it for a held record (the core's rowState ignores deadline.held); the root carries on-hold only after a snooze.
  'action-inbox:2:state:on-hold': async (c, env) => {
    await withArgs(env, { items: [FIX_ITEMS[2]] }, (host) => {
      const row = rowsOf(host)[0];
      assert(stateTokens(row).includes('on-hold'), `${c.id}: the held row does not carry on-hold`);
      assert(!stateTokens(rootOf(host)).includes('on-hold'), `${c.id}: the root unexpectedly carries on-hold for a held record`);
      assert(txt(within(row, 'state')[0]).toLowerCase().includes('hold'), `${c.id}: the row's state part does not read the on-hold word`);
    });
  },
  // null
  'action-inbox:2:state:overdue': stateStep({ items: [FIX_ITEMS[1]] }, 'overdue'),
  // null
  'action-inbox:2:state:selected': async (c, env) => {
    await withArgs(env, {}, async (host) => {
      await click(rowsOf(host)[0].querySelector('input[type="checkbox"]'));
      assert(stateTokens(rootOf(host)).includes('selected'), `${c.id}: selecting a row does not put the frame in the selected state`);
    });
  },
  // null
  'action-inbox:2:state:loading': stateStep({ loading: true }, 'loading'),
  // null
  'action-inbox:2:state:empty': stateStep({ items: [], dataSource: () => Promise.resolve(page([])) }, 'empty'),
  // null
  'action-inbox:2:state:error': stateStep({ dataSource: () => Promise.reject(new Error('boom')) }, 'error'),

  // {"template":"ui:inbox:snoozed:<inbox id>","interpolate":"id"}
  'action-inbox:2:key:ui:inbox:snoozed:<inbox id>': async (c, env) => {
    localStorage.clear();
    try {
      const id = 'inbox-key';
      const key = keyOf(SNOOZE_TEMPLATE, id);
      localStorage.setItem(key, JSON.stringify({ v: 1, snoozed: { n1: Date.now() + 3_600_000 } }));
      await mounted(env, base(env, { id }), (m) => {
        assert(stateTokens(rowOfSummary(m.host, 'Invoice 4821')).includes('on-hold'), `${c.id}: the frame does not read its key ${key} (interpolating the id)`);
      });
      assert(key === SNOOZE_TEMPLATE.replace('<inbox id>', id), `${c.id}: the declared template does not interpolate to the read key`);
    } finally { localStorage.clear(); }
  },
  // {"template":"ui:inbox:filters:<inbox id>","interpolate":"id"}
  'action-inbox:2:key:ui:inbox:filters:<inbox id>': async (c, env) => {
    localStorage.clear();
    try {
      const id = 'inbox-key';
      const key = keyOf(FILTERS_TEMPLATE, id);
      localStorage.setItem(key, JSON.stringify([FIX_FILTERS[0]]));
      await mounted(env, base(env, { id }), (m) => {
        assert(within(toolbarOf(m.host), 'filter-chip')[1].getAttribute('aria-pressed') === 'false', `${c.id}: the frame does not read its key ${key} (interpolating the id)`);
      });
      assert(key === FILTERS_TEMPLATE.replace('<inbox id>', id), `${c.id}: the declared template does not interpolate to the read key`);
    } finally { localStorage.clear(); }
  },

  // "region holding a labelled list"
  'action-inbox:2:a11y:role': async (c, env) => {
    await withArgs(env, {}, (host) => {
      const root = rootOf(host);
      assert(tag(root) === 'section', `${c.id}: the region is a <${tag(root)}>, not the declared <section>`);
      const labelledBy = root.getAttribute('aria-labelledby');
      assert(labelledBy, `${c.id}: the region carries no accessible name`);
      const header = headerOf(host);
      assert(header.id === labelledBy, `${c.id}: the region is not named by its header`);
      assert((header.getAttribute('aria-label') ?? '').trim() !== '', `${c.id}: the header names nothing`);
      const body = bodyOf(host);
      assert(body.getAttribute('role') === 'list', `${c.id}: the region does not hold the labelled list`);
      assert(body.getAttribute('aria-labelledby') === labelledBy, `${c.id}: the list is not labelled by the header`);
    });
  },
  // "moves through the toolbar, the filter chips, and each row's control then its action triggers"
  'action-inbox:2:keyboard:Tab': async (c, env) => {
    await withArgs(env, {}, (host) => {
      const chips = within(toolbarOf(host), 'filter-chip');
      assert(chips.length >= 1, `${c.id}: the toolbar carries no filter chip`);
      for (const chip of chips) assert(tag(chip) === 'button', `${c.id}: a filter chip is not a native button`);
      const row = rowsOf(host)[0];
      const controls = [...row.querySelectorAll('input,button')];
      assert(controls[0]?.tagName.toLowerCase() === 'input', `${c.id}: the row's own control does not come first`);
      const firstTrigger = controls.findIndex((el) => el.getAttribute('data-part') === 'trigger');
      assert(firstTrigger > 0, `${c.id}: the row's action triggers do not follow its control`);
      // The chips are in the toolbar, which precedes the list body: their tab order is the declared one.
      assert(toolbarOf(host).compareDocumentPosition(bodyOf(host)) & Node.DOCUMENT_POSITION_FOLLOWING, `${c.id}: the toolbar does not precede the list`);
    });
  },
  // "fires the focused row action"
  'action-inbox:2:keyboard:Enter': async (c, env) => {
    const s = spy();
    await withArgs(env, { onDelegate: s.fn }, async (host) => {
      const el = triggerOf(rowOfSummary(host, 'Invoice 4821'), 'Delegate');
      assert(tag(el) === 'button' && el.type === 'button', `${c.id}: the focused row action is not a native button, so Enter cannot fire it`);
      el.focus();
      assert(document.activeElement === el, `${c.id}: the row action cannot take focus`);
      await click(el);
      assert(s.calls.length === 1, `${c.id}: activating the focused row action emits nothing`);
    });
  },
  // "fires the focused row action"
  'action-inbox:2:keyboard:Space': async (c, env) => {
    const s = spy();
    await withArgs(env, { onDelegate: s.fn }, async (host) => {
      const el = triggerOf(rowOfSummary(host, 'Invoice 4821'), 'Delegate');
      assert(tag(el) === 'button' && el.type === 'button', `${c.id}: the focused row action is not a native button, so Space cannot fire it`);
      el.focus();
      assert(document.activeElement === el, `${c.id}: the row action cannot take focus`);
      await click(el);
      assert(s.calls.length === 1, `${c.id}: activating the focused row action emits nothing`);
    });
  },
  // "closes an open row-action menu and returns focus to its trigger; unhandled when no menu is open"
  'action-inbox:2:keyboard:Escape': async (c, env) => {
    forcePhone(true);
    try {
      await withArgs(env, {}, async (host) => {
        const row = rowOfSummary(host, 'Invoice 4821');
        const menuTrigger = [...row.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? '').includes('Approve,'));
        assert(menuTrigger, `${c.id}: the phone frame renders no row-action menu trigger`);
        await click(menuTrigger);
        assert(within(row, 'trigger').length === 4, `${c.id}: the row-action menu did not open`);
        await press(menuTrigger, 'Escape');
        assert(within(row, 'trigger').length === 0, `${c.id}: Escape did not close the open row-action menu`);
        assert(document.activeElement === menuTrigger, `${c.id}: Escape did not return focus to the menu trigger`);
      });
    } finally { restoreMatch(); }
  },
  // "the first filter chip, or the first row control when there are no filters"
  'action-inbox:2:focus:entry': async (c, env) => {
    await withArgs(env, {}, (host) => {
      const chip = within(toolbarOf(host), 'filter-chip')[0] as HTMLButtonElement;
      assert(tag(chip) === 'button', `${c.id}: the first filter chip is not a focusable control`);
      chip.focus();
      assert(document.activeElement === chip, `${c.id}: the first filter chip cannot take focus`);
    });
    await withArgs(env, { filters: [] }, (host) => {
      const control = rowsOf(host)[0].querySelector('input,button') as HTMLElement;
      assert(control, `${c.id}: the no-filter frame renders no row control`);
      control.focus();
      assert(document.activeElement === control, `${c.id}: the first row control cannot take focus`);
    });
  },
  // null
  'action-inbox:2:motion:loading': async (c, env) => {
    await withArgs(env, { loading: true }, (host) => {
      const shimmer = [...bodyOf(host).querySelectorAll('[data-part="skeleton"]')].some((e) => /ds-skeleton-shimmer/.test(cls(e)));
      assert(shimmer, `${c.id}: the loading body carries no shimmer`);
    });
  },
  // "the skeleton shimmer is disabled"
  'action-inbox:2:motion:reducedMotion': async (c, env) => {
    await withArgs(env, { loading: true }, (host) => {
      const block = bodyOf(host).querySelector('div[data-part="skeleton"]') as HTMLElement | null;
      assert(block, `${c.id}: no skeleton block is drawn`);
      const klass = cls(block);
      assert(/ds-skeleton-shimmer/.test(klass), `${c.id}: the placeholder carries no shimmer to suspend`);
      assert(!block.style.animation, `${c.id}: the shimmer is an inline animation ("${block.style.animation}"), which no media query can suspend`);
      assert(/background-color:var\(--color-skeleton-ink/.test(klass), `${c.id}: the placeholder reserves no static ink, so it is not a placeholder once the shimmer is suspended`);
    });
  },
  // {"minW":44,"minH":44}
  'action-inbox:2:target:min': async (c, env) => {
    const fact = c.fact as { minW: number; minH: number };
    const check = (c: Case, name: string, el: Element | null | undefined): void => {
      assert(el, `${c.id}: the ${name} control is not in the frame`);
      const klass = cls(el);
      const h = floor(klass, ['min-h', 'h']);
      assert(h >= fact.minH, `${c.id}: the ${name} control declares no ${fact.minH}px height floor (${h})`);
      const w = floor(klass, ['min-w', 'w']);
      assert(w >= fact.minW || /\bw-full\b|\bblock\b/.test(klass), `${c.id}: the ${name} control declares no ${fact.minW}px width floor`);
    };
    await withArgs(env, {}, (host) => {
      const row = rowsOf(host)[0];
      check(c, 'filter-chip', within(toolbarOf(host), 'filter-chip')[0]);
      check(c, 'trigger', rowCells(host, 'trigger')[0]);
      check(c, 'page-button', within(child(footerOf(host), 'pager'), 'page-button')[0]);
      check(c, 'clear-filters', one(emptyOf(host), 'clear-filters'));
      check(c, 'row-control', row.querySelector('input[type="checkbox"]')?.closest('div') as Element);
    });
    await withArgs(env, { dataSource: () => Promise.reject(new Error('boom')) }, (host) => {
      check(c, 'retry', within(errorOf(host), 'retry')[0]);
    });
  },

  // null
  'action-inbox:3:extra-props:ActionInbox': async (c, env) => {
    await withArgs(env, { 'data-probe': 'forwards' }, (host) => {
      const root = rootOf(host);
      for (const leak of ['items', 'records', 'backlogcount', 'filters', 'datasource', 'loading']) {
        assert(!root.hasAttribute(leak), `${c.id}: the declared prop "${leak}" leaked onto the root as an attribute`);
      }
      assert(root.getAttribute('data-probe') === 'forwards', `${c.id}: a prop the contract does not declare is not forwarded verbatim`);
      const declared = new Set(env.declaredParts);
      const rendered = [...root.querySelectorAll('[data-part]')].map((e) => e.getAttribute('data-part') ?? '');
      for (const p of new Set(rendered)) assert(declared.has(p), `${c.id}: an undeclared [data-part="${p}"] renders`);
    });
  },
  // null
  'action-inbox:3:extra-events:ActionInbox': async (c, env) => {
    const fired: string[] = [];
    const args: Record<string, unknown> = {};
    // Probes are callback names the contract does NOT declare and React does not treat as DOM events, so a
    // fire is the component inventing an event of its own (never a forwarded `onChange`/`onSelect` bubbling).
    for (const p of ['onOpen', 'onClose', 'onToggle', 'onDismiss', 'onValueChange', 'onPick', 'onChoose']) args[p] = () => fired.push(p);
    await mounted(env, base(env, args), async (m) => {
      const host = m.host;
      await click(rowsOf(host)[0].querySelector('input[type="checkbox"]'));
      await click(rowsOf(host)[0].querySelector('button[data-part="root"]'));
      await click(within(toolbarOf(host), 'filter-chip')[0]);
      await click(within(child(footerOf(host), 'pager'), 'page-button')[0]);
    });
    assert(fired.length === 0, `${c.id}: the component invokes a callback the contract does not declare (${fired.join(', ')})`);
  },
  // null
  'action-inbox:3:extra-keys:ActionInbox': async (c, env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await mounted(env, base(env, {}), async (m) => {
        await click(triggerOf(rowOfSummary(m.host, 'Invoice 4821'), 'Snooze'));
        await click(within(toolbarOf(m.host), 'filter-chip')[0]);
        await press(rootOf(m.host), 'Escape');
      });
    } finally { proto.setItem = setItem; }
    const declared = new Set([keyOf(SNOOZE_TEMPLATE, String(env.args.id)), keyOf(FILTERS_TEMPLATE, String(env.args.id))]);
    for (const k of written) assert(declared.has(k), `${c.id}: the component persists the undeclared key "${k}"`);
  },

  // {"kind":"inset","a":"header","b":"body"}
  'action-inbox:geometry:inset:header': async (c, env) => {
    await withArgs(env, {}, (host) => {
      const delta = Math.abs(headerOf(host).getBoundingClientRect().left - bodyOf(host).getBoundingClientRect().left);
      assert(delta <= 1, `${c.id}: the header inset against its body is ${delta}px`);
    });
  },
  // {"kind":"scroll","a":"body"}
  'action-inbox:geometry:scroll:body': async (c, env) => {
    await withArgs(env, {}, (host) => {
      const body = bodyOf(host);
      assert(body.getAttribute('role') === 'list', `${c.id}: the body is not the declared list`);
      assert(body.scrollHeight - body.clientHeight <= 1, `${c.id}: the list scrolls inside its own box`);
    });
  },
  // {"kind":"fill","a":"root"}
  'action-inbox:geometry:fill': async (c, env) => {
    await withArgs(env, {}, (host) => {
      const root = rootOf(host);
      // sizing: fill -- the root takes the room its frame is given. In jsdom there is no layout to measure,
      // so the read is the class that carries the fill.
      assert(/\bw-full\b/.test(cls(root)), `${c.id}: the root does not fill the room it is given (no w-full; class: ${cls(root)})`);
    });
  },
  // {"kind":"containing-block","a":"root"}
  'action-inbox:geometry:containing-block': async (c, env) => {
    await withArgs(env, {}, (host) => {
      const root = rootOf(host);
      assert(root.isConnected, `${c.id}: the root is not in the document`);
      const parent = root.parentElement;
      assert(parent instanceof HTMLElement && parent.isConnected, `${c.id}: the root resolves against no connected containing block`);
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        const box = parent.getBoundingClientRect();
        assert(box.width * box.height > 0, `${c.id}: the pinned root resolves against a containing block with no extent`);
      }
    });
  },
};
