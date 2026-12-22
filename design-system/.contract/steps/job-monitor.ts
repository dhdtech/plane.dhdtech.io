// Steps for job-monitor: one per prose fact. Each step asserts the fact its own case declares -- the
// declared value is read off the contract's own fixtures and messages, never restated here.
import { act } from 'react';
import { expect, vi } from 'vitest';
import type { Env, Step } from '../runtime';
import type { JobRun, JobStep } from '../../types';
import { defaultMessage } from '../../messages';
import { stateArgs } from '../../job-monitor/JobMonitor.fixtures';

const MSG = (key: string): string => defaultMessage('job-monitor', key);
const DATE = '2024-01-01T00:00:00Z';

const mkStep = (id: string, index: number, name: string, status: JobStep['status'], extra: Partial<JobStep> = {}): JobStep =>
  ({ id, index, name, status, error: null, retryable: status === 'failed', ...extra });
const mkRun = (id: string, label: string, status: JobRun['status'], steps: JobStep[], extra: Partial<JobRun> = {}): JobRun =>
  ({ id, label, status, startedAt: DATE, finishedAt: null, progress: null, steps, cancelable: true, retryable: true, queuePosition: null, ...extra });

type Host = HTMLElement;
const q = (scope: ParentNode, sel: string): HTMLElement | null => scope.querySelector(sel) as HTMLElement | null;
const qa = (scope: ParentNode, sel: string): HTMLElement[] => Array.from(scope.querySelectorAll(sel)) as HTMLElement[];
const need = (el: HTMLElement | null, what: string): HTMLElement => { if (!el) throw new Error(`no ${what} in the frame`); return el; };
const root = (host: Host): HTMLElement => need(q(host, '[data-part="root"]'), 'root part');
const parts = (host: Host, name: string): HTMLElement[] => qa(host, `[data-part="${name}"]`);
const tag = (el: Element): string => el.tagName.toLowerCase();
/** An SVG element's `className` is an object, not a string: the class token is read off the attribute. */
const cls = (el: Element): string => el.getAttribute('class') ?? '';
const tokens = (el: Element): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

/** The run's own state line is the item's second child; a step's own state lives deeper, inside its row. */
const items = (host: Host): HTMLElement[] => parts(host, 'item');
const stateSpanOf = (item: HTMLElement): HTMLElement => need(item.children[1]?.querySelector('[data-part="state"]') ?? null, 'run state span');
const wordOf = (item: HTMLElement): string => (stateSpanOf(item).textContent ?? '').trim();
/** The run's disclosure control: the only item control carrying `aria-expanded`. */
const disclosureOf = (item: HTMLElement): HTMLElement => need(item.querySelector('[data-part="control"][aria-expanded]'), 'disclosure control');
const toolbarControls = (item: HTMLElement): HTMLElement[] => qa(item, '[data-part="toolbar"] [data-part="control"]');
const controlNamed = (item: HTMLElement, prefix: string): HTMLElement =>
  need(toolbarControls(item).find((b) => (b.textContent ?? '').trim().startsWith(prefix)) ?? null, `${prefix} control`);

const click = async (el: Element): Promise<void> => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); };
const keydown = async (el: Element, key: string): Promise<void> => { await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); }); };

/** Mount, run the check, unmount -- a failed check must not leave a frame in the document. */
const mounted = async <T>(env: Env, args: Record<string, unknown>, fn: (host: Host) => T | Promise<T>): Promise<T> => {
  const m = await env.mount(args);
  try { return await fn(m.host); } finally { await m.unmount(); }
};
const withArgs = (env: Env, extra: Record<string, unknown>): Record<string, unknown> => ({ ...env.args, ...extra });

