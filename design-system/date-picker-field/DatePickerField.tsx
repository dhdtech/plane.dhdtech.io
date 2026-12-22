/** Consolidated start/due date field with start-of-week preference, timezone-safe days and clear helpers. */
import { forwardRef, useEffect, useId, useState, type HTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';
import { Label } from '../label/Label';
import { useTranslator } from '../messages';

export interface DateFieldValue {
  start: string | null;
  due: string | null;
  payload: string | null;
}

export interface DatePickerFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  start?: Date | string | null;
  due?: Date | string | null;
  /** 0 = Sunday .. 6 = Saturday; overrides the locale's first day for display order. */
  startOfWeek?: number;
  /** IANA timezone label; date-only days keep the same calendar day across timezone changes. */
  timezone?: string;
  locale?: string | null;
  label?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  disabled?: boolean;
  invalid?: boolean;
  required?: boolean;
  clearable?: boolean;
  open?: boolean;
  onChange?: (value: DateFieldValue) => void;
  onClear?: () => void;
  onOpenChange?: (open: boolean) => void;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-1 text-text-body';
const LABEL = 'w-full max-w-full text-caption font-medium text-text-body';
const ROW = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const CONTROL =
  'inline-flex min-h-[var(--component-field-height)] min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 text-body text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const ICON_BUTTON =
  'inline-flex size-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const PANEL =
  'flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3 shadow-md';
const GRID = 'grid grid-cols-7 gap-1';
const WEEKDAY = 'flex size-[var(--size-8)] items-center justify-center text-caption text-text-muted';
const DAY =
  'flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent text-caption text-text-body hover:bg-surface-hover ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const DAY_SELECTED = 'bg-surface-brand text-text-on-brand hover:bg-surface-brand';
const HELPER = 'm-0 block w-full break-words text-caption text-text-muted data-[tone=error]:text-error data-[tone=success]:text-success';
const STATUS = 'text-caption text-success';

/**
 * Normalises a Date or ISO day to a yyyy-mm-dd calendar day without timezone shifting.
 *
 * @param value - Date, ISO day string or null.
 * @returns The ISO day or null.
 */
function isoDay(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (match) return `${match[1]}-${match[2]}-${match[3]}`;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return null;
    return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, '0')}-${String(parsed.getUTCDate()).padStart(2, '0')}`;
  }
  if (Number.isNaN(value.getTime())) return null;
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, '0')}-${String(value.getUTCDate()).padStart(2, '0')}`;
}

function partsOf(iso: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]) - 1, d: Number(match[3]) };
}

const pad = (n: number): string => String(n).padStart(2, '0');

