/** Editable table adding cell editing, per-row commit/rollback and frozen columns. */
import { Fragment, forwardRef, useCallback, useEffect, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type MutableRefObject, type ReactNode } from 'react';
import { useAnchorBox } from '../core/_shared/anchored/useAnchorBox';
import { bodyPortal } from '../core/_shared/anchored/portal';
import {
  cellAttrs, cellMode, core, editSheet, frozenKeys, isEditable, rowActions, valueOf,
  type EGAction, type EGProps, type EGState,
} from '../core/editable-grid/core';
import { sheetGeometry, sheetStyle, type ViewportSample } from '../core/_shared/phone-sheet/core';
import { readTokenPx, sampleViewport, watchViewport } from '../core/_shared/phone-sheet/dom';
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import { IconButton } from '../icon-button/IconButton';
import { InputCheckbox } from '../input-checkbox/InputCheckbox';
import { InputMoney } from '../input-money/InputMoney';
import { InputNumber } from '../input-number/InputNumber';
import { InputPercentage } from '../input-percentage/InputPercentage';
import { InputSelect } from '../input-select/InputSelect';
import { InputText } from '../input-text/InputText';
import { Label } from '../label/Label';
import { cardLayout, defaultAlign, aggregateValue, phoneFrame, rowIdOf, rowKeyOf, type Column } from '../core/paginated-table/core';
import { keyName, tokenPx, useCore, useDataSource, useWidth } from '../core/_kit/react';
import { textRule } from '../core/_kit/text';
import { parseLocalizedNumber, formatNumber } from '../core/_shared/locale/core';
import { translatorFor } from '../messages';
import type { Option, PageResult, Query, Selection, Slot } from '../types';
import { toReactAttrs } from '../core/_kit/attrs';

export interface PickerColumn {
  column: string;
  options: Array<Option>;
}

export interface EditableGridProps extends Omit<HTMLAttributes<HTMLTableElement>, 'onChange'> {
  id: string;
  columns: readonly Column[];
  dataSource: (query: Query) => Promise<PageResult>;
  rowKey: string;
  editableColumns: readonly string[];
  validateCell?: ((row: Readonly<Record<string, unknown>>, columnKey: string, value: unknown) => string | null) | null;
  rowEditMode?: 'on-edit' | 'always';
  commitPolicy?: 'per-row' | 'per-cell';
  frozenColumns?: number;
  narrow?: { layout?: 'card' | 'list'; breakpoint?: string; labels?: boolean } | null;
  /** The page's own action controls, drawn in the grid's toolbar group ahead of the Columns trigger and
   *  beside the export triggers. Each entry is built from the library's own controls (`Button`,
   *  `IconButton`); the grid places them and never inspects them. */
  toolbarActions?: ReactNode;
  /** Nested editable work-item rows (PLAN-04): flatten a children field into indented rows. */
  nestedRows?: boolean;
  childrenField?: string;
  /** Property inline pickers for the named columns; commit/cancel return focus to the cell. */
  pickerColumns?: ReadonlyArray<PickerColumn>;
  /** Sticky table header and a scroll-shadow affordance while scrolled. */
  stickyHeader?: boolean;
  /** Lazy rows: render at most this many, revealing the rest on demand. */
  lazyRows?: number;
  /** Overlay layering slot rendered above the grid in its own layer. */
  overlay?: Slot;
  /** The caller's export sink: which icon control was pressed, and the rows the grid is holding. */
  onExport?: (query: Query, format: 'pdf' | 'csv', selection: Selection) => void;
  /** Binding inputs, never contract props. */
  locale?: string;
  status?: readonly string[];
  onCellChange?: (payload: { rowKey: string; columnKey: string; value: unknown }) => void;
  onRowCommit?: (row: Record<string, unknown>) => void | Promise<void>;
  onRowDiscard?: (rowKey: string) => void;
}

const PAGE_SIZES = [10, 25, 50, 100] as const;
const DECIMAL = ['money', 'moneyRange', 'number', 'numberRange', 'percentage', 'percentageRange'];
const FOCUS = 'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const CONTROL = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center gap-2 whitespace-nowrap rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-caption font-medium text-text-body shadow-sm transition-[background-color,box-shadow] duration-base ease-standard disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ${FOCUS}`;
const CELL = 'border-b-[length:var(--border-width-hairline)] border-border-default px-3 py-2 align-middle text-body';
const HEAD = 'border-b-[length:var(--border-width-hairline)] border-border-default bg-[var(--component-table-header-bg)] px-3 py-2 text-start align-middle text-caption font-semibold text-text-heading';
/** Column alignment class for header and totals; data-align is unstyled.
 *
 * @param a - Column alignment value.
 * @returns Tailwind text alignment class.
 */
