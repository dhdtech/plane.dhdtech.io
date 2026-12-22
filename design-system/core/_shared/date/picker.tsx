/**
 * The React binding shared by the four date pickers. The machine, locale mask, calendar grid and sheet
 * geometry live elsewhere (`./core`, `../locale/core`, `../phone-sheet/dom`); this file renders them
 * and re-implements no rule. `country` decides the locale, `force_locale` overrides it, and the value
 * that leaves the component is always the typed one -- never a locale-formatted string.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import type { Attrs, Core, Emit, Translate } from '../../_kit/core';
import { caretAfterDigits, digitsBefore } from '../field/core';
import { firstDayOfWeek, type Country } from '../locale/core';
import { interpolate } from '../../messages-provider/core';
import { formatFault, type DateAction, type DateProps, type DateState } from '../../input-date/core';
import { Button } from '../../../button/Button';
import { Icon } from '../../../icon/Icon';
import { IconButton } from '../../../icon-button/IconButton';
import { Label } from '../../../label/Label';
import { useAnchorBox } from '../anchored/useAnchorBox';
import { bodyPortal } from '../anchored/portal';
import type { ViewportSample } from '../phone-sheet/core';
import { readTokenPx, sampleViewport, watchViewport } from '../phone-sheet/dom';
import {
  dateLocale, dayOf, formatDay, inBounds, monthGrid, typedStatus, type IsoDay,
} from './core';

export type DateCore = Core<DateProps, DateState, DateAction>;

/** The props the four pickers share; `value` is the only one whose shape differs per component. */
export interface PickerProps<V = unknown> {
  value?: V | null;
  min?: Date | string | null;
  max?: Date | string | null;
  force_locale?: string | null;
  country?: Country | null;
  label?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  disabled?: boolean;
  required?: boolean;
  onChange?: (value: V) => void;
}

const EMPTY_VP: ViewportSample = { width: Number.POSITIVE_INFINITY, layoutHeight: 0, vvHeight: 0, vvOffsetTop: 0 };

/**
 * The measured visual viewport: the sheet form and its keyboard lift are decided from it (M9).
 *
 * @returns The current viewport sample.
 */
function useViewport(): ViewportSample {
  const [vp, setVp] = useState<ViewportSample>(() => (typeof window === 'undefined' ? EMPTY_VP : sampleViewport(window)));
  useEffect(() => {
    setVp(sampleViewport(window));
    return watchViewport(window, setVp);
  }, []);
  return vp;
}

/**
 * A length token in px, resolved through layout once. NaN outside the browser.
 *
 * @param token - The CSS custom property name to resolve.
 * @returns The token length in px, or NaN outside the browser.
 */
function tokenPx(token: string): number {
  return typeof window === 'undefined' ? Number.NaN : readTokenPx(window, token);
}

/**
 * Whole days between two ISO days. The machine moves calendar focus RELATIVELY, so a tapped day first
 * moves focus onto itself and only then picks -- never the day the focus happened to hold.
 *
 * @param from - The starting ISO day.
 * @param to - The ending ISO day.
 * @returns The signed whole-day difference.
 */
const dayGap = (from: IsoDay, to: IsoDay): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/**
 * Keep a formatted date off a line edge: the dates and preceding word travel as one `nowrap` chunk.
 *
 * @param message - The helper sentence containing the formatted dates.
 * @param dates - The formatted date strings to keep unbroken.
 * @returns The message with a nowrap span around the dates and leading word.
 */
const glueDates = (message: string, dates: ReadonlyArray<string>): ReactNode => {
  const hits = [...new Set(dates.filter(Boolean))];
  let first = -1, lastEnd = -1;
  for (const d of hits) {
    const i = message.indexOf(d);
    if (i >= 0) {
      if (first < 0 || i < first) first = i;
      lastEnd = Math.max(lastEnd, i + d.length);
    }
  }
  if (first < 0 || lastEnd < 0) return message;
  // The chunk starts at the word before the first date, never on a bare number.
  const beforeDate = message.lastIndexOf(' ', first);
  const start = beforeDate > 0 ? message.lastIndexOf(' ', beforeDate - 1) + 1 : first;
  return (
    <>
      {message.slice(0, start)}
      <span className="whitespace-nowrap">{message.slice(start, lastEnd)}</span>
      {message.slice(lastEnd)}
    </>
  );
};

