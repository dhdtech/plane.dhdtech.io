/**
 * setup-checklist: a variant of stepper. Stepper displays progress handed to it; this component
 * completes each item itself, deep-links into the configuration and persists completion.
 */
import { CONTRACT_VERSION, hostStates, step, storageKey, type Attrs, type Core, type Env, type Host, type PartAttrs } from '../_kit/core';
import type { ChecklistItem } from '../../types';

const MESSAGES = {
  progress: '{done} of {total} complete', checking: 'Checking', required: 'Required', optional: 'Optional',
  complete: 'Setup complete', reset: 'Reset', empty: 'No steps', error: 'Could not load the checklist.', retry: 'Retry',
  untitled: 'Setup checklist', open: 'Open',
} as const;

export interface SCProps extends Host {
  /** The instance key of the persisted completion set (`ui:setup-checklist:completed:<checklist id>`). */
  id: string;
  items: readonly ChecklistItem[];
  /** The stored payload's own version. A stored version that differs is discarded whole, never guessed. */
  storageVersion?: number;
  title?: string | null;
}
export interface SCState {
  /** The ids the reader checked that the page has not answered for yet: the row is `running` while in flight. */
  checking: string[];
  /** The persisted completion set, minus every id `items` no longer carries. */
  completed: string[];
  /** The control that started the last completion check: focus.return. */
  lastChecked: string | null;
}
export type SCAction =
  | { type: 'check'; id: string } | { type: 'uncheck'; id: string } | { type: 'reset' }
  | { type: 'answered'; ids: readonly string[] } | { type: 'retry' };

const DECLARED = ['pending', 'running', 'succeeded', 'failed', 'skipped', 'checked', 'disabled', 'loading', 'empty', 'error'] as const;
/**
 * Whether the item's own page status reports it succeeded.
 *
 * @param item - The checklist item.
 * @returns True when the item status is succeeded.
 */
const DONE = (item: ChecklistItem): boolean => item.status === 'succeeded';
/**
 * Returns the ordered item ids of the checklist.
 *
 * @param p - The checklist props.
 * @returns The item ids.
 */
const idsOf = (p: SCProps): string[] => p.items.map((i) => i.id);
/**
 * Keeps only stored completions whose item is still in the list.
 *
 * @param p - The checklist props.
 * @param completed - The stored completion ids.
 * @returns The completion ids still present.
 */
const kept = (p: SCProps, completed: readonly string[]): string[] => completed.filter((id) => idsOf(p).includes(id));

/**
 * The status of one item: the page's own value, unless the reader's check is still unanswered.
 *
 * @param s - The checklist state.
 * @param item - The checklist item.
 * @returns The effective status string.
 */
export const statusOf = (s: SCState, item: ChecklistItem): string => (s.checking.includes(item.id) ? 'running' : item.status);
/**
 * An item counts as complete when its status says so or the completion set names it.
 *
 * @param s - The checklist state.
 * @param item - The checklist item.
 * @returns True when the item is complete.
 */
export function doneOf(s: SCState, item: ChecklistItem): boolean {
  return DONE(item) || s.completed.includes(item.id);
}
/**
 * Progress is computed from the items' own completion, never supplied.
 *
 * @param s - The checklist state.
 * @param p - The checklist props.
 * @returns The done and total item counts.
 */
export function progressOf(s: SCState, p: SCProps): { done: number; total: number } {
  const items = p.items ?? [];
  return { done: items.filter((item) => doneOf(s, item)).length, total: items.length };
}
/**
 * A `required` item gates the summary; an optional one never does.
 *
 * @param s - The checklist state.
 * @param p - The checklist props.
 * @returns True when every required item is complete.
 */
export function completeOf(s: SCState, p: SCProps): boolean {
  const required = (p.items ?? []).filter((item) => item.required === true);
  return required.length > 0 && required.every((item) => doneOf(s, item));
}
/**
 * The first item that is not yet done, in reading order.
 *
 * @param p - The checklist props.
 * @param s - The checklist state.
 * @returns The first open item, or null when all are done.
 */
export function firstOpen(p: SCProps, s: SCState): ChecklistItem | null {
  return (p.items ?? []).find((item) => !doneOf(s, item)) ?? null;
}
/**
 * Whether any item is currently in the running state.
 *
 * @param s - The checklist state.
 * @param p - The checklist props.
 * @returns True when at least one item is running.
 */
const anyRunning = (s: SCState, p: SCProps): boolean => (p.items ?? []).some((item) => statusOf(s, item) === 'running');