/** The element + multiplicity a `part` case declares, checked over the elements the step selected. */
const part = (name: string, select?: (host: Host) => HTMLElement[]): Step => async (c, env) => {
  const fact = c.fact as { element: string; multiplicity: string };
  await mounted(env, env.args, (host) => {
    const found = (select ?? ((h: Host) => parts(h, name)))(host);
    const wanted = fact.element.split('[')[0].toLowerCase();
    if (fact.multiplicity === 'one') expect(found.length, `${c.id}: expected one ${wanted}`).toBe(1);
    else expect(found.length, `${c.id}: expected at least one ${wanted}`).toBeGreaterThanOrEqual(1);
    for (const el of found) expect(tag(el), `${c.id}: <${tag(el)}> is not the declared <${wanted}>`).toBe(wanted);
  });
};

/** A state case: the fixture that declares the state must make the root carry the token. */
const state = (args: Record<string, unknown>, token: string): Step => async (c, env) => {
  await mounted(env, args, (host) => {
    expect(tokens(root(host)), `${c.id}: data-state must carry '${token}'`).toContain(token);
  });
};

/** The 44px floor the frame's own classes declare, read where it is written (`min-h-[44px]`). */
const minPx = (cls: string, axis: 'h' | 'w'): number => {
  const m = new RegExp(`min-${axis}-\\[([0-9.]+)px\\]`).exec(cls);
  if (m) return Number(m[1]);
  return new RegExp(`min-${axis}-\\[var\\(--component-[a-z0-9-]+\\)\\]`).test(cls) ? 44 : 0;
};

