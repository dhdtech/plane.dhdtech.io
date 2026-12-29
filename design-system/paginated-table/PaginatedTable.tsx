/**
 * PaginatedTable renders a paged or infinite table with sorting, filtering, selection and
 * responsive card layout.
 */
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type SVGProps,
} from 'react';
import { Button } from '../button/Button';
import { bodyPortal } from '../core/_shared/anchored/portal';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import { Icon } from '../icon/Icon';
import { IconButton } from '../icon-button/IconButton';
import { InputCheckbox } from '../input-checkbox/InputCheckbox';
import { InputDate } from '../input-date/InputDate';
import { InputDateRange } from '../input-date-range/InputDateRange';
import { InputDatetime } from '../input-datetime/InputDatetime';
import { InputDatetimeRange } from '../input-datetime-range/InputDatetimeRange';
import { InputMoney } from '../input-money/InputMoney';
import { InputNumber } from '../input-number/InputNumber';
import { InputPercentage } from '../input-percentage/InputPercentage';
import { InputSelect } from '../input-select/InputSelect';
import { InputText } from '../input-text/InputText';
import { Label } from '../label/Label';
import { translatorFor } from '../messages';
import { aggregateValue } from '../core/paginated-table/core';
import {
  MOBILE_TITLE_TRUNCATE_CHARS,
  MOBILE_VALUE_TRUNCATE_CHARS,
  allocateWidths,
  mobileClamp,
  type ColumnWidthInput,
} from './layout';
import type { Column, FilterSpec, PageResult, Query, RowAction, Selection, SortSpec } from '../types';

/**
 * A card text value that is clamped by the mobile truncation rule. Tapping or pressing Enter/Space
 * expands the complete value in place, so the full text is never reachable through hover alone; the
 * clamped render and its `title` attribute stay for compatibility.
 *
 * @param props - Card text element type, part name, values, wrapping and class.
 * @returns The expandable card text element.
 */
function ExpandableCardText({
  as,
  part,
  full,
  clamped,
  wraps,
  className,
}: {
  as: 'span' | 'dd';
  part: string;
  full: string;
  clamped: string;
  wraps: boolean;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const truncated = !wraps && full !== clamped;
  const expanded = truncated && open;
  const toggle = () => setOpen((prev) => !prev);
  const keyToggle = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    toggle();
  };
  // A <dd> stays a dd: disclosure lives inside, keeping valid dt/dd grouping.
  if (as === 'dd') {
    return (
      <dd data-part={part} title={truncated ? full : undefined} className={`${className} min-w-0 max-w-full text-caption text-text-body`}>
        {truncated ? (
          <button
            type="button"
            aria-expanded={expanded}
            aria-label={full}
            className="flex min-h-[var(--component-field-height)] w-full min-w-0 cursor-pointer items-center text-start"
            onClick={(event) => {
              event.stopPropagation();
              toggle();
            }}
            onKeyDown={keyToggle}
          >
            <span className={expanded ? 'whitespace-normal break-words' : 'truncate'}>{expanded ? full : clamped}</span>
          </button>
        ) : (
          <span className={wraps ? 'whitespace-normal break-words' : 'truncate'}>{clamped}</span>
        )}
      </dd>
    );
  }
  return (
    <span
      data-part={part}
      title={full}
      {...(truncated
        ? {
            role: 'button',
            tabIndex: 0,
            'aria-expanded': expanded,
            'aria-label': full,
            onClick: (event: ReactMouseEvent<HTMLElement>) => {
              event.stopPropagation();
              toggle();
            },
            onKeyDown: keyToggle,
          }
        : {})}
      className={[
        className,
        truncated ? 'flex min-h-[var(--component-field-height)] cursor-pointer items-center text-start' : '',
        wraps || expanded ? 'whitespace-normal break-words' : 'truncate',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {expanded ? full : clamped}
    </span>
  );
}

export type PaginatedTableMode = 'paged' | 'infinite';
export type PaginatedTableStaleRows = 'replace' | 'dim';

export interface PaginatedTableNarrow {
  layout?: 'card' | 'list';
  breakpoint?: string;
  labels?: boolean;
}

/** What a custom mobile card renderer receives for one row: the row, its identity, the card columns and
 *  helpers that return a column's display string (clamped to its mobile truncation rule) or the page's
 *  own `renderCell` node when it has one. */
export interface PaginatedTableCardContext {
  row: Record<string, unknown>;
  rowId: string;
  columns: Array<Column>;
  titleColumn: Column | null;
  value: (column: Column | string) => string;
  renderValue: (column: Column | string) => ReactNode;
}

/** Replaces the card's inner content at narrow widths; the table keeps the card chrome (selection box,
 *  row-actions control, click and keyboard behaviour, padding, border, shadow). */
export type PaginatedTableCardRenderer = (
  row: Record<string, unknown>,
  context: PaginatedTableCardContext,
) => ReactNode;

export interface PaginatedTableProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onChange'> {
  /** The persistence key. Unique per mounted table; never the row key and never a column key. */
  id: string;
  columns: Array<Column>;
  dataSource: (query: Query, signal?: AbortSignal) => Promise<PageResult>;
  rowKey?: string;
  pageSizeOptions?: Array<number>;
  columnsVersion?: number;
  staleRows?: PaginatedTableStaleRows;
  narrow?: PaginatedTableNarrow;
  selectable?: boolean;
  rowActions?: Array<RowAction> | null;
  mode?: PaginatedTableMode;
  /** Where the row work happens. `server` pages, sorts and filters through `dataSource`; `local` takes every
   *  row from `dataSource` once and does the same work in memory, paging its filtered/sorted rows itself. */
  tableAction?: 'server' | 'local';
  onQueryChange?: (query: Query) => void;
  onSelectionChange?: (selection: Selection) => void;
  onRowAction?: (event: { action: string; rowId: string }) => void;
  /** The caller's export sink: which icon control was pressed, and what is selected to export. */
  onExport?: (query: Query, format: 'pdf' | 'csv', selection: Selection) => void;
  /** Fired as the failure frame's own retry re-issues the request, so a composing page can account for it. */
  onRetry?: () => void;
  /** The page's own action controls, drawn in the table's END group — the one the columns menu and the
   *  export triggers already sit in. Each entry is built from the library's own controls (`Button`,
   *  `IconButton`); the table places them in its own group and carries no styling hook for the caller. */
  toolbarActions?: ReactNode;
  /** A column drawn from the row rather than from its value: the node the cell renders, or null for the
   *  stock value cell. The column's own `formatter` still names it. Applied to the grid cell and to the
   *  card's value slot at narrow widths. */
  renderCell?: (column: Column, row: Row) => ReactNode | null;
  /** The mobile card's inner content, built by the page. The card keeps its chrome (selection box,
   *  row-actions control, click and keyboard behaviour, padding, border, shadow); the renderer replaces
   *  the title/inline/field body. Null/omitted draws the default card. */
  renderCard?: PaginatedTableCardRenderer | null;
  /** When set, the row itself opens: the row (or narrow card) carries the pointer cursor, takes focus and
   *  activates on Enter/Space, and fires this with the row. Presses on controls inside the row never reach
   *  it. A row click never replaces `rowActions`; both may be offered together. */
  onRowClick?: (row: Record<string, unknown>) => void;
  /** Per-row gate for `onRowClick`. Defaults to every row clickable when `onRowClick` is set. */
  isRowClickable?: (row: Record<string, unknown>) => boolean;
  /** The table's own control row — the columns menu and the export controls. `false` draws none of it, for
   *  the result set that is a pure grid; the grid, the scroller, the pager and the frame states are
   *  unchanged. A panel opened from a column header is a popup anchored to its trigger, so it still renders. */
  toolbar?: boolean;
  /** Show the Columns visibility menu in the toolbar. Defaults to true; hosts that keep a fixed column set
   *  can pass false and the toolbar still renders active filter chips and page actions. */
  columnsMenu?: boolean;
  /** The empty state's icon, named in the icon registry's kebab vocabulary. Defaults to `inbox`. */
  emptyIcon?: string;
  /** The empty state's title. Defaults to the paginated-table `noResults` message. */
  emptyTitle?: string;
  /** The empty state's description: what to do to get rows into the table. */
  emptyDescription?: string;
}

/** The imperative handle: re-issue the current query, and drop the selection the page has just committed. */
export interface PaginatedTableHandle {
  reload: () => void;
  /** Drop the selection without touching page, sort or filters. */
  clearSelection: () => void;
}

type Row = Record<string, unknown>;
type Status = 'idle' | 'loading' | 'success' | 'error';

const DEFAULT_PAGE_SIZES = [10, 25, 50, 100];
const WHOLE_BY_TYPE = new Set([
  'money', 'moneyRange', 'number', 'numberRange', 'percentage', 'percentageRange',
  'date', 'dateRange', 'datetime', 'datetimeRange',
]);

/**
 * One line rule, read by a column's header and its body cells alike.
 *
 * @param column - Column whose text rule is resolved.
 * @returns The CSS text handling classes for the column.
 */
function textRule(column: Column): string {
  const rule = column.text ?? (WHOLE_BY_TYPE.has(column.filterType ?? '') ? 'whole' : 'single');
  if (rule === 'whole') return 'whitespace-nowrap';
  if (rule === 'wrap') return 'whitespace-normal break-words';
  if (rule.startsWith('clamp:')) {
    const n = Number(rule.slice(6)) || 2;
    return `overflow-hidden [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:${n}]`;
  }
  return 'truncate';
}

/**
 * Resolves a column's alignment, defaulting numeric types to the right.
 *
 * @param column - Column whose alignment is resolved.
 * @returns The column's alignment.
 */
function alignOf(column: Column): 'left' | 'right' | 'center' {
  if (column.align) return column.align;
  return WHOLE_BY_TYPE.has(column.filterType ?? '') && column.filterType !== 'dateRange' ? 'right' : 'left';
}

/**
 * Maps an alignment value to its Tailwind text alignment class.
 *
 * @param a - Alignment value.
 * @returns The text alignment class name.
 */
const alignClass = (a: 'left' | 'right' | 'center') =>
  a === 'right' ? 'text-end' : a === 'center' ? 'text-center' : 'text-start';

/**
 * A display value: the column's own formatter, else the string form; null and undefined render empty.
 *
 * @param column - Column supplying an optional formatter.
 * @param raw - Raw cell value.
 * @returns The formatted display string, or an empty string.
 */
function displayValue(column: Column, raw: unknown): string {
  if (column.formatter) {
    try {
      return column.formatter(raw) ?? '';
    } catch {
      return '';
    }
  }
  return raw === null || raw === undefined ? '' : String(raw);
}

/**
 * Reports whether a value is null or undefined.
 *
 * @param value - Value to inspect.
 * @returns True for null or undefined.
 */
const blank = (value: unknown): boolean => value === null || value === undefined;
/**
 * The count a filtered column's own badge carries: one for a scalar filter, and one per chosen value for
 * a SET. `in` is the only op whose array is a set of alternatives; `between` is also an array, but its two
 * entries are one range, and counting them would read "2" for a single range filter.
 *
 * @param filter - Active filter spec.
 * @returns The number of values the filter represents.
 */
const valuesIn = (filter: FilterSpec): number =>
  filter.op === 'in' && Array.isArray(filter.value) ? filter.value.length : 1;
/**
 * A value as a number, or null: the range and the ordered ops compare numbers as numbers.
 *
 * @param value - Raw value to coerce.
 * @returns Finite number value, or null when not numeric.
 */
function asNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}
/**
 * Coerces a value to lowercase text for case-insensitive comparisons.
 *
 * @param value - Raw value to coerce.
 * @returns Lowercase string form.
 */