/**
 * Wraps a value in an array unless it already is one.
 *
 * @param v - The value to normalize.
 * @returns The value as an array.
 */
const listOf = (v: unknown): readonly unknown[] => (Array.isArray(v) ? v : [v]);
/**
 * Normalizes one value or an array into ISO day bounds.
 *
 * @param v - A date, ISO day, string, null or array of them.
 * @returns The list of parsed ISO days.
 */
const isoOf = (v: unknown): (IsoDay | null)[] => listOf(v).map((x) => dayOf(x as Date | string | null));
/**
 * Returns the stored time draft for one bound.
 *
 * @param state - The picker state.
 * @param bound - Zero for the start bound, one for the end bound.
 * @returns The typed HH:MM draft or an empty string.
 */
const shownTimes = (state: DateState, bound: 0 | 1): string => state.sel.draft.times[bound] ?? '';

// w-fit sizes the cluster, but the panel keeps the max-width floor so it stays inside.
const ROOT = 'relative flex w-fit min-w-0 sm:min-w-[var(--component-popover-width-max)] max-w-full flex-col gap-2 text-text-body';
const LABEL = 'flex min-w-0 items-baseline gap-1 text-caption font-medium text-text-heading';
const LABEL_TEXT = 'truncate';
const REQUIRED_MARK = 'shrink-0 text-error';
const ROW = 'flex w-full min-w-0 items-center gap-2';
// Date controls are intrinsic-width; flex-1 made each range field 674px wide.
const RANGE_COLUMN = 'flex w-full min-w-0 flex-col gap-2 md:w-[var(--component-date-input-width)]';
// A datetime bound needs a wider column: at the date width its value clipped.
const DATETIME_RANGE_COLUMN = 'flex w-full min-w-0 flex-col gap-2 md:w-[var(--component-datetime-input-width)]';
const BOX_BASE =
  'min-h-[var(--component-field-height)] min-w-0 rounded-md border-[length:var(--border-width-hairline)] bg-surface-sunken px-3 text-body text-text-body ' +
  'transition-colors duration-fast ease-standard placeholder:text-text-muted ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const BOX = `${BOX_BASE} w-full flex-1`;
// The time field has its own compact width, not a share of the full-width base.
const BOX_TIME = `${BOX_BASE} w-[var(--component-time-input-width)] flex-none`;
const BOX_INVALID = 'border-error';
const BOX_OK = 'border-border-control';
const TRIGGER =
  'inline-flex size-[var(--component-field-height)] shrink-0 items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-control bg-surface-sunken text-text-body ' +
  'cursor-pointer transition-colors duration-fast ease-standard hover:bg-surface-hover ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const PANEL_POPOVER =
  'pointer-events-auto fixed z-[var(--layer-popover)] flex min-w-0 flex-col gap-3 overflow-y-auto overscroll-contain ' +
  'rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4 shadow-lg ' +
  'motion-safe:transition-[opacity,transform] motion-safe:duration-base motion-safe:ease-standard';
const PANEL_MAX_WIDTH = 'min(var(--component-popover-width-max), calc(100vw - 2 * var(--space-2)))';
const ANCHOR = {
  gapToken: '--space-2',
  edgeToken: '--space-2',
  widthToken: '--component-popover-width-max',
  matchTriggerWidth: true,
};
const NAV =
  'cursor-pointer inline-flex size-[var(--component-field-height)] shrink-0 items-center justify-center rounded-sm text-text-body hover:bg-surface-hover ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const DAY =
  'flex min-h-[var(--component-field-height)] min-w-0 cursor-pointer items-center justify-center p-1 disabled:cursor-not-allowed ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-raised';
const CHIP = 'flex size-full items-center justify-center rounded-sm text-body tabular-nums';
const ACTION =
  'inline-flex min-h-[var(--component-field-height)] flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border-[length:var(--border-width-hairline)] border-transparent bg-surface-brand px-4 text-body font-medium text-text-on-brand ' +
  'transition-colors duration-fast ease-standard hover:brightness-110 ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const ACTION_QUIET =
  'inline-flex min-h-[var(--component-field-height)] flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-4 text-body font-medium text-text-body ' +
  'transition-colors duration-fast ease-standard hover:bg-surface-hover ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';

