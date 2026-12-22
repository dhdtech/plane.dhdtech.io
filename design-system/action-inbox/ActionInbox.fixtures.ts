/** Story data for ActionInbox; the generated stories read these exports. */
import { http, HttpResponse } from 'msw';
import type { FilterSpec, Notification, PageResult, Query, RecordRef } from '../core/action-inbox/core';

const NOW = Date.now();
/**
 * Format a millisecond timestamp as ISO-8601.
 *
 * @param ms - The timestamp in milliseconds.
 * @returns The ISO-8601 timestamp string.
 */
const iso = (ms: number): string => new Date(ms).toISOString();
const dayStart = new Date(new Date(NOW).setHours(9, 0, 0, 0)).getTime();

export const apiBase = '/api/inbox';

/**
 * Every list is a query, not a view: the component never filters in memory, the source does.
 *
 * @param query - The requested page and page size.
 * @returns The page result for the query.
 */
export async function dataSource(query: Query): Promise<PageResult> {
  const url = `${apiBase}/${query.page}?pageSize=${query.pageSize}`;
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`the inbox request failed with ${res.status}`);
  return await res.json() as PageResult;
}

/**
 * Build an actor reference.
 *
 * @param id - The actor identifier.
 * @param name - The actor display name.
 * @returns The actor reference.
 */
const actor = (id: string, name: string): RecordRef['actor'] => ({ id, name, avatar: null });

/** Four records: one waiting on this person, one past its commitment, one held, one already moved on. */
export const records: Record<string, RecordRef> = {
  n1: { id: 'n1', kind: 'record', label: 'Invoice 4821', href: '/records/4821', actor: actor('u1', 'Ada Lovelace'), deadline: { dueAt: iso(NOW + 4 * 3_600_000), atRiskAt: null, breachedAt: null, policy: 'standard', metAt: null, startedAt: iso(dayStart), held: false }, state: 'pending', stale: false },
  n2: { id: 'n2', kind: 'record', label: 'Invoice 4790', href: '/records/4790', actor: actor('u2', 'Grace Hopper'), deadline: { dueAt: iso(NOW - 3 * 3_600_000), atRiskAt: null, breachedAt: iso(NOW - 3 * 3_600_000), policy: 'standard', metAt: null, startedAt: iso(NOW - 30 * 3_600_000), held: false }, state: 'pending', stale: false },
  n3: { id: 'n3', kind: 'document', label: 'Contract 88', href: '/documents/88', actor: actor('u3', 'Alan Turing'), deadline: { dueAt: iso(NOW + 2 * 3_600_000), atRiskAt: null, breachedAt: null, policy: 'legal', metAt: null, startedAt: iso(dayStart - 86_400_000), held: true }, state: 'on-hold', stale: false },
  n4: { id: 'n4', kind: 'report', label: 'Quarterly filing', href: '/reports/q3', actor: actor('u1', 'Ada Lovelace'), deadline: { dueAt: iso(NOW + 6 * 3_600_000), atRiskAt: null, breachedAt: null, policy: 'standard', metAt: null, startedAt: iso(dayStart), held: false }, state: 'closed', stale: true },
};

export const items: Notification[] = [
  { id: 'n1', icon: null, category: 'info', title: 'Invoice 4821 needs your approval', description: null, timestamp: iso(dayStart + 3_600_000), read: false },
  { id: 'n2', icon: null, category: 'warning', title: 'Invoice 4790 is past its commitment', description: null, timestamp: iso(dayStart + 2 * 3_600_000), read: true },
  { id: 'n3', icon: null, category: 'info', title: 'Contract 88 is on hold', description: null, timestamp: iso(dayStart - 86_400_000), read: true },
  { id: 'n4', icon: null, category: 'success', title: 'Quarterly filing was moved on', description: null, timestamp: iso(dayStart - 86_400_000), read: true },
];

export const filters: FilterSpec[] = [
  { field: 'category', op: 'eq', value: 'warning' },
  { field: 'deadline', op: 'isNotNull', value: null },
];

/** Both events, recorded, so a play asserts what a row action actually emits. */
export const calls: { approve: number; done: number; snooze: number; delegate: number; open: string[] } =
  { approve: 0, done: 0, snooze: 0, delegate: 0, open: [] };
/** Reset the recorded action counters. */
export const resetCalls = (): void => { calls.approve = 0; calls.done = 0; calls.snooze = 0; calls.delegate = 0; calls.open = []; };
/** Record an approve action. */
export const onApprove = (): void => { calls.approve += 1; };
/** Record a done action. */
export const onDone = (): void => { calls.done += 1; };
/** Record a snooze action. */
export const onSnooze = (): void => { calls.snooze += 1; };
/** Record a delegate action. */
export const onDelegate = (): void => { calls.delegate += 1; };
/**
 * Record an opened record.
 *
 * @param r - The opened record reference.
 */
export const onOpenRecord = (r: RecordRef): void => { calls.open.push(r.id); };

/**
 * Wrap rows in a page result.
 *
 * @param rows - The rows on the page.
 * @returns The page result.
 */
const page = (rows: Notification[]): PageResult =>
  ({ rows, total: rows.length, page: 1, pageSize: 25, aggregations: {} });

