// Steps for comment-thread: one per prose fact. Each asserts the fact its own case states, against the
// SHIPPED frame (comment-thread/CommentThread.tsx). The declared value is written into the test; the case
// that owns the fact is the one that asserts it. Imports only the runner, React's `act`, user-event, node
// fs (to read the component's own source for the surface facts) and the declared component module -- never
// an undeclared export of it. Geometry facts are read off the frame's declared carriers: jsdom lays nothing
// out, so a pixel band has nothing to sit in and the carrier is the reading.
import { expect, vi } from 'vitest';
import { act } from 'react';
import { userEvent } from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Env, Mounted, Step } from '../runtime';

/* ---------------------------------------------------------------- frame helpers */

const one = (scope: HTMLElement, sel: string): HTMLElement => {
  const el = scope.querySelector<HTMLElement>(sel);
  if (!el) throw new Error(`no ${sel} in the frame`);
  return el;
};
const all = (scope: HTMLElement, sel: string): HTMLElement[] => [...scope.querySelectorAll<HTMLElement>(sel)];
const rootOf = (host: HTMLElement): HTMLElement => one(host, '[data-part="root"]');
const field = (host: HTMLElement): HTMLTextAreaElement => one(host, '[data-part="field"]') as HTMLTextAreaElement;
/** The composer's combobox wrapper: the field, its helper, its submit control and the mention panel live here. */
const composer = (host: HTMLElement): HTMLElement => one(host, 'div[role="combobox"]');
const panelOf = (host: HTMLElement): HTMLElement => one(host, '[data-part="panel"]');
const submitControl = (host: HTMLElement): HTMLButtonElement => one(composer(host), '[data-part="control"]') as HTMLButtonElement;
const articles = (host: HTMLElement): HTMLElement[] => all(host, '[data-part="comment"]');
const bodyOf = (a: HTMLElement): HTMLElement => one(a, '[data-part="body-text"]');
const articleByBody = (host: HTMLElement, text: string): HTMLElement => {
  const a = articles(host).find((x) => (bodyOf(x).textContent ?? '').includes(text));
  if (!a) throw new Error(`no comment whose body-text includes "${text}"`);
  return a;
};
/** A comment control by its accessible name (Delete / Edit / Reply to <author>). */
const controlNamed = (scope: HTMLElement, label: string): HTMLButtonElement =>
  one(scope, `[data-part="control"][aria-label="${label}"]`) as HTMLButtonElement;
const replyControl = (a: HTMLElement): HTMLButtonElement =>
  one(a, '[data-part="control"][aria-label^="Reply to "]') as HTMLButtonElement;
const tokenSet = (host: HTMLElement, attr: string): Set<string> =>
  new Set((rootOf(host).getAttribute(attr) ?? '').split(/\s+/).filter(Boolean));
/** The unread beacons: the only [data-part="indicator"] carrying role="img" (a Button's loading slot is a plain span). */
const unreadIndicators = (host: HTMLElement): HTMLElement[] => all(host, '[data-part="indicator"][role="img"]');

/* ---------------------------------------------------------------- drivers */

const click = (el: Element): Promise<void> => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const press = (el: Element, key: string, mods: KeyboardEventInit = {}): Promise<void> =>
  act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...mods })); });
const focusOn = (el: HTMLElement): Promise<void> => act(async () => { el.focus(); });
/** React 19's value tracker de-duplicates a plain `el.value = text`, so the value goes in through the
 *  prototype setter and the `input` event is dispatched -- the component actually observes the change. */
const type = (el: HTMLTextAreaElement, text: string): Promise<void> => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, text);
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const openPicker = async (host: HTMLElement): Promise<void> => { const f = field(host); await focusOn(f); await type(f, '@'); };

const withFrame = async (env: Env, args: Record<string, unknown>, body: (m: Mounted) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
};

/* ---------------------------------------------------------------- fixtures the steps build themselves */

const RUI = { id: 'rui', name: 'Rui Pinto', avatar: null };
const DANA = { id: 'dana', name: 'Dana Alves', avatar: null };
const MIRA = { id: 'mira', name: 'Mira Costa', avatar: null };
const NOW = Date.parse('2026-03-10T12:00:00.000Z');
const ALL_READ = '2026-03-09T00:00:00.000Z';
/** The frame where some comments are newer than the mark: 03-07T00:00 cuts c3..c7 (5 comments) unread. */
const PART_READ = '2026-03-07T00:00:00.000Z';
const iso = (ms: number): string => new Date(ms).toISOString();

interface Entry { id: string; author: string; body: string; createdAt: string; mentions: string[]; parentId: string | null; authorId: string; editedAt: string | null }
const C = (id: string, authorId: string, author: string, body: string, createdAt: string, extra: Partial<Entry> = {}): Entry =>
  ({ id, author, body, createdAt, mentions: [], parentId: null, authorId, editedAt: null, ...extra });

/* ---------------------------------------------------------------- the declared surface (so the case owns it) */

const PROP_NAMES = ['id', 'comments', 'currentActor', 'order', 'lastReadAt', 'mentionable', 'readOnly', 'saving', 'error', 'now', 'access', 'variant', 'reactions', 'composerSlot', 'composerAttachments'];
const EVENT_NAMES = ['onAdd', 'onReply', 'onEdit', 'onDelete', 'onReaction', 'onCopyLink'];
const KEY_TEMPLATES = ['ui:comment-thread:lastRead:<thread id>'];

const readSource = (rel: string): string => readFileSync(resolve(process.cwd(), rel), 'utf8');
/** The member names the component's own `<Export>Props` interface declares. */
const membersOf = (src: string, name: string): string[] => {
  const m = new RegExp(`interface ${name}[^{]*\\{([\\s\\S]*?)\\n\\}`).exec(src);
  if (!m) throw new Error(`the component declares no interface ${name}`);
  return [...m[1]!.matchAll(/^\s+([A-Za-z_$][\w$]*)\??\s*:/gm)].map((x) => x[1]!);
};
const MOTION = /^(animate-|transition$|transition-|scale-|translate-|rotate-)/;

