/** Timesheet grid with per-row and column totals and an approval gate. */
import {
  Fragment,
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type SVGProps,
} from 'react';
import { translatorFor } from '../messages';
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import { InputText } from '../input-text/InputText';
import { formatHours, hoursOf } from '../core/timesheet-grid/core';
import { breakpointValue, useMediaQuery } from '../core/_kit/use-core';
import type { Column, TimesheetCell } from '../types';

/** §72 -- editable-grid laid out person × day, with per-row and per-column totals and an approval gate. */
export interface TimesheetGridProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onSubmit' | 'onChange'> {
  /** One row per person: `id`, `name`, and `hours` keyed by column key. A missing or null hour is
   *  UNRECORDED, which is a different fact from zero. */
  rows: Array<Record<string, unknown>>;
  columns: Array<Column>;
  status?: TimesheetStatus;
  editable?: boolean;
  /** The persistence key: the in-progress cells live under `ui:timesheet:draft:<id>`. */
  id: string;
  force_locale?: string;
  /** The page's own read: the sheet is fetching its rows, so the grid reserves them with its skeleton. */
  loading?: boolean;
  onChange?: (cell: TimesheetCell) => void;
  onSubmit?: () => void | Promise<void>;
  /** The toolbar's own act on a rejected week: it returns the sheet to draft, which is not a submit. */
  onReopen?: () => void | Promise<void>;
}

export type TimesheetStatus = 'draft' | 'pending' | 'approved' | 'rejected';

type Row = Record<string, unknown>;

/**
 * Build the key addressing a person-day cell.
 *
 * @param rowKey - person row key.
 * @param columnKey - day column key.
 * @returns the composite cell key.
 */
const at = (rowKey: string, columnKey: string) => `${rowKey}\u0000${columnKey}`;

const SAVED_MS = 2500;

/** The four keys that belong to the caret while a field holds it, never to the grid's cell focus. */
const ARROW_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

/**
 * Read a JSON value from localStorage.
 *
 * @param key - storage key.
 * @returns the parsed value, or null when absent or unreadable.
 */
const storageGet = (key: string): unknown => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
};
/**
 * Write a JSON value to localStorage.
 *
 * @param key - storage key.
 * @param value - value to store.
 */
const storageSet = (key: string, value: unknown): void => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* a blocked store is not a grid failure */
  }
};
/**
 * Build the draft storage key for a sheet id.
 *
 * @param id - the sheet's persistence key.
 * @returns the localStorage key.
 */
const draftKey = (id: string) => `ui:timesheet:draft:${id}`;

/** The identifier column. It is the one column that stays put when the week scrolls sideways, so it is
 *  the one column that must paint its own surface (`sticky` needs an opaque background to sit on). */
const FROZEN = 'sticky start-0 z-[var(--layer-sticky)] border-e border-border-default';

// Day cell width adds one space step to the declared cell size so targets never touch.
const DAY_W = 'w-[calc(var(--component-timesheet-cell-size)+var(--space-2))]';
const TOT_W = 'w-[calc(var(--component-timesheet-cell-size)+var(--space-3))]';

// Person column ceiling: long names truncate instead of pushing the week out.
const PERSON = 'max-w-[var(--component-timesheet-person-width)]';

const HEAD = 'h-[var(--component-table-row-height)] bg-[var(--component-table-header-bg)] font-medium text-text-heading';
const HEAD_FIRST = `${HEAD} ${FROZEN} ${PERSON} px-2 text-start`;
const HEAD_DAY = `${HEAD} ${DAY_W} px-0 text-center`;
const HEAD_TOT = `${HEAD} ${TOT_W} px-2 text-end`;

// Frozen cells paint their band's surface so the column reads as part of its band.
const ROW_HEAD = `${FROZEN} ${PERSON} border-b-[length:var(--border-width-hairline)] bg-surface-default px-2 text-start align-middle text-caption font-normal text-text-body`;
// Focused cell stacks above neighbours; ring stays in its gutter, never clipped.
const CELL = `${DAY_W} relative border-b-[length:var(--border-width-hairline)] border-border-default p-0 text-center align-middle focus-visible:z-[var(--layer-sticky)] focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard  `;
const SUBTOTAL = `${TOT_W} border-b-[length:var(--border-width-hairline)] border-border-default px-2 text-end align-middle text-caption font-semibold text-text-heading`;
const FOOT = 'border-t-[length:var(--border-width-hairline)] border-border-default px-2 align-middle text-caption font-semibold text-text-heading';
const FOOT_FIRST = `${FOOT} ${FROZEN} ${PERSON} border-t-[length:var(--border-width-hairline)] bg-surface-default px-2 text-start`;
const FOOT_TOTAL = `${FOOT} ${DAY_W} px-0 text-center`;
const FOOT_LAST = `${FOOT} ${TOT_W} px-2 text-end`;

/**
 * A glyph composed into a Button must announce itself on the wrapper it is composed as.
 *
 * @param props - SVG props passed to the icon.
 * @returns the send glyph element.
 */