const asText = (value: unknown): string => String(value ?? '').toLowerCase();

/**
 * Local mode's filter, op for op: what the server would have applied, over the rows the table already holds.
 * The text ops ignore case, `in` takes an array, `between` takes [min, max] with either bound open, and a
 * number compares numerically even when it arrived as a string.
 *
 * @param row - Row to test.
 * @param filter - Filter spec to apply.
 * @returns True when the row matches the filter.
 */
function matchesFilter(row: Row, filter: FilterSpec): boolean {
  const raw = row[filter.field];
  const value = filter.value;
  switch (filter.op) {
    case 'isNull': return blank(raw);
    case 'isNotNull': return !blank(raw);
    case 'eq': return asText(raw) === asText(value);
    case 'ne': return asText(raw) !== asText(value);
    case 'contains': return asText(raw).includes(asText(value));
    case 'startsWith': return asText(raw).startsWith(asText(value));
    case 'endsWith': return asText(raw).endsWith(asText(value));
    case 'in': return Array.isArray(value) && value.some((v) => asText(v) === asText(raw));
    case 'between': {
      if (!Array.isArray(value)) return false;
      const n = asNumber(raw);
      if (n === null) return false;
      const low = asNumber((value as Array<unknown>)[0]);
      const high = asNumber((value as Array<unknown>)[1]);
      return (low === null || n >= low) && (high === null || n <= high);
    }
    default: {
      const n = asNumber(raw);
      const m = asNumber(value);
      if (n !== null && m !== null) {
        if (filter.op === 'gt') return n > m;
        if (filter.op === 'gte') return n >= m;
        if (filter.op === 'lt') return n < m;
        return n <= m;
      }
      const order = String(raw ?? '').localeCompare(String(value ?? ''));
      if (filter.op === 'gt') return order > 0;
      if (filter.op === 'gte') return order >= 0;
      if (filter.op === 'lt') return order < 0;
      return order <= 0;
    }
  }
}

/**
 * One column's order: numeric when both ends are numbers, the locale's own otherwise.
 *
 * @param a - First row to compare.
 * @param b - Second row to compare.
 * @param sort - Sort field and direction.
 * @returns Negative, zero or positive ordering value.
 */
function compareRows(a: Row, b: Row, sort: SortSpec): number {
  const x = a[sort.field];
  const y = b[sort.field];
  const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''));
  return sort.dir === 'asc' ? order : -order;
}

/**
 * Reads and parses a JSON value from localStorage.
 *
 * @param key - Storage key to read.
 * @returns The parsed value, or null when missing or invalid.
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
 * Writes a JSON value to localStorage, ignoring blocked storage.
 *
 * @param key - Storage key to write.
 * @param value - Value to serialize.
 * @returns Nothing; a blocked store is ignored.
 */
const storageSet = (key: string, value: unknown): void => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* a blocked store is not a table failure */
  }
};

/**
 * Below the table's breakpoint the frame changes shape; the page names the breakpoint token (M4).
 *
 * @param token - Optional breakpoint token name.
 * @returns True while the viewport is below the resolved breakpoint.
 */
function useNarrow(token: string | undefined): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const name = (token ?? 'breakpoint.sm').replace(/^breakpoint\./, '');
    const declared = getComputedStyle(document.documentElement).getPropertyValue(`--breakpoint-${name}`).trim();
    const mql = window.matchMedia(`(max-width: ${declared || '640px'})`);
    const sync = () => setNarrow(mql.matches);
    sync();
    mql.addEventListener('change', sync);
    return () => mql.removeEventListener('change', sync);
  }, [token]);
  return narrow;
}

/**
 * Builds the storage key for a table's column visibility.
 *
 * @param id - Table persistence id.
 * @returns LocalStorage key for column visibility.
 */
const columnsKey = (id: string) => `ui:table:columns:${id}`;
/**
 * Builds the storage key for a table's page size.
 *
 * @param id - Table persistence id.
 * @returns LocalStorage key for page size.
 */
const pageSizeKey = (id: string) => `ui:table:pageSize:${id}`;

/**
 * The visible keys for a fresh table: every column whose hiddenByDefault is false, in config order.
 *
 * @param columns - Table columns.
 * @returns Visible column keys in configuration order.
 */
const defaultVisible = (columns: Array<Column>): Array<string> =>
  columns.filter((c) => !c.hiddenByDefault).map((c) => c.key);

/**
 * Validate what came back from storage: an unknown key is dropped, a corrupt value is no selection at all.
 *
 * @param id - Table persistence id.
 * @param version - Current columns version.
 * @param columns - Known table columns.
 * @param pinned - Pinned column key.
 * @returns Restored visible keys, or null when storage has no valid value.
 */
function restoreVisible(id: string, version: number, columns: Array<Column>, pinned: string): Array<string> | null {
  const stored = storageGet(columnsKey(id));
  if (!stored || typeof stored !== 'object') return null;
  const record = stored as { version?: unknown; columns?: unknown };
  if (record.version !== version) return null;
  if (!Array.isArray(record.columns)) return null;
  const known = new Set(columns.map((c) => c.key));
  const kept = record.columns.filter((k): k is string => typeof k === 'string' && known.has(k));
  if (!kept.length) return null;
  return pinned && known.has(pinned) && !kept.includes(pinned) ? [pinned, ...kept] : kept;
}

/**
 * Restores the stored page size when it is still an allowed option.
 *
 * @param id - Table persistence id.
 * @param options - Allowed page size options.
 * @param fallback - Default page size to use otherwise.
 * @returns Stored or fallback page size.
 */
function restorePageSize(id: string, options: Array<number>, fallback: number): number {
  const stored = storageGet(pageSizeKey(id));
  return typeof stored === 'number' && options.includes(stored) ? stored : fallback;
}

// Glyph sizes use the slot's declared Icon step; unknown names render an empty slot.
/**
 * The header's sort mark carries the direction it stands for: a rising or falling chevron on the sorted
 * column, a muted double chevron while the column is unsorted — three distinguishable frames, never one
 * glyph drawn for ascending, descending and unsorted alike.
 *
 * @param props - Current sort direction, or null when unsorted.
 * @returns The sort mark icon.
 */
const SortMark = ({ dir }: { dir: 'asc' | 'desc' | null }) => (
  <Icon
    name={dir === 'asc' ? 'chevron-up' : dir === 'desc' ? 'chevron-down' : 'chevrons-up-down'}
    size="sm"
    className={dir ? undefined : 'text-text-muted'}
  />
);

/**
 * Renders the filter funnel icon.
 *
 * @param props - SVG props forwarded to the icon.
 * @returns The filter icon.
 */
const Funnel = (props: SVGProps<SVGSVGElement>) => <Icon name="filter" size="sm" {...props} />;

/**
 * Renders the columns menu icon.
 *
 * @param props - SVG props forwarded to the icon.
 * @returns The columns icon.
 */
const Columns = (props: SVGProps<SVGSVGElement>) => <Icon name="columns-2" size="sm" {...props} />;

/**
 * Always in the frame: `many` and `one` parts are rendered whether or not they have anything to say.
 *
 * @param props - SVG props forwarded to the icon.
 * @returns The overflow icon.
 */
const OVERFLOW = (props: SVGProps<SVGSVGElement>) => <Icon name="more-horizontal" size="md" {...props} />;

/** A press that lands on a control inside a clickable row belongs to that control, never to the row. */
const INTERACTIVE_TARGET =
  'button, a[href], input, select, textarea, label, [role="button"], [role="link"], [role="checkbox"], [contenteditable="true"]';
/**
 * Reports whether an event target lies inside an interactive control.
 *
 * @param target - Event target to inspect.
 * @returns True when the target is inside an interactive element.
 */
const insideInteractive = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest(INTERACTIVE_TARGET) !== null;
const ROW_CLICK_CLASS =
  'cursor-pointer hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-inset';

