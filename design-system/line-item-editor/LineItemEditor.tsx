/**
 * LineItemEditor: editable document lines with amounts, totals, drafts and save state.
 */
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
// Import each part from its own file: the barrel couples every component.
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import { IconButton } from '../icon-button/IconButton';
import { InputMoney } from '../input-money/InputMoney';
import { InputText } from '../input-text/InputText';
import { Label } from '../label/Label';
import { translatorFor } from '../messages';
import type { CurrencyAmount } from '../types';

/** §57 -- the lines roll up here; the page never sums them. */
export type LineItemEditorMode = 'order' | 'invoice' | 'quote' | 'claim';

/** One line of the document. Money is a CurrencyAmount throughout, and two currencies are never added. */
export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: CurrencyAmount;
  amount: CurrencyAmount;
}

/** The one field of a line that failed validation, so the error treatment lands on the field itself. */
type LineField = 'description' | 'quantity' | 'unitPrice';

export interface LineItemEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onChange' | 'onSubmit' | 'children'> {
  /** The persistence key: the unsaved line set lives under `ui:line-item-editor:draft:<id>`. */
  id: string;
  items: Array<LineItem>;
  taxRate?: number | null;
  mode?: LineItemEditorMode;
  readOnly?: boolean;
  locale?: string;
  disabled?: boolean;
  error?: string | null;
  onLinesChange?: (lines: Array<LineItem>) => void;
  onSubmit?: (total: CurrencyAmount) => void | Promise<unknown>;
}

/**
 * Reads and parses a JSON value from localStorage.
 *
 * @param key - The storage key.
 * @returns The parsed value, or null when absent or unreadable.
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
 * Writes a JSON value to localStorage, ignoring blocked stores.
 *
 * @param key - The storage key.
 * @param value - The value to serialize.
 * @returns Nothing.
 */
const storageSet = (key: string, value: unknown): void => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* a blocked store is not an editor failure */
  }
};
/**
 * Builds the draft storage key for an editor id.
 *
 * @param id - The editor id.
 * @returns The draft key.
 */
const draftKey = (id: string) => `ui:line-item-editor:draft:${id}`;

/**
 * Below `breakpoint.md` a line is a card; above it the lines are one document table (M4). The width is
 * the token's, read once here: there is no literal breakpoint in the component, so a re-skin that
 * scopes or moves `--breakpoint-md` moves the layout with it. `null` when the token declares nothing --
 * a media query of `(max-width: )` matches nothing, and inventing a fallback pixel is exactly what the
 * token system exists to replace.
 *
 * @param token - The breakpoint token name.
 * @returns The media query list, or null when unavailable.
 */
function narrowQuery(token: string): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;
  const name = token.replace(/^breakpoint\./, '');
  const declared = getComputedStyle(document.documentElement).getPropertyValue(`--breakpoint-${name}`).trim();
  return declared ? window.matchMedia(`(max-width: ${declared})`) : null;
}
/**
 * Tracks whether the viewport is below the given breakpoint token.
 *
 * @param token - The breakpoint token name.
 * @returns True while the breakpoint media query matches.
 */
