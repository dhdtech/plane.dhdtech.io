/**
 * input-date-range core: the date machine over two bounds; the first pick keeps the
 * panel open, the second completes the range and emits it.
 */
import { CONTRACT_VERSION, type Core } from '../_kit/core';
import { dateFieldAttrs, dateFieldInit, dateFieldReduce, dateFieldStates, type DateAction, type DateMode, type DateProps, type DateState } from '../input-date/core';

const MESSAGES = {"required": "This field is required", "saved": "Saved!", "startDate": "Start date", "endDate": "End date", "openCalendar": "Open calendar", "previousMonth": "Previous month", "nextMonth": "Next month", "outOfRange": "Pick a date between {min} and {max}", "invalidDate": "Enter a valid date", "incompleteDate": "Enter the full date"} as const;
const MODE: DateMode = { range: true, time: false, explicit: false };

export const core: Core<DateProps, DateState, DateAction> = {
  id: 'input-date-range', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => dateFieldInit(p, MODE),
  reduce: (s, a, p) => dateFieldReduce(s, a, p, MESSAGES),
  states: dateFieldStates,
  keyboard: {
    Enter: (s) => (s.cal.open ? { type: 'pick' } : { type: 'open' }),
    Escape: (s) => (s.cal.open ? { type: 'close' } : null),
    ArrowLeft: (s) => (s.cal.open ? { type: 'move', days: -1 } : null), ArrowRight: (s) => (s.cal.open ? { type: 'move', days: 1 } : null),
  },
  attrs: dateFieldAttrs,
  persistKeys: () => [],
};