const alignClass = (a: 'left' | 'right' | 'center'): string => (a === 'right' ? 'text-end' : a === 'center' ? 'text-center' : 'text-start');
const COLUMNS_ANCHOR = {
  gapToken: '--space-1',
  edgeToken: '--space-2',
  widthToken: '--component-popover-width-max',
  matchTriggerWidth: false,
};
// Phone edit sheet at <= sm sized by sheetGeometry: height cap, keyboard inset lift.
const SHEET = 'fixed inset-x-0 bottom-0 z-[var(--layer-popover)] flex max-h-[var(--sheet-max-h)] flex-col gap-3 overflow-y-auto overscroll-contain rounded-t-lg border-t-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-4 pb-[calc(var(--sheet-safe)+var(--sheet-kb)+var(--space-4))] shadow-lg';
type Row = Readonly<Record<string, unknown>>;

export const EditableGrid = forwardRef<HTMLTableElement, EditableGridProps>(function EditableGrid(
  {
    id, columns, dataSource, rowKey, editableColumns, validateCell, rowEditMode, commitPolicy, frozenColumns,
    narrow, toolbarActions, nestedRows = false, childrenField = 'children', pickerColumns = [],
    stickyHeader = false, lazyRows = 0, overlay, onExport, locale, status, onCellChange, onRowCommit,
    onRowDiscard, className, ...rest
  },
  ref,
) {
  const t = translatorFor('editable-grid');
  // Columns trigger opens the column picker; Escape or outside pointer closes it.
  const [columnsOpen, setColumnsOpen] = useState(false);
  const columnsTrigger = useRef<HTMLElement | null>(null);
  const columnsPanel = useRef<HTMLDivElement | null>(null);
  const columnsBox = useAnchorBox(columnsOpen, columnsTrigger, columnsPanel, COLUMNS_ANCHOR);
  const { ref: widthRef, width } = useWidth<HTMLDivElement>();
  const breakpointPx = useMemo(() => tokenPx(typeof document === 'undefined' ? null : document.documentElement, narrow?.breakpoint ?? 'breakpoint.sm', 640), [narrow?.breakpoint]);
  const [collapsedRows, setCollapsedRows] = useState<ReadonlySet<string>>(() => new Set());
  const [lazyCount, setLazyCount] = useState(lazyRows);
  useEffect(() => setLazyCount(lazyRows), [lazyRows]);
  const [scrolled, setScrolled] = useState(false);
  const pickers = useMemo(() => new Map(pickerColumns.map((p) => [p.column, p.options])), [pickerColumns]);
  const nestedSource = useCallback(async (query: Query): Promise<PageResult> => {
    const page = await dataSource(query);
    if (!nestedRows) return page;
    const out: Array<Record<string, unknown>> = [];
    const walk = (rowsIn: ReadonlyArray<Record<string, unknown>>, depth: number, path: ReadonlyArray<string>): void => {
      for (const row of rowsIn) {
        const kids = row[childrenField];
        const hasKids = Array.isArray(kids) && kids.length > 0;
        out.push({ ...row, __depth: depth, __path: path, __hasChildren: hasKids });
        if (hasKids) walk(kids as ReadonlyArray<Record<string, unknown>>, depth + 1, [...path, String(row[rowKey] ?? '')]);
      }
    };
    walk(page.results as ReadonlyArray<Record<string, unknown>>, 0, []);
    return { ...page, results: out };
  }, [dataSource, nestedRows, childrenField, rowKey]);
  const editableAll = useMemo(() => [...new Set([...editableColumns, ...pickerColumns.map((p) => p.column)])], [editableColumns, pickerColumns]);
  const props: EGProps = useMemo(() => ({
    id, columns, dataSource: nestedSource, rowKey, editableColumns: editableAll, validateCell: validateCell ?? null,
    rowEditMode: rowEditMode ?? 'on-edit', commitPolicy: commitPolicy ?? 'per-row', frozenColumns: frozenColumns ?? 0,
    narrow: narrow ?? null, locale: locale ?? 'en-US', viewportWidth: width, breakpointPx, status,
  }), [id, columns, nestedSource, rowKey, editableAll, validateCell, rowEditMode, commitPolicy, frozenColumns, narrow, locale, width, breakpointPx, status]);

  const { store, state, attrs, baseId } = useCore(core, props);
  const s = state as EGState;
  useDataSource(store, nestedSource);

  const commitRef = useRef(onRowCommit);
  commitRef.current = onRowCommit;
  useEffect(() => store.onEmit((e) => {
    if (e.name === 'onRowCommit') {
      const row = (e.payload as { rowKey: string; row: Record<string, unknown> }).row;
      const key = (e.payload as { rowKey: string }).rowKey;
      const out = commitRef.current?.(row);
      Promise.resolve(out).then(
        () => store.dispatch({ type: 'committed', row: key } as EGAction),
        (err: unknown) => store.dispatch({ type: 'commitFailed', row: key, error: err instanceof Error ? err.message : String(err) } as EGAction),
      );
    }
    if (e.name === 'onCellChange') onCellChange?.(e.payload as { rowKey: string; columnKey: string; value: unknown });
    if (e.name === 'onRowDiscard') onRowDiscard?.((e.payload as { rowKey: string }).rowKey);
    // The base's events; the page reads the query below.
    if (e.name === 'onQueryChange' || e.name === 'onSelectionChange') { }
  }), [store, onCellChange, onRowDiscard]);

  const tableRef = useRef<HTMLTableElement | null>(null);
  const setTable = useCallback((node: HTMLTableElement | null) => {
    tableRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as MutableRefObject<HTMLTableElement | null>).current = node;
  }, [ref]);

  const focusCell = s.cell;
  /** At rest the grid had NO tab stop: `tabStopOf` returned -1 for every editable cell while `s.cell`
   *  starts null, so a keyboard user entered only through a sortable header's button -- and not at all
   *  when no column is sortable. Seed the roving stop at the first row's first editable column, so Tab
   *  lands in the grid and Enter takes the cell. A cell that HOLDS a control is not a stop of its own. */
  const firstCell = (): { row: string; col: string } | null => {
    const row = s.rows[0];
    const col = s.visible.find((k) => isEditable(props, k)) ?? s.visible[0];
    return row && col ? { row: rowIdOf(props, row), col } : null;
  };
  const tabStopOf = (row: string, col: string): number => {
    // Card frame: table is display:none; cards own their tab order.
    if (phone) return -1;
    if (cellMode(s, props, row, col) === 'control') return -1;
    const stop = focusCell ?? firstCell();
    return stop && stop.row === row && stop.col === col ? 0 : -1;
  };
  const frozen = frozenKeys(s, props);
  const sheet = editSheet(s, props);
  const phone = phoneFrame(props);
  // Sheet sized from the visual viewport so the keyboard never covers it.
  const [vp, setVp] = useState<ViewportSample>(() => (typeof window === 'undefined'
    ? { width: Number.POSITIVE_INFINITY, layoutHeight: 0, vvHeight: 0, vvOffsetTop: 0 }
    : sampleViewport(window)));
  useEffect(() => { setVp(sampleViewport(window)); return watchViewport(window, setVp); }, []);
  const [sheetMaxPx] = useState(() => (typeof window === 'undefined' ? Number.NaN : readTokenPx(window, '--component-sheet-height-max')));

  // Open control text per row|column: reader's own text, never re-formatted.
  const [boxText, setBoxText] = useState<Readonly<Record<string, string>>>({});
  // Go-to field holds its page text, reseeded from the query on navigation.
  const [pageText, setPageText] = useState(() => String(s.query.page));
  useEffect(() => setPageText(String(s.query.page)), [s.query.page]);
  useEffect(() => {
    setBoxText((t) => {
      const keys = Object.keys(t);
      if (!keys.length) return t;
      const keep = keys.filter((k) => {
        const [row, col] = k.split('|') as [string, string];
        return (!!s.drafts[row] && col in s.drafts[row]) || (!!s.errors[row] && col in s.errors[row]);
      });
      return keep.length === keys.length ? t : Object.fromEntries(keep.map((k) => [k, t[k] as string]));
    });
  }, [s.drafts, s.errors]);

  const focusAt = useCallback((row: string, col: string) => {
    const td = tableRef.current?.querySelector(`[data-cell="${CSS.escape(row)}|${CSS.escape(col)}"]`) as HTMLElement | null;
    const control = td?.querySelector('[data-cell-control]') as HTMLElement | null;
    (control ?? td)?.focus();
  }, []);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    // Handler rides table and controls; drop defaultPrevented to avoid double handling.
    if (e.defaultPrevented) return;
    // Tab is native but routed by name so the core's Tab rule runs.
    const name = e.key === 'Tab' ? 'Tab' : keyName(e.key);
    if (!name || !store.key(name)) return;
    e.preventDefault();
    const c = store.get().cell;
    if (c) focusAt(c.row, c.col);
  };

  const numeric = (col: string): boolean => DECIMAL.includes(columns.find((c) => c.key === col)?.filterType ?? 'text');
  const display = (v: unknown, col: string): string => (v === null || v === undefined ? '' : typeof v === 'number' ? formatNumber(v, locale ?? 'en-US', numeric(col) ? 2 : 0) : String(v));
  const parsed = (text: string, col: string): unknown => (numeric(col) ? parseLocalizedNumber(text, locale ?? 'en-US', 2) : text);
  const pages = Math.max(1, Math.ceil((s.fetch.result?.count ?? 0) / s.query.pageSize));
  /** What the grid hands an export: the rows it is holding. The grid selects nothing, so the set is its own. */
  const exportSelection = (): Selection => ({ ids: s.rows.map((r) => rowIdOf(props, r)), all: false, query: null });
  /** The state carries the headless core's Query and the page is handed the catalogue's -- the same
   *  request in the contract's own vocabulary. One bridge at this edge, which is where the kit bridges it
   *  for the data source too. */
  const exportQuery = (): Query => s.query as Query;

  // Outside pointer detaches the panel; Escape returns focus to its trigger.
  useEffect(() => {
    if (!columnsOpen) return;
    const doc = (columnsPanel.current as HTMLDivElement).ownerDocument;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setColumnsOpen(false);
      columnsTrigger.current?.focus();
    };
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (columnsPanel.current?.contains(target)) return;
      if (columnsTrigger.current?.contains(target)) return;
      setColumnsOpen(false);
    };
    doc.addEventListener('keydown', onKey, true);
    doc.addEventListener('pointerdown', onDown, true);
    columnsPanel.current?.querySelector<HTMLElement>('input, button')?.focus();
    return () => {
      doc.removeEventListener('keydown', onKey, true);
      doc.removeEventListener('pointerdown', onDown, true);
    };
  }, [columnsOpen]);

  const identityOf = (row: Row, key: string): string => String(row[columns[0]!.key] ?? key);
  const cellNode = (row: Row, key: string, c: Column, inSheet = false) => {
    const mode = cellMode(s, props, key, c.key, inSheet);
    const a = cellAttrs(s, props, { baseId, t }, key, c.key, inSheet);
    if (mode === 'control') {
      const box = `${key}|${c.key}`;
      const current = valueOf(s, props, key, c.key);
      const type = c.filterType ?? 'text';
      const commit = (value: unknown) => store.dispatch({ type: 'edit', row: key, col: c.key, value } as EGAction);
      // Each control is named from its column header and row identity.
      const shared = {
        ...toReactAttrs(a.control),
        'data-part': 'control',
        'data-cell-control': box,
        'aria-label': `${c.header}, ${identityOf(row, key)}`,
        className: 'w-full!',
        autoComplete: 'off',
        tabIndex: focusCell && focusCell.row === key && focusCell.col === c.key ? 0 : -1,
        onFocus: () => store.dispatch({ type: 'focusCell', cell: { row: key, col: c.key } }),
        onKeyDown,
      };
      if (pickers.has(c.key)) {
        const options = pickers.get(c.key) ?? [];
        return (
          <div className="flex min-h-[calc(var(--component-table-row-height)-var(--space-4))] min-w-0 flex-col gap-1">
            <select
              data-part="picker"
              aria-label={`${c.header}, ${identityOf(row, key)}`}
              value={current === null || current === undefined ? '' : String(current)}
              tabIndex={focusCell && focusCell.row === key && focusCell.col === c.key ? 0 : -1}
              onFocus={() => store.dispatch({ type: 'focusCell', cell: { row: key, col: c.key } })}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  focusAt(key, c.key);
                }
              }}
              onChange={(event) => {
                const value = event.target.value;
                store.dispatch({ type: 'edit', row: key, col: c.key, value } as EGAction);
                store.dispatch({ type: 'commit', row: key } as EGAction);
                focusAt(key, c.key);
              }}
              className="w-full rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body"
            >
              <option value="">—</option>
              {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            {a.error && (
              <span {...toReactAttrs(a.error)} data-part="error" className="w-full break-words text-caption text-error ds-field-shake">
                {s.errors[key]?.[c.key]}
              </span>
            )}
          </div>
        );
      }
      // Control type follows the column; numeric fields seed from draft.
      const numericValue = typeof current === 'number' && Number.isFinite(current) ? current : null;
      const numeric = DECIMAL.includes(type);
      const numericField = type === 'money' || type === 'moneyRange'
        ? <InputMoney {...shared} value={numericValue} onChange={commit} />
        : type === 'percentage' || type === 'percentageRange'
          ? <InputPercentage {...shared} value={numericValue} onChange={commit} />
          : <InputNumber {...shared} steppers={false} value={numericValue} onChange={commit} />;
      return (
        <div
          className="flex min-h-[calc(var(--component-table-row-height)-var(--space-4))] min-w-0 flex-col gap-1"
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) store.dispatch({ type: 'blur' }); }}
        >
          {numeric ? numericField : (
            <InputText
              {...shared}
              value={box in boxText ? boxText[box] : current === null || current === undefined ? '' : String(current)}
              onChange={(text) => {
                setBoxText((t) => ({ ...t, [box]: text }));
                commit(parsed(text, c.key));
              }}
            />
          )}
          {a.error && (
            <span {...toReactAttrs(a.error)} data-part="error" className="w-full break-words text-caption text-error ds-field-shake">
              {s.errors[key]?.[c.key]}
            </span>
          )}
        </div>
      );
    }
    const raw = valueOf(s, props, key, c.key);
    const text = c.formatter ? (c.formatter(raw) ?? '') : display(raw, c.key);
    // The part's own rule is `whole`; a column that declares `text` overrides it.
    const rule = textRule(c.text ?? 'whole', text);
    const align = defaultAlign(c);
    return (
      <div className={`flex min-h-[calc(var(--component-table-row-height)-var(--space-4))] w-full min-w-0 items-center ${align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : ''}`}>
        <span {...rule} className={`${rule.className} ${mode === 'read-only' ? 'text-text-body' : ''}`}>{text}</span>
      </div>
    );
  };

  // Narrow frame: one card per record via cardLayout; Edit opens the sheet.
  const colOf = (key: string): Column => columns.find((c) => c.key === key)!;
  const layout = cardLayout(props, s.visible);
  const titleCol = layout.title ? colOf(layout.title) : undefined;
  const spinner = (
    <>
      <span className="size-4 ds-spin rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent motion-reduce:hidden" />
      <span className="hidden h-1 w-16 overflow-hidden rounded-full bg-surface-hover motion-reduce:block">
        <span className="block h-full w-1/3 rounded-full bg-current" />
      </span>
    </>
  );
  const cardFrame = (
    <div className="flex flex-col gap-2">
      {s.fetch.loading && !s.rows.length ? (
        [0, 1, 2].map((i) => <div key={i} data-part="skeleton" aria-hidden="true" className="h-[var(--size-12)] w-full ds-pulse rounded-md bg-skeleton-ink motion-reduce:animate-none" />)
      ) : null}
      {!s.rows.length && !s.fetch.loading ? (
        <p data-part="empty" data-text="wrap" className="w-full p-6 text-center text-body text-text-body whitespace-nowrap">{t('range', { from: 0, to: 0, total: 0 })}</p>
      ) : null}
      {s.rows.map((row, index) => {
        const key = rowIdOf(props, row);
        const dirty = !!s.drafts[key] || !!s.errors[key];
        const busy = s.saving.includes(key);
        const actions = rowActions(s, props, { baseId, t }, key);
        const act = (action: 'edit' | 'save' | 'discard'): EGAction =>
          action === 'edit' ? { type: 'activate', row: key } : action === 'save' ? { type: 'commit', row: key } : { type: 'discard', row: key };
        return (
          <div key={key} data-part="card" data-row-key={key} data-state={dirty ? 'dirty' : undefined} style={{ '--i': Math.min(index, 8) } as Record<string, number>} className="flex flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 shadow-sm ds-card-enter">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {titleCol ? <span data-part="card-title" className="min-w-0 basis-full truncate text-caption font-semibold text-text-heading">{display(valueOf(s, props, key, titleCol.key), titleCol.key)}</span> : null}
              {layout.inline.map((k) => {
                const c = colOf(k);
                return <span key={k} data-part="field-value" className="whitespace-nowrap text-caption text-text-body">{display(valueOf(s, props, key, c.key), c.key)}</span>;
              })}
            </div>
            <dl className="flex flex-col gap-1">
              {layout.fields.map((f) => {
                const c = colOf(f.key);
                return (
                  <div key={f.key} className="flex flex-col gap-1">
                    {f.label ? <dt data-part="field-label" {...toReactAttrs(cellAttrs(s, props, { baseId, t }, key, c.key)['field-label'])} className="text-caption text-text-body">{f.label}</dt> : null}
                    <dd data-part="field-value" className="min-w-0 text-caption text-text-body">{cellNode(row, key, c)}</dd>
                  </div>
                );
              })}
            </dl>
            {(actions.length > 0 || busy || s.failed[key]) ? (
              <div data-part="toolbar" role="toolbar" aria-label={t('save')} className="flex flex-wrap items-center gap-2">
                {actions.map((x) => (
                  <Button key={x.action} data-part="row-action" data-action={x.action} data-part-label="" variant="outline" disabled={x.disabled} className="min-w-[var(--component-field-height)] cursor-pointer" onActivate={() => store.dispatch(act(x.action))}>
                    {x.label}
                  </Button>
                ))}
                {s.failed[key] ? (
                  <>
                    <span data-part="error" role="alert" className="w-full break-words text-caption text-error">{s.failed[key]}</span>
                    <Button data-part="row-action" data-action="retry" data-part-label="" variant="outline" className="min-w-[var(--component-field-height)] cursor-pointer" onActivate={() => store.dispatch({ type: 'commit', row: key } as EGAction)}>
                      {t('retry')}
                    </Button>
                  </>
                ) : null}
                {busy ? <span data-part="badge" aria-hidden="true" className="inline-flex items-center gap-2 text-caption text-text-body">{spinner}{t('saving')}</span> : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );

  // Core role rides the real table; data-part root stays on the wrapper.
  const { role: gridRole, ...rootAttrs } = attrs.root;
  return (
    <div ref={widthRef} {...toReactAttrs(rootAttrs)} data-ui="editable-grid" data-part="root" className="flex w-full min-w-0 flex-col gap-2">
      {/* Toolbar: page actions, Columns trigger, then export controls. */}
      <div data-part="toolbar" className="relative flex w-full flex-wrap items-center justify-end gap-2 pb-2">
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          {toolbarActions}
          <Button
            size="sm"
            variant="outline"
            data-part="trigger"
            className="min-w-[var(--component-field-height)] cursor-pointer"
            aria-label={t('columns')}
            aria-haspopup="dialog"
            aria-expanded={columnsOpen}
            /* onActivate drops the event; the capture pass stores the trigger. */
            onClickCapture={(event) => { columnsTrigger.current = event.currentTarget as HTMLElement; }}
            onActivate={() => setColumnsOpen((open) => !open)}
          >
            <Icon name="columns-2" size="sm" data-part="icon" />
            <span className="whitespace-nowrap">{t('columns')}</span>
          </Button>
          {onExport ? (
            <>
              {/* Exports disabled until rows exist. */}
              <IconButton
                data-part="action"
                label={t('exportPdf')}
                disabled={s.rows.length === 0}
                onActivate={() => onExport(exportQuery(), 'pdf', exportSelection())}
              >
                <Icon name="file-text" size="sm" data-part="icon" />
              </IconButton>
              <IconButton
                data-part="action"
                label={t('exportCsv')}
                disabled={s.rows.length === 0}
                onActivate={() => onExport(exportQuery(), 'csv', exportSelection())}
              >
                <Icon name="file-spreadsheet" size="sm" data-part="icon" />
              </IconButton>
            </>
          ) : null}
        </span>
        {columnsOpen ? bodyPortal(
          <div
            ref={columnsPanel}
            data-part="panel"
            role="dialog"
            aria-label={t('columns')}
            style={{
              left: columnsBox?.left ?? 0,
              top: columnsBox?.top ?? 0,
              maxHeight: columnsBox?.maxHeight,
            }}
            className="pointer-events-auto fixed z-[var(--layer-popover)] flex w-[min(100vw-1rem,var(--component-popover-width-max))] flex-col gap-2 overflow-y-auto rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 shadow-lg ds-menu-drop"
          >
            <h2 data-part="panel-title" className="block truncate text-caption font-semibold text-text-heading">{t('columns')}</h2>
            {columns.map((c) => (
              <InputCheckbox
                key={c.key}
                data-part="select"
                label={c.header}
                disabled={c.key === rowKeyOf(props)}
                value={s.visible.includes(c.key)}
                onChange={() => store.dispatch({ type: 'toggleColumn', key: c.key } as EGAction)}
              />
            ))}
          </div>,
        ) : null}
      </div>
      {/* Frozen columns pin only inside a scroller; the table owns overflow-x. */}
      <div
        data-part="scroller"
        onScroll={(event) => { setScrolled(event.currentTarget.scrollTop > 0); }}
        className="w-full overflow-x-auto"
      >
      {stickyHeader && (
        <div data-part="scroll-shadow" aria-hidden="true" hidden={!scrolled} className="pointer-events-none sticky top-0 z-[var(--layer-sticky)] h-[var(--space-1)] w-full bg-surface-sunken" />
      )}
      <table
        {...rest}
        ref={setTable}
        role={gridRole as string | undefined}
        data-part="table"
        onKeyDown={onKeyDown}
        className={['w-full table-fixed border-collapse', phone ? 'hidden' : '', className ?? ''].filter(Boolean).join(' ')}
      >
        <caption data-part="caption" className="sr-only">{columns.map((c) => c.header).join(', ')}</caption>
        <colgroup>
          {columns.map((c, i) => <col key={c.key} style={{ width: c.width ? String(c.width) : i === 0 ? '40%' : `${Math.round(60 / Math.max(1, columns.length - 1))}%` }} />)}
        </colgroup>
        <thead {...toReactAttrs(attrs.header)} data-part="header" className={stickyHeader ? 'sticky top-0 z-[var(--layer-sticky)] bg-[var(--component-table-header-bg)]' : undefined}>
          <tr>
            {columns.map((c) => {
              const dir = s.query.sort?.field === c.key ? (s.query.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none';
              const active = dir !== 'none';
              const align = defaultAlign(c);
              // Frozen header pins like its body cell so it scrolls together.
              const pin = frozen.includes(c.key) ? { position: 'sticky', insetInlineStart: 0, zIndex: 'var(--layer-sticky)' } as const : undefined;
              return (
                <th key={c.key} data-part="column-header" scope="col" aria-sort={c.sortable ? dir : undefined} data-align={align} style={pin} className={`${HEAD} ${alignClass(align)}`}>
                  {c.sortable ? (
                    <Button
                      data-part="toolbar-control"
                      data-part-label=""
                      variant="ghost"
                      size="sm"
                      className={`w-full cursor-pointer gap-1 font-semibold text-text-heading ${align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : 'justify-start'}`}
                      onActivate={() => store.dispatch({ type: 'sort', field: c.key } as EGAction)}
                    >
                      {c.header}
                      {/* Glyph shows sort direction; faint pair means sortable. */}
                      <Icon data-part="icon" name={dir === 'ascending' ? 'arrow-up' : dir === 'descending' ? 'arrow-down' : 'chevrons-up-down'} size="sm" className={active ? 'text-text-heading' : 'text-text-muted'} />
                    </Button>
                  ) : c.header}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody {...toReactAttrs(attrs.body)} role="rowgroup" data-part="body">
          {s.fetch.loading && !s.rows.length ? (
            <tr>
              <td colSpan={Math.max(1, columns.length)} className="px-3 py-4">
                {[0, 1, 2].map((i) => (
                  <div key={i} data-part="skeleton" aria-hidden="true" className="mt-1 h-[var(--component-table-row-height)] w-full ds-pulse rounded-md bg-skeleton-ink motion-reduce:animate-none" />
                ))}
              </td>
            </tr>
          ) : null}
          {!s.rows.length && !s.fetch.loading ? (
            <tr>
              <td colSpan={Math.max(1, columns.length)} className="px-3 py-4">
                {/* One empty per instance; the card frame owns it on the phone. */}
                {phone ? null : <p data-part="empty" data-text="wrap" className="w-full text-center text-body text-text-body whitespace-nowrap">{t('range', { from: 0, to: 0, total: 0 })}</p>}
              </td>
            </tr>
          ) : null}
          {(lazyRows > 0 ? s.rows.slice(0, lazyCount) : s.rows).filter((row) => {
            if (!nestedRows) return true;
            const path = (row.__path as ReadonlyArray<string> | undefined) ?? [];
            return !path.some((id) => collapsedRows.has(id));
          }).map((row, index) => {
            const key = rowIdOf(props, row);
            const depth = nestedRows ? Number(row.__depth ?? 0) : 0;
            const hasKids = nestedRows && row.__hasChildren === true;
            const dirty = !!s.drafts[key] || !!s.errors[key];
            const actions = rowActions(s, props, { baseId, t }, key);
            const busy = s.saving.includes(key);
            const act = (action: 'edit' | 'save' | 'discard'): EGAction =>
              action === 'edit' ? { type: 'activate', row: key } : action === 'save' ? { type: 'commit', row: key } : { type: 'discard', row: key };
            return (
              <Fragment key={key}>
                <tr
                  data-part="row"
                  data-row-key={key}
                  data-depth={nestedRows ? depth : undefined}
                  role="row"
                  style={{ '--i': Math.min(index, 8) } as Record<string, number>}
                  className="ds-link-enter [animation-delay:calc(var(--i)*var(--stagger-step))]"
                  onFocus={() => store.dispatch({ type: 'activate', row: key })}
                >
                  {columns.map((c, ci) => {
                    const a = cellAttrs(s, props, { baseId, t }, key, c.key);
                    return (
                      <td
                        key={c.key}
                        {...toReactAttrs(a.cell)}
                        data-part="cell"
                        data-cell={`${key}|${c.key}`}
                        data-align={defaultAlign(c)}
                        // A cell holding a control is not its own tab stop.
                        tabIndex={tabStopOf(key, c.key)}
                        style={{
                          ...(frozen.includes(c.key) ? { position: 'sticky', insetInlineStart: 0 } : {}),
                          ...(nestedRows && ci === 0 && depth > 0 ? { paddingInlineStart: `${depth * 16 + 12}px` } : {}),
                        }}
                        className={`${CELL} ${frozen.includes(c.key) ? 'bg-surface-raised' : ''}`}
                      >
                        {nestedRows && ci === 0 ? (
                          <div className="flex min-w-0 items-center gap-1">
                            {hasKids ? (
                              <button
                                type="button"
                                data-part="expander"
                                aria-expanded={!collapsedRows.has(key)}
                                aria-label={collapsedRows.has(key) ? t('expandRow') : t('collapseRow')}
                                onClick={() => {
                                  const next = new Set(collapsedRows);
                                  if (next.has(key)) next.delete(key); else next.add(key);
                                  setCollapsedRows(next);
                                }}
                                className="inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center rounded-sm text-text-muted focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring"
                              >
                                {collapsedRows.has(key) ? '▸' : '▾'}
                              </button>
                            ) : <span className="inline-block w-[var(--space-4)] shrink-0" aria-hidden="true" />}
                            <div className="min-w-0 flex-1">{cellNode(row, key, c)}</div>
                          </div>
                        ) : cellNode(row, key, c)}
                      </td>
                    );
                  })}
                </tr>
                {(dirty || busy) && (
                  <tr>
                    <td colSpan={Math.max(1, columns.length)} className="border-b-[length:var(--border-width-hairline)] border-border-default px-3 py-1">
                      <div {...toReactAttrs(attrs.toolbar)} data-part="toolbar" role="toolbar" aria-label={t('save')} className="flex w-full flex-wrap items-center gap-2 ds-list-enter">
                        {actions.map((x) => (
                          <Button
                            key={x.action}
                            data-part="row-action"
                            data-action={x.action}
                            data-part-label=""
                            variant="outline"
                            disabled={x.disabled}
                            className="cursor-pointer motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]"
                            onActivate={() => store.dispatch(act(x.action))}
                          >
                            {x.label}
                          </Button>
                        ))}
                        {s.failed[key] && (
                          <>
                            <span data-part="error" role="alert" className="w-full break-words text-caption text-error">
                              {s.failed[key]}
                            </span>
                            {/* Retry re-issues the row commit; drafts kept. */}
                            <Button
                              data-part="row-action"
                              data-action="retry"
                              data-part-label=""
                              variant="outline"
                              className="cursor-pointer motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]"
                              onActivate={() => store.dispatch({ type: 'commit', row: key } as EGAction)}
                            >
                              {t('retry')}
                            </Button>
                          </>
                        )}
                        {busy && (
                          <span data-part="badge" aria-hidden="true" className="inline-flex items-center gap-2 text-caption text-text-body">
                            {/* Reduced motion uses the static indeterminate bar. */}
                            <span className="size-4 ds-spin rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent motion-reduce:hidden" />
                            <span className="hidden h-1 w-16 overflow-hidden rounded-full bg-surface-hover motion-reduce:block">
                              <span className="block h-full w-1/3 rounded-full bg-current" />
                            </span>
                            {t('saving')}
                          </span>
                        )}
                        {!busy && Object.keys(s.saved[key] ?? {}).length > 0 && (
                          <span data-part="badge" className="block max-w-full truncate text-caption text-state-committed ds-flag-pop" key={Object.keys(s.saved[key]!).length}>{t('saved')}</span>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
          {lazyRows > 0 && s.rows.length > lazyCount && (
            <tr>
              <td colSpan={Math.max(1, columns.length)} className="px-3 py-2">
                <button
                  type="button"
                  data-part="lazy-more"
                  onClick={() => setLazyCount((n) => n + lazyRows)}
                  className="inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body"
                >
                  {t('showMore', { count: s.rows.length - lazyCount })}
                </button>
              </td>
            </tr>
          )}
        </tbody>
        <tfoot role="rowgroup" data-part="footer">
          <tr>
            {columns.map((c) => (
              <td key={c.key} data-align={defaultAlign(c)} className={`border-t-[length:var(--border-width-hairline)] border-border-default px-3 py-2 align-middle text-body ${alignClass(defaultAlign(c))}`}>
                {c.aggregate && s.fetch.result
                  ? <span className="whitespace-nowrap font-semibold text-text-heading">{formatNumber(aggregateValue(c.aggregate.op, s.rows.map((r) => r[c.key])) ?? 0, locale ?? 'en-US', c.aggregate.precision ?? 0)}</span>
                  : null}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
      {/* Below breakpoint the same rows render as cards; table stays hidden. */}
      {phone ? cardFrame : null}
      </div>

      {sheet.open && sheet.row && (
        <div
          {...toReactAttrs(attrs.row)}
          data-part="sheet"
          data-sheet={sheet.form}
          style={sheetStyle(sheetGeometry({ ...vp, width: width! }, breakpointPx, sheet.form, { maxPx: sheetMaxPx }))}
          className={SHEET}
        >
          {/* The dialog's accessible name element targeted by aria-labelledby. */}
          <span id={`${baseId}-${sheet.row}-title`} data-part="field-label" className="block text-caption font-medium text-text-heading">{t('edit')}</span>
          {columns.filter((c) => isEditable(props, c.key)).map((c) => (
            <div key={c.key} className="flex w-full flex-col gap-1">
              <Label bare data-part="field-label" {...toReactAttrs(cellAttrs(s, props, { baseId, t }, sheet.row!, c.key, true)['field-label'])} className="block text-caption text-text-body">{c.header}</Label>
              {/* On phone the sheet owns the control; cells render values. */}
              {cellNode(s.rows.find((r) => rowIdOf(props, r) === sheet.row) ?? {}, sheet.row!, c, true)}
            </div>
          ))}
        </div>
      )}

      <div data-part="pager" className="flex w-full flex-wrap items-center justify-between gap-2">
        <span data-part="range" className="whitespace-nowrap text-caption text-text-body">
          {t('range', { from: s.rows.length ? (s.query.page - 1) * s.query.pageSize + 1 : 0, to: (s.query.page - 1) * s.query.pageSize + s.rows.length, total: s.fetch.result?.count ?? 0 })}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {/* Pager arrows and go-to field read their declared width tokens. */}
          <Button data-part="page-button" data-part-label="" variant="outline" disabled={s.query.page <= 1} className="min-w-[var(--component-pager-button-width)] cursor-pointer motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]" onActivate={() => store.dispatch({ type: 'page', page: s.query.page - 1 } as EGAction)}>{t('previous')}</Button>
          <span data-part="page-indicator" className="whitespace-nowrap text-caption text-text-body">{t('pageIndicator', { page: s.query.page, pages })}</span>
          <Button data-part="page-button" data-part-label="" variant="outline" disabled={s.query.page >= pages} className="min-w-[var(--component-pager-button-width)] cursor-pointer motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]" onActivate={() => store.dispatch({ type: 'page', page: s.query.page + 1 } as EGAction)}>{t('next')}</Button>
          <Label bare data-part="go-to-page" className="inline-flex min-h-[var(--component-field-height)] items-center gap-2 whitespace-nowrap text-caption text-text-body">
            {t('goTo')}
            <InputText
              data-part="control"
              className="w-[var(--component-page-number-width)]"
              inputMode="numeric"
              enterKeyHint="go"
              autoComplete="off"
              value={pageText}
              onChange={setPageText}
              onKeyDown={(e) => { if (e.key === 'Enter') store.dispatch({ type: 'page', page: Number(pageText) } as EGAction); }}
            />
          </Label>
          <InputSelect
            data-part="page-size"
            aria-label={t('rowsPerPage')}
            options={PAGE_SIZES.map((n) => ({ value: String(n), label: `${n} ${t('rowsPerPage')}` }))}
            value={String(s.query.pageSize)}
            onChange={(next) => store.dispatch({ type: 'pageSize', pageSize: Number(next as string) } as EGAction)}
            className="w-auto!"
          />
        </div>
      </div>
      {overlay !== undefined && overlay !== null ? bodyPortal(
        <div data-part="overlay" className="pointer-events-auto fixed inset-0 z-[var(--layer-overlay)] flex items-center justify-center bg-surface-scrim p-3">
          {overlay}
        </div>,
      ) : null}
    </div>
  );
});