/** The source's own answers, one per frame the generated stories ask for. */
export const handlers: Record<string, Array<ReturnType<typeof http.get>>> = {
  data: [http.get(`${apiBase}/:page`, () => HttpResponse.json(page(items)))],
  empty: [http.get(`${apiBase}/:page`, () => HttpResponse.json(page([])))],
  // A request still in flight: the skeleton stands in until it lands.
  loading: [http.get(`${apiBase}/:page`, async () => { await new Promise((r) => setTimeout(r, 30_000)); return HttpResponse.json(page(items)); })],
};

const base = { items, records, backlogCount: 3, filters, dataSource, onApprove, onDone, onSnooze, onDelegate, onOpenRecord };

/**
 * A single-state source that answers with exactly the rows that state renders: the sweep's one shape
 * of a frame is the source's answer, and a state that narrows the rows must narrow its source too.
 *
 * @param rows - The rows the source answers with.
 * @returns A single-state source that answers with exactly the rows that state renders: the sweep's one shape.
 */
const ownSource = (rows: Notification[]) => async (): Promise<PageResult> => page(rows);
const unreadRows = items.filter((i) => i.read !== true);
const pendingRows = items.filter((i) => i.id === 'n1');
const heldRows = items.filter((i) => i.id === 'n3');
const overdueRows = items.filter((i) => i.id === 'n2');

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { id: 'inbox-default', ...base },

  'unread': { id: 'inbox-unread', ...base, items: unreadRows, dataSource: ownSource(unreadRows) },
  'pending': { id: 'inbox-pending', ...base, items: pendingRows, dataSource: ownSource(pendingRows) },
  'on-hold': { id: 'inbox-onhold', ...base, items: heldRows, dataSource: ownSource(heldRows) },
  'overdue': { id: 'inbox-overdue', ...base, items: overdueRows, dataSource: ownSource(overdueRows) },
  // `selected` is a gesture: the play presses a row's leading control.
  'selected': { id: 'inbox-selected', ...base },
  'loading': { id: 'inbox-loading', ...base, loading: true },
  'empty': { id: 'inbox-empty', ...base, items: [], backlogCount: 0 },
  'error': { id: 'inbox-error', ...base, items: [] },
};

/** No part of this component is `optional`, so no `With…`/`Without…` story is emitted and this stays empty. */
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

/** The words the contract's stress kinds name, one set per kind. */
const LONG_TEXT = 'Supercalifragilisticexpialidocious '.repeat(8).trim();
const EMOJI = 'Launch 🚀 Team 👩🏽‍💻 Done ✅';
const DIACRITICS = 'Ação Çedilha Ñandú Übermäßig Ærø';
const RTL = 'مرحبا بالعالم — שלום עולם';
const HUGE = 9007199254740991;

/**
 * Thirty rows, so the frame is asked to hold more than one page's worth of them.
 *
 * @returns Thirty notification rows.
 */
const manyItems = (): Notification[] =>
  Array.from({ length: 30 }, (_, i) => ({ ...items[i % items.length], id: `many-${i}`, timestamp: iso(dayStart - i * 3_600_000) }));
/**
 * Thirty records keyed by id.
 *
 * @returns Thirty record references keyed by id.
 */
const manyRecords = (): Record<string, RecordRef> =>
  Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`many-${i}`, { ...records.n1, id: `many-${i}` }]));

/** The contract's stress cases, keyed by PROP: the sweep sets one prop at a time over the default frame. */
export const stressArgs: Record<string, Record<string, unknown>> = {
  items: {
    empty: [],
    one: [items[0]],
    many: manyItems(),
    'long-text': [{ ...items[0], title: LONG_TEXT }],
    emoji: [{ ...items[0], title: EMOJI }],
    diacritics: [{ ...items[0], title: DIACRITICS }],
    rtl: [{ ...items[0], title: RTL }],
  },
  records: {
    empty: {},
    one: { n1: records.n1 },
    many: manyRecords(),
    'long-text': { n1: { ...records.n1, label: LONG_TEXT, actor: actor('u1', LONG_TEXT) } },
    emoji: { n1: { ...records.n1, actor: actor('u1', EMOJI) } },
    diacritics: { n1: { ...records.n1, actor: actor('u1', DIACRITICS) } },
    rtl: { n1: { ...records.n1, actor: actor('u1', RTL) } },
  },
  backlogCount: { 'huge-number': HUGE },
  filters: {
    empty: [],
    one: [filters[0]],
    many: Array.from({ length: 12 }, (_, i) => ({ field: `field-${i}`, op: 'eq', value: `value-${i}` })),
    'long-text': [{ field: 'category', op: 'eq', value: LONG_TEXT }],
    emoji: [{ field: 'category', op: 'eq', value: EMOJI }],
    diacritics: [{ field: 'category', op: 'eq', value: DIACRITICS }],
    rtl: [{ field: 'category', op: 'eq', value: RTL }],
  },
  dataSource: {
    empty: async (): Promise<PageResult> => page([]),
    one: async (): Promise<PageResult> => page([items[0]]),
    many: async (): Promise<PageResult> => page(manyItems()),
    'long-text': async (): Promise<PageResult> => page([{ ...items[0], title: LONG_TEXT }]),
    'huge-number': async (): Promise<PageResult> => ({ rows: items, total: HUGE, page: 1, pageSize: 25, aggregations: {} }),
  },
};