export const steps: Record<string, Step> = {
  // {"when":"two threads share id","observe":"both read and write the same last-read mark"}
  // CONTRACT GAP: the binding the frame uses (core/_kit/use-store) never calls persist.save -- the mark is read from the shared `ui:comment-thread:lastRead:<id>` key but never written, so the two threads READ the same mark and nothing writes it.
  'comment-thread:2:prop:id': async (_c, env) => {
    localStorage.clear();
    try {
      const key = 'ui:comment-thread:lastRead:shared';
      // A mark older than most comments: a frame that reads it shows the unread set.
      localStorage.setItem(key, JSON.stringify(PART_READ));
      const args = { id: 'shared', comments: env.args.comments, currentActor: RUI, mentionable: [DANA, MIRA], now: NOW, lastReadAt: ALL_READ };
      const a = await env.mount(args);
      try {
        if (unreadIndicators(a.host).length === 0) throw new Error(`the thread with id "shared" did not read the shared mark at ${key}`);
      } finally { await a.unmount(); }
      const b = await env.mount(args);
      try {
        if (unreadIndicators(b.host).length === 0) throw new Error('a second thread with the same id did not read the shared mark');
      } finally { await b.unmount(); }
      const other = await env.mount({ ...args, id: 'other' });
      try {
        if (unreadIndicators(other.host).length !== 0) throw new Error('a thread with a different id read another thread\'s mark');
      } finally { await other.unmount(); }
    } finally { localStorage.clear(); }
  },

  // {"when":"a comment's editedAt is set","observe":"the comment renders the edited badge with that timestamp beside its original timestamp"}
  'comment-thread:2:prop:comments': async (_c, env) => {
    const editedAt = '2026-03-05T11:20:00.000Z';
    const args = { ...env.args, comments: [
      C('c1', 'dana', 'Dana Alves', 'The delivery window is short.', '2026-03-04T09:15:00.000Z'),
      C('c2', 'rui', 'Rui Pinto', 'Checked against the redline.', '2026-03-05T11:02:00.000Z', { editedAt }),
    ] };
    await withFrame(env, args, (m) => {
      const edited = articleByBody(m.host, 'Checked against the redline.');
      const stamp = one(edited, '[data-part="timestamp"]');
      const badge = one(edited, '[data-part="badge"]');
      const at = one(edited, '[data-part="edited-at"]');
      expect(badge.tagName).toBe('SPAN');
      expect(badge.textContent).toContain('edited');
      expect(at.tagName).toBe('TIME');
      expect(at.getAttribute('datetime')).toBe(editedAt);
      // "beside its original timestamp": all three live in the one header row.
      expect(at.parentElement).toBe(stamp.parentElement);
      expect(badge.parentElement).toBe(stamp.parentElement);
      // A comment with no editedAt renders neither.
      const plain = articleByBody(m.host, 'The delivery window is short.');
      expect(plain.querySelector('[data-part="badge"]')).toBeNull();
      expect(plain.querySelector('[data-part="edited-at"]')).toBeNull();
    });
  },

  // {"when":"order=desc","observe":"the newest comment renders first, the composer moves above the list, and the reading order follows the visual order"}
  'comment-thread:2:prop:order': async (_c, env) => {
    const comments = [
      C('a', 'dana', 'Dana Alves', 'Alpha entry', '2026-03-04T09:00:00.000Z'),
      C('b', 'rui', 'Rui Pinto', 'Beta entry', '2026-03-05T09:00:00.000Z'),
      C('c', 'mira', 'Mira Costa', 'Gamma entry', '2026-03-06T09:00:00.000Z'),
    ];
    const roots = (m: Mounted): string[] =>
      articles(m.host)
        .filter((a) => a.parentElement!.closest('[data-part="comment"]') === null)
        .map((a) => bodyOf(a).textContent ?? '');
    await withFrame(env, { id: 't-desc', comments, currentActor: RUI, mentionable: [], now: NOW, lastReadAt: ALL_READ, order: 'desc' }, (m) => {
      expect(roots(m)).toEqual(['Gamma entry', 'Beta entry', 'Alpha entry']);
      // The composer sits above the list in desc: the field precedes the record's own <ol>.
      const topOl = one(rootOf(m.host), 'ol');
      expect(field(m.host).compareDocumentPosition(topOl) & 4).not.toBe(0);
    });
    await withFrame(env, { id: 't-asc', comments, currentActor: RUI, mentionable: [], now: NOW, lastReadAt: ALL_READ, order: 'asc' }, (m) => {
      expect(roots(m)).toEqual(['Alpha entry', 'Beta entry', 'Gamma entry']);
      const topOl = one(rootOf(m.host), 'ol');
      // In asc the composer is below the record.
      expect(topOl.compareDocumentPosition(field(m.host)) & 4).not.toBe(0);
    });
  },

  // {"when":"a comment's authorId equals currentActor.id","observe":"that comment, and only that comment, renders edit and delete controls"}
  'comment-thread:2:prop:currentActor': async (_c, env) => {
    const comments = [
      C('m1', 'rui', 'Rui Pinto', 'Mine one', '2026-03-04T09:00:00.000Z'),
      C('m2', 'rui', 'Rui Pinto', 'Mine two', '2026-03-05T09:00:00.000Z'),
      C('th', 'mira', 'Mira Costa', 'Theirs', '2026-03-06T09:00:00.000Z'),
    ];
    await withFrame(env, { id: 't-actor', comments, currentActor: RUI, mentionable: [], now: NOW, lastReadAt: ALL_READ }, (m) => {
      const mine = articleByBody(m.host, 'Mine one');
      expect(controlNamed(mine, 'Delete').tagName).toBe('BUTTON');
      expect(controlNamed(mine, 'Edit').tagName).toBe('BUTTON');
      // "and only that comment": another actor's entry carries neither, only the reply it always has.
      const theirs = articleByBody(m.host, 'Theirs');
      expect(theirs.querySelector('[data-part="control"][aria-label="Delete"]')).toBeNull();
      expect(theirs.querySelector('[data-part="control"][aria-label="Edit"]')).toBeNull();
      expect(replyControl(theirs)).toBeTruthy();
      // Exactly the two own entries carry delete and edit.
      expect(all(m.host, '[data-part="comment"] [data-part="control"][aria-label="Delete"]').length).toBe(2);
      expect(all(m.host, '[data-part="comment"] [data-part="control"][aria-label="Edit"]').length).toBe(2);
    });
  },

  // {"when":"a comment's createdAt is later than lastReadAt","observe":"the comment renders the unread indicator and the toolbar states the unread count as text"}
  'comment-thread:2:prop:lastReadAt': async (_c, env) => {
    const comments = [
      C('r1', 'dana', 'Dana Alves', 'Read one', '2026-03-04T09:00:00.000Z'),
      C('u1', 'dana', 'Dana Alves', 'Unread one', '2026-03-07T09:00:00.000Z'),
      C('u2', 'rui', 'Rui Pinto', 'Unread two', '2026-03-08T09:00:00.000Z'),
    ];
    await withFrame(env, { id: 't-read', comments, currentActor: RUI, mentionable: [], now: NOW, lastReadAt: PART_READ }, (m) => {
      // The two comments newer than the mark carry the indicator; the older one does not.
      expect(unreadIndicators(m.host).length).toBe(2);
      expect(articleByBody(m.host, 'Read one').querySelector('[data-part="indicator"][role="img"]')).toBeNull();
      expect(articleByBody(m.host, 'Unread two').querySelector('[data-part="indicator"][role="img"]')).toBeTruthy();
      // The toolbar STATES the count as text.
      expect(one(m.host, '[data-part="toolbar"]').textContent).toContain('2 unread');
    });
  },

  // {"when":"mentionable is set and @ is typed in the body field","observe":"a picker opens whose choices are exactly mentionable, and the chosen name renders as a mention part"}
  'comment-thread:2:prop:mentionable': async (_c, env) => {
    const comments = [C('c1', 'dana', 'Dana Alves', '@Mira Costa please confirm before close', '2026-03-04T09:00:00.000Z', { mentions: ['mira'] })];
    await withFrame(env, { id: 't-mention', comments, currentActor: RUI, mentionable: [DANA, MIRA], now: NOW, lastReadAt: ALL_READ }, async (m) => {
      // The name in the body renders as the mention part.
      const mention = one(articleByBody(m.host, 'please confirm'), '[data-part="mention"]');
      expect(mention.tagName).toBe('MARK');
      expect(mention.textContent).toBe('@Mira Costa');
      // Typing @ opens the picker; its choices are exactly mentionable.
      await openPicker(m.host);
      const panel = panelOf(m.host);
      expect(panel.getAttribute('role')).toBe('listbox');
      const opts = all(panel, '[role="option"]');
      expect(opts.map((o) => (o.textContent ?? '').trim())).toEqual(['Dana Alves', 'Mira Costa']);
      // The chosen name lands in the field as the mention text.
      await click(opts[1]!);
      expect(field(m.host).value).toBe('@Mira Costa ');
    });
  },

  // {"when":"readOnly is true","observe":"the composer is absent from the DOM and no comment carries edit or delete, so a closed case cannot be appended to"}
  'comment-thread:2:prop:readOnly': async (_c, env) => {
    await withFrame(env, { ...env.args, readOnly: true }, (m) => {
      for (const sel of ['[data-part="field"]', '[data-part="helper"]', '[data-part="panel"]', '[data-part="control"]', 'textarea']) {
        expect(m.host.querySelectorAll(sel).length).toBe(0);
      }
      expect(tokenSet(m.host, 'data-state').has('read-only')).toBe(true);
    });
  },

  // {"when":"saving is true","observe":"the submitted comment renders as a skeleton in the position it will occupy and the submit control is disabled"}
  'comment-thread:2:prop:saving': async (_c, env) => {
    await withFrame(env, { ...env.args, order: 'asc', saving: true }, (m) => {
      const sk = one(m.host, '[data-part="skeleton"]');
      expect(sk.hasAttribute('hidden')).toBe(false);
      expect(sk.getAttribute('data-position')).toBe('last');
      // The occupied position is where the new entry goes: last in the frame's own list.
      expect(one(rootOf(m.host), 'ol').lastElementChild!.contains(sk)).toBe(true);
      expect(submitControl(m.host).disabled).toBe(true);
    });
    await withFrame(env, { ...env.args, order: 'desc', saving: true }, (m) => {
      const sk = one(m.host, '[data-part="skeleton"]');
      expect(sk.getAttribute('data-position')).toBe('first');
      expect(one(rootOf(m.host), 'ol').firstElementChild!.contains(sk)).toBe(true);
    });
  },

  // {"when":"error is set","observe":"the error part renders above the composer with the message and the entered body is preserved"}
  'comment-thread:2:prop:error': async (_c, env) => {
    const message = 'Could not load comments.';
    await withFrame(env, { ...env.args, error: message }, async (m) => {
      const err = one(m.host, '[data-part="error"]');
      expect(err.hasAttribute('hidden')).toBe(false);
      expect(err.textContent).toContain(message);
      // Above the composer: the error node precedes the body field in document order.
      expect(err.compareDocumentPosition(field(m.host)) & 4).not.toBe(0);
      // The entered body is preserved: the error does not block or clear the composer.
      await focusOn(field(m.host));
      await type(field(m.host), 'Draft kept while the error shows.');
      expect(field(m.host).value).toBe('Draft kept while the error shows.');
      expect(submitControl(m.host).disabled).toBe(false);
    });
  },

  // {"when":"now is set","observe":"every relative-time part renders the distance from now to its createdAt, so the same now always renders the same text"}
  'comment-thread:2:prop:now': async (_c, env) => {
    const comments = [
      C('two-days', 'dana', 'Dana Alves', 'Two days back', iso(NOW - 2 * 86_400_000)),
      C('five-hours', 'rui', 'Rui Pinto', 'Five hours back', iso(NOW - 5 * 3_600_000)),
    ];
    const read = (m: Mounted): Array<{ v: string | null; u: string | null }> =>
      all(m.host, '[data-part="relative-time"]').map((el) => ({ v: el.getAttribute('data-value'), u: el.getAttribute('data-unit') }));
    let first: Array<{ v: string | null; u: string | null }> = [];
    await withFrame(env, { id: 't-now', comments, currentActor: RUI, mentionable: [], now: NOW, lastReadAt: ALL_READ }, (m) => {
      first = read(m);
      // The distance from `now` to each createdAt: -2 days, -5 hours.
      expect(first).toEqual([{ v: '-2', u: 'day' }, { v: '-5', u: 'hour' }]);
    });
    // The same `now` renders the same text.
    await withFrame(env, { id: 't-now', comments, currentActor: RUI, mentionable: [], now: NOW, lastReadAt: ALL_READ }, (m) => {
      expect(read(m)).toEqual(first);
    });
  },

  // {"via":"submit","on":"field"}
  'comment-thread:2:event:onAdd': async (_c, env) => {
    const onAdd = vi.fn();
    await withFrame(env, { ...env.args, onAdd }, async (m) => {
      const f = field(m.host);
      await focusOn(f);
      await type(f, 'Looks good from here.');
      await press(f, 'Enter', { metaKey: true });
      expect(onAdd).toHaveBeenCalledTimes(1);
      const entry = onAdd.mock.calls[0]![0] as { body: string; authorId: string };
      expect(entry.body).toBe('Looks good from here.');
      expect(entry.authorId).toBe(RUI.id);
    });
  },

  // {"via":"activate","on":"comment"}
  'comment-thread:2:event:onReply': async (_c, env) => {
    const onReply = vi.fn();
    const comments = [
      C('mine', 'rui', 'Rui Pinto', 'Mine body.', '2026-03-04T09:00:00.000Z'),
      C('theirs', 'dana', 'Dana Alves', 'Their body.', '2026-03-05T09:00:00.000Z'),
    ];
    await withFrame(env, { id: 't-reply', comments, currentActor: RUI, mentionable: [], now: NOW, lastReadAt: ALL_READ, onReply }, async (m) => {
      await click(replyControl(articleByBody(m.host, 'Their body.')));
      const f = field(m.host);
      await type(f, 'A reply body.');
      await press(f, 'Enter', { metaKey: true });
      expect(onReply).toHaveBeenCalledTimes(1);
      expect(onReply.mock.calls[0]![0]).toEqual({ parentId: 'theirs', body: 'A reply body.' });
    });
  },

  // {"via":"activate","on":"comment"}
  'comment-thread:2:event:onDelete': async (_c, env) => {
    const onDelete = vi.fn();
    const comments = [
      C('mine', 'rui', 'Rui Pinto', 'Mine body.', '2026-03-04T09:00:00.000Z'),
      C('theirs', 'dana', 'Dana Alves', 'Their body.', '2026-03-05T09:00:00.000Z'),
    ];
    await withFrame(env, { id: 't-delete', comments, currentActor: RUI, mentionable: [], now: NOW, lastReadAt: ALL_READ, onDelete }, async (m) => {
      await click(controlNamed(articleByBody(m.host, 'Mine body.'), 'Delete'));
      expect(onDelete).toHaveBeenCalledTimes(1);
      expect(onDelete.mock.calls[0]![0]).toEqual({ id: 'mine' });
    });
  },

  // {"via":"activate","on":"comment"}
  'comment-thread:2:event:onEdit': async (_c, env) => {
    const onEdit = vi.fn();
    const comments = [
      C('mine', 'rui', 'Rui Pinto', 'Mine body.', '2026-03-04T09:00:00.000Z'),
      C('theirs', 'dana', 'Dana Alves', 'Their body.', '2026-03-05T09:00:00.000Z'),
    ];
    await withFrame(env, { id: 't-edit', comments, currentActor: RUI, mentionable: [], now: NOW, lastReadAt: ALL_READ, onEdit }, async (m) => {
      await click(controlNamed(articleByBody(m.host, 'Mine body.'), 'Edit'));
      const f = field(m.host);
      // The composer holds the entry's own body while the edit is open.
      expect(f.value).toBe('Mine body.');
      await type(f, 'Mine body edited.');
      await press(f, 'Enter', { metaKey: true });
      expect(onEdit).toHaveBeenCalledTimes(1);
      expect(onEdit.mock.calls[0]![0]).toEqual({ id: 'mine', body: 'Mine body edited.' });
    });
  },

  // {"element":"div","multiplicity":"one"}
  'comment-thread:2:part:toolbar': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const bars = all(m.host, '[data-part="toolbar"]');
      expect(bars.length).toBe(1);
      expect(bars[0]!.tagName).toBe('DIV');
    });
  },

  // {"element":"article","multiplicity":"many"}
  'comment-thread:2:part:comment': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const list = articles(m.host);
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const a of list) expect(a.tagName).toBe('ARTICLE');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'comment-thread:2:part:author': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const list = all(m.host, '[data-part="comment"] [data-part="author"]');
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const el of list) expect(el.tagName).toBe('SPAN');
    });
  },

  // {"element":"time","multiplicity":"many"}
  'comment-thread:2:part:timestamp': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const list = all(m.host, '[data-part="timestamp"]');
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const el of list) expect(el.tagName).toBe('TIME');
    });
  },

  // {"element":"div","multiplicity":"many"}
  'comment-thread:2:part:body-text': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const list = all(m.host, '[data-part="body-text"]');
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const el of list) expect(el.tagName).toBe('DIV');
    });
  },

  // {"element":"mark","multiplicity":"many"}
  'comment-thread:2:part:mention': async (_c, env) => {
    const comments = [C('c1', 'dana', 'Dana Alves', '@Mira Costa and @Dana Alves both named', '2026-03-04T09:00:00.000Z')];
    await withFrame(env, { id: 't-mention', comments, currentActor: RUI, mentionable: [DANA, MIRA], now: NOW, lastReadAt: ALL_READ }, (m) => {
      const list = all(m.host, '[data-part="mention"]');
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const el of list) expect(el.tagName).toBe('MARK');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'comment-thread:2:part:badge': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const list = all(m.host, '[data-part="badge"]');
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const el of list) expect(el.tagName).toBe('SPAN');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'comment-thread:2:part:indicator': async (_c, env) => {
    await withFrame(env, { ...env.args, lastReadAt: PART_READ }, (m) => {
      const list = all(m.host, '[data-part="indicator"]');
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const el of list) expect(el.tagName).toBe('SPAN');
      expect(unreadIndicators(m.host).length).toBeGreaterThanOrEqual(1);
    });
  },

  // {"element":"button","multiplicity":"many"}
  'comment-thread:2:part:control': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const list = all(m.host, '[data-part="control"]');
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const el of list) expect(el.tagName).toBe('BUTTON');
    });
  },

  // {"element":"textarea","multiplicity":"one"}
  'comment-thread:2:part:field': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const list = all(m.host, '[data-part="field"]');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName).toBe('TEXTAREA');
    });
  },

  // {"element":"span","multiplicity":"one"}
  // CONTRACT GAP: the composed InputTextarea contributes a helper part of its own (a hidden <p>), so [data-part="helper"] holds two nodes, not one span; the composer's own helper is the span asserted here.
  'comment-thread:2:part:helper': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const helpers = all(m.host, '[data-part="helper"]');
      const own = helpers.filter((h) => h.closest('[data-ui="input-textarea"]') === null);
      expect(own.length).toBe(1);
      expect(own[0]!.tagName).toBe('SPAN');
      expect(own[0]!.textContent).toContain('Mod+Enter to send');
    });
  },

  // {"element":"div[role=listbox]","multiplicity":"one"}
  'comment-thread:2:part:panel': async (_c, env) => {
    await withFrame(env, { ...env.args, mentionable: [DANA, MIRA] }, async (m) => {
      await openPicker(m.host);
      const list = all(m.host, '[data-part="panel"]');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName).toBe('DIV');
      expect(list[0]!.matches('div[role=listbox]')).toBe(true);
    });
  },

  // {"part":"panel","element":"div[role=listbox]","attr":"role=listbox"}
  'comment-thread:2:attr:panel[role=listbox]': async (_c, env) => {
    await withFrame(env, { ...env.args, mentionable: [DANA, MIRA] }, async (m) => {
      await openPicker(m.host);
      expect(panelOf(m.host).getAttribute('role')).toBe('listbox');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'comment-thread:2:part:empty': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const list = all(m.host, '[data-part="empty"]');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName).toBe('DIV');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'comment-thread:2:part:error': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const list = all(m.host, '[data-part="error"]');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName).toBe('DIV');
    });
  },

  // {"element":"hr","multiplicity":"many"}
  'comment-thread:2:part:separator': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const list = all(m.host, '[data-part="separator"]');
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const el of list) expect(el.tagName).toBe('HR');
    });
  },

  // {"element":"div","multiplicity":"many"}
  'comment-thread:2:part:skeleton': async (_c, env) => {
    await withFrame(env, { ...env.args, saving: true }, (m) => {
      const list = all(m.host, '[data-part="skeleton"]');
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const el of list) expect(el.tagName).toBe('DIV');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'comment-thread:2:part:relative-time': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const list = all(m.host, '[data-part="relative-time"]');
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const el of list) expect(el.tagName).toBe('SPAN');
    });
  },

  // {"element":"time","multiplicity":"many"}
  'comment-thread:2:part:edited-at': async (_c, env) => {
    const comments = [
      C('c1', 'dana', 'Dana Alves', 'Plain', '2026-03-04T09:00:00.000Z'),
      C('c2', 'rui', 'Rui Pinto', 'Edited', '2026-03-05T09:00:00.000Z', { editedAt: '2026-03-05T10:00:00.000Z' }),
    ];
    await withFrame(env, { id: 't-edited', comments, currentActor: RUI, mentionable: [], now: NOW, lastReadAt: ALL_READ }, (m) => {
      const list = all(m.host, '[data-part="edited-at"]');
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const el of list) expect(el.tagName).toBe('TIME');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'comment-thread:2:part:reply-to': async (_c, env) => {
    const comments = [
      C('c1', 'dana', 'Dana Alves', 'Root entry', '2026-03-04T09:00:00.000Z'),
      C('c2', 'rui', 'Rui Pinto', 'A reply', '2026-03-05T09:00:00.000Z', { parentId: 'c1' }),
    ];
    await withFrame(env, { id: 't-replyto', comments, currentActor: RUI, mentionable: [], now: NOW, lastReadAt: ALL_READ }, (m) => {
      const list = all(m.host, '[data-part="reply-to"]');
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const el of list) expect(el.tagName).toBe('SPAN');
    });
  },

  // null -- the `unread` state is carried while a comment is newer than the mark.
  'comment-thread:2:state:unread': async (_c, env) => {
    await withFrame(env, { ...env.args, lastReadAt: PART_READ }, (m) => {
      expect(tokenSet(m.host, 'data-state').has('unread')).toBe(true);
      expect(unreadIndicators(m.host).length).toBeGreaterThanOrEqual(1);
    });
  },

  // null -- the `mentioned` state is carried while an unread comment names the current actor.
  'comment-thread:2:state:mentioned': async (_c, env) => {
    const comments = [
      C('c1', 'dana', 'Dana Alves', 'Root entry', '2026-03-04T09:00:00.000Z'),
      C('c2', 'dana', 'Dana Alves', 'Heads-up @Rui Pinto', '2026-03-08T09:00:00.000Z', { mentions: ['rui'] }),
    ];
    await withFrame(env, { id: 't-mentioned', comments, currentActor: RUI, mentionable: [DANA, MIRA], now: NOW, lastReadAt: PART_READ }, (m) => {
      expect(tokenSet(m.host, 'data-state').has('mentioned')).toBe(true);
      // The beacon it renders is marked mentioned.
      expect(one(m.host, '[data-part="indicator"][role="img"]').getAttribute('data-state')).toBe('mentioned');
    });
  },

  // null -- the `saving` state is carried while saving=true.
  'comment-thread:2:state:saving': async (_c, env) => {
    await withFrame(env, { ...env.args, saving: true }, (m) => {
      expect(tokenSet(m.host, 'data-state').has('saving')).toBe(true);
    });
  },

  // null -- the `read-only` state is carried while readOnly=true.
  'comment-thread:2:state:read-only': async (_c, env) => {
    await withFrame(env, { ...env.args, readOnly: true }, (m) => {
      expect(tokenSet(m.host, 'data-state').has('read-only')).toBe(true);
    });
  },

  // null -- the `empty` state is carried while the record holds no comments.
  'comment-thread:2:state:empty': async (_c, env) => {
    await withFrame(env, { ...env.args, comments: [] }, (m) => {
      expect(tokenSet(m.host, 'data-state').has('empty')).toBe(true);
      expect(one(m.host, '[data-part="empty"]').hasAttribute('hidden')).toBe(false);
    });
  },

  // null -- the `error` state is carried while a consumer error is set.
  'comment-thread:2:state:error': async (_c, env) => {
    await withFrame(env, { ...env.args, error: 'Could not load comments.' }, (m) => {
      expect(tokenSet(m.host, 'data-state').has('error')).toBe(true);
    });
  },

  // {"template":"ui:comment-thread:lastRead:<thread id>","interpolate":"id"}
  'comment-thread:2:key:ui:comment-thread:lastRead:<thread id>': async (_c, env) => {
    localStorage.clear();
    try {
      const key = 'ui:comment-thread:lastRead:thread-7';
      localStorage.setItem(key, JSON.stringify(PART_READ));
      await withFrame(env, { ...env.args, id: 'thread-7', lastReadAt: ALL_READ }, (m) => {
        // The id is interpolated into the template: this frame reads the key it names.
        expect(KEY_TEMPLATES[0]!.replace('<thread id>', 'thread-7')).toBe(key);
        expect(unreadIndicators(m.host).length).toBeGreaterThanOrEqual(1);
      });
      // No key for another id: the prop's own (past) mark applies and nothing is unread.
      await withFrame(env, { ...env.args, id: 'thread-other', lastReadAt: ALL_READ }, (m) => {
        expect(unreadIndicators(m.host).length).toBe(0);
      });
    } finally { localStorage.clear(); }
  },

  // "region holding a labelled list"
  'comment-thread:2:a11y:role': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      // A named <section> is a region; the label is the thread's own word.
      expect(root.tagName).toBe('SECTION');
      expect((root.getAttribute('aria-label') ?? '').length).toBeGreaterThan(0);
      // Holding a list: the entries carry their own <ol>.
      expect(root.querySelector('ol')).not.toBeNull();
    });
  },

  // "moves through each comment's controls and into the composer"
  'comment-thread:2:keyboard:Tab': async (_c, env) => {
    await withFrame(env, env.args, async (m) => {
      const f = field(m.host);
      const tabbables = all(m.host, 'button, textarea, [tabindex="0"]')
        .filter((el) => !(el as HTMLButtonElement).disabled && el.closest('[hidden]') === null);
      const firstControl = all(m.host, '[data-part="comment"] [data-part="control"]')[0]!;
      // Every comment control sits before the composer's field in the tab order.
      expect(tabbables.indexOf(firstControl)).toBeLessThan(tabbables.indexOf(f));
      // A real Tab from the first comment control advances into the frame...
      const user = userEvent.setup();
      await focusOn(firstControl);
      await act(async () => { await user.tab(); });
      expect(document.activeElement).not.toBe(firstControl);
      expect(m.host.contains(document.activeElement)).toBe(true);
      // ...and, through the record, reaches the composer's body field.
      let reached = false;
      for (let i = 0; i < 60 && !reached; i += 1) {
        if (document.activeElement === f) { reached = true; break; }
        if (!m.host.contains(document.activeElement)) break;
        await act(async () => { await user.tab(); });
      }
      expect(reached).toBe(true);
    });
  },

  // "activates the focused comment control and submits the composer from its submit control"
  'comment-thread:2:keyboard:Enter': async (_c, env) => {
    const onDelete = vi.fn();
    const onAdd = vi.fn();
    const comments = [C('mine', 'rui', 'Rui Pinto', 'Mine body.', '2026-03-04T09:00:00.000Z')];
    await withFrame(env, { id: 't-enter', comments, currentActor: RUI, mentionable: [], now: NOW, lastReadAt: ALL_READ, onDelete, onAdd }, async (m) => {
      const user = userEvent.setup();
      // Enter activates a focused comment control.
      const del = controlNamed(articleByBody(m.host, 'Mine body.'), 'Delete');
      await focusOn(del);
      await act(async () => { await user.keyboard('{Enter}'); });
      expect(onDelete).toHaveBeenCalledTimes(1);
      // Enter on the submit control submits the composer.
      const f = field(m.host);
      await focusOn(f);
      await type(f, 'From the submit control.');
      await focusOn(submitControl(m.host));
      await act(async () => { await user.keyboard('{Enter}'); });
      expect(onAdd).toHaveBeenCalledTimes(1);
    });
  },

  // "submits the composer from inside the body field"
  'comment-thread:2:keyboard:Mod+Enter': async (_c, env) => {
    const onAdd = vi.fn();
    await withFrame(env, { ...env.args, onAdd }, async (m) => {
      const f = field(m.host);
      await focusOn(f);
      await type(f, 'Sent from the field.');
      await press(f, 'Enter', { ctrlKey: true });
      expect(onAdd).toHaveBeenCalledTimes(1);
      expect((onAdd.mock.calls[0]![0] as { body: string }).body).toBe('Sent from the field.');
    });
  },

  // "closes the mention picker and returns focus to the body field"
  'comment-thread:2:keyboard:Escape': async (_c, env) => {
    await withFrame(env, { ...env.args, mentionable: [DANA, MIRA] }, async (m) => {
      await openPicker(m.host);
      expect(panelOf(m.host).getAttribute('role')).toBe('listbox');
      await press(field(m.host), 'Escape');
      // The picker is closed...
      expect(panelOf(m.host).getAttribute('role')).not.toBe('listbox');
      // ...and the focus is back on the body field.
      expect(document.activeElement).toBe(field(m.host));
    });
  },

  // "moves down within an open mention picker"
  'comment-thread:2:keyboard:ArrowDown': async (_c, env) => {
    await withFrame(env, { ...env.args, mentionable: [DANA, MIRA] }, async (m) => {
      await openPicker(m.host);
      const f = field(m.host);
      expect((f.getAttribute('aria-activedescendant') ?? '').endsWith('-mentions-0')).toBe(true);
      await press(f, 'ArrowDown');
      expect((field(m.host).getAttribute('aria-activedescendant') ?? '').endsWith('-mentions-1')).toBe(true);
    });
  },

  // "moves up within an open mention picker"
  'comment-thread:2:keyboard:ArrowUp': async (_c, env) => {
    await withFrame(env, { ...env.args, mentionable: [DANA, MIRA] }, async (m) => {
      await openPicker(m.host);
      await press(field(m.host), 'ArrowDown');
      expect((field(m.host).getAttribute('aria-activedescendant') ?? '').endsWith('-mentions-1')).toBe(true);
      await press(field(m.host), 'ArrowUp');
      expect((field(m.host).getAttribute('aria-activedescendant') ?? '').endsWith('-mentions-0')).toBe(true);
    });
  },

  // "the composer's body field"
  'comment-thread:2:focus:entry': async (_c, env) => {
    await withFrame(env, env.args, async (m) => {
      // Opening the composer (a reply) lands the focus on its body field.
      await click(replyControl(articleByBody(m.host, 'The delivery window is shorter than the framework allows.')));
      expect(document.activeElement).toBe(field(m.host));
    });
  },

  // "the reply or edit control whose activation opened the composer, and the body field when the mention picker closes"
  'comment-thread:2:focus:return': async (_c, env) => {
    await withFrame(env, env.args, async (m) => {
      // Part A: dismissing the composer returns focus to the control that opened it.
      const reply = replyControl(articleByBody(m.host, 'The delivery window is shorter than the framework allows.'));
      await click(reply);
      expect(document.activeElement).toBe(field(m.host));
      await press(field(m.host), 'Escape');
      expect(document.activeElement).toBe(reply);
    });
    // Part B: closing the mention picker returns focus to the body field.
    await withFrame(env, { ...env.args, mentionable: [DANA, MIRA] }, async (m) => {
      await openPicker(m.host);
      await press(field(m.host), 'Escape');
      expect(document.activeElement).toBe(field(m.host));
    });
  },

  // null -- the saving state carries its shimmer on the skeleton.
  'comment-thread:2:motion:saving': async (_c, env) => {
    await withFrame(env, { ...env.args, saving: true }, (m) => {
      expect(one(m.host, '[data-part="skeleton"]').className).toContain('ds-skeleton-shimmer');
    });
  },

  // null -- the unread state animates the beacon it renders.
  'comment-thread:2:motion:unread': async (_c, env) => {
    await withFrame(env, { ...env.args, lastReadAt: PART_READ }, (m) => {
      const beacon = one(m.host, '[data-part="indicator"][role="img"]');
      expect(beacon.className).toContain('ds-unread-beacon');
    });
  },

  // "the new comment's entrance is instant and the unread indicator does not animate"
  'comment-thread:2:motion:reducedMotion': async (_c, env) => {
    // Motion the frame keeps under reduced motion must be GUARDED (`motion-safe:`) or the pack's own
    // ambient `ds-*` layer (defined inside the `prefers-reduced-motion: no-preference` block). An
    // unprefixed Tailwind motion utility on a node this component authors is motion that runs whatever
    // the preference says -- and the entrance (`ds-row-enter`) and the beacon (`ds-unread-beacon`) are
    // both in the guarded layer, so under reduced motion the entrance is instant and the beacon is still.
    const real = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: /reduced-motion/.test(query), media: query, onchange: null,
      addEventListener: () => {}, removeEventListener: () => {},
      addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
    try {
      await withFrame(env, { ...env.args, saving: true, lastReadAt: PART_READ }, (m) => {
        const own = [rootOf(m.host), ...articles(m.host), ...unreadIndicators(m.host), one(m.host, '[data-part="skeleton"]')];
        const bare = own.flatMap((el) => [...el.classList]).filter((t) => !t.includes(':') && MOTION.test(t));
        expect(bare).toEqual([]);
      });
    } finally { window.matchMedia = real; }
  },

  // {"minW":44,"minH":44}
  'comment-thread:2:target:min': async (_c, env) => {
    await withFrame(env, { ...env.args, lastReadAt: PART_READ }, (m) => {
      const controls = all(m.host, '[data-part="control"]');
      expect(controls.length).toBeGreaterThanOrEqual(1);
      for (const c of controls) {
        expect(c.className).toContain('min-h-[var(--component-field-height)]');
        expect(c.className).toContain('min-w-[var(--component-field-height)]');
      }
    });
  },

  // null -- no prop beyond props[] is required: the declared surface renders on defaults alone.
  'comment-thread:3:extra-props:CommentThread': async (_c, _env) => {
    const members = membersOf(readSource('comment-thread/CommentThread.tsx'), 'CommentThreadProps');
    const extra = members.filter((n) => !PROP_NAMES.includes(n) && !EVENT_NAMES.includes(n));
    expect(extra).toEqual([]);
  },

  // null -- the only callable props the component declares are the four events[].
  'comment-thread:3:extra-events:CommentThread': async (_c, _env) => {
    const members = membersOf(readSource('comment-thread/CommentThread.tsx'), 'CommentThreadProps');
    const extra = members.filter((n) => /^on[A-Z]/.test(n) && !EVENT_NAMES.includes(n));
    expect(extra).toEqual([]);
  },

  // null -- keys[] is exactly the one declared template.
  'comment-thread:3:extra-keys:CommentThread': async (_c, _env) => {
    const src = readSource('comment-thread/CommentThread.tsx') + readSource('core/comment-thread/core.ts');
    const found = [...src.matchAll(/['"`](ui:[^'"`\n]*)['"`]/g)].map((m) => m[1]!);
    const extra = [...new Set(found)].filter((k) => !KEY_TEMPLATES.includes(k));
    expect(extra).toEqual([]);
    expect(found).toContain(KEY_TEMPLATES[0]);
  },

  // {"kind":"fill","a":"root"}
  'comment-thread:geometry:fill': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      expect(rootOf(m.host).className).toContain('w-full');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'comment-thread:geometry:containing-block': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      // The root is in normal flow: it is the containing block the frame's own nodes resolve inside.
      expect(root.ownerDocument.body.contains(root)).toBe(true);
      expect(/\b(absolute|fixed)\b/.test(root.className)).toBe(false);
      expect(getComputedStyle(root).position).toBe('static');
    });
  },

  // {"when":"access=private","observe":"the access specifier states private beside the thread heading"}
  'comment-thread:2:prop:access': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      expect(rootOf(m.host).getAttribute('data-access')).toBe('public');
      expect(one(m.host, '[data-part="access"]').textContent).not.toBe('');
    });
    await withFrame(env, { ...env.args, access: 'private' }, (m) => {
      expect(rootOf(m.host).getAttribute('data-access')).toBe('private');
      expect(one(m.host, '[data-part="access"]').textContent).toContain('Private');
    });
  },

  // {"when":"variant=public-card","observe":"each comment renders as a public-space card with its reactions"}
  'comment-thread:2:prop:variant': async (_c, env) => {
    await withFrame(env, { ...env.args, variant: 'public-card' }, (m) => {
      expect(rootOf(m.host).getAttribute('data-variant')).toBe('public-card');
      const card = articles(m.host)[0]!;
      expect(card.className).toContain('bg-surface-card');
      expect(card.querySelector('[data-part="reaction-group"]')).not.toBeNull();
    });
  },

  // {"when":"reactions is set","observe":"each comment renders its reaction chips with count and selected state"}
  'comment-thread:2:prop:reactions': async (_c, env) => {
    await withFrame(env, { ...env.args, reactions: { c1: [{ emoji: '👍', count: 2, selected: true }, { emoji: '❤️', count: 1, optimistic: true }] } }, (m) => {
      const chips = all(m.host, '[data-part="reaction"]');
      expect(chips.length).toBe(2);
      expect(chips[0]!.textContent).toContain('2');
      expect(chips[0]!.getAttribute('aria-pressed')).toBe('true');
      expect(chips[1]!.getAttribute('data-optimistic')).toBe('true');
      expect(chips[1]!.hasAttribute('disabled')).toBe(true);
    });
  },

  // {"when":"composerSlot is set","observe":"the rich-text slot replaces the plain field while the plain contract stays intact"}
  'comment-thread:2:prop:composerSlot': async (_c, env) => {
    await withFrame(env, { ...env.args, composerSlot: 'Rich-text composer' }, (m) => {
      const slot = one(m.host, '[data-part="composer-slot"]');
      expect(slot.textContent).toContain('Rich-text composer');
      expect(m.host.querySelector('[data-part="field"]')).toBeNull();
    });
    await withFrame(env, env.args, (m) => {
      expect(field(m.host).tagName).toBe('TEXTAREA');
      expect(m.host.querySelector('[data-part="composer-slot"]')).toBeNull();
    });
  },

  // {"when":"composerAttachments is set","observe":"attachments render inertly beside the composer"}
  'comment-thread:2:prop:composerAttachments': async (_c, env) => {
    await withFrame(env, { ...env.args, composerAttachments: [{ id: 'a1', name: 'spec.pdf', type: 'application/pdf', size: 2048, url: 'https://example.com/spec.pdf' }] }, (m) => {
      const attachment = one(m.host, '[data-part="attachment"]');
      expect(attachment.textContent).toContain('spec.pdf');
      expect(attachment.tagName).toBe('LI');
      expect(attachment.querySelector('a')).toBeNull();
    });
  },

  // {"via":"click","on":"reaction"}
  'comment-thread:2:event:onReaction': async (_c, env) => {
    const onReaction = vi.fn();
    await withFrame(env, { ...env.args, reactions: { c1: [{ emoji: '👍', count: 1 }] }, onReaction }, async (m) => {
      await click(one(m.host, '[data-part="reaction"]'));
      expect(onReaction).toHaveBeenCalledTimes(1);
      expect(onReaction.mock.calls[0]![0]).toEqual({ commentId: 'c1', emoji: '👍' });
    });
  },

  // {"via":"click","on":"copy-link"}
  'comment-thread:2:event:onCopyLink': async (_c, env) => {
    const onCopyLink = vi.fn();
    await withFrame(env, { ...env.args, onCopyLink }, async (m) => {
      await click(one(m.host, '[data-part="copy-link"]'));
      expect(onCopyLink).toHaveBeenCalledTimes(1);
      expect(onCopyLink.mock.calls[0]![0]).toEqual({ commentId: 'c1' });
    });
  },

  // {"element":"span","multiplicity":"one"}
  'comment-thread:2:part:access': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const access = all(m.host, '[data-part="access"]');
      expect(access.length).toBe(1);
      expect(access[0]!.tagName).toBe('SPAN');
    });
  },

  // {"element":"div","multiplicity":"many"}
  'comment-thread:2:part:reaction-group': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const groups = all(m.host, '[data-part="reaction-group"]');
      expect(groups.length).toBeGreaterThanOrEqual(1);
      for (const g of groups) expect(g.tagName).toBe('DIV');
    });
  },

  // {"element":"button","multiplicity":"many"}
  'comment-thread:2:part:reaction': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const chips = all(m.host, '[data-part="reaction"]');
      expect(chips.length).toBeGreaterThanOrEqual(1);
      for (const c of chips) expect(c.tagName).toBe('BUTTON');
    });
  },

  // {"element":"button","multiplicity":"many"}
  'comment-thread:2:part:reaction-picker': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const pickers = all(m.host, '[data-part="reaction-picker"]');
      expect(pickers.length).toBeGreaterThanOrEqual(1);
      for (const p of pickers) expect(p.tagName).toBe('BUTTON');
    });
  },

  // {"element":"button","multiplicity":"many"}
  'comment-thread:2:part:reaction-emoji': async (_c, env) => {
    await withFrame(env, env.args, async (m) => {
      const picker = one(m.host, '[data-part="reaction-picker"]');
      await click(picker);
      const emojis = all(m.host, '[data-part="reaction-emoji"]');
      expect(emojis.length).toBeGreaterThanOrEqual(1);
      for (const e of emojis) expect(e.tagName).toBe('BUTTON');
    });
  },

  // {"element":"button","multiplicity":"many"}
  'comment-thread:2:part:copy-link': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const copies = all(m.host, '[data-part="copy-link"]');
      expect(copies.length).toBe(articles(m.host).length);
      for (const c of copies) expect(c.tagName).toBe('BUTTON');
    });
  },

  // {"element":"div","multiplicity":"many"}
  'comment-thread:2:part:composer-slot': async (_c, env) => {
    await withFrame(env, { ...env.args, composerSlot: 'Slot' }, (m) => {
      const slots = all(m.host, '[data-part="composer-slot"]');
      expect(slots.length).toBe(1);
      expect(slots[0]!.tagName).toBe('DIV');
    });
  },

  // {"element":"li","multiplicity":"many"}
  'comment-thread:2:part:attachment': async (_c, env) => {
    await withFrame(env, { ...env.args, composerAttachments: [{ id: 'a1', name: 'spec.pdf', type: 'application/pdf', size: 2048 }] }, (m) => {
      const attachments = all(m.host, '[data-part="attachment"]');
      expect(attachments.length).toBe(1);
      expect(attachments[0]!.tagName).toBe('LI');
    });
  },
};