const SendGlyph = (props: SVGProps<SVGSVGElement>) => <Icon name="send" size="sm" data-part="icon" data-icon aria-hidden="true" focusable="false" {...props} />;

/**
 * Render the reopen icon.
 *
 * @param props - SVG props passed to the icon.
 * @returns the reopen glyph element.
 */
const ReopenGlyph = (props: SVGProps<SVGSVGElement>) => <Icon name="rotate-ccw" size="sm" data-part="icon" data-icon aria-hidden="true" focusable="false" {...props} />;

/**
 * Render the retry icon.
 *
 * @param props - SVG props passed to the icon.
 * @returns the retry glyph element.
 */
const RetryGlyph = (props: SVGProps<SVGSVGElement>) => <Icon name="refresh-cw" size="sm" data-part="icon" data-icon aria-hidden="true" focusable="false" {...props} />;

/**
 * Render the error icon.
 *
 * @param props - SVG props passed to the icon.
 * @returns the error glyph element.
 */
const ErrorGlyph = (props: SVGProps<SVGSVGElement>) => <Icon name="circle-alert" size="sm" data-part="icon" data-icon aria-hidden="true" focusable="false" {...props} />;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Split a day column label into weekday and date parts.
 *
 * @param column - the day column.
 * @param locale - locale to format in.
 * @returns weekday, date and full label strings.
 */
function dayParts(column: Column, locale: string | undefined): { weekday: string; date: string; full: string } {
  if (!DATE_ONLY.test(column.key)) return { weekday: column.header, date: '', full: column.header };
  const at = new Date(`${column.key}T00:00:00Z`);
  if (Number.isNaN(at.getTime())) return { weekday: column.header, date: '', full: column.header };
  try {
    const parts = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).formatToParts(at);
    const pick = (type: string) => parts.find((part) => part.type === type)?.value.trim() ?? '';
    const weekday = pick('weekday');
    const date = pick('day');
    return { weekday, date, full: `${weekday} ${date}`.trim() };
  } catch {
    return { weekday: column.header, date: '', full: column.header };
  }
}

/**
 * Return a day column's full label in the given locale.
 *
 * @param column - the day column.
 * @param locale - locale to format in.
 * @returns the full day label.
 */
const dayLabel = (column: Column, locale: string | undefined): string => dayParts(column, locale).full;

/**
 * Return the page-supplied hours for a person-day.
 *
 * @param row - person row object.
 * @param columnKey - day column key.
 * @returns hours, or null when unrecorded.
 */
const supplied = (row: Row, columnKey: string): number | null => {
  const bag = row.hours as Record<string, unknown> | undefined;
  const raw = bag?.[columnKey];
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
};

/**
 * Extract a message from an error, else the fallback.
 *
 * @param err - caught error.
 * @param fallback - fallback message.
 * @returns the error message or fallback.
 */
const message = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

