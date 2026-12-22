/**
 * Story data for NotificationsList; the generated stories read these exports and nothing else.
 */
import type { Notification } from '../types';

/** Real rows: two unread, one read, one of each category, so the badge and the category word both vary. */
export const ROWS: Notification[] = [
  {
    id: 'n-1',
    category: 'success',
    title: 'Import finished',
    description: '1,204 of 1,204 work items were imported into Website Redesign.',
    timestamp: '2026-09-28T09:12:00.000Z',
    read: false,
  },
  {
    id: 'n-2',
    category: 'error',
    title: 'Sync failed',
    description: 'The work items could not be pushed to Mobile App because the integration token expired.',
    timestamp: '2026-09-28T08:41:00.000Z',
    read: false,
  },
  {
    id: 'n-3',
    category: 'warning',
    title: 'Overdue work items',
    description: 'Four work items in Cycle 12 — Sprint 4 are past their due date.',
    timestamp: '2026-09-27T17:05:00.000Z',
    read: true,
  },
  {
    id: 'n-4',
    category: 'info',
    title: 'New cycle starts Monday',
    description: null,
    timestamp: '2026-09-26T22:00:00.000Z',
    read: true,
  },
];

/** Every event a play causes lands here, so each declared event is observed rather than assumed. */
export const clicks: string[] = [];
export const markAll: string[] = [];
export const retries: string[] = [];
export const closes: string[] = [];

/**
 * Record a notification click.
 *
 * @param row - Clicked notification row.
 * @returns The new clicks list length.
 */
const onNotificationClick = (row: Notification) => clicks.push(row.id);

export const stateArgs: Record<string, Record<string, unknown>> = {
  // The panel is open: a one part is in every frame; geometry reads page rows.
  default: {
    open: true,
    unreadCount: 2,
    notifications: ROWS,
    onNotificationClick,
    onMarkAllRead: () => markAll.push('mark'),
    onClose: () => closes.push('close'),
  },
  open: { unreadCount: 3 },
  // open is the state's own prop: closed detaches the carrier via the arg.
  closed: { open: false },
  loading: { loading: true },
  empty: { notifications: [], unreadCount: 0 },
  // The page's load failed: the frame is the error one, and retry is a real control.
  error: { notifications: null, unreadCount: 0, onRetry: () => retries.push('retry') },
};

/** `mark-all` (Mark all as read) is the one part an argument turns on: it renders only while something is unread. */
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  'mark-all': {
    with: { open: true, unreadCount: 2, notifications: ROWS },
    without: { open: true, unreadCount: 0, notifications: ROWS },
  },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  empty: { open: true, unreadCount: 0, notifications: [] },
  one: { open: true, unreadCount: 1, notifications: [ROWS[0]] },
  many: { open: true, unreadCount: 24, notifications: [...ROWS, ...ROWS, ...ROWS, ...ROWS] },
  'long-text': {
    open: true,
    unreadCount: 1,
    notifications: [
      {
        ...ROWS[0],
        title: 'The scheduled export could not be delivered to every recipient on the distribution list',
        description:
          'Twelve of the forty recipients were rejected by the mail server. The remaining twenty-eight received the file, and the export itself completed without error.',
      },
    ],
  },
  emoji: { open: true, unreadCount: 1, notifications: [{ ...ROWS[0], title: '🎉 Import finished 🎉' }] },
  diacritics: {
    open: true,
    unreadCount: 1,
    notifications: [{ ...ROWS[0], title: 'Importação concluída — ação necessária' }],
  },
  rtl: { open: true, unreadCount: 1, notifications: [{ ...ROWS[0], title: 'تعذر إكمال الاستيراد' }] },
};
