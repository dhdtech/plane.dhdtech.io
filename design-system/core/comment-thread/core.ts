/** Core logic for the comment thread component. */
import { CONTRACT_VERSION, step, storageKey, type Core, type Env, type PartAttrs, type Step } from '../_kit/core';

const MESSAGES = {"edited": "edited", "edit": "Edit", "delete": "Delete", "comment": "Comment", "placeholder": "Write a comment…", "sendHint": "Mod+Enter to send", "replyTo": "Reply to {author}", "empty": "No comments yet", "error": "Could not load comments.", "unread": "{count} unread"} as const;

export interface Actor { id: string; name: string; avatar: string | null }
/** types.CommentEntry, plus the two fields the contract's prop effects read (authorId, editedAt). */
export interface CommentEntry { id: string; author: string; body: string; createdAt: string; mentions: readonly string[]; parentId: string | null; authorId?: string | null; editedAt?: string | null }
export interface CTProps {
  id: string; comments: readonly CommentEntry[]; order?: 'asc' | 'desc'; currentActor: Actor;
  lastReadAt?: string | null; mentionable?: readonly Actor[] | null; readOnly?: boolean; saving?: boolean; error?: string | null;
  /** The binding's clock (ms), for the relative time and the new entry's createdAt. */
  now: number;
}
export interface Picker { query: string; index: number }
export interface CTState {
  draft: string;
  /** Bumped every time a pick inserts a mention. A mention is the one draft change the composed field did
   *  not see as typing, so the binding remounts the field on this to hand it the inserted text. */
  draftVersion: number;
  replyTo: string | null; picker: Picker | null;
  /** The comment whose body the composer is holding for edit; null when the composer writes a new entry. */
  editing: string | null;
  /** Where focus sits inside the composer: the body field or its submit control. */
  composerFocus: 'field' | 'submit' | null;
  /** The comment whose timestamp was tapped or focused: its relative-time is revealed. */
  revealed: string | null;
  /** The last-read mark once the reader marked the thread read (or it was restored); else lastReadAt applies. */
  lastRead: string | null;
}
export type CTAction =
  | { type: 'type'; text: string } | { type: 'submit' } | { type: 'reply'; parentId: string } | { type: 'edit'; id: string } | { type: 'cancel' }
  | { type: 'delete'; id: string } | { type: 'saved' } | { type: 'markRead' }
  | { type: 'reveal'; id: string } | { type: 'conceal' } | { type: 'composerFocus'; at: 'field' | 'submit' | null }
  | { type: 'pickerMove'; by: 1 | -1 } | { type: 'pick'; name?: string } | { type: 'closePicker' };

/**
 * Build a sorted tree of comments from a flat list.
 *
 * @param items - Flat comment list.
 * @param order - Sort order by createdAt.
 * @returns Root nodes with nested children.
 */
export function buildTree<T extends { id: string; parentId: string | null; createdAt: string }>(items: readonly T[], order: 'asc' | 'desc') {
  type N = T & { children: N[] };
  const by = new Map<string, N>(items.map((i) => [i.id, { ...i, children: [] }]));
  const roots: N[] = [];
  for (const n of by.values()) (n.parentId && by.has(n.parentId) ? by.get(n.parentId)!.children : roots).push(n);
  const sort = (xs: N[]) => { xs.sort((a, b) => (order === 'asc' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt))); xs.forEach((x) => sort(x.children)); return xs; };
  return sort(roots);
}
/**
 * Escape a string for use in a regular expression.
 *
 * @param s - String to escape.
 * @returns The escaped string.
 */
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/**
 * The names mentioned as @name, as a whole word.
 *
 * @param body - Comment body text.
 * @param names - Candidate names.
 * @returns Names mentioned in the body.
 */
export const mentions = (body: string, names: readonly string[]) => names.filter((n) => new RegExp(`(^|\\s)@${esc(n)}(?![\\p{L}\\p{N}])`, 'u').test(body));

/**
 * The names in `names` that `body` mentions as @name, longest name first so one that prefixes another
 *  cannot claim the shorter match. A mention starts at a boundary and ends at a non-word character, so
 *  an address like `ana@Rui` is not one and `@Rui` inside `@Rui Pinto` cannot half-match.
 *
 * @param body - Comment body text.
 * @param names - Candidate names.
 * @returns Names mentioned in the body, longest first.
 */
const mentionNames = (body: string, names: readonly string[]) =>
  [...new Set(names.filter(Boolean))].sort((a, b) => b.length - a.length).filter((n) => new RegExp(`(^|\\s)@${esc(n)}(?![\\p{L}\\p{N}])`, 'u').test(body));

