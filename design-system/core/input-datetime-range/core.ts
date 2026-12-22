/**
 * input-datetime-range core: the range machine plus a time per bound; picks only
 * edit the draft, `apply` emits the pair and closes, `cancel` restores.
 */
import { CONTRACT_VERSION, type Core } from '../_kit/core';
import { dateFieldAttrs, dateFieldInit, dateFieldReduce, dateFieldStates, type DateAction, type DateMode, type DateProps, type DateState } from '../input-date/core';

const MESSAGES = {"required": "This field is required", "saved": "Saved!", "startDate": "Start date", "endDate": "End date", "done": "Done", "cancel": "Cancel", "time": "Time for {label}", "openCalendar": "Open calendar", "previousMonth": "Previous month", "nextMonth": "Next month", "outOfRange": "Pick a date between {min} and {max}", "invalidDate": "Enter a valid date", "incompleteDate": "Enter the full date"} as const;
const MODE: DateMode = { range: true, time: true, explicit: true };

export const core: Core<DateProps, DateState, DateAction> = {
  id: 'input-datetime-range', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => dateFieldInit(p, MODE),
  reduce: (s, a, p) => dateFieldReduce(s, a, p, MESSAGES),
  states: dateFieldStates,
  keyboard: {
    Enter: (s) => (s.cal.open ? { type: 'pick' } : { type: 'open' }),
    Escape: (s) => (s.cal.open ? { type: 'close' } : null),
    ArrowLeft: (s) => (s.cal.open ? { type: 'move', days: -1 } : null), ArrowRight: (s) => (s.cal.open ? { type: 'move', days: 1 } : null),
  },
  attrs: (s, p, env) => ({ ...dateFieldAttrs(s, p, env),
    apply: { type: 'button', disabled: p.disabled || !s.sel.draft.days[0] || !s.sel.draft.days[1] ? true : undefined },
    cancel: { type: 'button', disabled: p.disabled ? true : undefined } }),
  persistKeys: () => [],
};