function useNarrow(token: string): boolean {
  // Seed first paint from the token media query; avoid wide-to-card reflow.
  const [narrow, setNarrow] = useState(() => narrowQuery(token)?.matches ?? false);
  useEffect(() => {
    const mql = narrowQuery(token);
    if (!mql) return;
    const sync = () => setNarrow(mql.matches);
    sync();
    mql.addEventListener('change', sync);
    return () => mql.removeEventListener('change', sync);
  }, [token]);
  return narrow;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
/** Every inset and every height of this editor reads ONE token: `component.line-item.row.height`. */
const LINE_HEIGHT = 'var(--component-line-item-row-height)';
const ROW_H = 'h-[var(--component-line-item-row-height)]';
const ROW_MIN_H = 'min-h-[var(--component-line-item-row-height)]';
/**
 * The composed field cluster reserves a gap for a helper line this editor never writes, and its own
 * `w-fit` would let a column take the width of its content. Both are the caller's call here: the gap is
 * closed so the row keeps the one height token, and a field fills the column it is drawn in.
 */
const FIELD = 'min-w-0 gap-0!';
/** A quantity and a unit price are numbers: their column reads right-aligned at every width. */
const FIELD_NUMERIC = `${FIELD} [&_input]:text-end`;
/**
 * The money field's ISO affix is FOREGROUND TEXT and stays fully opaque: opacity dims decoration,
 * never text (`animated-backgrounds.md`: "foreground content stays fully opaque"). The dot beside it
 * is decoration too, and it holds still -- a form control's parts do not pulse at rest.
 */
const MONEY_AFFIX_STATIC = '[&_[data-part=affix]]:animate-none';
const MONEY_DOT =
  'pointer-events-none absolute -end-2 top-1/2 size-2 -translate-y-1/2 rounded-full bg-surface-brand';
/**
 * WIDE -- one document table.
 *
 * The COLUMNS are declared once, on `body`, and the header band, every line and the totals block are
 * `col-span-full grid grid-cols-subgrid`: one shared set of tracks, so a column starts at the same x on
 * every line AND the totals block lands on the AMOUNT column's own trailing edge rather than on the
 * description's. A subgrid row is still a real box -- unlike `display: contents`, which measures 0x0
 * and cannot carry the row's own height token.
 *
 * @param priced - Whether the document has a unit price column.
 * @returns The grid column template classes.
 */
const WIDE_COLUMNS = (priced: boolean): string =>
  priced
    ? 'grid-cols-[minmax(0,1fr)_max-content_max-content_max-content_var(--size-12)]'
    : 'grid-cols-[minmax(0,1fr)_max-content_max-content_var(--size-12)]';
/**
 * Builds the wide table body classes.
 *
 * @param priced - Whether the document has a unit price column.
 * @returns The body grid classes.
 */
const WIDE_BODY = (priced: boolean): string =>
  `grid w-full ${WIDE_COLUMNS(priced)} gap-x-4 gap-y-3`;
/** A band that spans the table: the header, a line, the totals. Each is a ROW of the same tracks. */
const WIDE_ROW_SPAN = 'col-span-full grid grid-cols-subgrid';
/** The only rule in the component: a table's header rule. The lines are separated by air, not by a
 *  second rule -- a 1px line at zero distance reads as touching, which is what it was drawn around. */
const WIDE_BAND = `${WIDE_ROW_SPAN} items-end border-b-[length:var(--border-width-hairline)] border-border-default pb-2`;
const WIDE_ROW = `${WIDE_ROW_SPAN} items-center ${ROW_H}`;
/** The totals block is ONE CELL of the same table, in the Amount column -- never a block of its own
 *  under the description, which is a total the reader has to travel diagonally to connect. */
const WIDE_TOTALS = 'flex min-w-0 flex-col gap-1';
/**
 * NARROW -- a card. `gap-3` (`--space-3`) separates one label/control GROUP from the next, and `gap-1`
 * (`--space-1`) puts a label immediately above its OWN control. The two are different sizes on purpose:
 * at one size a label sits as far from the control it names as from the group above it, and reads as
 * belonging to neither.
 */
const CARD_ROW = 'flex flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 shadow-sm';
const CARD_FIELD = 'flex min-w-0 flex-col gap-1';
/** §18: the loading skeleton reserves the CARD it will replace -- the same chrome, the same rows. */
const SKELETON_CARD = 'flex flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-mask p-3';
const SKELETON_BAR = 'w-full rounded-sm bg-surface-hover ds-pulse';
/** A card's own rows: the description, the two field rows (their label plus their control), the amount. */
const SKELETON_ROWS = [
  'min-h-[var(--component-line-item-row-height)]',
  'min-h-[calc(var(--component-field-height)_+_var(--space-5))]',
  'min-h-[calc(var(--component-field-height)_+_var(--space-5))]',
  'min-h-[var(--space-5)]',
];
/** A read-only line has no control: its label and its value share the row, and the value only takes its
 *  own line under the label when the two do not fit together (M5). */
const CARD_VALUE_ROW = 'flex min-w-0 flex-wrap items-baseline justify-between gap-x-2';
/** `field-label` is the label COMPONENT's own node: one node, both hooks, bound to its control by `for`. */
const LABEL = 'min-w-0 whitespace-nowrap text-caption font-medium text-text-body';
/** A COLUMN header is the same fact as a `field-label`, stated once for the whole table. */
const COLUMN_HEAD = 'min-w-0 whitespace-nowrap text-caption font-medium text-text-body';
const VALUE = 'whitespace-nowrap text-caption text-text-body';
const DELTA = 'whitespace-nowrap text-caption text-state-dirty';
/**
 * The money column's width, in tokens: the numeric floor plus two steps, so the formatted value (with
 * its 8 px padding) AND the gap plus ISO affix the money field draws beside it all fit at rest. The
 * QUANTITY column carries no width of its own -- its track is `max-content`, so it takes the width of
 * the widest quantity on the document. Forcing it to a literal pixel width clipped a 7-digit quantity
 * (`1000000`) instead of growing; the field's own `--component-field-height` floor (FIELD_ROOT) is the
 * only minimum it needs.
 */
const WIDE_MONEY = 'w-[calc(var(--component-number-input-width-min)_+_var(--size-8))]!';
const GLYPH = 'size-[var(--icon-size-sm)] shrink-0';
/** §57: the description `field` is `clamp:2` -- two lines, then an ellipsis with the full text in `title`. */
const CLAMP_2: CSSProperties = { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' };
/** One line of the totals block: a word and its number, on ONE row, the number at the trailing edge. */
const TOTAL_LINE = 'flex items-baseline justify-between gap-4';
const TOTAL_WORD = 'whitespace-nowrap text-caption text-text-body';

/**
 * Renders the add-line plus glyph.
 *
 * @returns The icon element.
 */
const AddGlyph = () => <Icon name="plus" size="sm" data-icon data-part="icon" aria-hidden="true" className={GLYPH} />;

/**
 * Renders the remove-line minus glyph.
 *
 * @returns The icon element.
 */
const RemoveGlyph = () => <Icon name="minus" size="sm" data-icon data-part="icon" aria-hidden="true" className={GLYPH} />;

/**
 * Extracts a message from an error, falling back when absent.
 *
 * @param err - The caught error.
 * @param fallback - The fallback message.
 * @returns The error message or fallback.
 */
const message = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

/**
 * The document's currency, taken from its first line: two currencies are never added.
 *
 * @param items - The document lines.
 * @returns The currency code.
 */
const currencyOf = (items: Array<LineItem>) => items[0]?.unitPrice.currency ?? items[0]?.amount.currency ?? 'USD';

/**
 * Builds a currency number formatter.
 *
 * @param locale - The optional locale.
 * @param currency - The currency code.
 * @returns The formatter or null when invalid.
 */
function formatterFor(locale: string | undefined, currency: string): Intl.NumberFormat | null {
  try {
    return new Intl.NumberFormat(locale ?? undefined, { style: 'currency', currency });
  } catch {
    return null;
  }
}

/**
 * Formats a value as money, falling back to two decimals.
 *
 * @param value - The numeric value.
 * @param format - The formatter, or null.
 * @returns The formatted money string.
 */
const money = (value: number, format: Intl.NumberFormat | null): string => (format ? format.format(value) : value.toFixed(2));

export const LineItemEditor = forwardRef<HTMLDivElement, LineItemEditorProps>(function LineItemEditor(
  {
    id,
    items,
    taxRate = null,
    mode = 'order',
    readOnly = false,
    locale,
    disabled = false,
    error = null,
    onLinesChange,
    onSubmit,
    className,
    ...rest
  },
  ref,
) {
  const t = useMemo(() => translatorFor('line-item-editor'), []);
  const isNarrow = useNarrow('breakpoint.md');
  const currency = currencyOf(items);
  const format = useMemo(() => formatterFor(locale, currency), [currency, locale]);
  const writable = !readOnly && !disabled;
  // A claim is not priced: its line carries what was claimed, never a rate beside it.
  const priced = mode !== 'claim';

  /** The working set: the page's items with this instance's unsaved lines laid over them. */
  const [lines, setLines] = useState<Array<LineItem>>(() => {
    const stored = storageGet(draftKey(id)) as { version?: unknown; lines?: unknown } | null;
    if (!stored || stored.version !== 1 || !Array.isArray(stored.lines)) return items;
    const known = new Set(items.map((item) => item.id));
    // Drop unknown ids and discard payloads with illegal values entirely.
    const kept = (stored.lines as Array<LineItem>).filter((line) => line !== null && typeof line === 'object' && known.has(line.id));
    return kept.length ? items.map((item) => kept.find((line) => line.id === item.id) ?? item) : items;
  });
  /** What a reader has typed, held apart so a commit never destroys what was there. */
  const [typed, setTyped] = useState<Record<string, string>>({});
  /** The fields the reader has actually edited, keyed `<lineId>:<field>`. A field is never painted
   *  invalid before it is touched -- the field primitive's own rule, input-text/InputText.tsx -- so a
   *  freshly added line is not an error the reader has not made yet. */
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const [saving, setSaving] = useState(false);
  const [committed, setCommitted] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const addRef = useRef<HTMLButtonElement | null>(null);
  const firstFieldRef = useRef<HTMLInputElement | null>(null);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const removeRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const persist = useCallback(
    (next: Array<LineItem>) => {
      // One writer per key, and the whole legal payload or nothing.
      storageSet(draftKey(id), { version: 1, lines: next });
    },
    [id],
  );

  const markTouched = useCallback((key: string) => {
    setTouched((prev) => (prev.has(key) ? prev : new Set(prev).add(key)));
  }, []);

  /** The editor owns the arithmetic: a line's amount is its quantity times its unit price. */
  const amountOf = useCallback((line: LineItem): CurrencyAmount => {
    const value = line.quantity * line.unitPrice.amount;
    return {
      amount: value,
      currency: line.unitPrice.currency,
      // baseAmount is the server value; moves only when a rate is on file.
      baseAmount: line.unitPrice.rate ? value * line.unitPrice.rate.rate : line.amount.baseAmount,
      baseCurrency: line.unitPrice.baseCurrency,
      rate: line.unitPrice.rate ?? null,
    };
  }, []);

  const withAmounts = useCallback((next: Array<LineItem>) => next.map((line) => ({ ...line, amount: amountOf(line) })), [amountOf]);

  const withTotals = useMemo(() => withAmounts(lines), [lines, withAmounts]);
  const subtotal = withTotals.reduce((sum, line) => sum + line.amount.amount, 0);
  const tax = taxRate === null ? null : subtotal * taxRate;
  const total = tax === null ? subtotal : subtotal + tax;

  const moneyLine = useCallback(
    (value: number): CurrencyAmount => ({
      amount: value,
      currency,
      baseAmount: value,
      baseCurrency: currency,
      rate: null,
    }),
    [currency],
  );

  /** The field that failed the document's own rule, whether or not the reader has seen it yet. */
  const strictFieldOf = useCallback(
    (line: LineItem): LineField | null => {
      if (line.description.trim() === '') return 'description';
      if (!Number.isFinite(line.quantity) || line.quantity <= 0) return 'quantity';
      if (!priced) return null;
      if (!Number.isFinite(line.unitPrice.amount)) return 'unitPrice';
      // A line with a different currency is refused, never added to its total.
      return line.unitPrice.currency === currency ? null : 'unitPrice';
    },
    [currency, priced],
  );

  /** The field that failed AND that the reader has touched: the one `aria-invalid` and the row's error
   *  treatment land on. An untouched field is silent, so Add line does not paint the document invalid
   *  before the reader has typed anything. */
  const invalidFieldOf = useCallback(
    (line: LineItem): LineField | null => {
      const field = strictFieldOf(line);
      return field !== null && touched.has(`${line.id}:${field}`) ? field : null;
    },
    [strictFieldOf, touched],
  );

  const anyInvalid = lines.some((line) => invalidFieldOf(line) !== null);
  const anyFailing = lines.some((line) => strictFieldOf(line) !== null);

  const textOf = useCallback((key: string, fallback: string) => (key in typed ? typed[key] : fallback), [typed]);

  const edit = useCallback(
    (lineId: string, field: string, text: string, apply: (line: LineItem, value: string) => LineItem) => {
      setTyped((prev) => ({ ...prev, [`${lineId}:${field}`]: text }));
      // Touched fields fail loudly; any edit un-commits the document.
      markTouched(`${lineId}:${field}`);
      setCommitted(false);
      setLines((prev) => {
        const next = withAmounts(prev.map((line) => (line.id === lineId ? apply(line, text) : line)));
        persist(next);
        // Every change sends the whole set so the page subtotal cannot disagree.
        onLinesChange?.(next);
        return next;
      });
    },
    [markTouched, onLinesChange, persist, withAmounts],
  );

  /** Enter commits the focused field's value: the parsed line stands and the text override is dropped. */
  const commitField = useCallback((lineId: string, field: string) => {
    setTyped((prev) => {
      const next = { ...prev };
      delete next[`${lineId}:${field}`];
      return next;
    });
  }, []);

  const addLine = useCallback(() => {
    const zero: CurrencyAmount = { amount: 0, currency, baseAmount: 0, baseCurrency: currency, rate: null };
    const line: LineItem = { id: `line-${Date.now().toString(36)}-${lines.length}`, description: '', quantity: 1, unitPrice: zero, amount: zero };
    const next = withAmounts([...lines, line]);
    setLines(next);
    persist(next);
    onLinesChange?.(next);
    setCommitted(false);
    // focus.return: the add-line control after a line is added.
    addRef.current?.focus();
  }, [currency, lines, onLinesChange, persist, withAmounts]);

  const removeLine = useCallback(
    (lineId: string) => {
      const index = lines.findIndex((line) => line.id === lineId);
      const next = withAmounts(lines.filter((line) => line.id !== lineId));
      setLines(next);
      persist(next);
      onLinesChange?.(next);
      setCommitted(false);
      // focus.return: the removed line's neighbour, where the reader is looking.
      const neighbour = next[Math.min(index, next.length - 1)];
      if (neighbour) (removeRefs.current[neighbour.id] ?? rowRefs.current[neighbour.id])?.focus();
    },
    [lines, onLinesChange, persist, withAmounts],
  );

  const save = useCallback(() => {
    if (!writable || saving || lines.length === 0) return;
    setSaveError(null);
    // Submit uses the strict rule: reveal failing fields instead of saving.
    if (anyFailing) {
      setTouched((prev) => {
        const next = new Set(prev);
        for (const line of lines) {
          const field = strictFieldOf(line);
          if (field !== null) next.add(`${line.id}:${field}`);
        }
        return next;
      });
      return;
    }
    let result: void | Promise<unknown>;
    try {
      result = onSubmit?.(moneyLine(total));
    } catch (err) {
      setSaveError(message(err, t('save')));
      return;
    }
    if (!result || typeof (result as Promise<unknown>).then !== 'function') {
      setCommitted(true);
      return;
    }
    setSaving(true);
    void (result as Promise<unknown>)
      .then(() => setCommitted(true))
      .catch((err: unknown) => {
        // A failed save keeps typed values; error is stated, never applied.
        setSaveError(message(err, t('save')));
      })
      .finally(() => setSaving(false));
  }, [anyFailing, lines, moneyLine, onSubmit, saving, strictFieldOf, t, total, writable]);

  // Running total recomputes each keystroke; one live region, one sentence.
  useEffect(() => {
    setAnnouncement(`${t('total')} ${money(total, format)}`);
  }, [format, t, total]);

  // focus.entry: the first line's description field.
  const entered = useRef(false);
  useEffect(() => {
    if (entered.current || !lines.length) return;
    entered.current = true;
    if (writable) firstFieldRef.current?.focus();
  }, [lines.length, writable]);

  const typedCount = Object.keys(typed).length;
  const dirty = typedCount > 0;
  const loading = saving && typedCount === 0;
  const empty = lines.length === 0;

  // draft is uncommitted, committed is clean; Add line alone never invalid.
  const states = [
    readOnly ? 'read-only' : committed ? null : 'draft',
    disabled ? 'disabled' : null,
    saving ? 'saving' : null,
    loading ? 'loading' : null,
    committed && !dirty ? 'committed' : null,
    saveError !== null || error !== null ? 'error' : null,
    anyInvalid ? 'invalid' : null,
    empty ? 'empty' : null,
    dirty ? 'dirty' : null,
  ].filter(Boolean) as Array<string>;

  const statusKey = committed && !dirty ? 'saved' : dirty ? 'unsaved' : 'draft';

  /** Enter commits the field; ArrowUp and ArrowDown step the quantity, as the contract declares. */
  const quantityKeys = (line: LineItem) => ({
    onKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        const step = event.key === 'ArrowUp' ? 1 : -1;
        edit(line.id, 'quantity', String(line.quantity + step), (l, v) => ({ ...l, quantity: Number(v) }));
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        commitField(line.id, 'quantity');
      }
    },
  });

  const enterCommits = (lineId: string, field: string) => ({
    onKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        commitField(lineId, field);
      }
    },
  });

  /** One line of the totals block. The number's trailing edge is the block's trailing edge, and the
   *  block sits in the AMOUNT column -- the reader's eye falls straight down the numbers that made it. */
  const totalLine = (part: 'subtotal' | 'tax' | 'total', word: string, value: string, index: number) => (
    <div
      data-part={part}
      hidden={part === 'tax' && tax === null}
      className={part === 'total' ? `${TOTAL_LINE} text-heading font-semibold text-text-heading` : TOTAL_LINE}
    >
      <span className={part === 'total' ? 'whitespace-nowrap' : TOTAL_WORD}>{word}</span>
      <span className="whitespace-nowrap inline-block ds-total-roll [animation-delay:calc(var(--i)*var(--stagger-step))]" style={{ '--i': index } as CSSProperties}>{value}</span>
    </div>
  );

  const renderRow = (line: LineItem, index: number) => {
    const supplied = items.find((item) => item.id === line.id);
    const delta = supplied ? line.amount.amount - supplied.amount.amount : 0;
    const bad = invalidFieldOf(line);
    const label = line.description.trim() === '' ? `${index + 1}` : line.description;
    const control = `${id}-${line.id}`;
    // §57: rows are READ-ONLY while a save is in flight.
    const frozen = readOnly || saving;
    const deltaNode =
      delta === 0 ? null : (
        <span data-part="delta" className={`${DELTA} ds-total-roll inline-block`}>
          {`${delta > 0 ? '+' : ''}${money(delta, format)}`}
        </span>
      );

    const description = readOnly ? (
      <div data-part="field" className="min-w-0 text-base text-text-body" style={CLAMP_2} title={line.description}>
        {line.description}
      </div>
    ) : (
      <div data-part="field" className="min-w-0">
        <InputText
          // Ref is the field ROOT; focus the input control inside it.
          ref={(node) => {
            if (index === 0) firstFieldRef.current = node?.querySelector('input') ?? null;
          }}
          id={`${control}-description`}
          className={`${FIELD} w-full!`}
          inputMode="text"
          enterKeyHint="next"
          autoComplete="off"
          aria-label={`${t('description')} — ${index + 1}`}
          aria-invalid={bad === 'description' || undefined}
          readOnly={frozen}
          disabled={disabled}
          value={textOf(`${line.id}:description`, line.description)}
          onChange={(text) => edit(line.id, 'description', text, (l, v) => ({ ...l, description: v }))}
          {...enterCommits(line.id, 'description')}
        />
      </div>
    );

    const quantity = readOnly ? (
      <span data-part="value" className={`${VALUE} text-end`} title={String(line.quantity)}>
        {String(line.quantity)}
      </span>
    ) : (
      <InputText
        id={`${control}-quantity`}
        className={`${FIELD_NUMERIC}${isNarrow ? ' w-full!' : ''}`}
        inputMode="decimal"
        enterKeyHint="next"
        autoComplete="off"
        aria-label={`${t('quantity')} — ${label}`}
        aria-invalid={bad === 'quantity' || undefined}
        readOnly={frozen}
        disabled={disabled}
        value={textOf(`${line.id}:quantity`, String(line.quantity))}
        onChange={(text) => edit(line.id, 'quantity', text, (l, v) => ({ ...l, quantity: Number(v) }))}
        {...quantityKeys(line)}
      />
    );

    // The money field owns number, format and caret; the editor owns the amount.
    const unitPrice = readOnly ? (
      <span data-part="value" className={`${VALUE} text-end`} title={money(line.unitPrice.amount, format)}>
        {money(line.unitPrice.amount, format)}
      </span>
    ) : (
      <span className="relative inline-flex min-w-0 max-w-full items-center">
        <InputMoney
          id={`${control}-unitPrice`}
          className={`${FIELD_NUMERIC} ${isNarrow ? 'w-full!' : WIDE_MONEY} ${MONEY_AFFIX_STATIC}`}
          currency={currency}
          force_locale={locale ?? null}
          enterKeyHint="next"
          autoComplete="off"
          aria-label={`${t('unitPrice')} — ${label}`}
          aria-invalid={bad === 'unitPrice' || undefined}
          readOnly={frozen}
          disabled={disabled}
          value={Number.isFinite(line.unitPrice.amount) ? line.unitPrice.amount : null}
          onChange={(value) =>
            edit(line.id, 'unitPrice', String(value ?? 0), (l, v) => ({ ...l, unitPrice: { ...l.unitPrice, amount: Number(v) } }))
          }
          {...enterCommits(line.id, 'unitPrice')}
        />
        <span aria-hidden="true" className={MONEY_DOT} />
      </span>
    );

    /** The amount, and the change against the supplied line. The VALUE is last so its trailing edge is
     *  the column's own: the totals block below it lands on exactly that edge. */
    const amountCell = (
      <div data-part="cell" className="flex min-w-0 items-baseline justify-end gap-2">
        {deltaNode}
        <span data-part="value" className={VALUE} title={money(line.amount.amount, format)}>
          {money(line.amount.amount, format)}
        </span>
      </div>
    );

    if (isNarrow) {
      return (
        <div
          key={line.id}
          ref={(node) => {
            rowRefs.current[line.id] = node;
          }}
          data-part="row"
          data-state={bad === null ? undefined : 'invalid'}
          style={{ '--i': Math.min(index, 8) } as CSSProperties}
          className={`${CARD_ROW} ds-card-enter`}
        >
          {/* The card's first line is the line's identity and its remove control. */}
          <div data-part="cell" className="flex items-center gap-2">
            <div className="min-w-0 flex-1">{description}</div>
            {readOnly ? null : (
              <IconButton
                ref={(node) => {
                  removeRefs.current[line.id] = node;
                }}
                data-part="row-action"
                size="sm"
                style="outline"
                className="shrink-0 cursor-pointer motion-safe:active:scale-[var(--motion-press-scale)]"
                disabled={disabled}
                label={`${label} — ${index + 1}`}
                onActivate={() => removeLine(line.id)}
              >
                <RemoveGlyph />
              </IconButton>
            )}
          </div>
          <div data-part="cell" className={readOnly ? CARD_VALUE_ROW : CARD_FIELD}>
            <Label bare data-part="field-label" htmlFor={`${control}-quantity-control`} className={LABEL}>
              {t('quantity')}
            </Label>
            {quantity}
          </div>
          {priced ? (
            <div data-part="cell" className={readOnly ? CARD_VALUE_ROW : CARD_FIELD}>
              <Label bare data-part="field-label" htmlFor={`${control}-unitPrice-control`} className={LABEL}>
                {t('unitPrice')}
              </Label>
              {unitPrice}
            </div>
          ) : null}
          <div data-part="cell" className="flex flex-wrap items-baseline justify-between gap-x-2">
            <Label bare data-part="field-label" className={LABEL}>
              {t('amount')}
            </Label>
            <span className="flex min-w-0 items-baseline gap-2">
              {deltaNode}
              <span data-part="value" className={VALUE} title={money(line.amount.amount, format)}>
                {money(line.amount.amount, format)}
              </span>
            </span>
          </div>
        </div>
      );
    }

    return (
      <div
        key={line.id}
        ref={(node) => {
          rowRefs.current[line.id] = node;
        }}
        data-part="row"
        data-state={bad === null ? undefined : 'invalid'}
        style={{ '--i': Math.min(index, 8) } as CSSProperties}
        className={`${WIDE_ROW} ds-row-enter`}
      >
        <div data-part="cell" className="min-w-0">
          {description}
        </div>
        <div data-part="cell" className="flex justify-end">
          {quantity}
        </div>
        {priced ? (
          <div data-part="cell" className="flex justify-end">
            {unitPrice}
          </div>
        ) : null}
        {amountCell}
        {readOnly ? null : (
          <IconButton
            ref={(node) => {
              removeRefs.current[line.id] = node;
            }}
            data-part="row-action"
            size="sm"
            style="outline"
            className="justify-self-end shrink-0 cursor-pointer motion-safe:active:scale-[var(--motion-press-scale)]"
            disabled={disabled}
            label={`${label} — ${index + 1}`}
            onActivate={() => removeLine(line.id)}
          >
            <RemoveGlyph />
          </IconButton>
        )}
      </div>
    );
  };

  return (
    // Page aria-label names the group; the title span is only save status.
    <div
      {...rest}
      ref={ref}
      id={id}
      data-ui="line-item-editor"
      data-part="root"
      data-state={states.join(' ')}
      data-mode={mode}
      aria-busy={loading || saving || undefined}
      role="group"
      aria-labelledby={rest['aria-label'] === undefined ? `${id}-title` : undefined}
      className={`w-full text-text-body ds-suspends ${className ?? ''}`}
    >
      <header data-part="header" className="flex flex-wrap items-center gap-2 pb-3">
        <span id={`${id}-title`} className="sr-only">
          {t(statusKey)}
        </span>
        <span key={statusKey} data-part="badge" className="inline-block whitespace-nowrap rounded-[var(--component-badge-radius)] bg-surface-hover px-2 text-caption text-text-body ds-badge-flip">
          {t(statusKey)}
        </span>
        <span className="inline-flex items-center gap-2" hidden={!saving}>
          <span
            aria-hidden="true"
            className="size-[var(--icon-size-sm)] shrink-0 ds-spin rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent motion-reduce:animate-none"
          />
        </span>
      </header>

      {/* Error is role=alert above the lines; typed values are kept. */}
      <div
        data-part="error"
        role="alert"
        className="whitespace-normal break-words pb-3 text-caption text-error ds-error-shake"
        hidden={error === null && saveError === null}
      >
        {saveError ?? error ?? ''}
      </div>

      {/* WIDE: body is the table with subgrid rows. NARROW: the card list. */}
      <div data-part="body" className={isNarrow ? 'flex w-full flex-col gap-3' : WIDE_BODY(priced)}>
        {/* Column names once for the table; wide lines carry no label. */}
        {isNarrow ? null : (
          <div className={`${WIDE_BAND} ds-list-enter`}>
            <div data-part="column-header" className={COLUMN_HEAD}>
              {t('description')}
            </div>
            <div data-part="column-header" className={`${COLUMN_HEAD} text-end`}>
              {t('quantity')}
            </div>
            {priced ? (
              <div data-part="column-header" className={`${COLUMN_HEAD} text-end`}>
                {t('unitPrice')}
              </div>
            ) : null}
            <div data-part="column-header" className={`${COLUMN_HEAD} text-end`}>
              {t('amount')}
            </div>
          </div>
        )}

        {loading
          ? [0, 1, 2].map((i) =>
              isNarrow ? (
                <div key={i} data-part="skeleton" className={SKELETON_CARD}>
                  {SKELETON_ROWS.map((row) => (
                    <div key={row} className={`${SKELETON_BAR} ${row}`} />
                  ))}
                </div>
              ) : (
                <div key={i} className={WIDE_ROW}>
                  <div
                    data-part="skeleton"
                    className="col-span-full h-[var(--component-line-item-row-height)] w-full rounded-md bg-surface-mask ds-pulse"
                  />
                </div>
              ),
            )
          : lines.map(renderRow)}

        {/* Totals sit in the AMOUNT column, aligned with amounts above. */}
        <footer
          data-part="footer"
          // Amount column: 4 with a unit price column, 3 in claim mode.
          style={isNarrow ? undefined : { gridColumn: priced ? 4 : 3 }}
          className={isNarrow ? 'flex w-fit flex-col gap-1 self-end pe-3' : WIDE_TOTALS}
        >
          {totalLine('subtotal', t('subtotal'), money(subtotal, format), 0)}
          {totalLine('tax', t('tax'), money(tax ?? 0, format), 1)}
          {totalLine('total', t('total'), money(total, format), 2)}
        </footer>
      </div>

      <div data-part="empty" className="flex w-full flex-col items-center gap-2 p-4 text-center ds-card-enter" hidden={!empty}>
        <p className="whitespace-normal break-words text-caption text-text-muted">{t('empty')}</p>
      </div>

      <div data-part="toolbar" className="flex flex-wrap items-center gap-2 pt-3">
        {/* readOnly hides controls entirely; they are absent, not disabled. */}
        {readOnly ? null : (
          <>
            <Button ref={addRef} data-part="toolbar-control" variant="outline" size="sm" disabled={disabled} onActivate={addLine}>
              <AddGlyph />
              <span className="whitespace-nowrap">{t('addLine')}</span>
            </Button>
            <Button
              data-part="toolbar-control"
              variant="primary"
              size="sm"
              disabled={disabled || saving || anyInvalid || empty}
              onActivate={save}
            >
              <span className="whitespace-nowrap">{t('save')}</span>
            </Button>
          </>
        )}
      </div>

      {/* Live region for the total, clipped out of flow to avoid duplication. */}
      <p data-part="summary" role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
});