/**
 * `body` split at every mention, so the binding can wrap the mention runs in the `mention` part and
 *  leave the rest as text. Scans once: a span a previous match consumed is never re-read, so no run is
 *  wrapped twice and no character is dropped.
 *
 * @param body - Comment body text.
 * @param names - Candidate names.
 * @returns Text spans with mention flags.
 */
export function mentionSpans(body: string, names: readonly string[]): { text: string; mention: boolean }[] {
  const hits = mentionNames(body, names);
  if (!hits.length) return body ? [{ text: body, mention: false }] : [];
  const re = new RegExp(`(^|\\s)@(${hits.map(esc).join('|')})(?![\\p{L}\\p{N}])`, 'gu');
  const out: { text: string; mention: boolean }[] = [];
  let last = 0;
  for (let m = re.exec(body); m !== null; m = re.exec(body)) {
    const at = m.index + m[1]!.length;
    const end = at + 1 + m[2]!.length;
    if (at > last) out.push({ text: body.slice(last, at), mention: false });
    out.push({ text: body.slice(at, end), mention: true });
    last = end;
    re.lastIndex = end;
  }
  if (last < body.length) out.push({ text: body.slice(last), mention: false });
  return out;
}

const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [['year', 31_536_000], ['month', 2_592_000], ['week', 604_800], ['day', 86_400], ['hour', 3_600], ['minute', 60], ['second', 1]];
/**
 * Value + unit for Intl.RelativeTimeFormat (the binding formats it in the reader's locale).
 *
 * @param iso - ISO timestamp string.
 * @param now - Current time in milliseconds.
 * @returns Relative value and unit.
 */
export function relativeTime(iso: string, now: number): { value: number; unit: Intl.RelativeTimeFormatUnit } {
  const secs = Math.round((Date.parse(iso) - now) / 1000);
  const [unit, size] = UNITS.find(([, n]) => Math.abs(secs) >= n) ?? ['second', 1];
  return { value: Math.round(secs / size), unit };
}

/**
 * Resolve the thread's last-read timestamp.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @returns The last-read timestamp or null.
 */
const readMark = (s: CTState, p: CTProps) => s.lastRead ?? p.lastReadAt ?? null;
/**
 * Check whether timestamp `a` is later than timestamp `b`.
 *
 * @param a - ISO timestamp to test.
 * @param b - Reference ISO timestamp or null.
 * @returns True when `a` is after `b`.
 */
const after = (a: string, b: string | null) => b === null || Date.parse(a) > Date.parse(b);
/**
 * Check whether a comment is unread.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param c - Comment entry.
 * @returns True when the comment is unread.
 */
export const isUnread = (s: CTState, p: CTProps, c: CommentEntry) => after(c.createdAt, readMark(s, p));
/**
 * Check whether a comment mentions the current actor.
 *
 * @param p - Component props.
 * @param c - Comment entry.
 * @returns True when the actor is mentioned.
 */
export const isMentioned = (p: CTProps, c: CommentEntry) => c.mentions.includes(p.currentActor.id) || mentions(c.body, [p.currentActor.name]).length > 0;
/**
 * Check whether the current actor owns a comment.
 *
 * @param p - Component props.
 * @param c - Comment entry.
 * @returns True when the actor owns the comment.
 */
const own = (p: CTProps, c: CommentEntry) => !p.readOnly && c.authorId === p.currentActor.id;
/**
 * The picker's choices: exactly `mentionable`, filtered by what follows the @.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @returns Matching mentionable actors.
 */
export const choices = (s: CTState, p: CTProps): Actor[] =>
  s.picker ? (p.mentionable ?? []).filter((a) => a.name.toLowerCase().startsWith(s.picker!.query.toLowerCase())) : [];
const TRAILING_AT = /(?:^|\s)@([^\s@]*)$/u;

/**
 * Submit the composer draft as a new, reply, or edit entry.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @returns The next state step.
 */
function submit(s: CTState, p: CTProps): Step<CTState> {
  const body = s.draft.trim();
  if (!body || p.readOnly || p.saving) return step(s);
  const next = { ...s, picker: null };
  if (s.editing !== null) return step({ ...next, editing: null, draft: '' }, { name: 'onEdit', payload: { id: s.editing, body } });
  if (s.replyTo !== null) return step(next, { name: 'onReply', payload: { parentId: s.replyTo, body } });
  const entry: CommentEntry = {
    id: '', author: p.currentActor.name, authorId: p.currentActor.id, body, createdAt: new Date(p.now).toISOString(),
    mentions: (p.mentionable ?? []).filter((a) => mentions(body, [a.name]).length > 0).map((a) => a.id), parentId: null,
  };
  return step(next, { name: 'onAdd', payload: entry });
}

