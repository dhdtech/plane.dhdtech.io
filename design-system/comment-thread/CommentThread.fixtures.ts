/** Story data for CommentThread; generated stories read these exports and nothing else. */
import type { Actor, CommentEntry } from '../core/comment-thread/core';

/** The reader's own clock: the relative time and the unread mark are the same frame run after run. */
const NOW = Date.parse('2026-03-10T12:00:00.000Z');
/** A mark past every comment: nothing is unread until a frame moves it back. */
const ALL_READ = '2026-03-09T00:00:00.000Z';
const OLD_READ = '2026-03-07T00:00:00.000Z';

const DANA: Actor = { id: 'dana', name: 'Dana Alves', avatar: null };
const RUI: Actor = { id: 'rui', name: 'Rui Pinto', avatar: null };
const MIRA: Actor = { id: 'mira', name: 'Mira Costa', avatar: null };

/**
 * Build one comment entry with defaults.
 *
 * @param id - Comment identifier.
 * @param author - Author display name.
 * @param authorId - Author identifier.
 * @param body - Comment body text.
 * @param createdAt - Creation timestamp.
 * @param extra - Optional fields merged into the comment.
 * @returns The comment entry fixture.
 */
const entry = (
  id: string, author: string, authorId: string, body: string, createdAt: string,
  extra: Partial<CommentEntry> = {},
): CommentEntry => ({ id, author, body, createdAt, mentions: [], parentId: null, authorId, editedAt: null, ...extra });

const COMMENTS: CommentEntry[] = [
  entry('c1', 'Dana Alves', 'dana', 'The delivery window is shorter than the framework allows.', '2026-03-04T09:15:00.000Z'),
  entry('c2', 'Rui Pinto', 'rui', 'Checked against the last redline — no change needed.', '2026-03-05T11:02:00.000Z', { editedAt: '2026-03-05T11:20:00.000Z' }),
  entry('c3', 'Mira Costa', 'mira', 'Agreed. Filing it under the January batch.', '2026-03-07T08:40:00.000Z', { parentId: 'c2' }),
  entry('c4', 'Dana Alves', 'dana', 'Reopened: the tax identifier still disagrees.', '2026-03-08T16:05:00.000Z'),
  // Four-deep chain: reply indent steps per level and stops at the declared ceiling.
  entry('c5', 'Rui Pinto', 'rui', 'Which January batch — the reconciled one?', '2026-03-07T09:05:00.000Z', { parentId: 'c3' }),
  entry('c6', 'Mira Costa', 'mira', 'The reconciled one, yes.', '2026-03-07T09:40:00.000Z', { parentId: 'c5' }),
  entry('c7', 'Rui Pinto', 'rui', 'Closing that part then.', '2026-03-07T10:10:00.000Z', { parentId: 'c6' }),
];

/** A comment that names the current actor: the mention is in the entry, and the indicator follows it.
 *  It names a mentionable actor too, so a play can tell a resolved mention from a plain name. */
const COMMENTS_MENTIONED: CommentEntry[] = [
  ...COMMENTS.slice(0, 3),
  entry('c4', 'Dana Alves', 'dana', '@Rui Pinto — can you confirm with @Mira Costa before we close this?', '2026-03-08T16:05:00.000Z', { mentions: ['rui'] }),
];

/** The edit events the plays read back: `onEdit` carries the comment's id and the body written over it. */
export const editCalls: Array<{ id: string; body: string }> = [];
/**
 * Record a comment edit event for the plays to read back.
 *
 * @param payload - comment id and the body written over it.
 */
export const onEdit = (payload: { id: string; body: string }): void => {
  editCalls.push(payload);
};

const REACTIONS = {
  c1: [{ emoji: '👍', count: 2, selected: true }],
  c2: [{ emoji: '❤️', count: 1 }],
};

const base = {
  id: 'thread-default', comments: COMMENTS, currentActor: RUI, mentionable: [DANA, MIRA], order: 'asc' as const,
  now: NOW, lastReadAt: ALL_READ, access: 'public' as const, variant: 'thread' as const, reactions: REACTIONS, onEdit,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  // `unread` is a comment newer than the last-read mark the page supplies.
  'unread': { id: 'thread-unread', lastReadAt: OLD_READ },
  'mentioned': { id: 'thread-mentioned', lastReadAt: OLD_READ, comments: COMMENTS_MENTIONED },
  'saving': { id: 'thread-saving', saving: true },
  'read-only': { id: 'thread-readonly', readOnly: true },
  'empty': { id: 'thread-empty', comments: [] },
  'error': { id: 'thread-error', error: 'Could not load comments.' },
  // `desc` reverses the record: newest first, with the composer above the list.
  'desc': { ...base, id: 'thread-desc', order: 'desc' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, id: 'thread-long', comments: [entry('long', 'Dana Alves', 'dana', 'The delivery window in this clause is materially shorter than the one the framework agreement sets out, and the difference needs to be reconciled before the redline is accepted, including the https://example.com/contracts/2026/framework-agreement#clause-1 reference.', '2026-03-04T09:15:00.000Z')] },
  emoji: { ...base, id: 'thread-emoji', comments: [entry('emoji', '✅ Rui Pinto', 'rui', 'Filing it now 🚀', '2026-03-04T09:15:00.000Z')] },
  diacritics: { ...base, id: 'thread-dia', comments: [entry('dia', 'Mira Costa', 'mira', 'Verificar a configuração — ação pendente.', '2026-03-04T09:15:00.000Z')] },
  rtl: { ...base, id: 'thread-rtl', comments: [entry('rtl', 'دانة ألفيس', 'dana', 'تحقق من الإعداد قبل الإغلاق', '2026-03-04T09:15:00.000Z')] },
};

export const variantFrames: Array<Record<string, unknown>> = [{ access: 'private' }, { variant: 'public-card' }];