export const DatePickerField = forwardRef<HTMLDivElement, DatePickerFieldProps>(function DatePickerField(
  {
    start: startProp = null,
    due: dueProp = null,
    startOfWeek = 0,
    timezone = 'UTC',
    locale = 'en-US',
    label = 'Start and due date',
    helper = null,
    error = null,
    success = null,
    disabled = false,
    invalid = false,
    required = false,
    clearable = true,
    open: openProp = null,
    onChange,
    onClear,
    onOpenChange,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('date-picker-field');
  const safeLocale = (() => {
    const candidate = locale ?? 'en-US';
    try { new Intl.DateTimeFormat(candidate); return candidate; } catch { return 'en-US'; }
  })();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [start, setStart] = useState<string | null>(isoDay(startProp));
  const [due, setDue] = useState<string | null>(isoDay(dueProp));
  const [innerOpen, setInnerOpen] = useState(false);
  const [active, setActive] = useState<'start' | 'due'>('start');
  const [notice, setNotice] = useState<string | null>(null);
  const [view, setView] = useState(() => {
    const initial = partsOf(isoDay(startProp) ?? isoDay(dueProp) ?? '') ?? { y: 2026, m: 2, d: 15 };
    return { y: initial.y, m: initial.m };
  });

  useEffect(() => { setStart(isoDay(startProp)); }, [startProp]);
  useEffect(() => { setDue(isoDay(dueProp)); }, [dueProp]);

  const isOpen = openProp ?? innerOpen;
  const bad = Boolean(error || invalid);
  const states = [isOpen ? 'open' : '', disabled ? 'disabled' : '', bad ? 'error' : '', invalid ? 'invalid' : ''].filter(Boolean).join(' ');
  const helperId = `${uid}-helper`;
  const labelId = `${uid}-label`;
  const line = error ?? (bad ? t('invalid') : null) ?? success ?? helper;

  const fmt = (day: string | null): string => {
    const p = day ? partsOf(day) : null;
    if (!p) return t('empty');
    const dt = new Date(Date.UTC(p.y, p.m, p.d));
    try {
      return new Intl.DateTimeFormat(safeLocale, { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' }).format(dt);
    } catch {
      return day ?? t('empty');
    }
  };

  const first = new Date(Date.UTC(view.y, view.m, 1));
  const offset = (first.getUTCDay() - startOfWeek + 7) % 7;
  const total = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const weekdays = Array.from({ length: 7 }, (_, i) => (startOfWeek + i) % 7);
  const cells: Array<string | null> = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: total }, (_, i) => `${view.y}-${pad(view.m + 1)}-${pad(i + 1)}`),
  ];
  const monthLabel = new Intl.DateTimeFormat(safeLocale, { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(first);
  const dayName = (dow: number): string => new Intl.DateTimeFormat(safeLocale, { timeZone: 'UTC', weekday: 'short' }).format(new Date(Date.UTC(2026, 2, 1 + dow)));

  const emit = (nextStart: string | null, nextDue: string | null) => {
    onChange?.({ start: nextStart, due: nextDue, payload: nextDue ?? nextStart });
  };

  const openCalendar = (bound: 'start' | 'due') => {
    if (disabled) return;
    setActive(bound);
    const next = !isOpen;
    if (openProp === null) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const pickDay = (day: string) => {
    let nextStart = start;
    let nextDue = due;
    if (active === 'start') nextStart = day;
    else nextDue = day;
    setStart(nextStart);
    setDue(nextDue);
    setNotice(t('picked', { date: fmt(day) }));
    emit(nextStart, nextDue);
  };

  const clear = () => {
    setStart(null);
    setDue(null);
    setNotice(t('cleared'));
    onClear?.();
    onChange?.({ start: null, due: null, payload: null });
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="date-picker-field"
      data-part="root"
      data-state={states || undefined}
      data-timezone={timezone}
      data-start-of-week={startOfWeek}
      role="group"
      aria-label={label ?? t('calendarLabel')}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <Label id={labelId} data-part="label" marker="symbol" required={required} className={LABEL}>
        {label ?? ''}
      </Label>
      <div className={ROW}>
        <button
          type="button"
          data-part="start-control"
          className={[CONTROL, active === 'start' && isOpen ? 'ring-[length:var(--focus-ring-width)] ring-focus-ring' : ''].join(' ')}
          aria-label={`${t('startLabel')}: ${fmt(start)}`}
          aria-expanded={isOpen && active === 'start'}
          aria-describedby={helperId}
          disabled={disabled}
          onClick={() => openCalendar('start')}
        >
          <span className="truncate">{t('startLabel')}: {fmt(start)}</span>
        </button>
        <button
          type="button"
          data-part="due-control"
          className={[CONTROL, active === 'due' && isOpen ? 'ring-[length:var(--focus-ring-width)] ring-focus-ring' : ''].join(' ')}
          aria-label={`${t('dueLabel')}: ${fmt(due)}`}
          aria-expanded={isOpen && active === 'due'}
          aria-describedby={helperId}
          disabled={disabled}
          onClick={() => openCalendar('due')}
        >
          <span className="truncate">{t('dueLabel')}: {fmt(due)}</span>
        </button>
        <button
          type="button"
          data-part="trigger"
          className={ICON_BUTTON}
          aria-label={isOpen ? t('closeCalendar') : t('openCalendar')}
          aria-expanded={isOpen}
          disabled={disabled}
          onClick={() => openCalendar(active)}
        >
          <Icon name="calendar-days" size="md" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-part="clear"
          className={ICON_BUTTON}
          aria-label={t('clear')}
          disabled={disabled || !clearable || (start === null && due === null)}
          onClick={clear}
        >
          <Icon name="x" size="md" aria-hidden="true" />
        </button>
        <span data-part="icon" data-state={start || due ? 'selected' : 'empty'} aria-hidden="true" className="inline-flex size-[var(--icon-size-md)] items-center justify-center text-text-muted">
          <Icon name={start || due ? 'calendar-check' : 'calendar'} size="md" aria-hidden="true" />
        </span>
      </div>

      <div data-part="panel" hidden={!isOpen} className={PANEL} role="group" aria-label={t('calendarLabel')}>
        <div className="flex items-center justify-between gap-2">
          <button type="button" data-part="prev" className={ICON_BUTTON} aria-label={t('prevMonth')} onClick={() => setView((v) => (v.m === 0 ? { y: v.y - 1, m: 11 } : { y: v.y, m: v.m - 1 }))}>
            <Icon name="chevron-left" size="md" aria-hidden="true" />
          </button>
          <span data-part="month" className="text-caption font-medium text-text-body">{monthLabel}</span>
          <button type="button" data-part="next" className={ICON_BUTTON} aria-label={t('nextMonth')} onClick={() => setView((v) => (v.m === 11 ? { y: v.y + 1, m: 0 } : { y: v.y, m: v.m + 1 }))}>
            <Icon name="chevron-right" size="md" aria-hidden="true" />
          </button>
        </div>
        <div className={GRID}>
          {weekdays.map((dow) => (
            <span key={dow} data-part="weekday" className={WEEKDAY} aria-hidden="true">{dayName(dow)}</span>
          ))}
          {cells.map((day, i) =>
            day === null ? (
              <span key={`blank-${i}`} aria-hidden="true" />
            ) : (
              <button
                key={day}
                type="button"
                data-part="day"
                data-day={day}
                aria-pressed={day === start || day === due}
                aria-label={fmt(day)}
                className={[DAY, day === start || day === due ? DAY_SELECTED : ''].join(' ')}
                onClick={() => pickDay(day)}
              >
                {Number(day.slice(8))}
              </button>
            ),
          )}
        </div>
      </div>

      <p id={helperId} data-part="helper" data-tone={bad ? 'error' : success ? 'success' : 'helper'} hidden={!line} className={HELPER}>
        {line ? <span role={bad ? 'alert' : success ? 'status' : undefined}>{line}</span> : null}
      </p>
      <span data-part="status" role="status" aria-live="polite" className={STATUS}>{notice ?? ''}</span>
    </div>
  );
});