export const TimesheetGrid = forwardRef<HTMLDivElement, TimesheetGridProps>(function TimesheetGrid(
  { rows, columns, status = 'draft', editable = true, id, force_locale, loading: loadingProp, onChange, onSubmit, onReopen, className, ...rest },
  ref,
) {
  const t = useMemo(() => translatorFor('timesheet-grid'), []);
  const narrow = useMediaQuery(`(width < ${breakpointValue('md', '768px')})`);
  const frozen = status !== 'draft';
  /** `disabled` is the page forbidding the edit; `read-only` is the record's own freeze. Both are stated. */
  const disabled = editable === false;
  const writable = !disabled && !frozen;
  /** The one locale this sheet reads and writes through: the page's, else the reader's own. */
  const locale = force_locale || (typeof navigator !== 'undefined' ? navigator.language : '') || 'en-US';

  const rowKey = useCallback((row: Row, index: number) => String(row.id ?? index), []);

  /** The draft: the in-progress cells, restored from this instance's own key and validated against it. */
  const [draft, setDraft] = useState<Record<string, number | null>>(() => {
    const stored = storageGet(draftKey(id)) as { version?: unknown; hours?: unknown } | null;
    if (!stored || stored.version !== 1 || typeof stored.hours !== 'object' || stored.hours === null) return {};
    const knownRows = new Set(rows.map((row, index) => String(row.id ?? index)));
    const knownColumns = new Set(columns.map((column) => column.key));
    const kept: Record<string, number | null> = {};
    for (const [key, value] of Object.entries(stored.hours as Record<string, unknown>)) {
      const [person, day] = key.split('\u0000');
      // A person or a day that is no longer on the sheet is dropped, never guessed at.
      if (!knownRows.has(person) || !knownColumns.has(day)) continue;
      if (value !== null && typeof value !== 'number') continue;
      kept[key] = value;
    }
    return kept;
  });
  /** What a reader has typed, kept apart from the parsed draft so a commit never destroys the text. */
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [cursor, setCursor] = useState('');

  const savedTimer = useRef<number | null>(null);
  const clearSaved = useCallback(() => {
    if (savedTimer.current !== null) {
      window.clearTimeout(savedTimer.current);
      savedTimer.current = null;
    }
    setSaved(false);
  }, []);
  const flashSaved = useCallback(() => {
    if (savedTimer.current !== null) window.clearTimeout(savedTimer.current);
    setSaved(true);
    savedTimer.current = window.setTimeout(() => {
      savedTimer.current = null;
      setSaved(false);
    }, SAVED_MS);
  }, []);
  useEffect(
    () => () => {
      if (savedTimer.current !== null) window.clearTimeout(savedTimer.current);
    },
    [],
  );

  const statusRef = useRef<HTMLSpanElement | null>(null);
  // Return focus after save to submit, else status; frozen week still has a target.
  const submitRef = useRef<HTMLButtonElement | null>(null);
  const settleFocus = useCallback(() => (submitRef.current ?? statusRef.current)?.focus(), []);
  // Wait for saving to clear: disabled Button refuses focus; finally landed on body.
  const returnFocus = useRef(false);
  useEffect(() => {
    if (saving || !returnFocus.current) return;
    returnFocus.current = false;
    settleFocus();
  }, [saving, settleFocus]);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const cellRefs = useRef<Record<string, HTMLElement | null>>({});

  const persist = useCallback(
    (next: Record<string, number | null>) => {
      // One writer for this key, and the whole legal payload or nothing.
      storageSet(draftKey(id), { version: 1, hours: next });
    },
    [id],
  );

  /** The sheet's one hours format: the locale's, so a cell, a subtotal and a total never disagree. */
  const format = useCallback((value: number | null) => (value === null ? '' : formatHours(value, locale)), [locale]);

  const textOf = useCallback(
    (person: string, columnKey: string, row: Row) => {
      const key = at(person, columnKey);
      if (key in typed) return typed[key];
      if (key in draft) return format(draft[key]);
      return format(supplied(row, columnKey));
    },
    [draft, format, typed],
  );

  const setCell = useCallback(
    (person: string, columnKey: string, text: string) => {
      clearSaved();
      const key = at(person, columnKey);
      setTyped((prev) => ({ ...prev, [key]: text }));
      if (text.trim() === '') {
        setDraft((prev) => {
          const next = { ...prev, [key]: null };
          persist(next);
          return next;
        });
        return;
      }
      // Parse hours in sheet locale: 7,5 is valid in comma-decimal locales.
      const parsed = hoursOf(text, locale);
      if (parsed === null) return;
      setDraft((prev) => {
        const next = { ...prev, [key]: parsed };
        persist(next);
        return next;
      });
    },
    [clearSaved, locale, persist],
  );

  const invalidText = useCallback(
    (text: string): boolean => {
      if (text.trim() === '') return false;
      // Shared with core: out of range or unparseable is invalid.
      return hoursOf(text, locale) === null;
    },
    [locale],
  );

  const dirty = useCallback(
    (person: string, columnKey: string, row: Row) => {
      const key = at(person, columnKey);
      return key in draft && draft[key] !== supplied(row, columnKey);
    },
    [draft],
  );

  const cellKeys = useMemo(
    () => rows.flatMap((row, index) => columns.map((column) => at(rowKey(row, index), column.key))),
    [columns, rowKey, rows],
  );
  const firstCell = cellKeys[0] ?? '';
  const anyInvalid = useMemo(
    () =>
      rows.some((row, index) =>
        columns.some((column) => invalidText(textOf(rowKey(row, index), column.key, row))),
      ),
    [columns, invalidText, rowKey, rows, textOf],
  );
  // Loading is the page's prop only; a save never blanks rows for a skeleton.
  const loading = loadingProp === true;
  const empty = rows.length === 0;
  /** A person is dirty when any of that person's days has moved from the value the page supplied. */
  const dirtyRow = useCallback(
    (row: Row, index: number) => columns.some((column) => dirty(rowKey(row, index), column.key, row)),
    [columns, dirty, rowKey],
  );
  const dirtyCount = rows.reduce(
    (count, row, index) => count + columns.filter((column) => dirty(rowKey(row, index), column.key, row)).length,
    0,
  );

  /** Person and day as typed values: never a pre-formatted string, never a date string the page formatted. */
  const emitted = useRef<Record<string, string>>({});
  const emit = useCallback(
    (person: string, columnKey: string, row: Row) => {
      const text = textOf(person, columnKey, row);
      if (invalidText(text)) return;
      const cellKey = at(person, columnKey);
      // Enter blurs the field; an unchanged value is not a second commit.
      if (emitted.current[cellKey] === text) return;
      emitted.current[cellKey] = text;
      onChange?.({
        personId: person,
        date: columnKey,
        hours: text.trim() === '' ? null : hoursOf(text, locale),
        status,
      });
    },
    [invalidText, locale, onChange, status, textOf],
  );

  const save = useCallback(() => {
    if (frozen || disabled || saving || anyInvalid || empty) return;
    clearSaved();
    setSaveError(null);
    let result: void | Promise<void>;
    try {
      result = onSubmit?.();
    } catch (err) {
      setSaveError(message(err, t('saveError')));
      settleFocus();
      return;
    }
    if (!result || typeof (result as Promise<void>).then !== 'function') {
      settleFocus();
      return;
    }
    setSaving(true);
    void (result as Promise<void>)
      .then(() => {
        flashSaved();
      })
      .catch((err: unknown) => {
        // Failed save keeps every edit: draft and typed text stay untouched.
        setSaveError(message(err, t('saveError')));
      })
      .finally(() => {
        setSaving(false);
        returnFocus.current = true;
      });
  }, [anyInvalid, clearSaved, disabled, empty, flashSaved, frozen, onSubmit, saving, settleFocus, t]);

  /** Reopen is the toolbar's own act: a rejected week returns to draft through it, never through Save.
   *  It reports `onReopen`, never `onSubmit` -- a page that reads `onSubmit` as "request approval" must
   *  not re-submit the week it was asked to reopen. */
  const reopen = useCallback(() => {
    let result: void | Promise<void>;
    try {
      result = onReopen?.();
    } catch (err) {
      setSaveError(message(err, t('saveError')));
      return;
    }
    if (!result || typeof (result as Promise<void>).then !== 'function') return;
    setSaving(true);
    void (result as Promise<void>)
      .catch((err: unknown) => setSaveError(message(err, t('saveError'))))
      .finally(() => setSaving(false));
  }, [onReopen, saving, t]);

  const subtotalOf = useCallback(
    (row: Row, index: number) => {
      const person = rowKey(row, index);
      return columns.reduce((sum, column) => {
        const text = textOf(person, column.key, row);
        if (text.trim() === '' || invalidText(text)) return sum;
        return sum + hoursOf(text, locale)!;
      }, 0);
    },
    [columns, invalidText, locale, rowKey, textOf],
  );

  const totalOf = useCallback(
    (column: Column) => {
      // Contract: only a column declaring an aggregate carries a footer total.
      if (!column.aggregate) return null;
      const numbers = rows
        .map((row, index) => textOf(rowKey(row, index), column.key, row))
        .filter((entry) => entry.trim() !== '' && !invalidText(entry))
        .map((entry) => hoursOf(entry, locale)!);
      const { op } = column.aggregate;
      if (op === 'count' || op === 'countDistinct') return numbers.length;
      if (!numbers.length) return 0;
      if (op === 'avg') return numbers.reduce((a, b) => a + b, 0) / numbers.length;
      if (op === 'min') return Math.min(...numbers);
      if (op === 'max') return Math.max(...numbers);
      return numbers.reduce((a, b) => a + b, 0);
    },
    [invalidText, locale, rowKey, rows, textOf],
  );

  /** The §49 grid keyboard model, bound to the cell that holds the roving tabindex. */
  const move = useCallback(
    (columnIndex: number, rowIndex: number, dRow: number, dCol: number) => {
      const nextRow = Math.min(rows.length - 1, Math.max(0, rowIndex + dRow));
      const nextColumn = Math.min(columns.length - 1, Math.max(0, columnIndex + dCol));
      const key = at(rowKey(rows[nextRow], nextRow), columns[nextColumn].key);
      setCursor(key);
      cellRefs.current[key]?.focus();
    },
    [columns, rowKey, rows],
  );

  const onCellKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLTableCellElement>, person: string, columnIndex: number, rowIndex: number) => {
      const column = columns[columnIndex];
      const key = at(person, column.key);
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        move(columnIndex, rowIndex, -1, 0);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        move(columnIndex, rowIndex, 1, 0);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        move(columnIndex, rowIndex, 0, -1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        move(columnIndex, rowIndex, 0, 1);
      } else if (event.key === 'Enter' || event.key === ' ') {
        // Frozen cells ignore Enter/Space; arrows keep navigating the roving stop.
        if (!writable) return;
        event.preventDefault();
        inputRefs.current[key]?.focus();
      }
    },
    [columns, move, writable],
  );

  const revert = useCallback(
    (person: string, columnKey: string) => {
      const key = at(person, columnKey);
      setTyped((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setDraft((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const onInputKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLInputElement>, person: string, columnIndex: number, rowIndex: number, row: Row) => {
      const column = columns[columnIndex];
      const key = at(person, column.key);
      if (event.key === 'Enter') {
        event.preventDefault();
        // Stop bubbling: cell handler would re-focus; Enter commits here.
        event.stopPropagation();
        // Enter commits the value and hands the keyboard to the next day.
        emit(person, column.key, row);
        if (columnIndex < columns.length - 1) {
          const next = at(person, columns[columnIndex + 1].key);
          setCursor(next);
          inputRefs.current[next]?.focus();
        } else {
          setCursor(key);
          cellRefs.current[key]?.focus();
        }
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        // Escape discards the edit and restores the previous value.
        revert(person, column.key);
        setCursor(key);
        cellRefs.current[key]?.focus();
      } else if (ARROW_KEYS.includes(event.key)) {
        // Caret keys move inside the field, never the grid; stop bubbling.
        event.stopPropagation();
      }
    },
    [columns, emit, revert],
  );

  // focus.entry: first cell on mount is the roving tab stop in every state.
  const entered = useRef(false);
  useEffect(() => {
    if (entered.current || firstCell === '') return;
    entered.current = true;
    setCursor(firstCell);
    cellRefs.current[firstCell]?.focus();
  }, [firstCell]);

  const daySpan = useMemo(() => {
    if (!columns.length) return '';
    const first = dayLabel(columns[0], force_locale);
    const last = dayLabel(columns[columns.length - 1], force_locale);
    return first === last ? first : `${first} – ${last}`;
  }, [columns, force_locale]);
  /** The period the week sits in: bare day numbers cannot tell March from June, so the caption names
   *  the month and the year. A week whose days are not ISO dates keeps the plain span. */
  const periodSpan = useMemo(() => {
    const first = columns[0];
    const last = columns[columns.length - 1];
    if (!first || !last || !DATE_ONLY.test(first.key) || !DATE_ONLY.test(last.key)) return daySpan;
    const from = new Date(`${first.key}T00:00:00Z`);
    const to = new Date(`${last.key}T00:00:00Z`);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return daySpan;
    try {
      const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
      const year = new Intl.DateTimeFormat(locale, { year: 'numeric', timeZone: 'UTC' });
      return `${day.format(from)} – ${day.format(to)} ${year.format(to)}`;
    } catch {
      return daySpan;
    }
  }, [columns, daySpan, locale]);
  /** The grid's own name: what it is, then the period it covers. A `<caption>`, not an aria-label. */
  const caption = periodSpan ? `${t('hours')} — ${periodSpan}` : t('hours');

  const states = [
    frozen ? status : 'draft',
    // Read-only is freeze or disabled; disabled is only the page's forbidding.
    frozen || disabled ? 'read-only' : null,
    disabled ? 'disabled' : null,
    dirtyCount > 0 ? 'dirty' : null,
    saving ? 'saving' : null,
    loading ? 'loading' : null,
    anyInvalid ? 'invalid' : null,
    saveError !== null ? 'error' : null,
    empty ? 'empty' : null,
  ].filter(Boolean) as Array<string>;

  const cellState = (person: string, column: Column, row: Row) =>
    [
      frozen ? 'read-only' : null,
      disabled ? 'disabled' : null,
      dirty(person, column.key, row) ? 'dirty' : null,
      invalidText(textOf(person, column.key, row)) ? 'invalid' : null,
    ]
      .filter(Boolean)
      .join(' ') || undefined;

  /** The cell's own ink. The primitive owns the box, so the grid asks its control for the state frame.
   *  A dirty cell is DASHED as well as tinted: the state reads without the hue, which is the one cue a
   *  reader who cannot separate the two ambers is left with. */
  const inputClass = (person: string, column: Column, row: Row) => {
    // Frozen cells drop the field box, reading as values; disabled keeps its paint.
    if (!writable && !disabled) return '[&_input]:border-transparent [&_input]:bg-surface-default [&_input]:text-text-muted';
    if (invalidText(textOf(person, column.key, row))) return '[&_input]:border-error';
    if (dirty(person, column.key, row)) return '[&_input]:border-dashed [&_input]:border-state-dirty';
    return '[&_input]:border-border-default';
  };

  const cellEditor = (person: string, column: Column, row: Row, columnIndex: number, rowIndex: number, tabStop: number | undefined = -1) => {
    const key = at(person, column.key);
    const value = textOf(person, column.key, row);
    const invalid = invalidText(value);
    const label = `${String(row.name ?? '')} — ${dayLabel(column, force_locale)}`;
    // Error row text describes the control via the id the error row carries.
    const errorId = `${id}-${person}-${column.key}-error`;
    return (
      <InputText
        ref={(node) => {
          // Primitive ref points at root; cell target is the inner input.
          inputRefs.current[key] = node?.querySelector('input') ?? null;
        }}
        data-part="control"
        inputMode="decimal"
        enterKeyHint="next"
        autoComplete="off"
        // The reading names the cell; type and locale are the page's.
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        readOnly={!writable}
        disabled={disabled}
        tabIndex={tabStop}
        value={value}
        // Keep the cell geometry and state ink; width floor needs ! over w-fit.
        className={`w-[var(--component-timesheet-cell-size)]! mx-auto [&_input]:text-center ${inputClass(person, column, row)}`}
        onChange={(text) => setCell(person, column.key, text)}
        onKeyDown={(event) => onInputKeyDown(event, person, columnIndex, rowIndex, row)}
      />
    );
  };

  /** A bad reading is answered under the person's row, never inside the 52px day column: a message wrapped
   *  into a cell one number wide turned a 44px row into 158px and pulled the whole week out of alignment.
   *  The message names the day it belongs to, so the row it interrupts is still the row that failed. */
  const errorRow = (person: string, row: Row, rowIndex: number) => {
    const bad = columns.filter((column) => invalidText(textOf(person, column.key, row)));
    if (!bad.length) return null;
    return (
      <tr key={`${person}-error`}>
        <td colSpan={columns.length + 2} className="border-b-[length:var(--border-width-hairline)] border-border-default bg-surface-alert px-2 py-1 text-start">
          {bad.map((column) => (
            <p
              key={column.key}
              id={`${id}-${person}-${column.key}-error`}
              data-part="error"
              role="alert"
              className="whitespace-normal break-words text-caption text-error"
            >
              {`${dayLabel(column, force_locale)} — ${t('invalid')}`}
            </p>
          ))}
        </td>
      </tr>
    );
  };

  const mobileDayLabel = (column: Column) => dayParts(column, force_locale);

  const mobileError = (person: string, row: Row) => {
    const bad = columns.filter((column) => invalidText(textOf(person, column.key, row)));
    if (!bad.length) return null;
    return (
      <div className="border-b-[length:var(--border-width-hairline)] border-border-default bg-surface-alert px-2 py-1">
        {bad.map((column) => (
          <p
            key={column.key}
            id={`${id}-${person}-${column.key}-error`}
            data-part="error"
            role="alert"
            className="whitespace-normal break-words text-caption text-error"
          >
            {`${dayLabel(column, force_locale)} — ${t('invalid')}`}
          </p>
        ))}
      </div>
    );
  };

  const mobileSkeleton = (
    <div className="flex w-full min-w-0 flex-col gap-3">
      {Array.from({ length: Math.max(rows.length, 3) }).map((_, index) => (
        <div key={index} aria-hidden="true" data-part="row" className="flex flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
          <div className="flex items-center justify-between gap-2">
            <span className="block h-[var(--space-3)] w-[calc(var(--component-timesheet-cell-size)*2)] rounded-sm bg-border-control ds-pulse" />
            <span className="block h-[var(--space-3)] w-[var(--space-5)] rounded-sm bg-border-control ds-pulse" />
          </div>
          {columns.map((column) => (
            <div key={column.key} className="flex min-h-[var(--component-timesheet-cell-size)] items-center justify-between gap-2">
              <span className="block h-[var(--space-3)] w-[var(--space-5)] rounded-sm bg-border-control ds-pulse" />
              <span className="block size-[var(--component-timesheet-cell-size)] rounded-md bg-border-control ds-pulse" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );

  const mobileTable = (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <p className="text-start text-caption text-text-muted">{caption}</p>
      {loading ? mobileSkeleton : rows.map((row, rowIndex) => {
        const person = rowKey(row, rowIndex);
        return (
          <div
            key={person}
            data-part="row"
            data-state={dirtyRow(row, rowIndex) ? 'dirty' : undefined}
            className="flex w-full min-w-0 flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised ds-row-enter [animation-duration:var(--duration-aggressive)]"
            style={{ '--i': Math.min(rowIndex, 8) } as CSSProperties}
          >
            <div className="flex items-center justify-between gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-1">
              <span className="min-w-0 whitespace-normal break-words text-caption font-semibold text-text-heading">
                {String(row.name ?? '')}
              </span>
              <span data-part="subtotal" className="whitespace-nowrap text-caption font-semibold tabular-nums text-text-heading">
                {format(subtotalOf(row, rowIndex))}
              </span>
            </div>
            <div className="flex flex-col">
              {columns.map((column, columnIndex) => {
                const key = at(person, column.key);
                const day = mobileDayLabel(column);
                return (
                  <div
                    key={column.key}
                    ref={(node) => {
                      cellRefs.current[key] = node;
                    }}
                    data-part="cell"
                    data-state={cellState(person, column, row)}
                    onFocus={() => setCursor(key)}
                    onBlur={(event) => {
                      if (!writable) return;
                      if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
                      if (dirty(person, column.key, row)) emit(person, column.key, row);
                    }}
                    className="flex min-h-[var(--component-timesheet-cell-size)] items-center justify-between gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-1 last:border-b-0"
                  >
                    <span className="min-w-0 whitespace-normal break-words text-caption text-text-body">
                      {day.weekday}{day.date ? <span className="ms-1 tabular-nums">{day.date}</span> : null}
                    </span>
                    {cellEditor(person, column, row, columnIndex, rowIndex, 0)}
                  </div>
                );
              })}
            </div>
            {mobileError(person, row)}
          </div>
        );
      })}
      <div data-part="footer" className="flex w-full min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
        <span className="pb-1 text-caption font-semibold text-text-heading">{t('total')}</span>
        {columns.map((column) => {
          const day = mobileDayLabel(column);
          return (
            <div
              key={column.key}
              data-part="total"
              className="flex min-h-[var(--component-timesheet-cell-size)] items-center justify-between gap-2 border-b-[length:var(--border-width-hairline)] border-border-default last:border-b-0"
            >
              <span className="min-w-0 whitespace-normal break-words text-caption text-text-body">
                {day.weekday}{day.date ? <span className="ms-1 tabular-nums">{day.date}</span> : null}
              </span>
              <span className="whitespace-nowrap text-caption font-semibold tabular-nums text-text-heading">{format(totalOf(column))}</span>
            </div>
          );
        })}
        <div data-part="total" className="flex min-h-[var(--component-timesheet-cell-size)] items-center justify-between gap-2 pt-1">
          <span className="text-caption font-semibold text-text-heading">{t('total')}</span>
          <span className="whitespace-nowrap text-caption font-semibold tabular-nums text-text-heading">
            {format(rows.reduce((sum, row, index) => sum + subtotalOf(row, index), 0))}
          </span>
        </div>
      </div>
    </div>
  );

  const header = (
    <thead>
      <tr data-part="row">
        <th scope="col" data-part="column-header" className={HEAD_FIRST}>
          <span className="whitespace-nowrap">{t('person')}</span>
        </th>
        {columns.map((column) => {
          const day = dayParts(column, force_locale);
          return (
            <th key={column.key} scope="col" data-part="column-header" className={HEAD_DAY}>
              {/* One cell wide: weekday and date take two lines or neither fits. */}
              <span className="block truncate">{day.weekday}</span>
              <span className="block truncate tabular-nums">{day.date}</span>
            </th>
          );
        })}
        <th scope="col" data-part="column-header" className={HEAD_TOT}>
          <span className="whitespace-nowrap">{t('total')}</span>
        </th>
      </tr>
    </thead>
  );

  /** §18: the skeleton reserves the grid it will replace -- in the grid's own columns and at the cell's
   *  own 44px, not as one full-width bar per row. A bar the width of the table reserves nothing, and
   *  FEWER rows than the sheet holds shifts the footer in. The placeholder fill is `border-control`, not
   *  `surface-mask`: surface-mask on surface-default is 1.18:1 in the light theme, so the reserved rows
   *  read as an empty table, while `border-control` clears 3:1 in both themes. */
  const skeletonRows = Math.max(rows.length, 3);
  const skeleton = (
    <>
      {Array.from({ length: skeletonRows }).map((_, index) => (
        <tr key={index} aria-hidden="true">
          <th className={`${ROW_HEAD} h-[var(--component-timesheet-cell-size)]`}>
            <span className="block h-[var(--space-3)] w-[calc(var(--component-timesheet-cell-size)*2)] rounded-sm bg-border-control ds-pulse" />
          </th>
          {columns.map((column) => (
            <td key={column.key} className={`h-[var(--component-timesheet-cell-size)] ${DAY_W} border-b-[length:var(--border-width-hairline)] border-border-default p-0 text-center`}>
              <span className="mx-auto block size-[var(--component-timesheet-cell-size)] rounded-md bg-border-control ds-pulse" />
            </td>
          ))}
          <th className={`h-[var(--component-timesheet-cell-size)] ${TOT_W} border-b-[length:var(--border-width-hairline)] border-border-default px-2`}>
            <span className="ms-auto block h-[var(--space-3)] w-[var(--space-5)] rounded-sm bg-border-control ds-pulse" />
          </th>
        </tr>
      ))}
    </>
  );

  // Below md, render card frame only; one tree at a time, no duplicate inputs.
  const table = narrow ? mobileTable : (
    <div data-scroll-container className="w-full overflow-x-auto">
      {/* w-auto: grid fits content; host controls room, frame still fills. */}
      <table
        role="grid"
        aria-readonly={frozen || undefined}
        className="w-auto bg-surface-default border-separate border-spacing-x-2 border-spacing-y-2 text-caption"
      >
        {/* Show period caption; accessible name matches it. */}
        <caption className="pb-2 text-start text-caption text-text-muted">{caption}</caption>
        {header}
        <tbody>
          {loading
            ? skeleton
            : rows.map((row, rowIndex) => {
                  const person = rowKey(row, rowIndex);
                  return (
                    <Fragment key={person}>
                    <tr data-part="row" data-state={dirtyRow(row, rowIndex) ? 'dirty' : undefined} className="ds-row-enter [animation-duration:var(--duration-aggressive)]" style={{ '--i': Math.min(rowIndex, 8) } as CSSProperties}>
                      <th scope="row" className={`${ROW_HEAD} h-[var(--component-timesheet-cell-size)]`}>
                        {/* single: one line, the full name in the accessible name. */}
                        <span className="block truncate" title={String(row.name ?? '')}>
                          {String(row.name ?? '')}
                        </span>
                      </th>
                      {columns.map((column, columnIndex) => {
                        const key = at(person, column.key);
                        return (
                          <td
                            key={column.key}
                            ref={(node) => {
                              cellRefs.current[key] = node;
                            }}
                            data-part="cell"
                            data-state={cellState(person, column, row)}
                            // Roving tab stop, even frozen.
                            tabIndex={cursor === key ? 0 : -1}
                            onFocus={() => setCursor(key)}
                            onKeyDown={(event) => onCellKeyDown(event, person, columnIndex, rowIndex)}
                            // Blur commits a dirty cell from any input.
                            onBlur={(event) => {
                              if (!writable) return;
                              if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
                              if (dirty(person, column.key, row)) emit(person, column.key, row);
                            }}
                            className={`h-[var(--component-timesheet-cell-size)] ${CELL}`}
                          >
                            {cellEditor(person, column, row, columnIndex, rowIndex)}
                          </td>
                        );
                      })}
                      {/* Subtotal is a td, not a row header; keep one row header. */}
                      <td data-part="subtotal" className={`h-[var(--component-timesheet-cell-size)] ${SUBTOTAL}`}>
                        <span className="whitespace-nowrap tabular-nums">{format(subtotalOf(row, rowIndex))}</span>
                      </td>
                    </tr>
                    {errorRow(person, row, rowIndex)}
                    </Fragment>
                  );
                })}
        </tbody>
        <tfoot data-part="footer">
          <tr data-part="row">
            <th scope="row" className={`${FOOT_FIRST} h-[var(--component-table-row-height)]`}>
              <span className="whitespace-nowrap">{t('total')}</span>
            </th>
            {columns.map((column) => (
              <td key={column.key} data-part="total" className={`${FOOT_TOTAL} h-[var(--component-table-row-height)]`}>
                <span className="whitespace-nowrap tabular-nums">{format(totalOf(column))}</span>
              </td>
            ))}
            <td data-part="total" className={`${FOOT_LAST} h-[var(--component-table-row-height)]`}>
              <span className="whitespace-nowrap tabular-nums">
                {format(rows.reduce((sum, row, index) => sum + subtotalOf(row, index), 0))}
              </span>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );

  return (
    <div
      {...rest}
      ref={ref}
      id={id}
      data-ui="timesheet-grid"
      data-part="root"
      data-state={states.join(' ')}
      aria-busy={loading || saving || undefined}
      className={`w-full text-text-body ds-suspends ${className ?? ''}`}
    >
      {/* Grid and toolbar share one width basis; toolbar aligns to table edge. */}
      <div className={narrow ? 'w-full min-w-0' : 'w-fit max-w-full'}>
      {/* Toolbar states condition and actions only; footer owns the total. */}
      <div
        data-part="toolbar"
        role="toolbar"
        aria-label={caption}
        aria-busy={saving || undefined}
        className="flex flex-wrap items-center justify-between gap-2 pb-2"
      >
        <span
          ref={statusRef}
          data-part="summary"
          role="status"
          aria-live="polite"
          tabIndex={-1}
          className="flex items-center gap-2 whitespace-nowrap text-caption text-text-heading"
        >
          <span className="font-medium">{t(status)}</span>
          {saved ? <span className="text-state-committed">{`· ${t('saved')}`}</span> : null}
          {dirtyCount > 0 ? (
            <span className="text-text-muted">{`· ${t('changes', { count: dirtyCount })}`}</span>
          ) : null}
        </span>

        <span className="flex flex-wrap items-center gap-2">
          {saveError !== null ? (
            <Button variant="outline" size="sm" onActivate={save}>
              <RetryGlyph data-icon />
              <span className="whitespace-nowrap">{t('retry')}</span>
            </Button>
          ) : null}
          {status === 'rejected' ? (
            <Button variant="outline" size="sm" loading={saving} onActivate={reopen}>
              <ReopenGlyph data-icon />
              <span className="whitespace-nowrap">{t('reopen')}</span>
            </Button>
          ) : null}
          {status === 'draft' ? (
            <Button
              ref={submitRef}
              variant="primary"
              size="sm"
              loading={saving}
              disabled={!writable || anyInvalid || empty}
              onActivate={save}
            >
              <SendGlyph data-icon />
              <span className="whitespace-nowrap">{t('submit')}</span>
            </Button>
          ) : null}
        </span>
      </div>

      {/* Save error under toolbar: word, glyph and retry action; not colour-only. */}
      <p
        data-part="save-error"
        data-text="wrap"
        role="alert"
        hidden={saveError === null}
        className="mb-2 flex items-start gap-2 whitespace-normal break-words text-caption text-error ds-list-enter"
      >
        {saveError === null ? null : (
          <>
            <ErrorGlyph style={{ marginTop: 'calc((1lh - var(--icon-size-sm)) / 2)' }} />
            <span>{saveError}</span>
          </>
        )}
      </p>

      {table}

      {/* Empty period keeps columns and zero totals; empty note sits underneath. */}
      {/* Empty note aligns to the grid's left edge, not frame centre. */}
      <div data-part="empty" hidden={!empty} className="flex w-full flex-col items-start gap-2 pt-3">
        {/* Glyph plus sentence states the empty week as a component. */}
        <p className="flex items-center gap-2 whitespace-normal break-words text-caption text-text-muted">
          <Icon name="calendar-days" size="sm" data-part="icon" data-icon aria-hidden="true" focusable="false" />
          {t('empty')}
        </p>
      </div>
      </div>
    </div>
  );
});
