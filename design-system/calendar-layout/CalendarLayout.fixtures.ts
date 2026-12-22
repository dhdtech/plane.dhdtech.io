/** Story data for CalendarLayout. */
import type { CalendarIssue, CalendarMore } from './CalendarLayout';

export const ISSUES: CalendarIssue[] = [
  { id: 'c1', label: 'Standup', date: '2026-02-16' },
  { id: 'c2', label: 'Design review', date: '2026-02-17' },
  { id: 'c3', label: 'Ship release', date: '2026-02-20' },
  { id: 'c4', label: 'Planning', date: '2026-03-02' },
];

export const MORE: CalendarMore[] = [{ date: '2026-02-17', count: 3 }];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'cal-default', date: '2026-02-16', selectedDate: '2026-02-16', view: 'month',
    showWeekends: true, todayDate: '2026-02-16', issues: ISSUES, disabledDates: ['2026-02-19'], moreByDate: MORE,
    readOnly: false, loading: false, error: null, quickAdd: true, loadingMore: false,
  },
  month: { id: 'cal-month', view: 'month' },
  week: { id: 'cal-week', view: 'week' },
  today: { id: 'cal-today' },
  selected: { id: 'cal-selected', selectedDate: '2026-02-17' },
  'current-month': { id: 'cal-current-month' },
  'outside-month': { id: 'cal-outside' },
  'read-only': { id: 'cal-read-only', readOnly: true },
  loading: { id: 'cal-loading', loading: true },
  empty: { id: 'cal-empty', issues: [], moreByDate: [] },
  error: { id: 'cal-error', error: 'Could not load the calendar.' },
  'drop-target': { id: 'cal-drop' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