export const core: Core<SCProps, SCState, SCAction> = {
  id: 'setup-checklist', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => ({ checking: [], completed: kept(p, []), lastChecked: null }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'check': {
        const item = (p.items ?? []).find((i) => i.id === a.id);
        // A completion is verified, not assumed: the row runs until the page answers.
        if (!item || doneOf(s, item) || s.checking.includes(item.id)) return step(s);
        return step({ ...s, checking: [...s.checking, item.id], lastChecked: item.id }, { name: 'onComplete', payload: item });
      }
      case 'uncheck': {
        // Un-completing drops the id and returns the row to pending.
        if (!s.completed.includes(a.id)) return step(s);
        return step({ ...s, completed: s.completed.filter((id) => id !== a.id) });
      }
      case 'answered': {
        const next = s.checking.filter((id) => !a.ids.includes(id));
        return next.length === s.checking.length ? step(s) : step({ ...s, checking: next });
      }
      case 'reset': return step({ ...s, completed: [], checking: [] }, { name: 'onReset' });
      case 'retry': return step(s, { name: 'onRetry' });
    }
  },
  /** The checklist's own states. An item's status is the item's, and rides on its own row. */
  states(s, p) {
    const items = p.items ?? [];
    const host = hostStates(p, DECLARED);
    const out = new Set<string>(host);
    if (host.includes('error')) return [...out];
    if (items.length === 0) out.add('empty');
    if (host.includes('disabled')) out.add('disabled');
    if (items.some((item) => statusOf(s, item) === 'running')) out.add('running');
    if (items.some((item) => doneOf(s, item))) out.add('checked');
    return [...out];
  },
  keyboard: {
    // Enter and Space activate the focused control; the checkbox handles that itself.
    Enter: () => null,
    Space: () => null,
  },
  attrs(s, p, env): PartAttrs {
    const items = p.items ?? [];
    const st = core.states(s, p);
    const { done, total } = progressOf(s, p);
    const blocked = (p.status ?? []).includes('disabled');
    const halted = (p.status ?? []).includes('error');
    const failed = items.some((item) => statusOf(s, item) === 'failed');
    const loading = (p.status ?? []).includes('loading');
    return {
      // Named by title when present, else by catalogue label, not an empty span.
      root: {
        'data-state': st.join(' '), role: 'region',
        ...(p.title ? { 'aria-labelledby': `${env.baseId}-title` } : { 'aria-label': env.t('untitled') }),
      },
      header: {},
      title: { id: `${env.baseId}-title` },
      'progress-count': { 'aria-live': 'polite' },
      indicator: { hidden: !anyRunning(s, p) },
      // §18 skeleton rows at item geometry while the checklist has not loaded.
      ...(loading ? { skeleton: { 'aria-hidden': 'true' } } : {}),
      body: { hidden: loading || halted || items.length === 0 },
      footer: { hidden: loading || halted },
      // Nothing to undo until something is done; reset over an untouched list is dead.
      reset: { type: 'button', disabled: s.completed.length === 0 && s.checking.length === 0 ? true : undefined },
      empty: { hidden: !(items.length === 0 && !loading && !halted), role: 'status' },
      error: { hidden: !halted, role: 'alert' },
      retry: { type: 'button', hidden: !halted && !failed },
    };
  },
  persistKeys: (p) => [storageKey('ui:setup-checklist:completed:<checklist id>', p.id)],
  persist: {
    save: (s, p) => ({ [core.persistKeys(p)[0]!]: { v: p.storageVersion ?? 1, completed: s.completed } }),
    restore: (s, p, stored) => {
      const payload = stored[core.persistKeys(p)[0]!] as { v?: unknown; completed?: unknown } | null | undefined;
      if (!payload || typeof payload !== 'object') return s;
      // An unknown version is discarded whole -- never guessed or partly migrated.
      if (payload.v !== (p.storageVersion ?? 1)) return s;
      if (!Array.isArray(payload.completed)) return s;
      const completed = payload.completed.filter((id): id is string => typeof id === 'string');
      return { ...s, completed: kept(p, completed) };
    },
  },
};

/**
 * Per-item attributes: the row's state is the item's own and the control is named by its label.
 *
 * @param s - The checklist state.
 * @param p - The checklist props.
 * @param env - The host environment.
 * @param index - The item's position in the list.
 * @returns The attribute maps for the item and its parts.
 */
export function itemAttrs(s: SCState, p: SCProps, env: Env, index: number): { item: Attrs; control: Attrs; label: Attrs; caption: Attrs; helper: Attrs } {
  const item = (p.items ?? [])[index];
  if (!item) return { item: {}, control: {}, label: {}, caption: {}, helper: {} };
  const status = statusOf(s, item);
  const done = doneOf(s, item);
  const blocked = (p.status ?? []).includes('disabled');
  const st = [status, ...(done ? ['checked'] : []), ...(blocked ? ['disabled'] : [])];
  return {
    item: { 'data-state': [...new Set(st)].join(' '), 'data-status': status },
    control: {
      id: `${env.baseId}-control-${index}`, type: 'checkbox', checked: done ? true : undefined,
      // Running rows stay focusable but uncheckable; verified rows are barred too.
      'aria-disabled': status === 'running' || blocked || DONE(item) ? 'true' : undefined,
      disabled: blocked ? true : undefined,
      'aria-labelledby': `${env.baseId}-label-${index}`,
      // The caption then helper line describe the control too.
      'aria-describedby': [item.description ? `${env.baseId}-caption-${index}` : '', `${env.baseId}-helper-${index}`].filter(Boolean).join(' '),
    },
    label: { id: `${env.baseId}-label-${index}` },
    caption: { id: `${env.baseId}-caption-${index}` },
    helper: { id: `${env.baseId}-helper-${index}` },
  };
}