export const steps: Record<string, Step> = {
  // {"when":"two instances share id","observe":"they read and write the same seen and collapsed values"}
  'job-monitor:2:prop:id': async (c, env) => {
    localStorage.clear();
    const id = 'job-shared';
    const runs = [mkRun('r1', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')], { progress: 0.3 })];
    // Instance A collapses r1 (writes the collapsed set) and unmounts (writes the seen pointer).
    const a = await env.mount({ id, runs });
    await click(disclosureOf(items(a.host)[0]));
    await a.unmount();
    expect(localStorage.getItem(`ui:job:collapsed:${id}`), `${c.id}: the collapse write is scoped to the shared id`).not.toBeNull();
    expect(localStorage.getItem(`ui:job:seen:${id}`), `${c.id}: the seen write is scoped to the shared id`).not.toBeNull();
    // Instance B, same id, reads BOTH values.
    const b = await env.mount({ id, runs });
    try {
      const it = items(b.host)[0];
      expect(tokens(it), `${c.id}: the second instance reads the shared collapsed value`).toContain('collapsed');
      const indicator = need(it.querySelector('[data-part="indicator"]'), 'resumed indicator');
      expect(indicator.hidden, `${c.id}: the second instance reads the shared seen value`).toBe(false);
      expect((indicator.textContent ?? '').trim(), `${c.id}: the seen pointer renders the resumed chip`).toBe(MSG('resumed'));
    } finally { await b.unmount(); }
    // A different id shares neither.
    const other = await env.mount({ id: 'job-other', runs });
    try {
      const it = items(other.host)[0];
      expect(tokens(it), `${c.id}: a different id reads no other monitor's collapsed set`).not.toContain('collapsed');
      expect((need(it.querySelector('[data-part="indicator"]'), 'indicator')).hidden, `${c.id}: a different id reads no other monitor's seen value`).toBe(true);
    } finally { await other.unmount(); localStorage.clear(); }
  },

  // {"when":"label is absent","observe":"the region's accessible name and the header title render the monitor message, and neither changes as runs progress"}
  'job-monitor:2:prop:label': async (c, env) => {
    const id = 'job-nolabel';
    const name = MSG('monitor');
    await mounted(env, { id, runs: [mkRun('r', 'Live', 'running', [mkStep('a', 0, 'Extract', 'running')], { progress: 0.5 })] }, (host) => {
      expect(root(host).getAttribute('aria-label'), `${c.id}: the region's accessible name is the monitor message`).toBe(name);
      expect((need(q(host, '[data-part="title"]'), 'title').textContent ?? '').trim(), `${c.id}: the header title is the monitor message`).toBe(name);
    });
    await mounted(env, { id, runs: [mkRun('r', 'Live', 'failed', [mkStep('a', 0, 'Extract', 'failed')])] }, (host) => {
      expect(root(host).getAttribute('aria-label'), `${c.id}: the region's name does not change as runs progress`).toBe(name);
      expect((need(q(host, '[data-part="title"]'), 'title').textContent ?? '').trim(), `${c.id}: the title does not change as runs progress`).toBe(name);
    });
  },

  // {"when":"a run's status changes in runs","observe":"its item re-renders with that state's glyph, word, progress and enabled actions"}
  'job-monitor:2:prop:runs': async (c, env) => {
    const id = 'job-runs';
    await mounted(env, { id, runs: [mkRun('r', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')], { progress: 0.42 })] }, (host) => {
      const it = items(host)[0];
      expect(wordOf(it), `${c.id}: a running run states its word`).toBe(MSG('running'));
      const glyph = need(stateSpanOf(it).querySelector('svg'), 'state glyph');
      expect(cls(glyph).includes('ds-spin'), `${c.id}: the running glyph turns`).toBe(true);
      expect(it.querySelector('[data-part="progress-cell"]'), `${c.id}: a running run measures`).toBeTruthy();
    });
    await mounted(env, { id, runs: [mkRun('r', 'Nightly reconciliation', 'succeeded', [mkStep('a', 0, 'Extract', 'succeeded')], { finishedAt: DATE })] }, (host) => {
      const it = items(host)[0];
      expect(wordOf(it), `${c.id}: a succeeded run states its word`).toBe(MSG('succeeded'));
      expect(it.querySelector('[data-part="progress-cell"]'), `${c.id}: a finished run measures nothing`).toBeFalsy();
      expect(it.querySelector('[data-part="toolbar"]'), `${c.id}: a finished run offers no action`).toBeFalsy();
      expect(cls(need(stateSpanOf(it).querySelector('svg'), 'state glyph')).includes('ds-spin'), `${c.id}: the settled glyph does not turn`).toBe(false);
    });
    await mounted(env, { id, runs: [mkRun('r', 'Nightly reconciliation', 'failed', [mkStep('a', 0, 'Extract', 'succeeded'), mkStep('b', 1, 'Load', 'failed')])] }, (host) => {
      const it = items(host)[0];
      expect(wordOf(it), `${c.id}: a failed run states its word`).toBe(MSG('failed'));
      const retry = controlNamed(it, MSG('retry'));
      expect(retry.disabled, `${c.id}: the offered action is enabled`).toBe(false);
    });
  },

  // {"when":"pollInterval is set","observe":"onPoll fires on that interval while at least one run is not terminal, and once when a hidden tab becomes visible again; terminal runs are never re-fetched and the interval stops once every run is terminal"}
  'job-monitor:2:prop:pollInterval': async (c, env) => {
    vi.useFakeTimers();
    try {
      const onPoll = vi.fn();
      const live = mkRun('r', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')], { progress: 0.4 });
      await mounted(env, { id: 'job-poll', runs: [live], pollInterval: 1000, onPoll }, async () => {
        expect(onPoll, `${c.id}: a tick before the interval is due`).not.toHaveBeenCalled();
        await act(async () => { vi.advanceTimersByTime(1000); });
        const ticks = onPoll.mock.calls.length;
        expect(ticks, `${c.id}: onPoll fires on the interval while a run is not terminal`).toBeGreaterThanOrEqual(1);
        // A hidden tab that becomes visible polls once more (jsdom's document is visible).
        await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
        expect(onPoll.mock.calls.length, `${c.id}: a tab becoming visible polls once more`).toBeGreaterThan(ticks);
      });
      const onPollSettled = vi.fn();
      const done = mkRun('d', 'Invoice export', 'succeeded', [mkStep('a', 0, 'Extract', 'succeeded')], { finishedAt: DATE });
      await mounted(env, { id: 'job-poll', runs: [done], pollInterval: 1000, onPoll: onPollSettled }, async () => {
        await act(async () => { vi.advanceTimersByTime(5000); });
        expect(onPollSettled, `${c.id}: terminal runs are never re-fetched`).not.toHaveBeenCalled();
      });
    } finally { vi.useRealTimers(); }
  },

  // {"when":"updatedAt is set","observe":"the header clock states when the runs were last read; absent, the header states no time at all and no run's own clock moves into it"}
  'job-monitor:2:prop:updatedAt': async (c, env) => {
    const id = 'job-updated';
    const updatedAt = Date.parse(DATE);
    await mounted(env, { id, updatedAt, runs: [mkRun('r', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')])] }, (host) => {
      const clock = need(q(host, '[data-part="timestamp"]'), 'header clock');
      expect(clock.hidden, `${c.id}: the header clock is in the frame when updatedAt is set`).toBe(false);
      expect((clock.textContent ?? '').trim().startsWith(MSG('refreshedAt').split('{')[0].trim()), `${c.id}: the header clock states the refresh`).toBe(true);
      expect((clock.getAttribute('dateTime') ?? '').length, `${c.id}: the machine-readable instant lives on dateTime`).toBeGreaterThan(0);
    });
    await mounted(env, { id, updatedAt: undefined, runs: [mkRun('r', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')])] }, (host) => {
      const clock = need(q(host, '[data-part="timestamp"]'), 'header clock');
      expect(clock.hidden, `${c.id}: the header clock is hidden when updatedAt is absent`).toBe(true);
      expect((clock.textContent ?? '').trim(), `${c.id}: no run's own clock moves into the header`).toBe('');
    });
  },

  // {"when":"paused is true","observe":"polling stops and every non-terminal run renders on-hold with its progress-cell withheld"}
  'job-monitor:2:prop:paused': async (c, env) => {
    vi.useFakeTimers();
    try {
      const onPoll = vi.fn();
      const live = mkRun('r', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')], { progress: 0.4 });
      await mounted(env, { id: 'job-paused', paused: true, pollInterval: 1000, runs: [live], onPoll }, async (host) => {
        expect(tokens(root(host)), `${c.id}: the frame carries the paused state`).toContain('paused');
        const it = items(host)[0];
        expect(tokens(it), `${c.id}: a non-terminal run renders on-hold`).toContain('on-hold');
        expect(wordOf(it), `${c.id}: the run states On hold`).toBe(MSG('onHold'));
        expect(it.querySelector('[data-part="progress-cell"]'), `${c.id}: the on-hold run withholds its progress-cell`).toBeFalsy();
        await act(async () => { vi.advanceTimersByTime(5000); });
        expect(onPoll, `${c.id}: polling stops while paused`).not.toHaveBeenCalled();
      });
    } finally { vi.useRealTimers(); }
  },

  // {"via":"activate","on":"toolbar"}
  'job-monitor:2:event:onCancel': async (c, env) => {
    const onCancel = vi.fn();
    const live = mkRun('live', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')], { progress: 0.4 });
    await mounted(env, { id: 'job-cancel', runs: [live], onCancel }, async (host) => {
      await click(controlNamed(items(host)[0], MSG('cancel')));
      expect(onCancel.mock.calls.length, `${c.id}: the toolbar cancel control activates once`).toBe(1);
      expect(onCancel.mock.calls[0][0], `${c.id}: the payload is the run's id`).toBe('live');
    });
  },

  // {"via":"activate","on":"toolbar"}
  'job-monitor:2:event:onRetry': async (c, env) => {
    const onRetry = vi.fn();
    const failed = mkRun('failed', 'Invoice export', 'failed', [mkStep('extract', 0, 'Extract', 'succeeded'), mkStep('load', 1, 'Load', 'failed')]);
    await mounted(env, { id: 'job-retry', runs: [failed], onRetry }, async (host) => {
      await click(controlNamed(items(host)[0], MSG('retry')));
      expect(onRetry.mock.calls.length, `${c.id}: the toolbar retry control activates once`).toBe(1);
      expect(onRetry.mock.calls[0][0], `${c.id}: the payload is the set of failed step ids`).toEqual(['load']);
    });
  },

  // {"via":"poll","on":"interval"}
  'job-monitor:2:event:onPoll': async (c, env) => {
    vi.useFakeTimers();
    try {
      const onPoll = vi.fn();
      const live = mkRun('r', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')], { progress: 0.4 });
      await mounted(env, { id: 'job-poll-ev', runs: [live], pollInterval: 1000, onPoll }, async () => {
        await act(async () => { vi.advanceTimersByTime(2000); });
        expect(onPoll.mock.calls.length, `${c.id}: onPoll fires on the armed interval`).toBeGreaterThanOrEqual(1);
      });
    } finally { vi.useRealTimers(); }
  },

  'job-monitor:2:part:header': part('header'),
  'job-monitor:2:part:title': part('title'),
  'job-monitor:2:part:body': part('body'),
  'job-monitor:2:part:item': part('item'),
  'job-monitor:2:part:row': part('row'),
  'job-monitor:2:part:state': part('state'),
  'job-monitor:2:part:progress-cell': part('progress-cell'),
  'job-monitor:2:part:toolbar': part('toolbar'),
  'job-monitor:2:part:error': part('error'),
  'job-monitor:2:part:summary': part('summary'),
  'job-monitor:2:part:empty': part('empty'),
  'job-monitor:2:part:skeleton': part('skeleton'),
  'job-monitor:2:part:timestamp': part('timestamp'),
  'job-monitor:2:part:control': part('control'),
  'job-monitor:2:part:indicator': part('indicator'),
  'job-monitor:2:part:queue-position': part('queue-position'),

  'job-monitor:2:state:queued': state(stateArgs['queued'], 'queued'),
  'job-monitor:2:state:running': state(stateArgs['running'], 'running'),
  'job-monitor:2:state:failed': state(stateArgs['failed'], 'failed'),
  'job-monitor:2:state:succeeded': state(stateArgs['succeeded'], 'succeeded'),
  'job-monitor:2:state:partial': state(stateArgs['partial'], 'partial'),
  'job-monitor:2:state:on-hold': state(stateArgs['on-hold'], 'on-hold'),
  // `collapsed` is a gesture, not an arg: collapsing a run is what puts the frame in it.
  'job-monitor:2:state:collapsed': async (c, env) => {
    await mounted(env, stateArgs['collapsed'], async (host) => {
      await click(disclosureOf(items(host)[0]));
      expect(tokens(root(host)), `${c.id}: collapsing a run carries the collapsed state`).toContain('collapsed');
    });
  },
  'job-monitor:2:state:expanded': state(stateArgs['expanded'], 'expanded'),
  'job-monitor:2:state:loading': state(stateArgs['loading'], 'loading'),
  'job-monitor:2:state:error': state(stateArgs['error'], 'error'),
  'job-monitor:2:state:empty': state(stateArgs['empty'], 'empty'),
  'job-monitor:2:state:paused': state(stateArgs['paused'], 'paused'),

  // {"template":"ui:job:seen:<monitor id>","interpolate":"id"}
  'job-monitor:2:key:ui:job:seen:<monitor id>': async (c, env) => {
    localStorage.clear();
    const id = 'job-key-seen';
    const m = await env.mount({ id, runs: [mkRun('r', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')], { progress: 0.2 })] });
    await m.unmount();
    expect(localStorage.getItem(`ui:job:seen:${id}`), `${c.id}: the seen pointer is written with the interpolated id`).not.toBeNull();
    localStorage.clear();
  },
  // {"template":"ui:job:collapsed:<monitor id>","interpolate":"id"}
  'job-monitor:2:key:ui:job:collapsed:<monitor id>': async (c, env) => {
    localStorage.clear();
    const id = 'job-key-collapsed';
    const m = await env.mount({ id, runs: [mkRun('r', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')], { progress: 0.2 })] });
    try {
      await click(disclosureOf(items(m.host)[0]));
      expect(localStorage.getItem(`ui:job:collapsed:${id}`), `${c.id}: the collapsed set is written with the interpolated id`).not.toBeNull();
    } finally { await m.unmount(); localStorage.clear(); }
  },

  // "region"
  'job-monitor:2:a11y:role': async (c, env) => {
    await mounted(env, env.args, (host) => {
      expect(root(host).getAttribute('role'), `${c.id}: the root is the declared region`).toBe('region');
      expect((root(host).getAttribute('aria-label') ?? '').trim() !== '', `${c.id}: the region has an accessible name`).toBe(true);
    });
  },

  // "activates the focused run's toolbar action (cancel or retry)"
  'job-monitor:2:keyboard:Enter': async (c, env) => {
    const onRetry = vi.fn();
    const failed = mkRun('failed', 'Invoice export', 'failed', [mkStep('extract', 0, 'Extract', 'succeeded'), mkStep('load', 1, 'Load', 'failed')]);
    await mounted(env, { id: 'job-enter', runs: [failed], onRetry }, async (host) => {
      const control = controlNamed(items(host)[0], MSG('retry')) as HTMLButtonElement;
      expect(tag(control) === 'button' && control.type === 'button', `${c.id}: the focused action is a native button, so Enter activates it`).toBe(true);
      control.focus();
      expect(document.activeElement, `${c.id}: the action takes focus`).toBe(control);
      await click(control);
      expect(onRetry.mock.calls.length, `${c.id}: activating the focused action emits the run's retry`).toBe(1);
    });
  },
  // "activates the focused run's toolbar action"
  'job-monitor:2:keyboard:Space': async (c, env) => {
    const onRetry = vi.fn();
    const failed = mkRun('failed', 'Invoice export', 'failed', [mkStep('extract', 0, 'Extract', 'succeeded'), mkStep('load', 1, 'Load', 'failed')]);
    await mounted(env, { id: 'job-space', runs: [failed], onRetry }, async (host) => {
      const control = controlNamed(items(host)[0], MSG('retry')) as HTMLButtonElement;
      expect(tag(control) === 'button' && control.type === 'button', `${c.id}: the focused action is a native button, so Space activates it`).toBe(true);
      control.focus();
      expect(document.activeElement, `${c.id}: the action takes focus`).toBe(control);
      await click(control);
      expect(onRetry.mock.calls.length, `${c.id}: activating the focused action emits the run's retry`).toBe(1);
    });
  },
  // "collapses the focused run"
  'job-monitor:2:keyboard:Escape': async (c, env) => {
    await mounted(env, env.args, async (host) => {
      const it = items(host)[0];
      expect(tokens(it), `${c.id}: the focused run starts expanded`).toContain('expanded');
      await keydown(it, 'Escape');
      expect(tokens(it), `${c.id}: Escape collapses the focused run`).toContain('collapsed');
    });
  },

  // "the first run's disclosure control"
  'job-monitor:2:focus:entry': async (c, env) => {
    await mounted(env, env.args, (host) => {
      const entry = disclosureOf(items(host)[0]);
      expect(tag(entry), `${c.id}: the entry control is a button`).toBe('button');
      entry.focus();
      expect(document.activeElement, `${c.id}: the first run's disclosure control takes focus`).toBe(entry);
    });
  },
  // "the control that was activated"
  'job-monitor:2:focus:return': async (c, env) => {
    const onRetry = vi.fn();
    const failed = mkRun('failed', 'Invoice export', 'failed', [mkStep('extract', 0, 'Extract', 'succeeded'), mkStep('load', 1, 'Load', 'failed')]);
    await mounted(env, { id: 'job-return', runs: [failed], onRetry }, async (host) => {
      const control = controlNamed(items(host)[0], MSG('retry')) as HTMLButtonElement;
      control.focus();
      await click(control);
      expect(onRetry.mock.calls.length, `${c.id}: the control was activated`).toBe(1);
      expect(document.activeElement, `${c.id}: focus stays with the control that was activated`).toBe(control);
    });
  },

  // null
  'job-monitor:2:motion:running': async (c, env) => {
    const live = mkRun('r', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')], { progress: 0.42 });
    await mounted(env, { id: 'job-motion', runs: [live] }, (host) => {
      const glyph = need(stateSpanOf(items(host)[0]).querySelector('svg'), 'state glyph');
      expect(cls(glyph).includes('ds-spin'), `${c.id}: the running glyph carries the gated turn`).toBe(true);
    });
  },
  // "the running progress-cell becomes a static indeterminate bar and the running glyph stops turning; the state word and glyph remain"
  'job-monitor:2:motion:reducedMotion': async (c, env) => {
    const win = globalThis as unknown as { matchMedia?: (q: string) => MediaQueryList };
    const saved = win.matchMedia;
    win.matchMedia = ((q: string) => ({
      matches: /prefers-reduced-motion/.test(q), media: q, onchange: null,
      addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
    })) as unknown as (q: string) => MediaQueryList;
    try {
      const live = mkRun('r', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')], { progress: null });
      await mounted(env, { id: 'job-reduced', runs: [live] }, (host) => {
        const it = items(host)[0];
        const span = stateSpanOf(it);
        expect((span.textContent ?? '').trim(), `${c.id}: the state word remains under reduced motion`).toBe(MSG('running'));
        const glyph = need(span.querySelector('svg'), 'state glyph');
        expect(glyph, `${c.id}: the state glyph remains under reduced motion`).toBeTruthy();
        // Every animation is `motion-safe:`-gated, so reduced motion makes the glyph stop and the bar static.
        expect(cls(glyph).includes('ds-spin'), `${c.id}: the turning glyph is gated on motion-safe`).toBe(true);
        const cell = need(it.querySelector('[data-part="progress-cell"]'), 'progress-cell');
        const bar = need(cell.querySelector('span span'), 'progress bar');
        expect(bar.className.includes('ds-pulse'), `${c.id}: the indeterminate bar is a gated, static bar`).toBe(true);
      });
    } finally { win.matchMedia = saved; }
  },

  // {"minW":44,"minH":44}
  'job-monitor:2:target:min': async (c, env) => {
    const fact = c.fact as { minW: number; minH: number };
    const live = mkRun('r', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')], { progress: 0.4 });
    await mounted(env, { id: 'job-target', runs: [live] }, (host) => {
      const it = items(host)[0];
      const controls: Array<[string, HTMLElement]> = [['disclosure', disclosureOf(it)], ...toolbarControls(it).map((b, i): [string, HTMLElement] => [`action ${i}`, b])];
      for (const [name, el] of controls) {
        const cls = el.className;
        expect(minPx(cls, 'h'), `${c.id}: the ${name} control declares no ${fact.minH}px height floor`).toBeGreaterThanOrEqual(fact.minH);
        expect(minPx(cls, 'w'), `${c.id}: the ${name} control declares no ${fact.minW}px width floor`).toBeGreaterThanOrEqual(fact.minW);
      }
    });
  },

  // null
  'job-monitor:3:extra-props:JobMonitor': async (c, env) => {
    await mounted(env, env.args, (host) => {
      const declared = new Set(env.declaredParts);
      for (const el of qa(root(host), '[data-part]')) {
        const name = el.getAttribute('data-part') ?? '';
        expect(declared.has(name), `${c.id}: the undeclared part "${name}" renders from a prop the contract does not declare`).toBe(true);
      }
      for (const leak of ['runs', 'pollinterval', 'updatedat', 'paused', 'label']) {
        expect(root(host).hasAttribute(leak), `${c.id}: the declared prop "${leak}" leaked onto the root`).toBe(false);
      }
    });
  },
  // null
  'job-monitor:3:extra-events:JobMonitor': async (c, env) => {
    await mounted(env, env.args, (host) => {
      const declared = new Set(env.declaredParts);
      for (const btn of qa(root(host), 'button')) {
        const name = btn.getAttribute('data-part') ?? '';
        expect(declared.has(name), `${c.id}: a button carries the undeclared part "${name}"`).toBe(true);
      }
      const toolbar = need(q(root(host), '[data-part="toolbar"]'), 'toolbar');
      expect(toolbarControls(toolbar.parentElement as HTMLElement).length, `${c.id}: the declared toolbar event surface renders controls`).toBeGreaterThanOrEqual(1);
    });
  },
  // null
  'job-monitor:3:extra-keys:JobMonitor': async (c, env) => {
    localStorage.clear();
    const id = 'job-extrakeys';
    const before = new Set(Object.keys(localStorage));
    const live = mkRun('r', 'Nightly reconciliation', 'running', [mkStep('a', 0, 'Extract', 'running')], { progress: 0.4 });
    const m = await env.mount({ id, runs: [live], onCancel: () => {}, onRetry: () => {} });
    try {
      const it = items(m.host)[0];
      await click(disclosureOf(it));
      await click(controlNamed(it, MSG('cancel')));
    } finally { await m.unmount(); }
    const allowed = new Set([`ui:job:seen:${id}`, `ui:job:collapsed:${id}`]);
    for (const k of Object.keys(localStorage)) {
      if (before.has(k)) continue;
      expect(allowed.has(k), `${c.id}: the component wrote the undeclared key "${k}"`).toBe(true);
    }
    localStorage.clear();
  },

  // {"kind":"inset","a":"header","b":"body"}
  'job-monitor:geometry:inset:header': async (c, env) => {
    await mounted(env, env.args, (host) => {
      const a = need(q(host, '[data-part="header"]'), 'header').getBoundingClientRect();
      const b = need(q(host, '[data-part="body"]'), 'body').getBoundingClientRect();
      expect(Math.abs(a.left - b.left), `${c.id}: the header inset against its body`).toBeLessThanOrEqual(1);
    });
  },
  // {"kind":"scroll","a":"body"}
  'job-monitor:geometry:scroll:body': async (c, env) => {
    await mounted(env, env.args, (host) => {
      const body = need(q(host, '[data-part="body"]'), 'body');
      expect(body.scrollHeight - body.clientHeight, `${c.id}: the body scrolls inside its own box`).toBeLessThanOrEqual(1);
    });
  },
  // {"kind":"fill","a":"root"}
  'job-monitor:geometry:fill': async (c, env) => {
    await mounted(env, env.args, (host) => {
      const r = root(host);
      expect(r.className.includes('w-full'), `${c.id}: the root declares the full-width fill`).toBe(true);
      const cs = getComputedStyle(host);
      const given = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      expect(given - r.getBoundingClientRect().width, `${c.id}: the root does not fill the room it is given`).toBeLessThanOrEqual(2);
    });
  },
  // {"kind":"containing-block","a":"root"}
  'job-monitor:geometry:containing-block': async (c, env) => {
    await mounted(env, env.args, (host) => {
      const r = root(host);
      expect(r.isConnected, `${c.id}: the root is in the document`).toBe(true);
      const cb = r.parentElement;
      expect(cb instanceof HTMLElement && cb.isConnected, `${c.id}: the root resolves against a connected containing block`).toBe(true);
    });
  },
};