export const PaginatedTable = forwardRef<PaginatedTableHandle, PaginatedTableProps>(function PaginatedTable(
  {
    id,
    columns,
    dataSource,
    rowKey,
    pageSizeOptions,
    columnsVersion = 1,
    staleRows = 'replace',
    narrow,
    selectable = false,
    rowActions = null,
    mode,
    tableAction = 'server',
    onQueryChange,
    onSelectionChange,
    onRowAction,
    onExport,
    onRetry,
    toolbarActions,
    renderCell,
    renderCard = null,
    onRowClick,
    isRowClickable,
    toolbar = true,
    columnsMenu = true,
    emptyIcon = 'inbox',
    emptyTitle,
    emptyDescription,
    className,
    ...rest
  },
  ref,
) {
  // One translator for the table's life: a fresh one per render would loop the fetch.
  const t = useMemo(() => translatorFor('paginated-table'), []);
  const sizes = pageSizeOptions && pageSizeOptions.length ? pageSizeOptions : DEFAULT_PAGE_SIZES;
  const defaultPageSize = sizes[0] ?? DEFAULT_PAGE_SIZES[0]!;
  const pinnedKey = rowKey ?? columns[0]?.key ?? '';
  const isNarrow = useNarrow(narrow?.breakpoint);
  const layout = narrow?.layout ?? 'card';
  const showLabels = narrow?.labels !== false;

  if (selectable && !rowKey) {
    throw new Error('PaginatedTable: `selectable` needs a `rowKey` — a checkbox no identity can name is a dev-time error.');
  }
  if (tableAction === 'local' && mode !== undefined) {
    throw new Error('PaginatedTable: `tableAction="local"` and `mode` are exclusive — a table that holds every row has no pager for `mode` to drive, which is a dev-time error.');
  }

  /** Local mode holds the whole set and does the filtering, sorting and paging work in memory. */
  const local = tableAction === 'local';
  const resolvedMode: PaginatedTableMode = mode ?? 'paged';

  const [visibleKeys, setVisibleKeys] = useState<Array<string>>(() =>
    restoreVisible(id, columnsVersion, columns, pinnedKey) ?? defaultVisible(columns),
  );
  const [pageSize, setPageSize] = useState<number>(() => restorePageSize(id, sizes, defaultPageSize));
  const [query, setQuery] = useState<Query>(() => ({
    page: 1,
    pageSize: restorePageSize(id, sizes, defaultPageSize),
    sort: null,
    filters: [],
  }));
  const [status, setStatus] = useState<Status>('idle');
  const [rows, setRows] = useState<Array<Row>>([]);
  const [total, setTotal] = useState(0);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [ended, setEnded] = useState(false);
  const [selected, setSelected] = useState<Array<string>>([]);
  /** True while every row the current query matches is selected, ACROSS every page. The component never
   *  enumerates that set -- it cannot, it holds one page -- so the scope is held as the scope itself and
   *  travels as `{ ids: null, all: true, query }`, the exact shape the core's `selectAllMatching` yields. */
  const [matching, setMatching] = useState(false);
  /** The selection in the shape the caller is handed. A page-scoped selection is a list of identities; an
   *  `all: true` selection is the whole matching set and names the query that defines it instead. */
  const selectionOf = useCallback(
    (): Selection =>
      matching ? { ids: null, all: true, query: lastQueryRef.current } : { ids: selected, all: false, query: null },
    [matching, selected],
  );
  const [announcement, setAnnouncement] = useState('');
  const [openPanel, setOpenPanel] = useState<'none' | 'filters' | 'columns' | 'page' | 'row'>('none');
  const [actionRow, setActionRow] = useState<Row | null>(null);
  // The filter panel belongs to ONE column: a funnel opens only its own filter.
  const [filterField, setFilterField] = useState<string | null>(null);
  /** Where the panel is drawn, in viewport coordinates. Set from the trigger once the panel has a size. */
  const [panelPos, setPanelPos] = useState<{ top: number; left: number } | null>(null);
  const [draftFilters, setDraftFilters] = useState<Record<string, FilterSpec | null>>({});
  const [nonce, setNonce] = useState(0);
  /** Room the table's scroller actually has; 0 until measured (and in zero-size environments). */
  const [availableWidth, setAvailableWidth] = useState(0);
  /** Per-column desktop widths in stable column order, or null while auto layout is the fallback. */
  const [columnWidths, setColumnWidths] = useState<Array<number> | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLTableElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const sentinel = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastQueryRef = useRef<Query>(query);
  // Callbacks and dataSource are held by ref so inline arrows cannot loop the fetch.
  const onQueryChangeRef = useRef(onQueryChange);
  const onSelectionChangeRef = useRef(onSelectionChange);
  const onRowActionRef = useRef(onRowAction);
  const onExportRef = useRef(onExport);
  const onRetryRef = useRef(onRetry);
  const dataSourceRef = useRef(dataSource);
  onQueryChangeRef.current = onQueryChange;
  onSelectionChangeRef.current = onSelectionChange;
  onRowActionRef.current = onRowAction;
  onExportRef.current = onExport;
  onRetryRef.current = onRetry;
  dataSourceRef.current = dataSource;

  const orderedVisible = useMemo(
    () => visibleKeys.map((k) => columns.find((c) => c.key === k)).filter((c): c is Column => Boolean(c)),
    [visibleKeys, columns],
  );

  /**
   * The rows the body draws. Server mode draws the page that came back. Local mode holds EVERY row and does
   * the sort and the filter here, in memory, so no move in a filter panel becomes a request for a set the
   * table is holding in full.
   */
  const drawnRows = useMemo(() => {
    if (!local) return rows;
    const kept = query.filters.length ? rows.filter((row) => query.filters.every((f) => matchesFilter(row, f))) : rows;
    const sort = query.sort;
    return sort ? [...kept].sort((a, b) => compareRows(a, b, sort)) : kept;
  }, [local, rows, query.filters, query.sort]);

  /** The page drawn from the filtered/sorted set: local mode slices its held rows; server mode draws the
   *  page the server returned. */
  const pagedRows = useMemo(
    () => (local ? drawnRows.slice((query.page - 1) * query.pageSize, query.page * query.pageSize) : rows),
    [local, drawnRows, rows, query.page, query.pageSize],
  );

  // Measure the scroller width; the narrow frame skips desktop measurement.
  useLayoutEffect(() => {
    if (isNarrow) {
      setAvailableWidth((prev) => (prev === 0 ? prev : 0));
      return;
    }
    const node = scrollerRef.current!;
    const read = () => {
      const width = Math.floor(node.clientWidth || node.getBoundingClientRect().width || 0);
      setAvailableWidth((prev) => (prev === width ? prev : width));
    };
    read();
    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(read);
    observer.observe(node);
    return () => observer.disconnect();
  }, [isNarrow]);

  // Allocate widths on column/row/renderCell/room changes; guards stop loops.
  useLayoutEffect(() => {
    if (isNarrow || availableWidth <= 0) {
      setColumnWidths((prev) => (prev === null ? prev : null));
      return;
    }
    const table = measureRef.current;
    if (!table) return;
    const rowElements = Array.from(table.querySelectorAll('tr'));
    if (!rowElements.length || !orderedVisible.length) {
      setColumnWidths((prev) => (prev === null ? prev : null));
      return;
    }
    const naturals = orderedVisible.map((_, index) => {
      let max = 0;
      for (const rowElement of rowElements) {
        const cell = rowElement.children[index] as HTMLElement | undefined;
        if (!cell) continue;
        const width = cell.getBoundingClientRect().width || cell.scrollWidth || 0;
        if (width > max) max = width;
      }
      return Math.ceil(max);
    });
    if (!naturals.some((width) => width > 0)) {
      setColumnWidths((prev) => (prev === null ? prev : null));
      return;
    }
    const rootStyles = typeof getComputedStyle === 'function' && rootRef.current
      ? getComputedStyle(rootRef.current)
      : null;
    const actionColWidth = Math.ceil(parseFloat(rootStyles?.getPropertyValue('--size-12') ?? '') || 48);
    const inputs: Array<ColumnWidthInput> = [];
    if (selectable) inputs.push({ natural: actionColWidth, whole: true, min: actionColWidth });
    orderedVisible.forEach((column, index) => {
      const whole = column.text === 'whole' || WHOLE_BY_TYPE.has(column.filterType ?? '');
      inputs.push({
        natural: naturals[index]!,
        whole,
        min: column.truncate?.min ?? null,
        desktop: column.truncate?.desktop ?? null,
      });
    });
    if (rowActions && rowActions.length) inputs.push({ natural: actionColWidth, whole: true, min: actionColWidth });
    const next = allocateWidths(inputs, availableWidth);
    setColumnWidths((prev) =>
      prev && prev.length === next.length && prev.every((value, index) => value === next[index]) ? prev : next,
    );
  }, [isNarrow, availableWidth, orderedVisible, pagedRows, renderCell, selectable, rowActions, columns]);

  const commit = useCallback((next: Query) => {
    lastQueryRef.current = next;
    setQuery(next);
    onQueryChangeRef.current?.(next);
  }, []);

  // The fetch reads queryRef, so a narrower trigger never sees a stale query.
  const queryRef = useRef(query);
  queryRef.current = query;

  /**
   * What decides a new request. Server mode: every part of the query, so a sort, a filter, a page or a page
   * size is one. Local mode: nothing — the table holds every row after its one mount request, and the
   * filter, the sort and the page are applied in memory, so re-requesting them would be the duplicated
   * fetch the mode exists to avoid.
   */
  const requestKey = local ? 'local' : JSON.stringify(query);

  useEffect(() => {
    let alive = true;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const current = queryRef.current;
    const append = current.page > 1 && resolvedMode === 'infinite';
    if (append) setLoadingMore(true);
    else setStatus('loading');
    setErrorText(null);

    dataSourceRef.current(current, controller.signal)
      .then((result: PageResult) => {
        if (!alive || controller.signal.aborted) return;
        const count = result.count ?? 0;
        const lastPage = Math.max(1, Math.ceil(count / current.pageSize));
        if (current.page > lastPage) {
          // An out-of-range page clamps; the clamped request is the one that renders.
          setLoadingMore(false);
          commit({ ...current, page: lastPage });
          return;
        }
        const fetched = (result.results ?? []) as Array<Row>;
        setRows((prev) => (append ? [...prev, ...fetched] : fetched));
        setTotal(count);
        const atEnd = resolvedMode === 'infinite' && current.page >= lastPage;
        setEnded(atEnd);
        setLoadingMore(false);
        setStatus('success');
        if (atEnd) setAnnouncement(t('allRowsLoaded', { total: count }));
        else setAnnouncement(t('range', { from: (current.page - 1) * current.pageSize + 1, to: Math.min(current.page * current.pageSize, count), total: count }));
      })
      .catch((err: unknown) => {
        if (!alive || controller.signal.aborted) return;
        setLoadingMore(false);
        setErrorText(err instanceof Error ? err.message : t('retry'));
        setStatus('error');
        setAnnouncement(err instanceof Error ? err.message : '');
      });

    return () => {
      alive = false;
      controller.abort();
    };
  }, [requestKey, nonce, resolvedMode, t, commit]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  // Infinite sentinel: reaching it after the last row requests the next page.
  useEffect(() => {
    if (resolvedMode !== 'infinite') return;
    const node = sentinel.current;
    if (!node || typeof IntersectionObserver !== 'function') return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      if (status !== 'success' || loadingMore) return;
      if (query.page >= Math.max(1, Math.ceil(total / query.pageSize))) return;
      commit({ ...query, page: query.page + 1 });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [resolvedMode, status, loadingMore, query, total, commit]);

  /** What the frame counts: the server's `count`, or in local mode every row the in-memory pass kept. */
  const shown = local ? drawnRows.length : total;
  const lastPage = Math.max(1, Math.ceil(shown / query.pageSize));
  const from = shown === 0 ? 0 : local ? Math.min((query.page - 1) * query.pageSize + 1, shown) : (query.page - 1) * query.pageSize + 1;
  const to = Math.min(query.page * query.pageSize, shown);

  // Local mode clamps to page 1 when a filter or page size leaves it out of range.
  useEffect(() => {
    if (!local) return;
    if (query.page !== 1 && drawnRows.length <= (query.page - 1) * query.pageSize) {
      commit({ ...query, page: 1 });
    }
  }, [local, drawnRows, query, commit]);

  const filtersFor = useCallback(
    (field: string): FilterSpec | null => query.filters.find((f) => f.field === field) ?? null,
    [query.filters],
  );

  /** Any filter or sort change clears the selection and says so through the live region. An `all: true`
   *  scope is a selection too: it clears here and announces, exactly as a list of ids does. */
  const clearSelection = useCallback(() => {
    setSelected((prev) => {
      if (!matching && prev.length === 0) return prev;
      setAnnouncement(t('selectionCleared'));
      onSelectionChangeRef.current?.({ ids: [], all: false, query: null });
      return [];
    });
    setMatching(false);
  }, [matching, onSelectionChange, t]);

  // Declared after clearSelection: the handle reads it; a const ahead would hit TDZ.
  useImperativeHandle(ref, () => ({ reload, clearSelection }), [reload, clearSelection]);

  const applySort = useCallback(
    (field: string) => {
      const current = query.sort;
      const dir: SortSpec['dir'] = current && current.field === field && current.dir === 'asc' ? 'desc' : 'asc';
      const sort: SortSpec = { field, dir };
      clearSelection();
      commit({ ...query, sort, page: 1 });
    },
    [commit, clearSelection, query],
  );

  const applyFilters = useCallback(
    (filters: Array<FilterSpec>) => {
      clearSelection();
      commit({ ...query, filters, page: 1 });
    },
    [commit, clearSelection, query],
  );

  const setVisible = useCallback(
    (next: Array<string>) => {
      setVisibleKeys(next);
      storageSet(columnsKey(id), { version: columnsVersion, columns: next });
    },
    [columnsVersion, id],
  );

  const changePageSize = useCallback(
    (size: number) => {
      setPageSize(size);
      storageSet(pageSizeKey(id), size);
      clearSelection();
      commit({ ...query, pageSize: size, page: 1 });
    },
    [clearSelection, commit, id, query],
  );

  const goToPage = useCallback(
    (page: number) => {
      const clamped = Math.min(Math.max(1, Math.trunc(page) || 1), lastPage);
      commit({ ...query, page: clamped });
    },
    [commit, lastPage, query],
  );

  const rowIdentity = useCallback(
    (row: Row) => String(row[pinnedKey] ?? ''),
    [pinnedKey],
  );

  /** The row-action trigger's name: the caller's own label(s) plus the row identity, so every row's
   *  control is distinguishable instead of every one announcing the same generic string. */
  const rowActionsName = (row: Row) => {
    const labels = rowActions!.map((action) => action.label).join(', ');
    return [labels, rowIdentity(row)].filter(Boolean).join(' ');
  };

  /** The two scopes, each answering for itself: nothing selected, the page selected, or the whole match.
   *  Declared after `rowIdentity`, not beside `shown`: this reads it during render, and a `const` is not
   *  hoisted. */
  const hasSelection = matching || selected.length > 0;
  const allPageSelected = matching || (pagedRows.length > 0 && pagedRows.every((row) => selected.includes(rowIdentity(row))));

  /** A row is selected under either scope: named in `selected`, or covered by the whole matching set. */
  const rowIsSelected = useCallback((row: Row) => matching || selected.includes(rowIdentity(row)), [matching, rowIdentity, selected]);

  /** Only the drawn page can be answered for one row at a time, so a click under the matching scope
   *  narrows the selection to the page's own identities -- the core's `toggleRow` does the same. */
  const toggleRow = useCallback(
    (row: Row) => {
      const key = rowIdentity(row);
      setSelected((prev) => {
        const base = matching ? pagedRows.map(rowIdentity) : prev;
        const next = base.includes(key) ? base.filter((k) => k !== key) : [...base, key];
        onSelectionChangeRef.current?.({ ids: next, all: false, query: null });
        return next;
      });
      if (matching) setMatching(false);
    },
    [pagedRows, matching, onSelectionChange, rowIdentity],
  );

  const toggleAll = useCallback(() => {
    const keys = pagedRows.map(rowIdentity);
    // The matching set covers this page, so toggling drops the scope.
    const allOn = matching || (keys.length > 0 && keys.every((k) => selected.includes(k)));
    const next = allOn ? [] : keys;
    setMatching(false);
    setSelected(next);
    onSelectionChangeRef.current?.(next.length ? { ids: next, all: false, query: null } : { ids: [], all: false, query: null });
  }, [pagedRows, matching, onSelectionChange, rowIdentity, selected]);

  /**
   * The offer the page select-all makes: take the WHOLE set the query matches, across every page, rather
   * than the page in front of the reader. A server table holds one page and can never name that set, so it
   * travels as the scope -- `{ ids: null, all: true, query }` -- and the caller resolves it. Toggles off.
   */
  const selectMatching = useCallback(() => {
    const on = !matching;
    setMatching(on);
    setSelected([]);
    onSelectionChangeRef.current?.(on ? { ids: null, all: true, query: lastQueryRef.current } : { ids: [], all: false, query: null });
  }, [matching, onSelectionChange]);

  // Mixed select-all rides InputCheckbox's indeterminate prop, not a DOM set here.

  // Panel is light-dismiss: Escape/outside press closes, Tab cycles, focus returns.
  useEffect(() => {
    if (openPanel === 'none') return;
    const doc = panelRef.current?.ownerDocument;
    if (!doc) return;
    const focusables = (): Array<HTMLElement> =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? [],
      ).filter((el) => !el.hasAttribute('disabled') && el.offsetParent !== null);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpenPanel('none');
        triggerRef.current?.focus();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const inside = panelRef.current!.contains(doc.activeElement);
      if (event.shiftKey && (!inside || doc.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!inside || doc.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target)) return;
      if ((target as Element | null)?.closest?.('[data-part="panel"][role="listbox"]')) return;
      if (triggerRef.current?.contains(target)) return;
      setOpenPanel('none');
    };
    doc.addEventListener('keydown', onKey, true);
    doc.addEventListener('pointerdown', onDown, true);
    return () => {
      doc.removeEventListener('keydown', onKey, true);
      doc.removeEventListener('pointerdown', onDown, true);
    };
  }, [openPanel]);

  // Focus the panel once it is placed; while hidden, focus stayed on the trigger.
  const focusedPanel = useRef<typeof openPanel | null>(null);
  useEffect(() => {
    if (openPanel === 'none') {
      focusedPanel.current = null;
      return;
    }
    if (!panelPos || focusedPanel.current === openPanel) return;
    focusedPanel.current = openPanel;
    const first = panelRef.current?.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    first?.focus();
  }, [openPanel, panelPos]);

  /**
   * The panel is anchored to the control that opened it, never to the table's own corner: below that
   * control, and right-aligned to it when a left edge would run off the viewport — which is what puts the
   * pager's `...` panel under the pager's own end. It is `fixed`, so no ancestor's `overflow` clips it and
   * it draws over whatever else the page has underneath.
   *
   * No dependency list: the panel's own size is only known after it renders, and the positioning is a
   * measurement of it. The equality guard is what makes running after every render safe.
   */
  useLayoutEffect(() => {
    if (openPanel === 'none') {
      setPanelPos(null);
      return;
    }
    const trigger = triggerRef.current;
    const el = panelRef.current;
    if (!trigger || !el) return;
    const box = trigger.getBoundingClientRect();
    const size = el.getBoundingClientRect();
    // Gap and edge offsets are tokens (panel-offset, space-2), never literals.
    const styles = getComputedStyle(document.documentElement);
    const gap = parseFloat(styles.getPropertyValue('--component-nav-panel-offset')) || 6;
    const edge = parseFloat(styles.getPropertyValue('--space-2')) || 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = box.left;
    if (left + size.width > vw - edge) left = box.right - size.width;
    left = Math.max(edge, Math.min(left, vw - size.width - edge));
    let top = box.bottom + gap;
    if (top + size.height > vh - edge) top = Math.max(edge, box.top - size.height - gap);
    setPanelPos((prev) => (prev && prev.top === top && prev.left === left ? prev : { top, left }));
  });

  const openWith = (panel: typeof openPanel, el: HTMLElement | null, field?: string) => {
    triggerRef.current = el;
    setPanelPos(null);
    if (panel === 'filters') {
      const key = field ?? null;
      setFilterField(key);
      setDraftFilters(key ? { [key]: filtersFor(key) } : {});
    }
    setOpenPanel(panel);
  };

  // The one column whose filter panel is open, if any.
  const filterColumn = columns.find((c) => c.filterable && c.key === filterField) ?? null;
  // Chips and filtered state read the query, so hiding a filtered column keeps both.
  const activeFilters = query.filters;
  const stateList = [
    status === 'loading' ? 'loading' : null,
    loadingMore ? 'loading-more' : null,
    status === 'success' && shown === 0 ? 'empty' : null,
    status === 'error' ? 'error' : null,
    query.sort?.dir === 'asc' ? 'sorted-asc' : null,
    query.sort?.dir === 'desc' ? 'sorted-desc' : null,
    activeFilters.length ? 'filtered' : null,
    ended ? 'end' : null,
    hasSelection ? 'selected' : null,
  ].filter(Boolean) as Array<string>;

  const captionText = t('range', { from, to, total: shown });
  const titleColumn = orderedVisible.find((c) => c.narrow === 'title') ?? orderedVisible[0];
  const inlineColumns = orderedVisible.filter((c) => c.narrow === 'inline');
  const valueColumns = orderedVisible.filter(
    (c) => c.narrow !== 'inline' && c.narrow !== 'hidden' && c.key !== titleColumn?.key,
  );
  const cardColumns = orderedVisible.filter((c) => c.narrow !== 'hidden');

  const cellRule = (column: Column) => textRule(column);

  /**
   * The header cell IS the sort control: the whole `th` takes the click, so a click at the centre of the
   * column lands on the control rather than on a button that covers part of it. The funnel beside it is the
   * same column's filter control, and it stops the click from reaching the sort.
   */
  const renderHeaderCell = (column: Column) => {
    const sort: SortSpec | null = query.sort ?? null;
    const sortDir: 'asc' | 'desc' | null = sort?.field === column.key ? sort.dir : null;
    const ariaSort = sortDir === 'asc' ? 'ascending' : sortDir === 'desc' ? 'descending' : 'none';
    const active = filtersFor(column.key) !== null;
    const panelOpen = openPanel === 'filters' && filterField === column.key;
    return (
      <th
        key={column.key}
        scope="col"
        aria-sort={column.sortable ? ariaSort : undefined}
        data-part="column-header"
        data-column={column.key}
        data-sorted={sortDir ?? undefined}
        tabIndex={column.sortable ? 0 : undefined}
        /* Header sorts; funnel presses stop here since Button hides the event. */
        onClick={
          column.sortable
            ? (event) => {
                if ((event.target as Element).closest('button') !== null) return;
                applySort(column.key);
              }
            : undefined
        }
        onKeyDown={
          column.sortable
            ? (event) => {
                // Header sorts only; Enter on the funnel activates that button.
                if (event.target !== event.currentTarget) return;
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                applySort(column.key);
              }
            : undefined
        }
        className={`h-[var(--component-table-row-height)] [box-shadow:inset_0_-1px_0_0_var(--color-border-default)] bg-[var(--component-table-header-bg)] px-3 align-middle text-badge font-semibold uppercase tracking-[0.07em] text-text-muted motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard ${alignClass(alignOf(column))} ${
          column.sortable ? 'cursor-pointer select-none motion-safe:active:scale-[var(--motion-press-scale)] focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-inset' : ''
        }`}
      >
        <span className="inline-flex w-full min-w-0 items-center gap-1">
          {/* The label fills the cell; only the funnel is a button. */}
          <span
            className={`block min-w-0 flex-1 ${cellRule(column)}`}
            title={column.text === 'single' || column.text === undefined || column.sortable ? column.header : undefined}
          >
            {column.header}
          </span>
          {column.sortable ? (
            /* Asc/desc arrows differ; unsorted is a muted double chevron. */
            <span aria-hidden="true" className="inline-flex">
              <SortMark dir={sortDir} />
            </span>
          ) : null}
          {column.filterable ? (
            <Button
              size="sm"
              variant="ghost"
              data-part="trigger"
              className="min-w-[var(--component-field-height)] shrink-0 rounded-sm px-2 text-text-muted hover:text-text-body"
              aria-label={`${t('filter')} ${column.header}`}
              aria-haspopup="dialog"
              aria-expanded={panelOpen}
              /* onActivate lacks the event; onClickCapture grabs the trigger. */
              onClickCapture={(event) => {
                triggerRef.current = event.currentTarget as HTMLElement;
              }}
              onActivate={() => openWith('filters', triggerRef.current, column.key)}
            >
              <Funnel data-icon />
              {active ? <span aria-hidden="true" className="size-2 rounded-full bg-surface-brand" data-part="badge" /> : null}
              {/* Dot marks a filtered column; count shows scalar 1 or set size. */}
              {active ? (
                <span data-part="filter-count" className="whitespace-nowrap text-caption text-text-body">
                  {valuesIn(filtersFor(column.key)!)}
                </span>
              ) : null}
            </Button>
          ) : null}
        </span>
      </th>
    );
  };

  const gridCell = (column: Column, row: Row) => {
    // renderCell draws its own node; the stock value cell is the fallback.
    const drawn = renderCell?.(column, row) ?? null;
    if (drawn !== null) {
      return (
        <td
          key={column.key}
          data-part="cell"
          className={`min-w-0 h-[var(--component-table-row-height)] [box-shadow:inset_0_-1px_0_0_var(--color-border-default)] px-3 align-middle text-caption text-text-body ${alignClass(alignOf(column))}`}
        >
          <span className="block min-w-0 max-w-full">{drawn}</span>
        </td>
      );
    }
    const value = displayValue(column, row[column.key]);
    return (
      <td
        key={column.key}
        data-part="cell"
        className={`min-w-0 h-[var(--component-table-row-height)] [box-shadow:inset_0_-1px_0_0_var(--color-border-default)] px-3 align-middle text-caption text-text-body ${alignClass(alignOf(column))}`}
      >
        <span
          className={`block min-w-0 max-w-full ${cellRule(column)}`}
          // Tooltip and aria-label carry the value; the cell is never a tab stop.
          title={cellRule(column) === 'truncate' ? value : undefined}
          aria-label={cellRule(column) === 'truncate' && value ? value : undefined}
        >
          {value}
        </span>
      </td>
    );
  };

  const renderSkeletonRow = (index: number) => (
    <tr key={`skeleton-${index}`} data-part="row" className="h-[var(--component-table-row-height)] ds-row-enter" style={{ '--i': Math.min(index, 8) } as React.CSSProperties}>
      {selectable ? (
        <td data-part="cell" className="px-3">
          <div data-part="skeleton" className="h-4 w-4 rounded-sm bg-surface-mask ds-pulse" />
        </td>
      ) : null}
      {orderedVisible.map((column) => (
        <td key={column.key} data-part="cell" className="px-3">
          <div data-part="skeleton" className="h-4 w-full rounded-sm bg-surface-mask ds-pulse" />
        </td>
      ))}
    </tr>
  );

  const renderRow = (row: Row, index: number) => {
    const rowId = rowIdentity(row);
    const isSelected = rowIsSelected(row);
    const clickable = Boolean(onRowClick) && (isRowClickable ? isRowClickable(row) : true);
    const activate = clickable && onRowClick ? () => onRowClick(row) : undefined;
    return (
      <tr
        key={rowId || index}
        data-part="row"
        data-state={isSelected ? 'selected' : undefined}
        data-clickable={clickable ? 'true' : undefined}
        tabIndex={clickable ? 0 : undefined}
        onClick={
          activate
            ? (event) => {
                if (insideInteractive(event.target)) return;
                activate();
              }
            : undefined
        }
        onKeyDown={
          activate
            ? (event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                activate();
              }
            : undefined
        }
        className={`h-[var(--component-table-row-height)] motion-safe:transition-[transform,box-shadow,background-color] motion-safe:duration-base motion-safe:ease-standard data-[state=selected]:shadow-[inset_var(--border-width-medium)_0_0_var(--color-surface-brand)] ${
          clickable ? ROW_CLICK_CLASS : ''
        }`}
      >
        {selectable ? (
          <td data-part="cell" className="w-[var(--size-12)] px-0.5 align-middle [box-shadow:inset_0_-1px_0_0_var(--color-border-default)]">
            <InputCheckbox data-part="select" className="min-w-[var(--component-field-height)]!" aria-label={rowId} value={isSelected} onChange={() => toggleRow(row)} />
          </td>
        ) : null}
        {orderedVisible.map((column) => gridCell(column, row))}
        {rowActions && rowActions.length ? (
          <td data-part="cell" className="w-[var(--size-12)] px-3 align-middle [box-shadow:inset_0_-1px_0_0_var(--color-border-default)]">
            <Button
              size="sm"
              variant="ghost"
              data-part="row-actions"
              className="min-w-[var(--component-field-height)] rounded-md text-text-muted hover:text-text-body"
              aria-label={rowActionsName(row)}
              aria-haspopup="dialog"
              onClickCapture={(event) => {
                triggerRef.current = event.currentTarget as HTMLElement;
              }}
              onActivate={() => {
                setActionRow(row);
                openWith('row', triggerRef.current);
              }}
            >
              <OVERFLOW />
            </Button>
          </td>
        ) : null}
      </tr>
    );
  };

  const panel = (title: string, body: ReactNode, actions?: ReactNode, column?: string) => (
    bodyPortal(
    <div
      ref={panelRef}
      data-part="panel"
      data-column={column}
      /* Light-dismiss dialog: no aria-modal; own Tab, Escape and outside press. */
      role="dialog"
      aria-label={title}
      // Fixed from trigger so the scroller cannot clip it; hidden until measured.
      style={panelPos ? { top: panelPos.top, left: panelPos.left } : { top: 0, left: 0, visibility: 'hidden' }}
      // No overflow: inner popups would clip; panel flips above if needed.
      className={`ds-menu-drop fixed z-[var(--layer-popover)] rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3 shadow-lg ${
        // Range fields get the wider frame so two date inputs do not stack.
        column && (columns.find((c) => c.key === column)?.filterType ?? '').endsWith('Range')
          ? 'w-[min(100vw-1rem,var(--component-filter-panel-width))]'
          : 'w-[min(100vw-1rem,var(--component-popover-width-max))]'
      }`}
    >
      <h2 data-part="panel-title" className="mb-2 block truncate text-caption font-semibold text-text-heading" title={title}>
        {title}
      </h2>
      <div className="flex flex-col gap-3">{body}</div>
      {actions ? <div className="mt-3 flex flex-wrap justify-end gap-2">{actions}</div> : null}
    </div>,
    )
  );

  /**
   * The field a column's filter commits, chosen by its declared `filterType` and built from the library's
   * own controls — never a bare `<input>` per type. The op follows the control: a multi-select commits one
   * `in`, a pair commits one `between`, a single value commits `eq` (or `contains` for free text).
   */
  const filterFieldOf = (
    column: Column,
    initial: FilterSpec | null,
    draft: FilterSpec | null,
    set: (spec: FilterSpec | null) => void,
  ) => {
    const key = column.key;
    const put = (op: FilterSpec['op'], value: unknown) => set({ field: key, op, value });
    const type = column.filterType ?? 'text';
    // Typed fields read the committed filter; discrete controls stay on the draft.
    const current = (type === 'multiSelect' || type === 'select' ? draft : initial)?.value;

    if (type === 'multiSelect') {
      const chosen = Array.isArray(current) ? (current as Array<string>) : [];
      return (
        <div className="flex max-h-[var(--component-filter-choices-height)] flex-col gap-1 overflow-auto">
          {(column.options ?? []).map((option) => (
            <InputCheckbox
              key={option}
              data-part="select"
              label={option}
              value={chosen.includes(option)}
              onChange={(next) => {
                const kept = next ? [...chosen, option] : chosen.filter((o) => o !== option);
                if (kept.length) put('in', kept);
                else set(null);
              }}
            />
          ))}
        </div>
      );
    }
    if (type === 'select') {
      return (
        <InputSelect
          data-part="control"
          options={(column.options ?? []).map((value) => ({ value, label: value }))}
          value={(current as string) ?? null}
          label={column.header}
          onChange={(next) => {
            const value = typeof next === 'string' ? next : (next as { value?: string } | null)?.value ?? '';
            if (value) put('eq', value);
            else set(null);
          }}
        />
      );
    }
    if (type === 'dateRange' || type === 'datetimeRange') {
      const pair = Array.isArray(current) ? (current as Array<string | null>) : [null, null];
      const Range = type === 'dateRange' ? InputDateRange : InputDatetimeRange;
      return (
        <Range
          data-part="control"
          value={pair}
          onChange={(next) => (next?.[0] && next?.[1] ? put('between', [next[0], next[1]]) : set(null))}
        />
      );
    }
    if (type === 'date' || type === 'datetime') {
      const Picker = type === 'date' ? InputDate : InputDatetime;
      return (
        <Picker
          data-part="control"
          value={(current as string) ?? null}
          onChange={(next) => (next ? put('eq', next) : set(null))}
        />
      );
    }
    // Range filters use named From/To bounds, no steppers; the pair is two.
    if (type.endsWith('Range')) {
      const pair = Array.isArray(current) ? (current as Array<number | null>) : [null, null];
      const bind = (edge: 0 | 1) => (next: number | null) => {
        const both: Array<number | null> = [pair[0] ?? null, pair[1] ?? null];
        both[edge] = next;
        if (both[0] === null && both[1] === null) set(null);
        else put('between', both);
      };
      const bound = (edge: 0 | 1, label: string) => (
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-caption text-text-muted">{label}</span>
          {type === 'moneyRange' ? (
            <InputMoney data-part="control" value={pair[edge] ?? null} onChange={bind(edge)} />
          ) : type === 'percentageRange' ? (
            <InputPercentage data-part="control" value={pair[edge] ?? null} onChange={bind(edge)} />
          ) : (
            <InputNumber data-part="control" steppers={false} value={pair[edge] ?? null} onChange={bind(edge)} />
          )}
        </span>
      );
      return (
        <div className="flex items-start gap-3">
          {bound(0, t('from'))}
          {bound(1, t('to'))}
        </div>
      );
    }
    if (type === 'number' || type === 'money' || type === 'percentage') {
      if (type === 'money') {
        return (
          <InputMoney
            data-part="control"
            value={(current as number) ?? null}
            onChange={(next) => (next === null ? set(null) : put('eq', next))}
          />
        );
      }
      if (type === 'percentage') {
        return (
          <InputPercentage
            data-part="control"
            value={(current as number) ?? null}
            onChange={(next) => (next === null ? set(null) : put('eq', next))}
          />
        );
      }
      return (
        <InputNumber
          data-part="control"
          steppers={false}
          value={(current as number) ?? null}
          onChange={(next) => (next === null ? set(null) : put('eq', next))}
        />
      );
    }
    return (
      <InputText
        data-part="control"
        id={`${id}-filter-${key}`}
        value={(current as string) ?? ''}
        onChange={(next) => (next === '' ? set(null) : put('contains', next))}
      />
    );
  };

  /**
   * What a chip says about the filter it names. A range prints the bound it actually has: one bound is
   * `≥` or `≤` that bound, never the `5,` a two-slot array stringifies to when the other slot is empty —
   * which is the shape a reader gets after filling only the From or only the To field.
   */
  const chipLabel = (filter: FilterSpec, column?: Column): string => {
    const name = column?.header ?? filter.field;
    const value = filter.value;
    const has = (x: unknown) => x !== null && x !== undefined && x !== '';
    if (filter.op === 'between' && Array.isArray(value)) {
      const [low, high] = value as Array<unknown>;
      if (has(low) && has(high)) return `${name}: ${String(low)} – ${String(high)}`;
      if (has(low)) return `${name}: ≥ ${String(low)}`;
      if (has(high)) return `${name}: ≤ ${String(high)}`;
      return name;
    }
    if (filter.op === 'in' && Array.isArray(value)) return `${name}: ${(value as Array<unknown>).join(', ')}`;
    return `${name}: ${String(value ?? '')}`;
  };

  const actionButton = (label: string, onClick: () => void, primary = false) => (
    <Button size="sm" variant={primary ? 'primary' : 'outline'} data-part="action" aria-label={label} onActivate={onClick}>
      {label}
    </Button>
  );

  /**
   * The totals band. Its cells are in the frame at every moment — a `tfoot` that omits the header's leading
   * column stops one column to the start — and they carry values only in `success → rows`, which is the one
   * state the subtotal belongs to. Outside it the band collapses to nothing rather than drawing an empty row.
   */
  const totalsRow = () => {
    const filled = showBody && orderedVisible.some((c) => c.aggregate);
    // The band stays drawn in empty/error frames; only a loading frame collapses it.
    const drawn = filled || showEmpty || showError;
    const cellClass = drawn
      ? 'h-[var(--component-table-row-height)] border-t-[length:var(--border-width-hairline)] border-border-default px-3 align-middle text-caption font-semibold text-text-heading whitespace-nowrap'
      : 'p-0';
    return (
      <tr data-part="row" className={drawn ? 'bg-[var(--component-table-header-bg)]' : undefined}>
        {selectable ? <td data-part="cell" className={cellClass} /> : null}
        {orderedVisible.map((column, index) => {
          // Total covers rows shown (page or whole local set), never the server count.
          const value = column.aggregate ? aggregateValue(column.aggregate.op, drawnRows.map((row) => row[column.key])) : null;
          const formatted = filled && column.aggregate ? formatAggregate(column, value) : '';
          if (index === 0) {
            return (
              <th key={column.key} scope="row" data-part="total-label" className={`${cellClass} ${alignClass(alignOf(column))}`}>
                {filled ? (
                  <span className="flex items-center justify-between gap-2">
                    <span className="whitespace-nowrap">{column.aggregate?.label ?? t('total')}</span>
                    <span data-part="total" className="whitespace-nowrap">
                      {formatted}
                    </span>
                  </span>
                ) : null}
              </th>
            );
          }
          return (
            <td key={column.key} data-part="total" className={`${cellClass} ${alignClass(alignOf(column))}`}>
              {formatted}
            </td>
          );
        })}
        {rowActions && rowActions.length ? <td data-part="cell" className={cellClass} /> : null}
      </tr>
    );
  };

  /** A column's display string under its mobile truncation rule (title default 64, value default 48). */
  const cardColumnValue = (column: Column, row: Row): string => {
    const text = displayValue(column, row[column.key]);
    const fallback = titleColumn && column.key === titleColumn.key
      ? MOBILE_TITLE_TRUNCATE_CHARS
      : MOBILE_VALUE_TRUNCATE_CHARS;
    return mobileClamp(column, text, fallback);
  };

  const cardContext = (row: Row, rowId: string): PaginatedTableCardContext => {
    const findColumn = (column: Column | string): Column | null => {
      if (typeof column === 'string') {
        return orderedVisible.find((c) => c.key === column) ?? columns.find((c) => c.key === column) ?? null;
      }
      return column;
    };
    const value = (column: Column | string): string => {
      const found = findColumn(column);
      return found ? cardColumnValue(found, row) : '';
    };
    const renderValue = (column: Column | string): ReactNode => {
      const found = findColumn(column);
      if (!found) return null;
      const drawn = renderCell?.(found, row) ?? null;
      return drawn !== null ? drawn : value(found);
    };
    return { row, rowId, columns, titleColumn: titleColumn ?? null, value, renderValue };
  };

  const cardFrame = (
    <div className="flex flex-col gap-3">
      {pagedRows.map((row, index) => {
        const rowId = rowIdentity(row);
        const isSelected = rowIsSelected(row);
        const titleText = titleColumn ? displayValue(titleColumn, row[titleColumn.key]) : '';
        const drawnTitle = titleColumn ? renderCell?.(titleColumn, row) ?? null : null;
        const titleDisplay = titleColumn ? mobileClamp(titleColumn, titleText, MOBILE_TITLE_TRUNCATE_CHARS) : '';
        const titleWraps = titleColumn?.truncate?.mobile === 'none';
        const clickable = Boolean(onRowClick) && (isRowClickable ? isRowClickable(row) : true);
        const activate = clickable && onRowClick ? () => onRowClick(row) : undefined;
        return (
          <div
            key={rowId || index}
            data-part="card"
            data-state={isSelected ? 'selected' : undefined}
            data-clickable={clickable ? 'true' : undefined}
            tabIndex={clickable ? 0 : undefined}
            onClick={
              activate
                ? (event) => {
                    if (insideInteractive(event.target)) return;
                    activate();
                  }
                : undefined
            }
            onKeyDown={
              activate
                ? (event) => {
                    if (event.target !== event.currentTarget) return;
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    activate();
                  }
                : undefined
            }
            style={{ '--i': Math.min(index, 8) } as React.CSSProperties}
            className={`rounded-lg border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-4 ds-card-enter [animation-fill-mode:backwards] ${
              layout === 'list' ? 'shadow-none' : 'shadow-sm'
            } data-[state=selected]:border-[color:var(--color-surface-brand)] data-[state=selected]:shadow-[inset_var(--border-width-medium)_0_0_var(--color-surface-brand)] ${clickable ? ROW_CLICK_CLASS : ''}`}
          >
            <div className="flex items-start gap-3">
              {selectable ? (
                <InputCheckbox data-part="select" className="min-w-[var(--component-field-height)]!" aria-label={rowId} value={isSelected} onChange={() => toggleRow(row)} />
              ) : null}
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                {renderCard ? (
                  renderCard(row, cardContext(row, rowId))
                ) : (
                  <>
                    {/* renderCell draws in the card slot for that column alone. */}
                    {drawnTitle !== null ? (
                      <span
                        data-part="card-title"
                        className={`min-w-0 max-w-full basis-full ${titleWraps ? 'whitespace-normal break-words' : 'truncate'} text-body font-semibold text-text-heading`}
                        title={titleText}
                      >
                        {drawnTitle}
                      </span>
                    ) : (
                      <ExpandableCardText
                        as="span"
                        part="card-title"
                        full={titleText}
                        clamped={titleDisplay}
                        wraps={Boolean(titleWraps)}
                        className="min-w-0 max-w-full basis-full text-body font-semibold text-text-heading"
                      />
                    )}
                    {inlineColumns.length ? (
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        {inlineColumns.map((column) => {
                          const drawn = renderCell?.(column, row) ?? null;
                          const full = displayValue(column, row[column.key]);
                          const clamped = mobileClamp(column, full, MOBILE_VALUE_TRUNCATE_CHARS);
                          const wraps = column.truncate?.mobile === 'none';
                          if (drawn !== null) {
                            return (
                              <span key={column.key} data-part="field-value" className="inline-flex min-w-0 max-w-full items-center whitespace-nowrap text-caption text-text-body">
                                {drawn}
                              </span>
                            );
                          }
                          return (
                            <ExpandableCardText
                              key={column.key}
                              as="span"
                              part="field-value"
                              full={full}
                              clamped={clamped}
                              wraps={wraps}
                              className="min-w-0 max-w-full text-caption text-text-body"
                            />
                          );
                        })}
                      </div>
                    ) : null}
                    {valueColumns.length ? (
                      <dl className="flex min-w-0 flex-col gap-2">
                        {valueColumns.map((column) => {
                          const drawn = renderCell?.(column, row) ?? null;
                          const full = displayValue(column, row[column.key]);
                          const clamped = mobileClamp(column, full, MOBILE_VALUE_TRUNCATE_CHARS);
                          const wraps = column.truncate?.mobile === 'none';
                          return (
                            <div key={column.key} className="flex min-w-0 flex-col gap-0.5">
                              {showLabels ? (
                                <dt data-part="field-label" className="text-caption text-text-muted">
                                  {column.header}
                                </dt>
                              ) : null}
                              {drawn !== null ? (
                                <dd data-part="field-value" className="min-w-0 max-w-full text-caption text-text-body">
                                  {drawn}
                                </dd>
                              ) : (
                                <ExpandableCardText
                                  as="dd"
                                  part="field-value"
                                  full={full}
                                  clamped={clamped}
                                  wraps={wraps}
                                  className="min-w-0 max-w-full text-caption text-text-body"
                                />
                              )}
                            </div>
                          );
                        })}
                      </dl>
                    ) : null}
                  </>
                )}
              </div>
              {rowActions && rowActions.length ? (
                <Button
                  size="sm"
                  variant="ghost"
                  data-part="row-actions"
                  className="min-w-[var(--component-field-height)] shrink-0 rounded-md text-text-muted"
                  aria-label={rowActionsName(row)}
                  aria-haspopup="dialog"
                  onClickCapture={(event) => {
                    triggerRef.current = event.currentTarget as HTMLElement;
                  }}
                  onActivate={() => {
                    setActionRow(row);
                    openWith('row', triggerRef.current);
                  }}
                >
                  <OVERFLOW />
                </Button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );

  const narrowSkeleton = (
    <div className="flex flex-col gap-2">
      {[0, 1, 2].map((i) => (
        <div key={i} data-part="skeleton" className="h-[var(--size-12)] rounded-md bg-surface-mask ds-pulse" />
      ))}
    </div>
  );

  const showTable = !isNarrow;
  const showToolbar =
    toolbar &&
    (columnsMenu || selectable || activeFilters.length > 0 || Boolean(toolbarActions) || Boolean(onExport));
  // The pager is server-only: a local table holding every row has no page to move to.
  const showBody = status === 'success' && shown > 0;
  const showEmpty = status === 'success' && shown === 0;
  const columnCount = orderedVisible.length + (selectable ? 1 : 0) + (rowActions && rowActions.length ? 1 : 0);
  /** The computed desktop widths in stable column order, or null while auto layout is the fallback. */
  const activeWidths = !isNarrow && columnWidths && columnWidths.length === columnCount ? columnWidths : null;
  const showError = status === 'error';
  // Pager shows only with pages to move between; its parts stay in frame undrawn.
  const showPager = resolvedMode === 'paged' && !showEmpty && !showError && shown > query.pageSize;
  const showSkeleton = status === 'idle' || status === 'loading' || (loadingMore && rows.length === 0);
  const dimStale = staleRows === 'dim' && showSkeleton && rows.length > 0;

  /**
   * The second scope, offered ABOVE the table: the whole set the query matches, across every page. It
   * states the count the server gave -- the result set -- never the page size, and carries `aria-pressed`
   * so the two scopes are told apart by state as well as by name.
   *
   * A small link, never a framed button: drawn outside the grid it can widen no column, which is what a
   * `min-w-[44px]` control inside the selection cell cost (~190px for a 48px column). It is the `trigger`
   * part the contract already declares -- the columns menu and the exports are the same part -- rendered
   * through the button's `bare` mode, so the semantics, the focus ring and the 44px floor stay and the
   * look is here. The library's own `Link` is NOT the one: its `href` is required and its focusability
   * follows from it (`link/Link.tsx:9-11`), and an `<a>` with no destination is not in the tab order.
   */
  const matchingOffer = () => (
    <Button
      bare
      data-part="trigger"
      className="min-h-[var(--component-field-height)] whitespace-nowrap text-caption text-text-link underline underline-offset-[0.2em] disabled:cursor-not-allowed disabled:text-text-muted disabled:no-underline"
      aria-label={t('selectAllMatching', { total: shown })}
      aria-pressed={matching}
      disabled={shown === 0}
      onActivate={selectMatching}
    >
      {t('selectAllMatching', { total: shown })}
    </Button>
  );

  return (
    <div
      {...rest}
      ref={rootRef}
      id={id}
      data-ui="paginated-table"
      data-part="root"
      data-state={stateList.length ? stateList.join(' ') : undefined}
      aria-busy={status === 'loading' || loadingMore || undefined}
      className={`relative w-full min-w-0 max-w-full text-text-body ds-suspends ${className ?? ''}`}
    >
      {/* Toolbar is the control row; panels stay anchored to their triggers. */}
      {showToolbar ? (
      <div data-part="toolbar" className="relative flex flex-wrap items-center gap-2 pb-2">
        {/* Sort/filter on headers; columns menu and exports sit at the end. */}
        {/* One select-all per scope; matching offer leads, page box joins narrow. */}
        {selectable ? (
          // Narrow: the offer owns its row; sharing squeezed a 30-char label to 64px.
          <span className={`flex min-w-0 flex-wrap items-center gap-2 ${showTable ? '' : 'basis-full'}`}>
            {showTable ? null : (
              <InputCheckbox
                data-part="select"
                label={t('selectAllPage', { count: pagedRows.length })}
                value={allPageSelected}
                indeterminate={hasSelection && !allPageSelected}
                onChange={toggleAll}
              />
            )}
            {matchingOffer()}
          </span>
        ) : null}
        {/* Filters and controls share one row: chips at start, controls at end. */}
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        {activeFilters.length ? (
          <>
            {activeFilters.map((filter) => {
              const column = columns.find((c) => c.key === filter.field);
              return (
                <span
                  key={filter.field}
                  data-part="filter-chip"
                  className="inline-flex h-[var(--component-chip-height)] items-center gap-1 rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] border-[color:color-mix(in_srgb,var(--color-surface-brand)_45%,transparent)] bg-[color:color-mix(in_srgb,var(--color-surface-brand)_14%,var(--color-surface-raised))] ps-3 pe-0.5 whitespace-nowrap text-caption text-text-body"
                >
                  <span className="whitespace-nowrap">{chipLabel(filter, column)}</span>
                  {/* Clear keeps its 44px hit target over the 28px chip height. */}
                  <IconButton
                    size="sm"
                    style="ghost"
                    data-part="action"
                    className="cursor-pointer rounded-[var(--component-badge-radius)] p-0!"
                    label={`${t('clear')} ${column?.header ?? filter.field}`}
                    onActivate={() => applyFilters(query.filters.filter((f) => f.field !== filter.field))}
                  >
                    <Icon name="close" size="sm" />
                  </IconButton>
                </span>
              );
            })}
          </>
        ) : null}
        </span>
        {/* Columns menu and exports sit at the end, clear of start-aligned filters. */}
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          {/* Page actions lead; table controls keep the end. */}
          {toolbarActions}
          {columnsMenu ? (
            <Button
              size="sm"
              variant="outline"
              data-part="trigger"
              className="min-w-[var(--component-field-height)]"
              aria-label={t('columns')}
              aria-haspopup="dialog"
              aria-expanded={openPanel === 'columns'}
              onClickCapture={(event) => {
                triggerRef.current = event.currentTarget as HTMLElement;
              }}
              onActivate={() => openWith('columns', triggerRef.current)}
            >
              <Columns data-icon />
              <span className="whitespace-nowrap">{t('columns')}</span>
            </Button>
          ) : null}
          {onExport ? (
            <>
              {/* Exports disabled until a selection exists; all-matching counts. */}
              <IconButton
                label={t('exportPdf')}
                className="disabled:opacity-[var(--opacity-disabled)]"
                disabled={!hasSelection}
                onActivate={() => onExportRef.current?.(lastQueryRef.current, 'pdf', selectionOf())}
              >
                <Icon name="file-text" size="sm" />
              </IconButton>
              <IconButton
                label={t('exportCsv')}
                className="disabled:opacity-[var(--opacity-disabled)]"
                disabled={!hasSelection}
                onActivate={() => onExportRef.current?.(lastQueryRef.current, 'csv', selectionOf())}
              >
                <Icon name="file-spreadsheet" size="sm" />
              </IconButton>
            </>
          ) : null}
        </span>
      </div>
      ) : null}
      {openPanel === 'filters' && filterColumn
          ? panel(
              `${t('filter')}: ${filterColumn.header}`,
              <>
                {filterFieldOf(
                  filterColumn,
                  filtersFor(filterColumn.key),
                  draftFilters[filterColumn.key] ?? filtersFor(filterColumn.key),
                  (spec) => setDraftFilters({ [filterColumn.key]: spec }),
                )}
              </>,
              <>
                {actionButton(t('clear'), () => {
                  applyFilters(query.filters.filter((f) => f.field !== filterColumn.key));
                  setOpenPanel('none');
                  triggerRef.current?.focus();
                })}
                {actionButton(
                  t('apply'),
                  () => {
                    const kept = query.filters.filter((f) => f.field !== filterColumn.key);
                    const added = draftFilters[filterColumn.key];
                    applyFilters(added ? [...kept, added] : kept);
                    setOpenPanel('none');
                    triggerRef.current?.focus();
                  },
                  true,
                )}
              </>,
              filterColumn.key,
            )
          : null}
        {openPanel === 'columns' && columnsMenu
          ? panel(
              t('columns'),
              <>
                {columns.map((column) => {
                  const pinned = column.key === pinnedKey;
                  return (
                    <InputCheckbox
                      key={column.key}
                      data-part="select"
                      label={column.header}
                      value={visibleKeys.includes(column.key)}
                      disabled={pinned}
                      onChange={(next) => {
                        const kept = next
                          ? [...visibleKeys, column.key]
                          : visibleKeys.filter((k) => k !== column.key);
                        setVisible(kept.length ? kept : visibleKeys);
                      }}
                    />
                  );
                })}
              </>,
            )
          : null}
        {openPanel === 'page'
          ? panel(
              t('more'),
              <>
                <InputSelect
                  id={`${id}-page-size-sheet`}
                  data-part="page-size"
                  label={t('rowsPerPage')}
                  options={sizes.map((size) => ({ value: String(size), label: String(size) }))}
                  value={String(pageSize)}
                  onChange={(next) => changePageSize(Number(next))}
                />
                <Label data-part="label" htmlFor={`${id}-go-to-sheet`} className="text-caption text-text-muted">
                  {t('goTo')}
                </Label>
                <input
                  id={`${id}-go-to-sheet`}
                  data-part="go-to"
                  type="number"
                  inputMode="numeric"
                  enterKeyHint="go"
                  autoComplete="off"
                  min={1}
                  max={lastPage}
                  // Same floor as the pager; the browser spinner sits inside the box.
                  className="min-h-[var(--component-field-height)] min-w-[var(--component-number-input-width-min)] rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-end text-base text-text-body focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') goToPage(Number((event.target as HTMLInputElement).value));
                  }}
                />
              </>,
            )
          : null}
        {openPanel === 'row'
          ? panel(
              t('rowActions'),
              <>
                {(rowActions ?? []).map((action) => (
                  <Button
                    key={action.id}
                    size="sm"
                    variant="outline"
                    data-part="action"
                    aria-label={action.label}
                    onActivate={() => {
                      onRowActionRef.current?.({ action: action.id, rowId: rowIdentity(actionRow!) });
                      setOpenPanel('none');
                      triggerRef.current?.focus();
                    }}
                  >
                    {action.label}
                  </Button>
                ))}
              </>,
            )
          : null}

      {/* Hidden measurement table for desktop width allocation only. */}
      {showTable && availableWidth > 0 && orderedVisible.length > 0 ? (
        <div aria-hidden="true" className="pointer-events-none invisible absolute left-0 top-0 h-0 w-0 overflow-hidden">
          <table ref={measureRef} className="w-max border-separate border-spacing-0 text-caption">
            <thead>
              <tr>
                {orderedVisible.map((column) => (
                  <th
                    key={`measure-head-${column.key}`}
                    className="h-[var(--component-table-row-height)] whitespace-nowrap px-3 align-middle text-badge font-semibold uppercase tracking-[0.07em]"
                  >
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      {column.header}
                      {column.sortable ? <SortMark dir={null} /> : null}
                      {column.filterable ? <Funnel /> : null}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pagedRows.map((row, index) => (
                <tr key={`measure-row-${String(row[pinnedKey] ?? index)}`}>
                  {orderedVisible.map((column) => {
                    const drawn = renderCell?.(column, row) ?? null;
                    return (
                      <td key={`measure-cell-${column.key}`} className="whitespace-nowrap px-3 align-middle text-caption">
                        {drawn !== null ? drawn : displayValue(column, row[column.key])}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <div ref={scrollerRef} data-part="scroller" className="w-full min-w-0 max-w-full overflow-x-auto">
        <table
          data-part="table"
          className={`w-full ${activeWidths ? 'table-fixed' : ''} caption-bottom border-separate border-spacing-0 text-caption ${showTable ? '' : 'hidden'}`}
        >
          <caption data-part="caption" className="sr-only">
            <span className="block truncate" title={captionText}>
              {captionText}
            </span>
          </caption>
          {activeWidths ? (
            <colgroup>
              {selectable ? <col key="col:select" style={{ width: activeWidths[0] }} /> : null}
              {orderedVisible.map((column, index) => {
                const offset = (selectable ? 1 : 0) + index;
                return <col key={`col:${column.key}`} style={{ width: activeWidths[offset] }} />;
              })}
              {rowActions && rowActions.length ? (
                <col key="col:actions" style={{ width: activeWidths[activeWidths.length - 1] }} />
              ) : null}
            </colgroup>
          ) : null}
          <thead data-part="header">
            <tr data-part="row">
              {selectable ? (
                <th scope="col" data-part="column-header" className="w-[var(--size-12)] [box-shadow:inset_0_-1px_0_0_var(--color-border-default)] bg-[var(--component-table-header-bg)] px-0.5">
                  {/* Page box alone; matching offer moved to toolbar; 48px column. */}
                  <InputCheckbox
                    data-part="select"
                    className="min-w-[var(--component-field-height)]!"
                    aria-label={t('selectAllPage', { count: pagedRows.length })}
                    value={allPageSelected}
                    indeterminate={hasSelection && !allPageSelected}
                    onChange={toggleAll}
                  />
                </th>
              ) : null}
              {orderedVisible.map(renderHeaderCell)}
              {rowActions && rowActions.length ? (
                <th scope="col" data-part="column-header" className="w-[var(--size-12)] [box-shadow:inset_0_-1px_0_0_var(--color-border-default)] bg-[var(--component-table-header-bg)] px-3">
                  <span className="sr-only">{t('rowActions')}</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody
            data-part="body"
            className={`motion-safe:transition-opacity motion-safe:duration-base motion-safe:ease-standard ${dimStale ? 'opacity-[var(--opacity-muted)]' : 'opacity-100'}`}
          >
            {/* dim keeps rows; with none yet, show skeleton so body is not blank. */}
            {showSkeleton && (staleRows === 'replace' || rows.length === 0) ? (
              <>
                {[0, 1, 2, 3].map(renderSkeletonRow)}
              </>
            ) : null}
            {pagedRows.length > 0 && (showBody || dimStale) ? pagedRows.map(renderRow) : null}
            {showTable ? (
              <>
                <tr data-row="empty" hidden={!showEmpty}>
                  <td colSpan={columnCount} className="p-0">
                    <div data-part="empty" data-text="wrap" hidden={!showEmpty} className="w-full p-6 ds-total-roll">
                      {showEmpty ? (
                        <EmptyState
                          className="mx-auto"
                          icon={emptyIcon}
                          title={emptyTitle ?? t('noResults')}
                          description={emptyDescription}
                          action={activeFilters.length ? () => applyFilters([]) : undefined}
                          actionLabel={activeFilters.length ? t('clearFilters') : undefined}
                        />
                      ) : null}
                    </div>
                  </td>
                </tr>
                <tr data-row="error" hidden={!showError}>
                  <td colSpan={columnCount} className="p-0">
                    <div data-part="error" data-text="wrap" hidden={!showError} className="w-full p-6 ds-total-roll">
                      {showError ? (
                        <ErrorState
                          className="mx-auto"
                          message={errorText ?? undefined}
                          retryPart="trigger"
                          onRetry={() => {
                            onRetryRef.current?.();
                            reload();
                          }}
                        />
                      ) : null}
                    </div>
                  </td>
                </tr>
              </>
            ) : null}
          </tbody>
          <tfoot data-part="footer">{totalsRow()}</tfoot>
        </table>
        {!showTable ? (showSkeleton && (staleRows === 'replace' || rows.length === 0) ? narrowSkeleton : cardFrame) : null}
      </div>

      {loadingMore ? (
        <div aria-hidden="true" className="h-0.5 w-full overflow-hidden rounded-full bg-surface-hover">
          <div className="h-full w-1/3 ds-track-sheen bg-surface-brand" />
        </div>
      ) : null}

      {resolvedMode === 'infinite' ? <div ref={sentinel} className="h-px w-full" aria-hidden="true" /> : null}

      {!showTable ? (
        <>
          {/* Empty state composes EmptyState inside this table's empty hook. */}
          <div data-part="empty" data-text="wrap" hidden={!showEmpty} className="w-full p-6 ds-total-roll">
            {showEmpty ? (
              <EmptyState
                className="mx-auto"
                icon={emptyIcon}
                title={emptyTitle ?? t('noResults')}
                description={emptyDescription}
                action={activeFilters.length ? () => applyFilters([]) : undefined}
                actionLabel={activeFilters.length ? t('clearFilters') : undefined}
              />
            ) : null}
          </div>

          {/* Failure frame composes ErrorState inside this table's error hook. */}
          <div data-part="error" data-text="wrap" hidden={!showError} className="w-full p-6 ds-total-roll">
            {showError ? (
              <ErrorState
                className="mx-auto"
                message={errorText ?? undefined}
                retryPart="trigger"
                onRetry={() => {
                  onRetryRef.current?.();
                  reload();
                }}
              />
            ) : null}
          </div>
        </>
      ) : null}

      {/* Wrapping flex row: display, navigation and page size; center middle group. */}
      <div
        data-part="pager"
        hidden={!showPager}
        className={showPager ? (isNarrow ? 'flex w-full flex-wrap items-center justify-center gap-2 pt-2' : 'flex w-full flex-wrap items-center justify-between gap-2 pt-2') : undefined}
      >
        {/* Narrow pager wraps: range on its own line, prev/indicator/next below. */}
        <span data-part="range" className={isNarrow ? 'w-full min-w-0 truncate text-center text-caption text-text-muted' : 'whitespace-nowrap text-caption text-text-muted'}>
          {t('range', { from, to, total: shown })}
        </span>
        <span className={isNarrow ? 'flex flex-wrap items-center justify-center gap-2' : 'mx-auto flex flex-wrap items-center justify-center gap-2'}>
          <Button
            size="sm"
            variant="outline"
            data-part="page-button"
            className="min-w-[var(--component-pager-button-width)] cursor-pointer"
            aria-label={t('previous')}
            disabled={query.page <= 1}
            onActivate={() => goToPage(query.page - 1)}
          >
            {t('previous')}
          </Button>
          <span key={`${query.page}:${lastPage}`} data-part="page-indicator" className="inline-block whitespace-nowrap text-caption text-text-body ds-digit-roll">
            {t('pageIndicatorShort', { page: query.page, pages: lastPage })}
          </span>
          <Button
            size="sm"
            variant="outline"
            data-part="page-button"
            className="min-w-[var(--component-pager-button-width)] cursor-pointer"
            aria-label={t('next')}
            disabled={query.page >= lastPage}
            onActivate={() => goToPage(query.page + 1)}
          >
            {t('next')}
          </Button>
        </span>
        <span className={isNarrow ? 'flex flex-wrap items-center gap-2' : 'flex flex-wrap items-center justify-end gap-2'}>
          {/* On phone rows-per-page and go-to live in the pager-more sheet. */}
          {isNarrow ? null : (
            <>
              <InputSelect
                data-part="page-size"
                aria-label={t('rowsPerPage')}
                options={sizes.map((size) => ({ value: String(size), label: String(size) }))}
                value={String(pageSize)}
                onChange={(next) => changePageSize(Number(next))}
                className="w-auto!"
              />
              <Label data-part="label" htmlFor={`${id}-go-to`} className="text-caption text-text-muted whitespace-nowrap">
                {t('goTo')}
              </Label>
              <input
                id={`${id}-go-to`}
                data-part="go-to"
                type="number"
                inputMode="numeric"
                enterKeyHint="go"
                autoComplete="off"
                min={1}
                max={lastPage}
                // Three digits plus the browser spinner fit this width.
                className="min-h-[var(--component-field-height)] w-[var(--component-page-number-width)] rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-end text-base whitespace-nowrap text-text-body focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring"
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  // Stop Enter submitting an enclosing form and reloading the page.
                  event.preventDefault();
                  goToPage(Number((event.target as HTMLInputElement).value));
                }}
              />
            </>
          )}
        {/* Narrow only: page size and go-to sheet lives on phone only. */}
          {/* pager-more slot exists in every frame; hidden by wrapper, not class. */}
          <span hidden={!isNarrow}>
            <Button
              size="sm"
              variant="outline"
              data-part="pager-more"
              className="min-w-[var(--component-field-height)]"
              aria-label={t('more')}
              aria-haspopup="dialog"
              aria-expanded={openPanel === 'page'}
              onClickCapture={(event) => {
                triggerRef.current = event.currentTarget as HTMLElement;
              }}
              onActivate={() => openWith('page', triggerRef.current)}
            >
              <OVERFLOW />
            </Button>
          </span>
        </span>
      </div>

      {/* Screen-reader announcement region; sr-only, never duplicated visually. */}
      <span data-part="status" role="status" aria-live="polite" className="sr-only">
        {loadingMore ? t('loadingMore') : announcement}
      </span>
    </div>
  );
});

/**
 * An aggregate renders through its own formatter, else the column's, else a locale number; null is an em dash.
 *
 * @param column - Column whose aggregate is formatted.
 * @param value - Aggregate numeric value, or null/undefined.
 * @returns Formatted aggregate string.
 */
function formatAggregate(column: Column, value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  const aggregate = column.aggregate!;
  if (aggregate.formatter) {
    const out = aggregate.formatter(value, column);
    if (out !== null) return out;
  }
  if (['count', 'countDistinct'].includes(aggregate.op)) return value.toLocaleString();
  if (aggregate.op !== 'count' && aggregate.op !== 'countDistinct' && column.formatter) {
    const out = column.formatter(value);
    if (out !== null) return out;
  }
  const precision = aggregate.precision;
  return typeof precision === 'number' ? value.toFixed(precision) : value.toLocaleString();
}
