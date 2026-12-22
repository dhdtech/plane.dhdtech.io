// Steps for chat-thread: one per prose fact. Each step asserts the fact its own case states, against the
// SHIPPED frame (chat-thread/ChatThread.tsx). The declared value is written into the test; the case that
// owns the fact is the one that asserts it. Imports only the runner, React's `act` and the messages
// catalogue -- never an undeclared export of the component. The five mechanical kinds are not here.
import { expect } from 'vitest';
import { act } from 'react';
import { defaultMessage } from '../../messages';
import type { Case, Env, Mounted, Step } from '../runtime';

/** A part by its declared name, or a throw naming what is missing. */
const part = (host: HTMLElement, name: string): HTMLElement => {
  const el = host.querySelector<HTMLElement>(`[data-part="${name}"]`);
  if (!el) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
const parts = (host: HTMLElement, name: string): HTMLElement[] =>
  Array.from(host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
/** The frame's OWN part, never a composed primitive's same-named inner part (`header`/`body`/`skeleton`
 *  are also drawn by empty-state, error-state, inline-alert and skeleton inside this frame). The frame's
 *  parts are direct children of the root. */
const directParts = (root: HTMLElement, name: string): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(`:scope > [data-part="${name}"]`));
const rootOf = (host: HTMLElement): HTMLElement => part(host, 'root');
const rowById = (host: HTMLElement, id: string): HTMLElement => {
  const el = host.querySelector<HTMLElement>(`[data-part="row"][data-row-id="${id}"]`);
  if (!el) throw new Error(`no row for message ${id}`);
  return el;
};
const tokenSet = (el: HTMLElement, attr: string): Set<string> =>
  new Set((el.getAttribute(attr) ?? '').split(/\s+/).filter(Boolean));
const hasClass = (host: HTMLElement, cls: string): boolean =>
  Array.from(host.querySelectorAll<HTMLElement>('*')).some((e) => e.classList.contains(cls));

/** One control by the name its primitive renders: IconButton carries `aria-label`, Button carries text. */
const buttonByLabel = (scope: HTMLElement, name: string): HTMLElement => {
  const el = Array.from(scope.querySelectorAll<HTMLElement>('button'))
    .find((b) => b.getAttribute('aria-label') === name || (b.textContent ?? '').trim() === name);
  if (!el) throw new Error(`no button named "${name}"`);
  return el;
};

const click = async (el: Element): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};
const press = async (el: Element, key: string, init: KeyboardEventInit = {}): Promise<KeyboardEvent> => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  await act(async () => { el.dispatchEvent(e); });
  return e;
};
/** React 19's value tracker de-duplicates a plain `el.value = text`, so the value goes in through the
 *  prototype setter and the `input` event is dispatched -- the component actually observes the change. */
const setValue = async (el: HTMLTextAreaElement, text: string): Promise<void> => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};
const focusIn = async (el: HTMLElement): Promise<void> => {
  await act(async () => {
    el.focus();
    el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  });
};
const withFrame = async (env: Env, args: Record<string, unknown>, body: (m: Mounted) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
};

// -- the data the contract's own fixtures build: a ChatMessage and its AgentStep tool calls ------------
type StepShape = {
  id: string; label: string; state: string; output?: string; children?: StepShape[];
  toolCall?: { name: string; args?: unknown; result?: unknown }; error?: string | null;
};
type Actor = { id: string; name: string; avatar?: string | null };
type Msg = {
  id: string; author: Actor; timestamp: string; body: string; role: 'user' | 'assistant';
  unread?: boolean; quote?: string | null; state?: string | null; error?: string | null; steps?: StepShape[];
};
const DANA: Actor = { id: 'dana', name: 'Dana Alves', avatar: null };
const COPILOT: Actor = { id: 'copilot', name: 'Copilot', avatar: null };
const mkStep = (id: string, name: string, state: string, extra: Partial<StepShape> = {}): StepShape => ({
  id, label: name, state, output: '', children: [],
  toolCall: { name, args: {}, result: state === 'succeeded' ? 'ok' : null },
  error: state === 'failed' ? 'upstream 502' : null, ...extra,
});
const msg = (id: string, author: Actor, body: string, timestamp: string, extra: Partial<Msg> = {}): Msg => ({
  id, author, body, timestamp, role: author.id === DANA.id ? 'user' : 'assistant',
  unread: false, quote: null, state: null, error: null, steps: [], ...extra,
});

const TS1 = '2026-03-04T09:15:00.000Z';
const TS2 = '2026-03-04T09:15:20.000Z';
const THREE = [mkStep('s1', 'search_records', 'succeeded'), mkStep('s2', 'fetch_history', 'succeeded'), mkStep('s3', 'summarise', 'succeeded')];
const MESSAGES: Msg[] = [
  msg('u1', DANA, 'Which invoices are still open for January?', TS1),
  msg('a1', COPILOT, 'Fourteen invoices are open, totalling 182,400.00.', TS2, { steps: THREE, quote: 'Which invoices are still open for January?' }),
];
const THREAD = { threadId: 'case-4821', messageCount: 2, awaitingReply: false, lastError: null };
const BASE: Record<string, unknown> = { id: 'ct-base', messages: MESSAGES, threadState: THREAD };