/**
 * The typed bound plus its time, on the one line the control owns. While the panel is open the control
 * shows the DRAFT being edited -- `confirm` and `apply` are what commit it -- and only a half-typed bound
 * (an incomplete mask, or an impossible day like 31/02) shows itself, because that is what was typed.
 *
 * @param state - The picker state.
 * @param bound - Zero for the start bound, one for the end bound.
 * @param time - Whether the picker carries a time field.
 * @param loc - The display locale.
 * @returns The formatted value shown in the control.
 */
function shownText(state: DateState, bound: 0 | 1, time: boolean, loc: string): string {
  const typed = state.text[bound] ?? '';
  const status = typedStatus(typed, loc).status;
  const drafted = state.cal.open && status !== 'incomplete' && status !== 'impossible';
  const day = state.sel.draft.days[bound];
  const date = drafted ? (day ? formatDay(day, loc) : '') : typed;
  const at = time ? shownTimes(state, bound) : '';
  return date && at ? `${date} ${at}` : date;
}

/**
 * The calendar day grid: 6x7, first column on the locale's week start, every cell a 44px target.
 *
 * @param props - The grid state, locale, labels and handlers.
 * @returns The rendered calendar grid.
 */
function MonthGrid({
  state, loc, t, min, max, onPick, onMove, onMonth,
}: {
  state: DateState; loc: string; t: Translate; min: IsoDay | null; max: IsoDay | null;
  onPick: (day: IsoDay) => void; onMove: (days: number) => void; onMonth: (by: number) => void;
}) {
  const first = firstDayOfWeek(loc);
  const weeks = monthGrid(state.cal.view, first);
  const view = state.cal.view;
  const month = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(Date.UTC(Number(view.slice(0, 4)), Number(view.slice(5, 7)) - 1, 15));
  const today = dayOf(new Date());
  const narrow = new Intl.DateTimeFormat(loc, { weekday: 'narrow', timeZone: 'UTC' });
  const weekdays = Array.from({ length: 7 }, (_, i) => narrow.format(Date.UTC(2024, 0, 7 + ((first + i) % 7))));
  const [from, to] = state.sel.draft.days;
  const band = (d: IsoDay) => Boolean(from && to && from < d && d < to);
  const picked = (d: IsoDay) => d === from || d === to;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2 px-1">
        <IconButton type="button" style="ghost" label={t('previousMonth')} className={NAV} onClick={() => onMonth(-1)}>
          <Icon name="chevron-left" size="md" focusable="false" />
        </IconButton>
        {/* text: whole -- one line, in full: the caption never ellipsises. */}
        <span className="whitespace-nowrap text-caption font-medium text-text-heading">{month}</span>
        <IconButton type="button" style="ghost" label={t('nextMonth')} className={NAV} onClick={() => onMonth(1)}>
          <Icon name="chevron-right" size="md" focusable="false" />
        </IconButton>
      </div>
      {/* The grid stacks week rows so each row spans the panel. */}
      <div role="grid" aria-label={month} className="grid w-full grid-cols-1">
        <div role="row" className="grid grid-cols-7">
          {weekdays.map((w, i) => (
            <span role="columnheader" key={i} className="flex min-h-[var(--space-4)] items-center justify-center text-caption text-text-muted">
              {w}
            </span>
          ))}
        </div>
        {weeks.map((week, wi) => (
          <div role="row" key={wi} className="grid grid-cols-7">
            {week.map((day) => {
              const outside = day.slice(0, 7) !== view.slice(0, 7);
              const off = !inBounds(day, min, max);
              const on = picked(day);
              const chip = [
                CHIP,
                on ? 'bg-surface-brand font-medium text-text-on-brand' : band(day) ? 'bg-surface-selected text-text-body border-[length:var(--border-width-hairline)] border-border-control' : '',
                // Current day: ring plus weight, never colour alone (WCAG 1.4.11).
                !on && !band(day) && day === today ? 'border-[length:var(--border-width-hairline)] border-border-current font-semibold' : '',
                // Pickable days share the trigger's pointer feedback.
                !on && !off ? 'hover:bg-surface-hover' : '',
                !on && (outside || off) ? 'text-text-muted' : '',
                off ? 'opacity-[var(--opacity-disabled)]' : '',
              ].filter(Boolean).join(' ');
              return (
                <div
                  key={day}
                  role="gridcell"
                  data-day={day}
                  data-part-label=""
                  aria-selected={on ? 'true' : 'false'}
                  aria-current={day === today ? 'date' : undefined}
                  aria-disabled={off || undefined}
                  // Roving tabindex: one tab stop; arrows move inside the grid.
                  tabIndex={day === state.cal.focus ? 0 : -1}
                  className={DAY}
                  onClick={() => { if (!off) onPick(day); }}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Spacebar') {
                      if (off) return;
                      e.preventDefault();
                      e.stopPropagation();
                      onPick(day);
                      return;
                    }
                    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' ? -7 : e.key === 'ArrowDown' ? 7 : 0;
                    if (!step) return;
                    // The cell owns arrows; the root would move focus a second time.
                    e.preventDefault();
                    e.stopPropagation();
                    onMove(step);
                  }}
                >
                  <span className={chip}>{Number(day.slice(8, 10))}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * The HH:MM field the datetime pickers stack under the calendar: masked as typed, never a native `time`.
 *
 * @param props - The field value, label, disabled flag and commit handler.
 * @returns The rendered time input.
 */
function TimeField({ value, label, disabled, onCommit }: { value: string; label: string; disabled: boolean; onCommit: (hhmm: string) => void }) {
  const [text, setText] = useState(value);
  const last = useRef(value);
  if (last.current !== value) {
    last.current = value;
    if (value !== text) setText(value);
  }
  const typed = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    setText(digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits);
    if (digits.length === 4 && Number(digits.slice(0, 2)) < 24 && Number(digits.slice(2)) < 60) onCommit(`${digits.slice(0, 2)}:${digits.slice(2)}`);
  };
  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      enterKeyHint="done"
      spellCheck={false}
      maxLength={5}
      disabled={disabled}
      aria-label={label}
      placeholder="00:00"
      value={text}
      onChange={(e) => typed(e.target.value)}
      data-part="time"
      className={BOX_TIME}
    />
  );
}

export interface DatePickerSlots {
  core: DateCore;
  ui: string;
  t: Translate;
  /** Every prop the consumer passed: the declared ones drive the machine, the rest are forwarded. */
  all: Record<string, unknown>;
  innerRef?: Ref<HTMLDivElement>;
}

/** The declared props; anything else the consumer passed is forwarded to the root, never swallowed. */
const DECLARED: ReadonlySet<string> = new Set([
  'value', 'min', 'max', 'force_locale', 'country', 'label', 'helper', 'error', 'success', 'disabled', 'required', 'onChange',
]);

/**
 * The four pickers differ only by the `DateMode` their core was built with.
 *
 * @param props - The core slots, translate function, forwarded props and ref.
 * @returns The rendered picker.
 */
export function DatePicker({ core, ui, t, all, innerRef }: DatePickerSlots) {
  const props = all as PickerProps;
  const forwarded: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(all)) if (!DECLARED.has(k)) forwarded[k] = v;
  const rest = forwarded;
  const vp = useViewport();
  const [tokens] = useState(() => ({ bp: tokenPx('--breakpoint-sm') }));
  const [today] = useState<IsoDay>(() => dayOf(new Date()) ?? '1970-01-01');
  const baseId = `ds${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const helperId = `${baseId}-helper`;
  const panelId = `${baseId}-panel`;
  const env = { baseId, t };

  const coreProps: DateProps = {
    ...props,
    value: props.value as DateProps['value'],
    country: (props.country ?? 'US') as Country,
    today,
    viewportWidth: vp.width,
    breakpointPx: tokens.bp,
  };

  const [state, setState] = useState<DateState>(() => core.init(coreProps));
  const stateRef = useRef(state);
  stateRef.current = state;
  const propsRef = useRef(coreProps);
  propsRef.current = coreProps;
  const onChangeRef = useRef(props.onChange);
  onChangeRef.current = props.onChange;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const caret = useRef<{ el: HTMLInputElement; at: number } | null>(null);

  // Applied in the commit, before paint and before the next key can arrive.
  useLayoutEffect(() => {
    const pending = caret.current;
    if (!pending) return;
    caret.current = null;
    try { pending.el.setSelectionRange(pending.at, pending.at); } catch { /* gone */ }
  });

  const post = (action: DateAction) => {
    const r = core.reduce(stateRef.current, action, propsRef.current);
    stateRef.current = r.state;
    setState(r.state);
    for (const e of r.emit as readonly Emit[]) {
      if (e.name === 'onChange') onChangeRef.current?.(e.payload);
      if (e.name === '$focus') {
        rootRef.current?.querySelector<HTMLElement>(`[data-part="${String(e.payload)}"]`)?.focus({ preventScroll: true });
      }
    }
  };
  const postRef = useRef(post);
  postRef.current = post;

  // Locale is display-only: a new country re-formats the display, not the typed value.
  const localeKey = `${String(props.force_locale ?? '')}|${String(props.country ?? '')}`;
  const lastLocale = useRef(localeKey);
  useEffect(() => {
    if (lastLocale.current === localeKey) return;
    lastLocale.current = localeKey;
    const next = core.init(propsRef.current);
    stateRef.current = next;
    setState(next);
  }, [localeKey, core]);

  // A pinned value is honoured; an unpinned parent never has its edit wiped.
  const lastValue = useRef(props.value);
  useEffect(() => {
    if (lastValue.current === props.value) return;
    lastValue.current = props.value;
    if (JSON.stringify(isoOf(props.value)) === JSON.stringify(stateRef.current.sel.saved.days)) return;
    const next = core.init(propsRef.current);
    stateRef.current = next;
    setState(next);
  }, [props.value, core]);

  const attrs = core.attrs(state, propsRef.current, env) as Record<string, Attrs>;
  const states = core.states(state, propsRef.current);
  const open = states.includes('open');
  const anchorBox = useAnchorBox(open, rootRef, panelRef, ANCHOR);
  const panelStyle: CSSProperties = {
    left: anchorBox?.left ?? 0,
    top: anchorBox?.top ?? 0,
    width: anchorBox?.width,
    maxWidth: PANEL_MAX_WIDTH,
    maxHeight: anchorBox ? `min(${anchorBox.maxHeight}px, var(--component-sheet-height-max))` : undefined,
  };
  const loc = dateLocale(propsRef.current);
  const mode = state.mode;
  const rangeColumn = core.id === 'input-datetime-range' ? DATETIME_RANGE_COLUMN : RANGE_COLUMN;
  const min = dayOf(props.min);
  const max = dayOf(props.max);
  const minText = min ? formatDay(min, loc) : '';
  const maxText = max ? formatDay(max, loc) : '';
  const invalid = String((attrs.control ?? {})['aria-invalid'] ?? '') === 'true';

  // The typed bound's own fault comes before the consumer's success/helper message.
  const fault = formatFault(state, propsRef.current);
  const faultMsg = fault === 'outOfRange'
    ? interpolate(t('outOfRange'), { min: min ? formatDay(min, loc) : '', max: max ? formatDay(max, loc) : '' })
    : fault ? t(fault) : null;
  const line = props.error ?? state.validation ?? faultMsg ?? props.success ?? props.helper ?? '';
  const tone = props.error || state.validation || faultMsg ? 'error' : props.success ? 'success' : 'helper';
  const helperClass = tone === 'error' ? 'text-error' : tone === 'success' ? 'text-success' : 'text-text-muted';

  const { for: labelFor, ...labelRest } = (attrs.label ?? {}) as { for?: string };
  const { for: endFor, ...endLabelRest } = (attrs['end-label'] ?? {}) as { for?: string };

  // An invalid value blocks the form it sits in via the browser's validity state.
  useEffect(() => {
    for (const part of ['control', 'end-control']) {
      const el = rootRef.current?.querySelector<HTMLInputElement>(`[data-part="${part}"]`);
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName ?? '')) el!.setCustomValidity('');
    }
    if (!invalid) return;
    const el = rootRef.current?.querySelector<HTMLInputElement>(`[data-part="control"]`);
    el?.setCustomValidity(state.validation ?? props.error ?? t('invalidDate'));
  }, [invalid, state.validation, props.error, t]);

  // Focus entry: the opened calendar puts focus on the focused day.
  useEffect(() => {
    if (!state.cal.open) return;
    panelRef.current?.querySelector<HTMLElement>(`[data-day="${state.cal.focus}"]`)?.focus({ preventScroll: true });
  }, [state.cal.open, state.cal.focus]);

  // `dismiss: outside` -- the panel is the layer a real outside pointer detaches.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) postRef.current({ type: 'close' });
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [open]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const action = core.keyboard[e.key]?.(stateRef.current, propsRef.current);
    if (!action) return;
    // An arrow moves the calendar only from a focused day; a time field keeps it.
    if (e.key.startsWith('Arrow') && !(e.target as HTMLElement).closest('[data-day]')) return;
    e.preventDefault();
    post(action);
  };

  const field = (bound: 0 | 1) => {
    const onInput = (e: React.ChangeEvent<HTMLInputElement>) => {
      const el = e.currentTarget;
      // The control shows the draft's time; only the date half reaches the mask.
      const date = mode.time ? el.value.split(' ')[0]! : el.value;
      const typedAt = Math.min(el.selectionStart ?? date.length, date.length);
      const digits = digitsBefore(date, typedAt);
      post({ type: 'type', text: date, bound });
      // Restore the caret by digit count in this commit, before the next keystroke.
      caret.current = { el, at: caretAfterDigits(shownText(stateRef.current, bound, mode.time, loc), digits) };
    };
    const onFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      // The date half takes the caret so the first keystroke replaces the date.
      const shown = stateRef.current.text[bound] ?? '';
      if (mode.time && shown) e.currentTarget.setSelectionRange(0, shown.length);
      post({ type: 'focus' });
    };
    const named = { ...(bound === 0 ? attrs.control : attrs['end-control']) } as Record<string, unknown>;
    const hint: 'next' | 'done' = bound === 0 ? 'next' : 'done';
    // `inputmode` is the contract attribute; React spells the prop `inputMode`.
    if ('inputmode' in named) { named.inputMode = named.inputmode; delete named.inputmode; }
    return {
      ...named,
      'data-part': bound === 0 ? 'control' : 'end-control',
      'data-state': states.join(' '),
      className: [BOX, invalid ? BOX_INVALID : BOX_OK].join(' '),
      value: shownText(state, bound, mode.time, loc),
      required: props.required ? true : undefined,
      autoComplete: 'off',
      enterKeyHint: hint,
      onChange: onInput,
      onFocus,
      // Leaving the field is a blur; moving onto its calendar or time field is not.
      onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
        if (e.relatedTarget && (rootRef.current?.contains(e.relatedTarget) || panelRef.current?.contains(e.relatedTarget))) return;
        post({ type: 'blur' });
      },
    };
  };

  const trigger = (bound: 0 | 1) => (
    <Button
      bare
      type="button"
      data-part="trigger"
      aria-label={t('openCalendar')}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={panelId}
      disabled={props.disabled}
      className={TRIGGER}
      onClick={() => post({ type: 'open', bound })}
    >
      <Icon name="calendar" size="md" data-part="icon" focusable="false" />
    </Button>
  );

  const done = (
    <div className="mt-auto flex items-center gap-2 px-2">
      {mode.range && (
        <Button bare type="button" data-part="cancel" {...(attrs.cancel ?? {})} className={ACTION_QUIET} onClick={() => post({ type: 'cancel' })}>
          {t('cancel')}
        </Button>
      )}
      {mode.range ? (
        <Button bare type="button" data-part="apply" {...(attrs.apply ?? {})} className={ACTION} onClick={() => post({ type: 'apply' })}>
          {t('done')}
        </Button>
      ) : (
        <Button bare type="button" data-part="confirm" {...(attrs.confirm ?? {})} className={ACTION} onClick={() => post({ type: 'apply' })}>
          {t('done')}
        </Button>
      )}
    </div>
  );

  return (
    <div
      {...rest}
      ref={(node) => {
        rootRef.current = node;
        if (typeof innerRef === 'function') innerRef(node);
        else if (innerRef && typeof innerRef === 'object') (innerRef as { current: HTMLDivElement | null }).current = node;
      }}
      data-ui={ui}
      data-part="root"
      data-state={states.join(' ')}
      role={mode.range && mode.time ? 'group' : undefined}
      aria-labelledby={mode.range && mode.time && props.label ? `${baseId}-group` : undefined}
      className={[ROOT, typeof rest.className === 'string' ? rest.className : ''].filter(Boolean).join(' ')}
      onKeyDown={onKeyDown}
    >
      {/* A datetime range names the group and each bound separately. */}
      {mode.range && mode.time && props.label && (
        <Label bare id={`${baseId}-group`} data-part="group" className={LABEL}>
          <span className={LABEL_TEXT}>{props.label}</span>
          {props.required && <span aria-hidden="true" className={REQUIRED_MARK}>*</span>}
        </Label>
      )}
      {/* The single-trigger range is a row from `md` up, stacking only below it. */}
      <div className={core.id === 'input-date-range' ? 'flex w-full min-w-0 flex-col gap-2 md:flex-row md:items-end' : 'contents'}>
        <div className={mode.range ? rangeColumn : 'contents'}>
          {/* bare keeps the box exact: Label's root carries conflicting alignment. */}
          <Label bare {...labelRest} htmlFor={labelFor} data-part="label" className={LABEL}>
            {/* A range names both bounds; a single picker stays screen-reader only. */}
            <span className={props.label || mode.range ? LABEL_TEXT : 'sr-only'}>{mode.range && mode.time ? t('startDate') : (props.label ?? (mode.range ? t('startDate') : t('openCalendar')))}</span>
            {props.required && <span aria-hidden="true" className={REQUIRED_MARK}>*</span>}
          </Label>
          <div className={ROW}>
            <input {...field(0)} />
            {(!mode.range || core.id === 'input-datetime-range') && trigger(0)}
          </div>
        </div>
        {mode.range && (
          <div className={rangeColumn}>
            <Label bare {...endLabelRest} htmlFor={endFor} data-part="end-label" className={LABEL}>
              <span className={LABEL_TEXT}>{t('endDate')}</span>
            </Label>
            <div className={ROW}>
              <input {...field(1)} />
              {core.id === 'input-datetime-range' && trigger(1)}
            </div>
          </div>
        )}
        {core.id === 'input-date-range' && trigger(0)}
      </div>

      <p
        data-part="helper"
        data-text="wrap"
        id={helperId}
        data-tone={tone}
        aria-live={tone === 'helper' ? undefined : 'polite'}
        hidden={!line}
        className={`text-caption ${helperClass}`}
      >
        {fault === 'outOfRange' ? glueDates(line, [minText, maxText]) : line}
      </p>

      {bodyPortal(
      <div
        {...(attrs.panel ?? {})}
        ref={panelRef}
        aria-labelledby={props.label || mode.range ? `${baseId}-label` : undefined}
        aria-label={props.label || mode.range ? undefined : t('openCalendar')}
        data-part="panel"
        style={panelStyle}
        className={PANEL_POPOVER}
      >
        {mode.range && (
          /* text: whole -- the prompt for the bound the next pick sets. */
          <span data-part="status" aria-live="polite" hidden={!open} className="whitespace-nowrap px-2 text-caption font-medium text-text-muted">
            {t(state.sel.draft.days[0] && !state.sel.draft.days[1] ? 'endDate' : 'startDate')}
          </span>
        )}

        <MonthGrid
          state={state}
          loc={loc}
          t={t}
          min={min}
          max={max}
          onPick={(day) => {
            const gap = dayGap(stateRef.current.cal.focus, day);
            if (gap !== 0) post({ type: 'move', days: gap });
            post({ type: 'pick' });
          }}
          onMove={(days) => post({ type: 'move', days })}
          onMonth={(by) => post({ type: 'month', by })}
        />

        {mode.time && (
          <div className="flex flex-wrap items-center gap-2 px-2">
            {([[0, 'startDate'], [1, 'endDate']] as const)
              .filter(([bound]) => mode.range || bound === 0)
              .map(([bound, key]) => (
                <TimeField
                  key={bound}
                  value={shownTimes(state, bound as 0 | 1)}
                  // Each time field is named for its own bound, never the date control.
                  label={interpolate(t('time'), { label: mode.range ? t(key) : (props.label ?? t('openCalendar')) })}
                  disabled={Boolean(props.disabled)}
                  onCommit={(hhmm) => post({ type: 'time', hhmm, bound: bound as 0 | 1 })}
                />
              ))}
          </div>
        )}

        {mode.explicit && done}
      </div>,
      )}
    </div>
  );
}
