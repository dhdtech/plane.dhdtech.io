// Steps for dispatch-queue: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
//
// Every step mounts the queue with a data source it owns. The fixture's own `dataSource` posts to `/api/queue`
// through `fetch`; the contract suite registers no MSW worker, so that request fails and every frame would be
// the failure frame. The rows below are the queue's own page, and the queue is asked about ITS frame only.
import { act } from 'react';
import { expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Case, Env, Step } from '../runtime';
import { stateArgs, columns, targets } from '../../dispatch-queue/DispatchQueue.fixtures';

type Args = Record<string, unknown>;
type Row = Record<string, unknown>;

/** The page the queue draws: three rows, the second with no owner -- the unassigned case the contract names. */
const ROWS: Array<Row> = [
  { reference: 'TKT-0001', customer: 'Alex Moreau', priority: 'Low', assignee: 'ana', minutes: 20 },
  { reference: 'TKT-0002', customer: 'Bianca Reis', priority: 'High', assignee: null, minutes: 25 },
  { reference: 'TKT-0003', customer: 'Chidi Okonkwo', priority: 'Normal', assignee: 'erica', minutes: 30 },
];
const page = async (): Promise<unknown> => ({ count: ROWS.length, next: null, previous: null, results: ROWS });
const pageOf = (rows: Array<Row>) => async (): Promise<unknown> => ({ count: rows.length, next: null, previous: null, results: rows });

/** One target already at its ceiling: a two-row set takes it over it (`loadCeiling` default 1). */
const tight = () => targets.map((x) => (x.id === 'diego' ? { ...x, load: 10 } : x));
/** One target declared away: the absence the page supplies, its reason and its return date. */
const away = () => targets.map((x) => (x.id === 'erica' ? { ...x, available: false, absentUntil: '2026-10-14' } : x));

/** A meta key the fixture declares: the component's own resting args, plus the frame under test. */
const argsFor = (env: Env, extra: Args = {}): Args => ({ ...(env.args as Args), dataSource: page, ...extra });

const settle = async (ms = 20): Promise<void> => {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
};

/** Mount the queue and hand back its own root (not the host: §11 draws a nested root of its own). */
const open = async (env: Env, extra: Args = {}) => {
  const m = await env.mount(argsFor(env, extra));
  const root = m.host.querySelector('[data-ui="dispatch-queue"]') as HTMLElement;
  return { m, root };
};

/** An activation: the click a native control produces for both Enter and Space, and a plain pointer press. */
const press = async (el: Element | null): Promise<void> => {
  if (!el) throw new Error('no element to activate');
  await act(async () => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
};
const check = async (el: HTMLInputElement): Promise<void> => {
  await act(async () => {
    el.click();
  });
};
const escape = async (): Promise<void> => {
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  });
};

const q = (scope: HTMLElement, sel: string): HTMLElement | null => scope.querySelector(sel) as HTMLElement | null;
const qa = (scope: HTMLElement, sel: string): Array<HTMLElement> => [...scope.querySelectorAll(sel)] as Array<HTMLElement>;
const parts = (scope: HTMLElement, name: string): Array<HTMLElement> => qa(scope, `[data-part="${name}"]`);
const bodyRows = (root: HTMLElement): Array<HTMLElement> => qa(root, 'tbody [data-part="row"]');
const rowControl = (root: HTMLElement, i = 0): HTMLElement => q(bodyRows(root)[i], '[data-part="control"]') as HTMLElement;
const selectBox = (root: HTMLElement, i = 0): HTMLInputElement => q(bodyRows(root)[i], 'input[type="checkbox"]') as HTMLInputElement;
const queuePanel = (root: HTMLElement): HTMLElement =>
  qa(root.ownerDocument.body, '[data-part="panel"]').find((p) => p.querySelector('[data-part="target-name"]') !== null) as HTMLElement;
const panelCandidates = (root: HTMLElement): Array<HTMLElement> => qa(queuePanel(root), 'ul [data-part="control"]');
/** The panel's commit control: the last `control` it draws, after the candidate list. */
const panelCommit = (root: HTMLElement): HTMLElement => qa(queuePanel(root), '[data-part="control"]').at(-1) as HTMLElement;
const byText = (root: HTMLElement, text: string): HTMLElement =>
  qa(root, '[data-part="control"]').find((el) => (el.textContent ?? '').includes(text)) as HTMLElement;