const W = {
  send: defaultMessage('chat-thread', 'send'),
  stop: defaultMessage('chat-thread', 'stop'),
  retry: defaultMessage('chat-thread', 'retry'),
  followUp: defaultMessage('chat-thread', 'followUp'),
};
const TEMPLATES = ['ui:chat:steps:<thread id>', 'ui:chat:read:<thread id>'];

export const steps: Record<string, Step> = {
  // {"when":"two instances share id","observe":"they read and write the same steps and read values"}
  'chat-thread:2:prop:id': async (_c: Case, env: Env) => {
    localStorage.clear();
    const msgs = [
      msg('u1', DANA, 'Ask one.', TS1),
      msg('a1', COPILOT, 'Answer one.', TS2, { unread: true, steps: [mkStep('s1', 'one', 'succeeded'), mkStep('s2', 'two', 'succeeded')] }),
    ];
    const STEPS_KEY = 'ui:chat:steps:shared';
    const READ_KEY = 'ui:chat:read:shared';

    // Instance A: it writes the shared step set when a disclosure is toggled ...
    const a = await env.mount({ id: 'shared', messages: msgs });
    try {
      await click(buttonByLabel(a.host, defaultMessage('chat-thread', 'expand')));
      const stored = JSON.parse(localStorage.getItem(STEPS_KEY) ?? 'null') as unknown;
      expect(Array.isArray(stored), `the toggle did not write the shared step key ${STEPS_KEY}`).toBe(true);
      expect(stored as string[]).toContain('s1');
      // ... and the shared read mark when the transcript takes focus.
      await focusIn(part(a.host, 'body'));
      const mark = JSON.parse(localStorage.getItem(READ_KEY) ?? 'null') as unknown;
      expect(typeof mark, `focusing the transcript did not write ${READ_KEY}`).toBe('string');
      expect(Number.isFinite(Date.parse(mark as string))).toBe(true);
      expect(a.host.querySelector('.ds-unread-beacon'), 'the read mark did not clear the unread row in A').toBeNull();
    } finally { await a.unmount(); }

    // Instance B: the same id reads BOTH values back.
    const b = await env.mount({ id: 'shared', messages: msgs });
    try {
      const summary = b.host.ownerDocument.getElementById('shared-s1-result');
      expect(summary, 'B read no restored step set').toBeTruthy();
      expect((summary as HTMLElement).hasAttribute('hidden'), 'B did not read the shared step set').toBe(false);
      expect(b.host.querySelector('.ds-unread-beacon'), 'B did not read the shared read value').toBeNull();
    } finally { await b.unmount(); }

    // A different id shares neither value.
    const c = await env.mount({ id: 'other', messages: msgs });
    try {
      const summary = c.host.ownerDocument.getElementById('other-s1-result') ?? c.host.querySelector('[data-part="summary"]');
      expect((summary as HTMLElement).hasAttribute('hidden'), 'a different id read another thread\'s step set').toBe(true);
      expect(c.host.querySelector('.ds-unread-beacon'), 'a different id read another thread\'s read value').not.toBeNull();
    } finally { await c.unmount(); }
    localStorage.clear();
  },

  // {"when":"a message is appended","observe":"a new row is appended to the log and announced politely"}
  'chat-thread:2:prop:messages': async (_c: Case, env: Env) => {
    const m1 = msg('m1', DANA, 'First turn.', TS1);
    const m2 = msg('m2', COPILOT, 'Second turn.', TS2);
    await withFrame(env, { id: 'ct-msgs', messages: [m1] }, (m) => {
      expect(parts(m.host, 'row').length).toBe(1);
    });
    await withFrame(env, { id: 'ct-msgs', messages: [m1, m2] }, (m) => {
      const rows = parts(m.host, 'row');
      expect(rows.length, 'an appended message did not add a row to the log').toBe(2);
      expect(rows[1]!.getAttribute('data-row-id')).toBe('m2');
      const log = part(m.host, 'body');
      expect(log.getAttribute('role')).toBe('log');
      expect(log.getAttribute('aria-live'), 'the log is not announced politely').toBe('polite');
      expect(log.getAttribute('aria-relevant') ?? '').toContain('additions');
      // Both turns live in the one log, in order.
      expect(rows.every((r) => log.contains(r))).toBe(true);
    });
  },

  // {"when":"streaming is true","observe":"the last assistant row is partial with a trailing caret and the composer's send control becomes Stop"}
  'chat-thread:2:prop:streaming': async (_c: Case, env: Env) => {
    await withFrame(env, { id: 'ct-stream', messages: MESSAGES, threadState: THREAD, streaming: false }, (m) => {
      expect(buttonByLabel(m.host, W.send).getAttribute('aria-label'), 'at rest the composer is not Send').toBe(W.send);
    });
    await withFrame(env, { id: 'ct-stream', messages: MESSAGES, threadState: THREAD, streaming: true }, (m) => {
      const tail = rowById(m.host, 'a1');
      expect(tail.getAttribute('aria-busy'), 'the streaming tail row is not partial').toBe('true');
      expect(hasClass(tail, 'ds-caret'), 'the partial row carries no trailing caret').toBe(true);
      const action = part(m.host, 'composer-action');
      expect(action.getAttribute('aria-label'), 'the streaming send control did not become Stop').toBe(W.stop);
    });
  },

  // {"when":"streamSteps contains a step whose ToolCall status is failed","observe":"that step renders its error text and a retry control in the row's toolbar"}
  'chat-thread:2:prop:streamSteps': async (_c: Case, env: Env) => {
    const sf = mkStep('sf', 'fetch_accounts', 'failed');
    await withFrame(env, { id: 'ct-stream-steps', streaming: true, messages: [MESSAGES[0]!, { ...MESSAGES[1]!, steps: [] }], streamSteps: [sf] }, (m) => {
      const step = part(m.host, 'step');
      const error = step.querySelector<HTMLElement>('[data-part="error"]');
      expect(error, 'the failed stream step renders no error text').toBeTruthy();
      expect(error!.textContent).toContain('upstream 502');
      const retry = buttonByLabel(step, W.retry);
      expect(retry, 'the failed stream step offers no retry control').toBeTruthy();
    });
  },

  // {"when":"threadState.awaitingReply is true","observe":"the composer stays enabled and the tail row renders partial"}
  'chat-thread:2:prop:threadState': async (_c: Case, env: Env) => {
    await withFrame(env, { id: 'ct-awaiting', messages: MESSAGES, threadState: { ...THREAD, awaitingReply: true } }, (m) => {
      const control = part(m.host, 'control') as HTMLTextAreaElement;
      expect(control.disabled, 'the composer is disabled while awaiting a reply').toBe(false);
      expect(tokenSet(rootOf(m.host), 'data-state').has('partial'), 'the awaiting thread does not carry partial').toBe(true);
      const tail = rowById(m.host, 'a1');
      expect(tail.getAttribute('aria-busy'), 'the tail row does not render partial').toBe('true');
      expect(hasClass(tail, 'ds-caret')).toBe(true);
    });
  },

  // {"when":"readOnly is true","observe":"the composer is replaced by a static notice and no send control is present"}
  'chat-thread:2:prop:readOnly': async (_c: Case, env: Env) => {
    await withFrame(env, { id: 'ct-read-only', messages: MESSAGES, threadState: THREAD, readOnly: true }, (m) => {
      expect(parts(m.host, 'control').length, 'the read-only frame still renders a composer control').toBe(0);
      expect(parts(m.host, 'composer-action').length, 'the read-only frame still renders a send control').toBe(0);
      const notice = part(m.host, 'notice');
      expect(notice.hasAttribute('hidden'), 'the read-only notice is not shown').toBe(false);
      expect(tokenSet(rootOf(m.host), 'data-state').has('read-only')).toBe(true);
    });
  },

  // {"via":"submit","on":"control"}
  'chat-thread:2:event:onSend': async (_c: Case, env: Env) => {
    const sent: string[] = [];
    await withFrame(env, { id: 'ct-send', messages: MESSAGES, threadState: THREAD, onSend: (t: string) => sent.push(t) }, async (m) => {
      const control = part(m.host, 'control') as HTMLTextAreaElement;
      await setValue(control, 'Status please');
      await press(control, 'Enter');
      expect(sent, 'submitting the control did not emit onSend').toEqual(['Status please']);
    });
  },

  // {"via":"submit","on":"row"}
  'chat-thread:2:event:onQuestion': async (_c: Case, env: Env) => {
    const asked: Array<{ messageId: string; text: string }> = [];
    await withFrame(env, { id: 'ct-question', messages: MESSAGES, threadState: THREAD, onQuestion: (p: { messageId: string; text: string }) => asked.push(p) }, async (m) => {
      const row = rowById(m.host, 'a1');
      await click(buttonByLabel(row, W.followUp));
      expect(asked, 'the row submit did not emit onQuestion').toEqual([{ messageId: 'a1', text: 'Fourteen invoices are open, totalling 182,400.00.' }]);
    });
  },

  // {"via":"activate","on":"toolbar"}
  'chat-thread:2:event:onRetry': async (_c: Case, env: Env) => {
    const retried: string[] = [];
    const failed = [msg('a1', COPILOT, 'Could not reach the ledger.', TS2, { state: 'failed', error: 'upstream 502' })];
    await withFrame(env, { id: 'ct-retry', messages: failed, threadState: THREAD, onRetry: (id: string) => retried.push(id) }, async (m) => {
      const toolbar = part(rowById(m.host, 'a1'), 'toolbar');
      await click(buttonByLabel(toolbar, W.retry));
      expect(retried, 'activating the row toolbar retry did not emit onRetry').toEqual(['a1']);
    });
  },

  // {"via":"activate","on":"toolbar"}
  'chat-thread:2:event:onStop': async (_c: Case, env: Env) => {
    const stopped: string[] = [];
    await withFrame(env, { id: 'ct-stop', messages: MESSAGES, threadState: THREAD, streaming: true, onStop: (id: string) => stopped.push(id) }, async (m) => {
      const toolbar = part(rowById(m.host, 'a1'), 'toolbar');
      await click(buttonByLabel(toolbar, W.stop));
      expect(stopped, 'activating the row toolbar stop did not emit onStop').toEqual(['a1']);
    });
  },

  // {"element":"div","multiplicity":"one"}
  'chat-thread:2:part:header': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = directParts(rootOf(m.host), 'header');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName.toLowerCase()).toBe('div');
    });
  },

  // {"element":"div[role=log]","multiplicity":"one"}
  'chat-thread:2:part:body': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = directParts(rootOf(m.host), 'body');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName.toLowerCase()).toBe('div');
      expect(list[0]!.getAttribute('role')).toBe('log');
    });
  },

  // {"part":"body","element":"div[role=log]","attr":"role=log"}
  'chat-thread:2:attr:body[role=log]': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      expect(part(m.host, 'body').getAttribute('role')).toBe('log');
    });
  },

  // {"element":"li","multiplicity":"many"}
  'chat-thread:2:part:row': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'row');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'li')).toBe(true);
    });
  },

  // {"element":"span","multiplicity":"many"}
  'chat-thread:2:part:author': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'author');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'span')).toBe(true);
    });
  },

  // {"element":"time","multiplicity":"many"}
  'chat-thread:2:part:timestamp': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'timestamp');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'time')).toBe(true);
    });
  },

  // {"element":"p","multiplicity":"many"}
  'chat-thread:2:part:body-text': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'body-text');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'p')).toBe(true);
    });
  },

  // {"element":"li","multiplicity":"many"}
  'chat-thread:2:part:step': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'step');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'li')).toBe(true);
    });
  },

  // {"element":"div","multiplicity":"many"}
  'chat-thread:2:part:toolbar': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'toolbar');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'div')).toBe(true);
    });
  },

  // {"element":"div","multiplicity":"many"}
  'chat-thread:2:part:summary': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'summary');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'div')).toBe(true);
    });
  },

  // {"element":"textarea","multiplicity":"one"}
  'chat-thread:2:part:control': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'control');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName.toLowerCase()).toBe('textarea');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'chat-thread:2:part:state': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'state');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'span')).toBe(true);
    });
  },

  // {"element":"span","multiplicity":"many"}
  'chat-thread:2:part:error': async (_c: Case, env: Env) => {
    const failed = [msg('a1', COPILOT, 'Broke.', TS2, { state: 'failed', error: 'upstream 502', steps: [mkStep('f1', 'fetch_history', 'failed')] })];
    await withFrame(env, { id: 'ct-error', messages: failed, threadState: THREAD }, (m) => {
      const list = parts(m.host, 'error');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'span')).toBe(true);
    });
  },

  // {"element":"div","multiplicity":"one"}
  'chat-thread:2:part:empty': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'empty');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName.toLowerCase()).toBe('div');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'chat-thread:2:part:skeleton': async (_c: Case, env: Env) => {
    // The frame draws its own skeleton band; the composed Skeleton primitives inside it also carry a
    // `skeleton` part, so this reads the frame's OWN direct child.
    await withFrame(env, env.args, (m) => {
      const list = directParts(rootOf(m.host), 'skeleton');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName.toLowerCase()).toBe('div');
    });
  },

  // {"element":"button","multiplicity":"many"}
  'chat-thread:2:part:summary-chip': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'summary-chip');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'button')).toBe(true);
    });
  },

  // {"element":"button","multiplicity":"one"}
  'chat-thread:2:part:composer-action': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'composer-action');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName.toLowerCase()).toBe('button');
    });
  },

  // {"element":"button","multiplicity":"many"}
  'chat-thread:2:part:row-action': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'row-action');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'button')).toBe(true);
    });
  },

  // {"element":"button","multiplicity":"many"}
  'chat-thread:2:part:step-action': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'step-action');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'button')).toBe(true);
    });
  },

  // {"element":"div","multiplicity":"one"}
  'chat-thread:2:part:notice': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'notice');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName.toLowerCase()).toBe('div');
    });
  },

  // {"element":"p","multiplicity":"many"}
  'chat-thread:2:part:quote': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'quote');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'p')).toBe(true);
    });
  },

  // {"element":"span","multiplicity":"many"}
  'chat-thread:2:part:avatar': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const list = parts(m.host, 'avatar');
      expect(list.length).toBeGreaterThanOrEqual(1);
      expect(list.every((e) => e.tagName.toLowerCase() === 'span')).toBe(true);
    });
  },

  // null -- the partial state is carried by the streaming frame.
  'chat-thread:2:state:partial': async (_c: Case, env: Env) => {
    await withFrame(env, { id: 'st-partial', messages: MESSAGES, threadState: THREAD, streaming: true }, (m) => {
      expect(tokenSet(rootOf(m.host), 'data-state').has('partial')).toBe(true);
    });
  },

  // null -- the running state is carried while a stream step is in flight.
  'chat-thread:2:state:running': async (_c: Case, env: Env) => {
    const args = { id: 'st-running', streaming: true, messages: [msg('a1', COPILOT, 'Working…', TS2, { steps: [] })], streamSteps: [mkStep('live', 'write_plan', 'running')] };
    await withFrame(env, args, (m) => {
      expect(tokenSet(rootOf(m.host), 'data-state').has('running')).toBe(true);
    });
  },

  // null -- the failed state is carried by a turn whose send died.
  'chat-thread:2:state:failed': async (_c: Case, env: Env) => {
    const failed = [msg('a1', COPILOT, 'Broke.', TS2, { state: 'failed', error: 'upstream 502' })];
    await withFrame(env, { id: 'st-failed', messages: failed, threadState: THREAD }, (m) => {
      expect(tokenSet(rootOf(m.host), 'data-state').has('failed')).toBe(true);
    });
  },

  // null -- the unread state is carried until the read mark catches the row.
  'chat-thread:2:state:unread': async (_c: Case, env: Env) => {
    localStorage.clear();
    const unread = [msg('a1', COPILOT, 'New answer.', TS2, { unread: true })];
    await withFrame(env, { id: 'st-unread', messages: unread, threadState: THREAD }, (m) => {
      expect(tokenSet(rootOf(m.host), 'data-state').has('unread')).toBe(true);
    });
    localStorage.clear();
  },

  // null -- the summarized state is carried by a collapsed multi-step turn.
  'chat-thread:2:state:summarized': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      expect(tokenSet(rootOf(m.host), 'data-state').has('summarized')).toBe(true);
    });
  },

  // null -- the read-only state is carried while readOnly is true.
  'chat-thread:2:state:read-only': async (_c: Case, env: Env) => {
    await withFrame(env, { id: 'st-read-only', messages: MESSAGES, threadState: THREAD, readOnly: true }, (m) => {
      expect(tokenSet(rootOf(m.host), 'data-state').has('read-only')).toBe(true);
    });
  },

  // null -- the loading state is the wait before the first row of a streaming thread.
  'chat-thread:2:state:loading': async (_c: Case, env: Env) => {
    await withFrame(env, { id: 'st-loading', messages: [], streaming: true }, (m) => {
      expect(tokenSet(rootOf(m.host), 'data-state').has('loading')).toBe(true);
    });
  },

  // null -- the empty state is a thread with no messages and nothing streaming.
  'chat-thread:2:state:empty': async (_c: Case, env: Env) => {
    await withFrame(env, { id: 'st-empty', messages: [] }, (m) => {
      expect(tokenSet(rootOf(m.host), 'data-state').has('empty')).toBe(true);
    });
  },

  // {"template":"ui:chat:steps:<thread id>","interpolate":"id"}
  'chat-thread:2:key:ui:chat:steps:<thread id>': async (_c: Case, env: Env) => {
    localStorage.clear();
    const key = TEMPLATES[0]!.replace('<thread id>', 'thread-9');
    localStorage.setItem(key, JSON.stringify(['s1']));
    const msgs = [msg('a1', COPILOT, 'Answer.', TS2, { steps: [mkStep('s1', 'one', 'succeeded'), mkStep('s2', 'two', 'succeeded')] })];
    await withFrame(env, { id: 'thread-9', messages: msgs }, (m) => {
      const summary = m.host.ownerDocument.getElementById('thread-9-s1-result');
      expect(summary, `the thread did not read its key ${key} (interpolating the id)`).toBeTruthy();
      expect((summary as HTMLElement).hasAttribute('hidden'), 'the restored step set did not open the disclosure').toBe(false);
    });
    localStorage.clear();
  },

  // {"template":"ui:chat:read:<thread id>","interpolate":"id"}
  'chat-thread:2:key:ui:chat:read:<thread id>': async (_c: Case, env: Env) => {
    localStorage.clear();
    const key = TEMPLATES[1]!.replace('<thread id>', 'thread-9');
    // A mark ahead of the row's own timestamp clears the unread marker (the frame stores it JSON-encoded).
    localStorage.setItem(key, JSON.stringify('2030-01-01T00:00:00.000Z'));
    const unread = [msg('a1', COPILOT, 'New answer.', TS2, { unread: true })];
    await withFrame(env, { id: 'thread-9', messages: unread }, (m) => {
      expect(m.host.querySelector('.ds-unread-beacon'), `the thread did not read its key ${key}`).toBeNull();
    });
    await withFrame(env, { id: 'thread-other', messages: unread }, (m) => {
      expect(m.host.querySelector('.ds-unread-beacon'), 'a different id read another thread\'s read value').not.toBeNull();
    });
    localStorage.clear();
  },

  // "log" -- the transcript is the declared log region.
  'chat-thread:2:a11y:role': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      expect(part(m.host, 'body').getAttribute('role')).toBe('log');
    });
  },

  // "sends the composer's draft on a hardware keyboard only; on a touch keyboard Enter inserts a newline and the send composer-action sends"
  'chat-thread:2:keyboard:Enter': async (_c: Case, env: Env) => {
    const sent: string[] = [];
    await withFrame(env, { id: 'kb-enter', messages: MESSAGES, threadState: THREAD, onSend: (t: string) => sent.push(t) }, async (m) => {
      const control = part(m.host, 'control') as HTMLTextAreaElement;
      // The touch keyboard's send affordance is on the control itself.
      expect(control.getAttribute('enterkeyhint'), 'the control carries no touch-keyboard send hint').toBe('send');
      // A hardware Enter sends the draft.
      await setValue(control, 'Status please');
      const e = await press(control, 'Enter');
      expect(e.defaultPrevented, 'a hardware Enter did not submit').toBe(true);
      expect(sent).toEqual(['Status please']);
      // The send composer-action is the touch route and sends too.
      await setValue(control, 'And the owners');
      await click(part(m.host, 'composer-action'));
      expect(sent).toEqual(['Status please', 'And the owners']);
    });
  },

  // "inserts a newline in the composer"
  'chat-thread:2:keyboard:Shift+Enter': async (_c: Case, env: Env) => {
    let calls = 0;
    await withFrame(env, { id: 'kb-shift', messages: MESSAGES, threadState: THREAD, onSend: () => { calls += 1; } }, async (m) => {
      const control = part(m.host, 'control') as HTMLTextAreaElement;
      await setValue(control, 'line one');
      const e = await press(control, 'Enter', { shiftKey: true });
      expect(calls, 'Shift+Enter sent the draft instead of inserting a newline').toBe(0);
      expect(e.defaultPrevented, 'Shift+Enter was prevented, so no newline can be inserted').toBe(false);
    });
  },

  // "stops a streaming answer"
  'chat-thread:2:keyboard:Escape': async (_c: Case, env: Env) => {
    const stopped: string[] = [];
    await withFrame(env, { id: 'kb-escape', messages: MESSAGES, threadState: THREAD, streaming: true, onStop: (id: string) => stopped.push(id) }, async (m) => {
      const e = await press(part(m.host, 'control'), 'Escape');
      expect(e.defaultPrevented, 'Escape did not stop the stream').toBe(true);
      expect(stopped, 'Escape did not emit onStop for the streaming turn').toEqual(['a1']);
    });
  },

  // "moves between the composer, the message toolbars and the tool-step disclosures"
  'chat-thread:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withFrame(env, BASE, async (m) => {
      // Open the step list so its disclosures are visible tab stops.
      await click(part(m.host, 'summary-chip'));
      const control = part(m.host, 'control');
      expect(control.tabIndex, 'the composer is not a tab stop').toBeGreaterThanOrEqual(0);

      const stepActions = parts(m.host, 'step-action');
      expect(stepActions.length, 'no tool-step disclosure is a tab stop').toBeGreaterThanOrEqual(1);
      for (const b of stepActions) {
        expect(b.closest('[hidden]'), 'a tool-step disclosure is inside a hidden subtree').toBeNull();
        expect(b.tabIndex, 'a tool-step disclosure is not a tab stop').toBeGreaterThanOrEqual(0);
        expect((b as HTMLButtonElement).disabled).toBe(false);
      }

      const rowActions = Array.from(m.host.querySelectorAll<HTMLElement>('[data-part="toolbar"] [data-part="row-action"]'));
      expect(rowActions.length, 'no message-toolbar control is a tab stop').toBeGreaterThanOrEqual(1);
      for (const b of rowActions) {
        expect(b.closest('[hidden]'), 'a message-toolbar control is inside a hidden subtree').toBeNull();
        expect(b.tabIndex, 'a message-toolbar control is not a tab stop').toBeGreaterThanOrEqual(0);
      }
    });
  },

  // "recalls the previous question when the composer is empty"
  'chat-thread:2:keyboard:ArrowUp': async (_c: Case, env: Env) => {
    const sent: string[] = [];
    await withFrame(env, { id: 'kb-arrow', messages: MESSAGES, threadState: THREAD, onSend: (t: string) => sent.push(t) }, async (m) => {
      const control = part(m.host, 'control') as HTMLTextAreaElement;
      await setValue(control, 'First question');
      await press(control, 'Enter');            // sends, and empties the composer's draft
      await press(control, 'Enter');            // an empty composer sends nothing
      expect(sent, 'the composer was not empty after sending').toEqual(['First question']);
      await press(control, 'ArrowUp');          // recalls the previous question
      await press(control, 'Enter');            // and the recalled text sends again
      expect(sent, 'ArrowUp did not recall the previous question').toEqual(['First question', 'First question']);
    });
  },

  // "the composer"
  'chat-thread:2:focus:entry': async (_c: Case, env: Env) => {
    await withFrame(env, { id: 'focus-entry', messages: MESSAGES, threadState: THREAD }, async (m) => {
      // The composer is the frame's entry control: a reachable tab stop that takes focus when focused.
      const control = part(m.host, 'control');
      expect(control.tabIndex, 'the composer is not a reachable entry control').toBeGreaterThanOrEqual(0);
      await focusIn(control);
      expect(m.host.ownerDocument.activeElement, 'the composer does not take entry focus').toBe(control);
    });
  },

  // "the composer after a message action"
  'chat-thread:2:focus:return': async (_c: Case, env: Env) => {
    await withFrame(env, { id: 'focus-return', messages: MESSAGES, threadState: THREAD }, async (m) => {
      const control = part(m.host, 'control');
      const row = rowById(m.host, 'a1');
      await click(buttonByLabel(row, W.followUp));
      expect(m.host.ownerDocument.activeElement, 'focus did not return to the composer after a message action').toBe(control);
    });
  },

  // null -- the partial state's motion is the streaming caret.
  'chat-thread:2:motion:partial': async (_c: Case, env: Env) => {
    await withFrame(env, { id: 'mo-partial', messages: MESSAGES, threadState: THREAD, streaming: true }, (m) => {
      const tail = rowById(m.host, 'a1');
      expect(hasClass(tail, 'ds-caret'), 'the partial frame carries no streaming caret').toBe(true);
    });
  },

  // null -- the running state's motion is the spinning step glyph and its indeterminate bar.
  'chat-thread:2:motion:running': async (_c: Case, env: Env) => {
    const args = { id: 'mo-running', streaming: true, messages: [msg('a1', COPILOT, 'Working…', TS2, { steps: [] })], streamSteps: [mkStep('live', 'write_plan', 'running')] };
    await withFrame(env, args, (m) => {
      const step = part(m.host, 'step');
      const spinning = Array.from(step.querySelectorAll<HTMLElement>('*')).some((e) => e.classList.contains('ds-spin'));
      expect(spinning, 'the running step\'s glyph does not spin').toBe(true);
      expect(hasClass(step, 'ds-active-wash'), 'the running step carries no indeterminate bar').toBe(true);
    });
  },

  // "the streaming caret stops blinking and the tool step's indeterminate bar becomes static; text still appends"
  'chat-thread:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    const args = { id: 'mo-reduced', streaming: true, messages: [MESSAGES[0]!, { ...MESSAGES[1]!, steps: [], body: 'Still arriving' }], streamSteps: [mkStep('live', 'write_plan', 'running')] };
    await withFrame(env, args, (m) => {
      const tail = rowById(m.host, 'a1');
      // The streaming caret is present, and it hangs off real appended text.
      expect(hasClass(tail, 'ds-caret'), 'the streaming caret is missing').toBe(true);
      const bodyText = Array.from(tail.querySelectorAll<HTMLElement>('[data-part="body-text"]'))[0]!;
      expect(bodyText.textContent, 'text did not append beside the caret').toContain('Still arriving');
      // The running bar and its guarded spin are the motion the reduced-motion path makes static.
      expect(hasClass(m.host, 'ds-active-wash'), 'the tool step\'s indeterminate bar is missing').toBe(true);
      const step = part(m.host, 'step');
      const spinning = Array.from(step.querySelectorAll<HTMLElement>('*')).some((e) => e.classList.contains('ds-spin'));
      expect(spinning, 'the running glyph\'s spin is not behind the motion-safe guard').toBe(true);
      // Nothing the component authors carries a BARE motion utility: each is behind motion-safe.
      const MOTION = /^(animate-|transition$|transition-|scale-|translate-|rotate-)/;
      const authored = [rootOf(m.host), part(m.host, 'header'), part(m.host, 'body'), tail, part(m.host, 'toolbar')];
      const bare = authored.flatMap((el) => Array.from(el.classList)).filter((t) => !t.includes(':') && MOTION.test(t));
      expect(bare, `unguarded motion utility under reduced motion: ${bare.join(', ')}`).toEqual([]);
    });
  },

  // {"minW":44,"minH":44}
  'chat-thread:2:target:min': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      // 44px is --component-field-height; every icon-only control reads it on both axes.
      const floor = 'min-h-[var(--component-field-height)]';
      const width = 'min-w-[var(--component-field-height)]';
      const composer = part(m.host, 'composer-action');
      expect(composer.classList.contains(floor) && composer.classList.contains(width), 'the composer action does not declare the 44px floor').toBe(true);
      const stepAction = parts(m.host, 'step-action')[0]!;
      expect(stepAction.classList.contains(floor) && stepAction.classList.contains(width), 'a tool-step disclosure does not declare the 44px floor').toBe(true);
    });
  },

  // null -- the declared props are consumed, never spread onto the frame as attributes.
  'chat-thread:3:extra-props:ChatThread': async (_c: Case, env: Env) => {
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      expect(root.getAttribute('data-ui')).toBe('chat-thread');
      expect(root.getAttribute('data-part')).toBe('root');
      const PROPS = ['messages', 'streaming', 'streamsteps', 'threadstate', 'readonly'];
      for (const p of PROPS) expect(root.hasAttribute(p), `undeclared prop "${p}" leaked onto the root`).toBe(false);
      const HOOKS = ['data-ui', 'data-part', 'data-state'];
      const extraHooks = Array.from(root.attributes).map((a) => a.name).filter((n) => n.startsWith('data-') && !HOOKS.includes(n));
      expect(extraHooks, `undeclared data hook on the root: ${extraHooks.join(', ')}`).toEqual([]);
    });
  },

  // null -- every callback the component invokes while driven is one the contract declares.
  'chat-thread:3:extra-events:ChatThread': async (_c: Case, env: Env) => {
    const fired = new Set<string>();
    const spies = { onSend: () => fired.add('onSend'), onQuestion: () => fired.add('onQuestion'), onRetry: () => fired.add('onRetry'), onStop: () => fired.add('onStop') };

    // A frame that is not streaming: send, follow-up and retry.
    const failed = [msg('a1', COPILOT, 'Broke.', TS2, { state: 'failed', error: 'upstream 502' }), msg('a2', COPILOT, 'And another.')];
    await withFrame(env, { id: 'xtra-events', messages: failed, threadState: THREAD, ...spies }, async (m) => {
      const control = part(m.host, 'control') as HTMLTextAreaElement;
      await setValue(control, 'Hello');
      await press(control, 'Enter');
      await click(buttonByLabel(rowById(m.host, 'a2'), W.followUp));
      await click(buttonByLabel(part(rowById(m.host, 'a1'), 'toolbar'), W.retry));
      expect(fired).toEqual(new Set(['onSend', 'onQuestion', 'onRetry']));
    });

    // A streaming frame: stop.
    await withFrame(env, { id: 'xtra-events', messages: MESSAGES, threadState: THREAD, streaming: true, ...spies }, async (m) => {
      await click(buttonByLabel(part(rowById(m.host, 'a1'), 'toolbar'), W.stop));
      expect(fired).toEqual(new Set(['onSend', 'onQuestion', 'onRetry', 'onStop']));
    });
  },

  // null -- keys[] declares two templates; a driven run writes under those and no other key.
  'chat-thread:3:extra-keys:ChatThread': async (_c: Case, env: Env) => {
    localStorage.clear();
    const writes: string[] = [];
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) { writes.push(key); return real.call(this, key, value); };
    try {
      await withFrame(env, BASE, async (m) => {
        const control = part(m.host, 'control') as HTMLTextAreaElement;
        await setValue(control, 'Hello');
        await press(control, 'Enter');
        await focusIn(part(m.host, 'body'));
        await click(part(m.host, 'summary-chip'));
      });
    } finally { Storage.prototype.setItem = real; }
    const allowed = TEMPLATES.map((t) => t.replace('<thread id>', 'ct-base'));
    const undeclared = writes.filter((k) => !allowed.includes(k));
    expect(undeclared, `a driven run wrote an undeclared key: ${undeclared.join(', ')}`).toEqual([]);
    expect(writes.length, 'the run wrote no key at all').toBeGreaterThanOrEqual(1);
    localStorage.clear();
  },

  // {"kind":"inset","a":"header","b":"body"}
  'chat-thread:geometry:inset:header': async (_c: Case, env: Env) => {
    // Header and body are two full-bleed bands sharing ONE inset (`px-3`), so the two blocks align.
    await withFrame(env, env.args, (m) => {
      const header = part(m.host, 'header');
      const body = part(m.host, 'body');
      expect(header.classList.contains('px-3'), 'the header declares no shared inset').toBe(true);
      expect(body.classList.contains('px-3'), 'the body declares no shared inset').toBe(true);
    });
  },

  // {"kind":"scroll","a":"body"}
  'chat-thread:geometry:scroll:body': async (_c: Case, env: Env) => {
    // The body IS the declared scroll container (gesture ["scroll"]).
    await withFrame(env, env.args, (m) => {
      const body = part(m.host, 'body');
      expect(body.classList.contains('overflow-y-auto'), 'the body is not the scroll carrier').toBe(true);
      expect(body.classList.contains('min-h-0'), 'the scroll carrier declares no shrinkable height').toBe(true);
    });
  },

  // {"kind":"fill","a":"root"}
  'chat-thread:geometry:fill': async (_c: Case, env: Env) => {
    // sizing.mode "fill": the root takes the box it is given and hands its stack the full width.
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      expect(root.classList.contains('w-full'), 'the root does not declare the width it fills').toBe(true);
      expect(part(m.host, 'body').classList.contains('flex-1'), 'the transcript does not fill the root').toBe(true);
    });
  },

  // {"kind":"containing-block","a":"root"}
  'chat-thread:geometry:containing-block': async (_c: Case, env: Env) => {
    // The root is the containing block: positioned, in flow, and holding the sticky composer.
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      expect(root.classList.contains('relative'), 'the root is not the positioned containing block').toBe(true);
      expect(root.classList.contains('fixed') || root.classList.contains('absolute'), 'the root is taken out of flow').toBe(false);
      expect(root.contains(part(m.host, 'control')), 'the composer is not held inside the root').toBe(true);
    });
  },
};