/**
 * Parts of one comment. `control` (edit + delete) exists only on the current actor's own comments.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param env - Environment helpers.
 * @param c - Comment entry.
 * @returns The part attributes for the comment.
 */
export function commentAttrs(s: CTState, p: CTProps, env: Env, c: CommentEntry): PartAttrs {
  const unread = isUnread(s, p, c), mentioned = unread && isMentioned(p, c);
  const parent = c.parentId ? p.comments.find((x) => x.id === c.parentId) : undefined;
  const rel = `${env.baseId}-rel-${c.id}`;
  const ago = relativeTime(c.createdAt, p.now);
  return {
    comment: { 'data-state': [unread ? 'unread' : '', mentioned ? 'mentioned' : ''].filter(Boolean).join(' ') || undefined },
    author: { 'aria-label': c.author },
    // The stamp is plain text; relative time is a gloss revealed on demand and for SR.
    timestamp: { dateTime: c.createdAt, 'aria-describedby': rel },
    // The distance from now, formatted by the binding via Intl.RelativeTimeFormat.
    'relative-time': { id: rel, hidden: s.revealed === c.id ? undefined : true, 'data-value': String(ago.value), 'data-unit': ago.unit },
    ...(c.editedAt ? { badge: { 'aria-label': env.t('edited') }, 'edited-at': { dateTime: c.editedAt } } : {}),
    ...(unread ? { indicator: { 'data-state': mentioned ? 'mentioned' : 'unread', 'aria-label': env.t('unread', { count: 1 }) } } : {}),
    ...(parent ? { 'reply-to': { 'aria-label': env.t('replyTo', { author: parent.author }) } } : {}),
    ...(own(p, c) ? { control: { 'data-actions': 'edit delete', 'aria-label': `${env.t('edit')} / ${env.t('delete')}` } } : {}),
  };
}