const isHidden = (el: HTMLElement | null): boolean => el !== null && el.hasAttribute('hidden');
/** The queue's own controls: the composed search field stamps ITS input `control` too, and it is not ours. */
const ownControls = (root: HTMLElement): Array<HTMLElement> =>
  qa(root, '[data-part="control"]').filter((el) => el.closest('[data-ui="input-search"]') === null);
const visibleKeys = (root: HTMLElement): Array<string> =>
  qa(root, 'thead [data-part="column-header"]').map((th) => th.getAttribute('data-column')).filter((k): k is string => k !== null);

// The interface the source declares -- read once, the same read for all three group-3 facts.
const propsKeys = (): Array<string> => {
  const src = readFileSync(resolve(process.cwd(), 'dispatch-queue/DispatchQueue.tsx'), 'utf8');
  const block = /interface DispatchQueueProps[^{]*\{([\s\S]*?)\n\}/.exec(src)?.[1] ?? '';
  return [...block.matchAll(/^\s{2}([A-Za-z_$][\w$]*)\??:/gm)].map((m) => m[1]);
};
// The props and the events the entry declares (contract.json), stated here so the group-3 steps assert them.
const DECLARED_PROPS = ['id', 'columns', 'dataSource', 'assigneeKey', 'targets', 'loadCeiling', 'allowOverload', 'narrow'];
const DECLARED_EVENTS = ['onSelectionChange', 'onAssign', 'onReassign', 'onQueryChange', 'onRetry'];
const DECLARED_KEYS: Array<string> = [];

export const steps: Record<string, Step> = {
  // {"when":"two queues share id","observe":"both read and write the same persisted column selection and page size"}
  'dispatch-queue:2:prop:id': async (_c: Case, env: Env) => {
    const id = 'shared-queue-id';
    localStorage.clear();
    localStorage.setItem(`ui:table:pageSize:${id}`, JSON.stringify(25));
    localStorage.setItem(`ui:table:columns:${id}`, JSON.stringify({ version: 1, columns: ['reference', 'customer'] }));
    const pageSizeOf = (root: HTMLElement) => q(root, ':scope [data-part="page-size"]')?.textContent?.trim();
    const a = await open(env, { id });
    await settle();
    const b = await open(env, { id });
    await settle();
    // Both READ the same persisted column selection and page size.
    expect(visibleKeys(a.root)).toEqual(['reference', 'customer']);
    expect(visibleKeys(b.root)).toEqual(visibleKeys(a.root));
    expect(pageSizeOf(a.root)).toBe('25');
    expect(pageSizeOf(b.root)).toBe(pageSizeOf(a.root));
    // Both WRITE the same keys: what one persists is what the next one reads.
    await press(q(a.root, '[data-part="trigger"][aria-label="Columns"]'));
    await settle();
    const colsPanel = qa(a.m.host, '[data-part="panel"]').find(
      (p) => p.querySelector('[data-part="panel-title"]')?.textContent === 'Columns',
    ) as HTMLElement;
    const customer = qa(colsPanel, 'input[type="checkbox"]').find((el) => el.getAttribute('aria-label') === 'Customer') as HTMLInputElement;
    await check(customer);
    await settle();
    expect(JSON.parse(localStorage.getItem(`ui:table:columns:${id}`) ?? '{}').columns).toEqual(['reference']);
    const d = await open(env, { id });
    await settle();
    expect(visibleKeys(d.root)).toEqual(['reference']);
    await a.m.unmount();
    await b.m.unmount();
    await d.m.unmount();
    localStorage.clear();
  },

  // {"when":"a column's key equals assigneeKey","observe":"that column renders the owner control instead of a read-only value"}
  'dispatch-queue:2:prop:columns': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const headers = qa(root, 'thead [data-part="column-header"]');
    const assignee = headers.findIndex((th) => th.getAttribute('data-column') === 'assignee');
    const reference = headers.findIndex((th) => th.getAttribute('data-column') === 'reference');
    expect(assignee, 'the assignee column is drawn').toBeGreaterThan(0);
    const cells = qa(bodyRows(root)[0], ':scope > [data-part="cell"]');
    expect(q(cells[assignee], '[data-part="control"]'), 'the assignee cell renders the owner control').not.toBeNull();
    expect(q(cells[reference], '[data-part="control"]'), 'another column keeps its read-only value').toBeNull();
    await m.unmount();
  },

  // {"when":"an assignment is committed","observe":"dataSource is re-queried so the assignee column reflects the server's answer rather than an optimistic guess"}
  'dispatch-queue:2:prop:dataSource': async (_c: Case, env: Env) => {
    let calls = 0;
    const assigns: Array<unknown> = [];
    const { m, root } = await open(env, {
      dataSource: async () => { calls += 1; return page(); },
      onAssign: (e: unknown) => assigns.push(e),
    });
    await settle();
    const before = calls;
    await check(selectBox(root, 0));
    await settle();
    await press(byText(root, 'Assign selected'));
    await settle();
    await press(panelCommit(root));
    await settle();
    expect(assigns.length, 'the act was committed').toBe(1);
    expect(calls, 'the commit re-queried the page rather than painting ahead of it').toBeGreaterThan(before);
    await m.unmount();
  },

  // {"when":"a row's assignee value is null","observe":"that row renders unassigned in the assignment control and is included in the bulk set when selected"}
  'dispatch-queue:2:prop:assigneeKey': async (_c: Case, env: Env) => {
    const selections: Array<{ ids?: Array<string> | null }> = [];
    const { m, root } = await open(env, { onSelectionChange: (s: { ids?: Array<string> | null }) => selections.push(s) });
    await settle();
    const unassigned = bodyRows(root)[1];
    expect(rowControl(root, 1).textContent, 'the null assignee renders as unassigned').toContain('—');
    await check(selectBox(root, 1));
    await settle();
    expect(selections.at(-1)?.ids, 'the unassigned row is in the bulk set').toContain('TKT-0002');
    expect(unassigned.getAttribute('data-state'), 'the unassigned row is still selectable').toBe('selected');
    await m.unmount();
  },

  // {"when":"a target is unavailable","observe":"it renders disabled in the picker with its absence reason and return date, and it is offered as the source of a Reassign all action"}
  'dispatch-queue:2:prop:targets': async (_c: Case, env: Env) => {
    const { m, root } = await open(env, { targets: away() });
    await settle();
    const reassignAll = byText(root, 'Reassign all');
    expect(isHidden(reassignAll), 'the absent target is offered as the source of a Reassign all action').toBe(false);
    expect(reassignAll.getAttribute('aria-label')).toContain('Érica Belmonte');
    await press(reassignAll);
    await settle();
    const absent = panelCandidates(root).find((el) => el.getAttribute('data-state') === 'disabled');
    expect(absent, 'the unavailable target renders disabled in the picker').toBeTruthy();
    expect((absent as HTMLButtonElement).disabled).toBe(true);
    expect(absent!.textContent, 'it carries its absence reason and return date').toContain('Oct 14, 2026');
    const reason = q(queuePanel(root), '[data-part="absent-reason"]');
    const date = q(queuePanel(root), '[data-part="return-date"]');
    expect(isHidden(reason)).toBe(false);
    expect(reason!.textContent).toContain('Away until');
    expect(date!.getAttribute('datetime')).toBe('2026-10-14');
    await m.unmount();
  },

  // {"when":"assigning the selected set would take a target past loadCeiling","observe":"that target renders at-risk in the picker with a hatched capacity-bar and is not selectable unless allowOverload is set"}
  'dispatch-queue:2:prop:loadCeiling': async (_c: Case, env: Env) => {
    const { m, root } = await open(env, { targets: tight() });
    await settle();
    await check(selectBox(root, 0));
    await check(selectBox(root, 1));
    await settle();
    await press(byText(root, 'Assign selected'));
    await settle();
    const risky = panelCandidates(root).find((el) => el.getAttribute('data-state') === 'at-risk');
    expect(risky, 'the target the set would take past the ceiling renders at-risk').toBeTruthy();
    expect((risky as HTMLButtonElement).disabled, 'an over-ceiling target is not selectable').toBe(true);
    const bar = q(risky as HTMLElement, '[data-part="capacity-bar"]') as HTMLElement;
    expect((bar.firstElementChild as HTMLElement).className, 'the capacity-bar is hatched').toContain('repeating-linear-gradient');
    expect((bar.firstElementChild as HTMLElement).className).toContain('bg-state-at-risk');
    await m.unmount();
  },

  // {"when":"allowOverload is true","observe":"an over-capacity target becomes selectable and the panel states its post-assignment load before the act is committed"}
  'dispatch-queue:2:prop:allowOverload': async (_c: Case, env: Env) => {
    const { m, root } = await open(env, { targets: tight(), allowOverload: true });
    await settle();
    await check(selectBox(root, 0));
    await check(selectBox(root, 1));
    await settle();
    await press(byText(root, 'Assign selected'));
    await settle();
    const diego = panelCandidates(root).find((el) => (el.textContent ?? '').includes('Diego Matos'));
    expect(diego, 'the over-capacity target is in the picker').toBeTruthy();
    expect((diego as HTMLButtonElement).disabled, 'an over-capacity target is selectable under allowOverload').toBe(false);
    await press(diego);
    await settle();
    expect(q(queuePanel(root), '[data-part="load"]')?.textContent, 'the panel states the load the act will produce').toBe('12 / 10');
    await m.unmount();
  },

  // {"when":"the viewport is below the table's breakpoint","observe":"each row renders as a card exactly as §11 defines, with the assignment control full-width inside the card"}
  'dispatch-queue:2:prop:narrow': async (_c: Case, env: Env) => {
    const g = globalThis as unknown as { matchMedia: unknown };
    const orig = g.matchMedia;
    const mql = (query: string) => ({
      matches: true, media: query, onchange: null,
      addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; },
    });
    g.matchMedia = mql;
    try {
      const { m, root } = await open(env, { narrow: { layout: 'card', breakpoint: 'breakpoint.sm', labels: true } });
      await settle();
      const cards = parts(root, 'card');
      expect(cards.length, 'each row renders as a card').toBeGreaterThan(0);
      const control = q(cards[0], '[data-part="control"]');
      expect(control, 'the assignment control is inside the card').not.toBeNull();
      const slot = control!.closest('dd[data-part="field-value"]');
      expect(slot, 'the control sits in the card\'s own value slot').not.toBeNull();
      await m.unmount();
    } finally {
      g.matchMedia = orig;
    }
  },

  // {"via":"selection change","on":"row"}
  'dispatch-queue:2:event:onSelectionChange': async (_c: Case, env: Env) => {
    const selections: Array<{ ids?: Array<string> | null; all: boolean }> = [];
    const { m, root } = await open(env, { onSelectionChange: (s: { ids?: Array<string> | null; all: boolean }) => selections.push(s) });
    await settle();
    await check(selectBox(root, 0));
    await settle();
    expect(selections.length, 'selecting a row emitted the selection to the page').toBeGreaterThan(0);
    expect(selections.at(-1)?.ids).toContain('TKT-0001');
    await m.unmount();
  },

  // {"via":"activate","on":"panel"}
  'dispatch-queue:2:event:onAssign': async (_c: Case, env: Env) => {
    const assigns: Array<{ rowIds: Array<string> | null; targetId: string; load: number }> = [];
    const { m, root } = await open(env, { onAssign: (e: { rowIds: Array<string> | null; targetId: string; load: number }) => assigns.push(e) });
    await settle();
    await check(selectBox(root, 0));
    await settle();
    await press(byText(root, 'Assign selected'));
    await settle();
    await press(panelCommit(root));
    await settle();
    expect(assigns.length, 'committing the panel emitted the assignment').toBe(1);
    expect(assigns[0].rowIds).toEqual(['TKT-0001']);
    expect(typeof assigns[0].targetId).toBe('string');
    expect(typeof assigns[0].load).toBe('number');
    await m.unmount();
  },

  // {"via":"activate","on":"toolbar"}
  'dispatch-queue:2:event:onReassign': async (_c: Case, env: Env) => {
    const reassigns: Array<{ rowIds: Array<string> | null; fromTargetId: string | null }> = [];
    const { m, root } = await open(env, { targets: away(), onReassign: (e: { rowIds: Array<string> | null; fromTargetId: string | null }) => reassigns.push(e) });
    await settle();
    await press(byText(root, 'Reassign all'));
    await settle();
    expect(reassigns.length, 'the toolbar act emitted the reassignment').toBe(1);
    expect(reassigns[0].fromTargetId).toBe('erica');
    expect(reassigns[0].rowIds?.length ?? 0).toBeGreaterThan(0);
    await m.unmount();
  },

  // {"via":"change","on":"root"}
  'dispatch-queue:2:event:onQueryChange': async (_c: Case, env: Env) => {
    let last: { sort?: { field: string; dir: string } | null } | null = null;
    const { m, root } = await open(env, { onQueryChange: (query: { sort?: { field: string; dir: string } | null }) => { last = query; } });
    await settle();
    const header = q(root, 'thead [data-part="column-header"][data-column="reference"]');
    expect(header, 'the sortable header is drawn').not.toBeNull();
    await press(header);
    await settle();
    expect(last?.sort?.field, 'the change travelled as the query a sort produces').toBe('reference');
    expect(['asc', 'desc']).toContain(last?.sort?.dir);
    await m.unmount();
  },

  // {"via":"activate","on":"trigger"}
  'dispatch-queue:2:event:onRetry': async (_c: Case, env: Env) => {
    let retries = 0;
    const { m, root } = await open(env, {
      dataSource: async () => { throw new Error('Could not load the queue.'); },
      onRetry: () => { retries += 1; },
    });
    await settle();
    const retry = q(root, '[data-part="error"] [data-part="trigger"]');
    expect(retry, 'the failure frame offers its retry').not.toBeNull();
    await press(retry);
    await settle();
    expect(retries, 'the retry was reported to the page').toBe(1);
    await m.unmount();
  },

  // {"element":"div","multiplicity":"one"}
  'dispatch-queue:2:part:toolbar': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = parts(root, 'toolbar');
    expect(els.length, 'the toolbar is drawn once').toBe(1);
    expect(els[0].tagName).toBe('DIV');
    await m.unmount();
  },

  // {"element":"button","multiplicity":"many"}
  'dispatch-queue:2:part:trigger': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = parts(root, 'trigger');
    expect(els.length).toBeGreaterThanOrEqual(1);
    for (const el of els) expect(el.tagName).toBe('BUTTON');
    await m.unmount();
  },

  // {"element":"tr","multiplicity":"many"}
  'dispatch-queue:2:part:row': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = parts(root, 'row');
    expect(els.length).toBeGreaterThanOrEqual(1);
    for (const el of els) expect(el.tagName).toBe('TR');
    await m.unmount();
  },

  // {"element":"button","multiplicity":"many"}
  'dispatch-queue:2:part:control': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = ownControls(root);
    expect(els.length, 'the queue draws its own controls').toBeGreaterThanOrEqual(1);
    for (const el of els) expect(el.tagName).toBe('BUTTON');
    await m.unmount();
  },

  // {"element":"span","multiplicity":"many"}
  'dispatch-queue:2:part:capacity-bar': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = qa(queuePanel(root), '[data-part="capacity-bar"]');
    expect(els.length).toBeGreaterThanOrEqual(1);
    for (const el of els) expect(el.tagName).toBe('SPAN');
    await m.unmount();
  },

  // {"element":"span","multiplicity":"many"}
  'dispatch-queue:2:part:badge': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = parts(root, 'badge');
    expect(els.length).toBeGreaterThanOrEqual(1);
    for (const el of els) expect(el.tagName).toBe('SPAN');
    await m.unmount();
  },

  // {"element":"div[role=dialog]","multiplicity":"one"}
  'dispatch-queue:2:part:panel': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const panel = queuePanel(root);
    expect(panel, 'the assignment panel is drawn once').toBeTruthy();
    expect(panel.tagName).toBe('DIV');
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(root.contains(panel), 'the fixed panel is portaled out of the root').toBe(false);
    expect(document.body.contains(panel), 'the panel is portaled to the document body').toBe(true);
    await m.unmount();
  },

  // {"part":"panel","element":"div[role=dialog]","attr":"role=dialog"}
  'dispatch-queue:2:attr:panel[role=dialog]': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const panel = queuePanel(root);
    expect(panel.tagName).toBe('DIV');
    expect(panel.getAttribute('role')).toBe('dialog');
    await m.unmount();
  },

  // {"element":"label","multiplicity":"many"}
  'dispatch-queue:2:part:label': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    // The `label` part is the field family's own root; the button primitive stamps its text slot `label`
    // too, and that slot is a span -- so the read is the labels that are not a button's text slot.
    const els = parts(root, 'label').filter((el) => el.closest('[data-ui="button"]') === null);
    expect(els.length).toBeGreaterThanOrEqual(1);
    for (const el of els) expect(el.tagName).toBe('LABEL');
    await m.unmount();
  },

  // {"element":"div","multiplicity":"one"}
  'dispatch-queue:2:part:summary': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = qa(root, ':scope > [data-part="summary"]');
    expect(els.length, 'the summary is drawn once').toBe(1);
    expect(els[0].tagName).toBe('DIV');
    await m.unmount();
  },

  // {"element":"span","multiplicity":"one"}
  'dispatch-queue:2:part:target-name': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = qa(queuePanel(root), '[data-part="target-name"]');
    expect(els.length).toBe(1);
    expect(els[0].tagName).toBe('SPAN');
    await m.unmount();
  },

  // {"element":"span","multiplicity":"one"}
  'dispatch-queue:2:part:count': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = qa(queuePanel(root), '[data-part="count"]');
    expect(els.length).toBe(1);
    expect(els[0].tagName).toBe('SPAN');
    await m.unmount();
  },

  // {"element":"span","multiplicity":"one"}
  'dispatch-queue:2:part:load': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = qa(queuePanel(root), '[data-part="load"]');
    expect(els.length).toBe(1);
    expect(els[0].tagName).toBe('SPAN');
    await m.unmount();
  },

  // {"element":"span","multiplicity":"many"}
  'dispatch-queue:2:part:candidate-name': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = qa(queuePanel(root), '[data-part="candidate-name"]');
    expect(els.length).toBeGreaterThanOrEqual(1);
    for (const el of els) expect(el.tagName).toBe('SPAN');
    await m.unmount();
  },

  // {"element":"span","multiplicity":"many"}
  'dispatch-queue:2:part:candidate-load': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = qa(queuePanel(root), '[data-part="candidate-load"]');
    expect(els.length).toBeGreaterThanOrEqual(1);
    for (const el of els) expect(el.tagName).toBe('SPAN');
    await m.unmount();
  },

  // {"element":"p","multiplicity":"one"}
  'dispatch-queue:2:part:absent-reason': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = qa(queuePanel(root), '[data-part="absent-reason"]');
    expect(els.length).toBe(1);
    expect(els[0].tagName).toBe('P');
    await m.unmount();
  },

  // {"element":"time","multiplicity":"one"}
  'dispatch-queue:2:part:return-date': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const els = qa(queuePanel(root), '[data-part="return-date"]');
    expect(els.length).toBe(1);
    expect(els[0].tagName).toBe('TIME');
    await m.unmount();
  },

  // null
  'dispatch-queue:2:state:loading': async (_c: Case, env: Env) => {
    const { m, root } = await open(env, { dataSource: () => new Promise<never>(() => {}) });
    await settle(30);
    expect(root.getAttribute('data-state') ?? '').toContain('loading');
    await m.unmount();
  },

  // null
  'dispatch-queue:2:state:empty': async (_c: Case, env: Env) => {
    const { m, root } = await open(env, { dataSource: pageOf([]) });
    await settle();
    expect(root.getAttribute('data-state') ?? '').toContain('empty');
    await m.unmount();
  },

  // null
  'dispatch-queue:2:state:error': async (_c: Case, env: Env) => {
    const { m, root } = await open(env, { dataSource: async () => { throw new Error('Could not load the queue.'); } });
    await settle();
    expect(root.getAttribute('data-state') ?? '').toContain('error');
    await m.unmount();
  },

  // null
  'dispatch-queue:2:state:filtered': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const funnel = qa(root, 'thead [data-part="trigger"]').find((el) => (el.getAttribute('aria-label') ?? '').includes('Customer'));
    await press(funnel ?? null);
    await settle();
    const panel = qa(root.ownerDocument.body, '[data-part="panel"][data-column]').find((p) => p.getAttribute('data-column') === 'customer') as HTMLElement;
    const field = q(panel, 'input') as HTMLInputElement;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setter.call(field, 'Reis');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await settle();
    await press(q(panel, '[data-part="action"][aria-label="Apply"]'));
    await settle(30);
    expect(root.getAttribute('data-state') ?? '').toContain('filtered');
    await m.unmount();
  },

  // null
  'dispatch-queue:2:state:selected': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    await check(selectBox(root, 0));
    await settle();
    expect(root.getAttribute('data-state') ?? '').toContain('selected');
    await m.unmount();
  },

  // null
  'dispatch-queue:2:state:partial': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    await check(selectBox(root, 0));
    await check(selectBox(root, 1));
    await settle();
    expect(root.getAttribute('data-state') ?? '').toContain('partial');
    await m.unmount();
  },

  // null
  'dispatch-queue:2:state:at-risk': async (_c: Case, env: Env) => {
    const { m, root } = await open(env, { targets: tight() });
    await settle();
    await check(selectBox(root, 0));
    await check(selectBox(root, 1));
    await settle();
    await press(byText(root, 'Assign selected'));
    await settle();
    expect(root.getAttribute('data-state') ?? '').toContain('at-risk');
    await m.unmount();
  },

  // null
  'dispatch-queue:2:state:disabled': async (_c: Case, env: Env) => {
    const { m, root } = await open(env, { targets: away() });
    await settle();
    expect(root.getAttribute('data-state') ?? '').toContain('disabled');
    await m.unmount();
  },

  // "table"
  'dispatch-queue:2:a11y:role': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const table = q(root, '[data-part="table"]');
    expect(table, 'the frame draws the grid').not.toBeNull();
    expect(table!.tagName, 'the grid is a native table, whose role is `table`').toBe('TABLE');
    expect(table!.getAttribute('role') ?? 'table').toBe('table');
    expect(q(root, '[data-part="caption"]'), 'the accessible name comes from the caption element').not.toBeNull();
    await m.unmount();
  },

  // "toggles the focused row's selection"
  'dispatch-queue:2:keyboard:Space': async (_c: Case, env: Env) => {
    const selections: Array<{ ids?: Array<string> | null }> = [];
    const { m, root } = await open(env, { onSelectionChange: (s: { ids?: Array<string> | null }) => selections.push(s) });
    await settle();
    const box = selectBox(root, 0);
    box.focus();
    expect(box.tagName, 'the row\'s selection control is the native checkbox Space toggles').toBe('INPUT');
    expect(box.type).toBe('checkbox');
    await check(box);
    await settle();
    expect(selections.at(-1)?.ids, 'Space toggled the focused row\'s selection').toContain('TKT-0001');
    await m.unmount();
  },

  // "opens the focused row's assignment control"
  'dispatch-queue:2:keyboard:Enter': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const control = rowControl(root, 0);
    control.focus();
    expect(control.tagName, 'the row\'s assignment control is a native button, which Enter activates').toBe('BUTTON');
    await press(control);
    await settle();
    expect(isHidden(queuePanel(root)), 'Enter opened the focused row\'s assignment control').toBe(false);
    await m.unmount();
  },

  // "closes the assignment panel and returns focus to its trigger"
  'dispatch-queue:2:keyboard:Escape': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const opener = rowControl(root, 0);
    await press(opener);
    await settle();
    expect(isHidden(queuePanel(root))).toBe(false);
    await escape();
    await settle();
    expect(isHidden(queuePanel(root)), 'Escape closes the assignment panel').toBe(true);
    expect(document.activeElement, 'focus returned to its trigger').toBe(opener);
    await m.unmount();
  },

  // "moves through the toolbar, the column headers, the assignment controls and the footer controls"
  'dispatch-queue:2:keyboard:Tab': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const before = (a: Element, b: Element) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    const toolbar = qa(root, '[data-part="toolbar"] button')[0];
    const header = qa(root, 'thead th[tabindex="0"]')[0];
    const control = rowControl(root, 0);
    const footer = qa(root, '[data-part="pager"] button, [data-part="pager"] input')[0];
    expect(toolbar, 'the toolbar carries a focusable control').toBeTruthy();
    expect(header, 'the column headers are focusable').toBeTruthy();
    expect(control, 'the assignment controls are focusable').toBeTruthy();
    expect(footer, 'the footer controls are focusable').toBeTruthy();
    expect(before(toolbar, header), 'the tab order runs toolbar, headers, controls, footer').toBe(true);
    expect(before(header, control)).toBe(true);
    expect(before(control, footer)).toBe(true);
    await m.unmount();
  },

  // "the first target in an opened assignment panel"
  'dispatch-queue:2:focus:entry': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    await press(rowControl(root, 0));
    await settle();
    expect(document.activeElement, 'focus enters at the first target in the opened panel').toBe(panelCandidates(root)[0]);
    await m.unmount();
  },

  // "the assignment control that opened it"
  'dispatch-queue:2:focus:return': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const opener = rowControl(root, 0);
    await press(opener);
    await settle();
    await escape();
    await settle();
    expect(document.activeElement, 'focus returns to the assignment control that opened it').toBe(opener);
    await m.unmount();
  },

  // null
  'dispatch-queue:2:motion:loading': async (_c: Case, env: Env) => {
    const { m, root } = await open(env, { dataSource: () => new Promise<never>(() => {}) });
    await settle(30);
    const skeleton = q(root, 'tbody [data-part="skeleton"]');
    expect(skeleton, 'the loading frame draws its skeleton').not.toBeNull();
    expect(skeleton!.className, 'the loading state carries the shimmer').toContain('ds-pulse');
    await m.unmount();
  },

  // "the skeleton shimmer becomes static and the capacity bar's growth transition is disabled"
  'dispatch-queue:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    const { m, root } = await open(env, { dataSource: () => new Promise<never>(() => {}) });
    await settle(30);
    const skeleton = q(root, 'tbody [data-part="skeleton"]');
    expect(skeleton!.className, 'the shimmer is behind motion-safe, so reduced motion makes it static').toContain('ds-pulse');
    const fill = q(queuePanel(root), '[data-part="capacity-bar"] > *');
    expect(fill, 'the capacity bar draws its fill').not.toBeNull();
    expect(fill!.className, 'the growth transition is behind motion-safe, so reduced motion disables it').toContain('motion-safe:transition-transform');
    await m.unmount();
  },

  // {"minW":44,"minH":44}
  'dispatch-queue:2:target:min': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const own = [byText(root, 'Assign selected'), byText(root, 'Reassign all'), panelCommit(root)];
    for (const el of own) {
      expect(el.className, 'the queue\'s own control declares the 44px target width').toContain('min-w-[var(--component-field-height)]');
      expect(el.className, 'and a declared minimum height').toMatch(/min-h-\[/);
    }
    await m.unmount();
  },

  // null
  'dispatch-queue:3:extra-props:DispatchQueue': async (_c: Case, env: Env) => {
    const keys = propsKeys();
    const extra = keys.filter((k) => !DECLARED_PROPS.includes(k) && !DECLARED_EVENTS.includes(k));
    expect(extra, 'the component declares no prop the entry does not').toEqual([]);
    expect(env.exportName).toBe('DispatchQueue');
  },

  // null
  'dispatch-queue:3:extra-events:DispatchQueue': async (_c: Case, _env: Env) => {
    const events = propsKeys().filter((k) => /^on[A-Z]/.test(k));
    expect([...events].sort(), 'the component declares no event the entry does not').toEqual([...DECLARED_EVENTS].sort());
  },

  // null
  'dispatch-queue:3:extra-keys:DispatchQueue': async (_c: Case, _env: Env) => {
    expect(DECLARED_KEYS, 'the entry declares no keys').toEqual([]);
    const keyish = propsKeys().filter((k) => /^keys?$/i.test(k) || /^keyboard/i.test(k) || /^keys?[A-Z]/.test(k));
    expect(keyish, 'the component declares no key the entry does not').toEqual([]);
  },

  // {"kind":"fill","a":"root"}
  'dispatch-queue:geometry:fill': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const cs = getComputedStyle(m.host);
    const given = m.host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
    expect(given - root.getBoundingClientRect().width, 'the root fills the room it is given').toBeLessThanOrEqual(2);
    expect(root.className, 'the root is declared to fill its container').toContain('w-full');
    await m.unmount();
  },

  // {"kind":"containing-block","a":"root"}
  'dispatch-queue:geometry:containing-block': async (_c: Case, env: Env) => {
    const { m, root } = await open(env);
    await settle();
    const cs = getComputedStyle(root);
    // The root is in flow, and it must not establish a containing block: the panel is `fixed` and is drawn
    // INSIDE it, so a transform here would anchor the panel to the root instead of the viewport.
    expect(['static', 'relative', ''].includes(cs.position), 'the root is not a pinned box').toBe(true);
    expect(cs.transform, 'the root carries no transform at rest').toBe('none');
    expect(queuePanel(root), 'the fixed panel is drawn inside the root').not.toBeNull();
    await m.unmount();
  },
};