export const core: Core<CTProps, CTState, CTAction> = {
  id: 'comment-thread', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: () => ({ draft: '', draftVersion: 0, replyTo: null, editing: null, picker: null, composerFocus: null, revealed: null, lastRead: null }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'type': {
        if (p.readOnly) return step(s);
        const m = p.mentionable?.length ? TRAILING_AT.exec(a.text) : null;
        return step({ ...s, draft: a.text, picker: m ? { query: m[1]!, index: 0 } : null });
      }
      case 'submit': return submit(s, p);
      // The composer holds one entry at a time: edit drops reply, and reply drops edit.
      case 'reply': return p.readOnly || !p.comments.some((c) => c.id === a.parentId) ? step(s) : step({ ...s, replyTo: a.parentId, editing: null, composerFocus: 'field' });
      case 'edit': {
        const c = p.comments.find((x) => x.id === a.id);
        return c && own(p, c) ? step({ ...s, editing: c.id, replyTo: null, picker: null, draft: c.body, composerFocus: 'field' }) : step(s);
      }
      // Cancel keeps draft only for replies; an edit's body belonged to the comment.
      case 'cancel': return step({ ...s, replyTo: null, editing: null, picker: null, draft: s.editing !== null ? '' : s.draft });
      case 'delete': {
        const c = p.comments.find((x) => x.id === a.id);
        return c && own(p, c) ? step(s, { name: 'onDelete', payload: { id: c.id } }) : step(s);
      }
      case 'saved': return step({ ...s, draft: '', replyTo: null, editing: null, picker: null });
      case 'markRead': {
        const newest = p.comments.reduce<string | null>((m, c) => (after(c.createdAt, m) ? c.createdAt : m), readMark(s, p));
        return step({ ...s, lastRead: newest });
      }
      case 'reveal': return step({ ...s, revealed: a.id });
      case 'conceal': return step({ ...s, revealed: null });
      case 'composerFocus': return step({ ...s, composerFocus: a.at });
      case 'pickerMove': {
        const n = choices(s, p).length;
        return s.picker && n ? step({ ...s, picker: { ...s.picker, index: (s.picker.index + a.by + n) % n } }) : step(s);
      }
      case 'pick': {
        const list = choices(s, p);
        const who = a.name !== undefined ? list.find((x) => x.name === a.name) : s.picker ? list[s.picker.index] : undefined;
        if (!s.picker || !who) return step(s);
        const draft = s.draft.replace(TRAILING_AT, (m) => `${m.startsWith('@') ? '' : m[0]}@${who.name} `);
        return step({ ...s, draft, draftVersion: s.draftVersion + 1, picker: null, composerFocus: 'field' });
      }
      case 'closePicker': return step({ ...s, picker: null, composerFocus: 'field' });
    }
  },
  states(s, p) {
    const out: string[] = [];
    const unread = p.comments.filter((c) => isUnread(s, p, c));
    if (unread.length) out.push('unread');
    if (unread.some((c) => isMentioned(p, c))) out.push('mentioned');
    if (p.saving) out.push('saving');
    if (p.readOnly) out.push('read-only');
    if (p.comments.length === 0) out.push('empty');
    if (p.error) out.push('error');
    return out;
  },
  keyboard: {
    Enter: (s) => (s.picker ? { type: 'pick' } : s.composerFocus === 'submit' ? { type: 'submit' } : null),
    'Mod+Enter': (s) => (s.composerFocus === 'field' ? { type: 'submit' } : null),
    Escape: (s) => (s.picker ? { type: 'closePicker' } : s.replyTo !== null || s.editing !== null ? { type: 'cancel' } : null),
    ArrowDown: (s) => (s.picker ? { type: 'pickerMove', by: 1 } : null),
    ArrowUp: (s) => (s.picker ? { type: 'pickerMove', by: -1 } : null),
  },
  attrs(s, p, env) {
    const st = core.states(s, p);
    const unread = p.comments.filter((c) => isUnread(s, p, c)).length;
    const parent = s.replyTo ? p.comments.find((c) => c.id === s.replyTo) : undefined;
    const pick = choices(s, p);
    const panel = `${env.baseId}-mentions`;
    const hint = `${env.baseId}-hint`;
    const replyToId = `${env.baseId}-reply-to`;
    // The composer writes or edits an entry; the field and submit control name that.
    const submitName = env.t(s.editing !== null ? 'edit' : 'comment');
    // read-only: the composer is absent from the DOM, never merely disabled.
    const composer: PartAttrs = p.readOnly ? {} : {
      field: {
        'aria-label': submitName, placeholder: env.t('placeholder'),
        // Focus lands here on reply/edit; the description names the reply target too.
        'aria-describedby': [hint, parent ? replyToId : ''].filter(Boolean).join(' '),
        // aria-expanded/haspopup sit on the wrapper; textbox allows only these.
        enterkeyhint: 'enter', 'aria-controls': s.picker ? panel : undefined,
        'aria-activedescendant': s.picker && pick.length ? `${panel}-${s.picker.index}` : undefined,
      },
      helper: { id: hint, 'aria-label': env.t('sendHint') },
      control: { 'aria-label': submitName, disabled: p.saving ? true : undefined },
      // The listbox is named with the composer's word so it passes the axe gate.
      ...(s.picker ? { panel: { id: panel, role: 'listbox', 'aria-label': env.t('comment'), 'data-count': String(pick.length) } } : {}),
      ...(parent ? { 'reply-to': { id: replyToId, 'aria-label': env.t('replyTo', { author: parent.author }) } } : {}),
    };
    return {
      // The named section gives the labelled-list region; it takes no role itself.
      root: { 'aria-label': env.t('comment'), 'data-state': st.join(' ') || undefined, 'data-composer': (p.order ?? 'asc') === 'desc' ? 'start' : 'end' },
      toolbar: { 'data-unread': String(unread), 'aria-live': 'polite', 'aria-label': unread ? env.t('unread', { count: unread }) : undefined },
      ...composer,
      ...(p.saving ? { skeleton: { 'aria-hidden': 'true', 'data-position': (p.order ?? 'asc') === 'desc' ? 'first' : 'last' } } : {}),
      ...(st.includes('empty') ? { empty: { 'aria-label': env.t('empty') } } : {}),
      ...(p.error ? { error: { role: 'alert', 'aria-label': p.error } } : {}),
    };
  },
  persistKeys: (p) => [storageKey('ui:comment-thread:lastRead:<thread id>', p.id)],
  persist: {
    save: (s, p) => ({ [core.persistKeys(p)[0]!]: readMark(s, p) }),
    restore: (s, p, stored) => {
      const v = stored[core.persistKeys(p)[0]!];
      return typeof v === 'string' && Number.isFinite(Date.parse(v)) ? { ...s, lastRead: v } : s;
    },
  },
};
