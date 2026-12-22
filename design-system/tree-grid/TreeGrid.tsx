/**
 * Tree grid: a table variant with indent depth, parent roll-up and cascading tri-state selection.
 * The hierarchy is data (`childrenField` / `loadChildren`), never composition. Each row's identity
 * cell carries depth guides, expander, selection control and label; the child count trails only
 * while collapsed and known.
 */
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type MutableRefObject, type ReactNode } from 'react';
import {
  cellEditable, core, depthOf, isParent, pendingRows, rollupDiffers, rowAttrs, subtotalOf, texts, treeColumnKey, treeOf, treeStates, visibleIds,
  type TGAction, type TGProps, type TGState, type TreeColumn,
} from '../core/tree-grid/core';
import { aggregateValue, cardLayout, defaultAlign, defaultText, formatTotal } from '../core/paginated-table/core';
import { keyName, tokenPx, useCore, useDataSource, useEmits, useLatest, useWidth } from '../core/_kit/react';
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import { InputCheckbox } from '../input-checkbox/InputCheckbox';
import { InputSelect } from '../input-select/InputSelect';
import { Label } from '../label/Label';
import { textRule } from '../core/_kit/text';
import { translatorFor } from '../messages';
import type { PageResult, Query } from '../types';

export interface TreeGridProps extends Omit<HTMLAttributes<HTMLTableElement>, 'onChange' | 'onToggle'> {
  id: string;
  /** The columns, in draw order. One column may declare `tree: true` to own the hierarchy; with none,
   *  the first VISIBLE column does — so hiding that column moves the tree rather than orphaning it. */
  columns: readonly TreeColumn[];
  dataSource: (query: Query) => Promise<PageResult>;
  rowKey: string;
  childrenField?: string;
  loadChildren?: ((row: Readonly<Record<string, unknown>>) => Promise<readonly Readonly<Record<string, unknown>>[]>) | null;
  selectionMode?: 'none' | 'single' | 'cascade';
  editable?: boolean;
  loading?: boolean;
  error?: string | null;
  narrow?: { layout?: 'card' | 'list'; breakpoint?: string; labels?: boolean } | null;
  /** Binding inputs, never contract props: the locale, the host states the page reports, the instance width. */
  locale?: string;
  status?: readonly string[];
  onQueryChange?: (query: Query) => void;
  onToggle?: (payload: { rowKey: string; expanded: boolean }) => void;
  onSelectionChange?: (ids: readonly string[]) => void;
  onCellChange?: (payload: { rowKey: string; columnKey: string; value: unknown }) => void;
}

const PAGE_SIZES = [10, 25, 50, 100] as const;
const FOCUS = 'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
/** A framed §12 control: the ones the row is NOT the layout of — the toolbar, a pager arrow, the retry. */
const CONTROL = `inline-flex min-h-[var(--component-tree-control-size)] items-center justify-center gap-2 whitespace-nowrap rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-caption font-medium text-text-body shadow-sm transition-[background-color,box-shadow] duration-base ease-standard motion-safe:active:scale-[var(--motion-press-scale)] disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ${FOCUS}`;
/** The row's own controls are §12 `Button`s in their `bare` form: the ROW is the layout, so the control
 *  yields its variant frame and keeps only the behaviour — activation, focus ring and disabled. A framed
 *  Button carries its variant's own `bg-transparent`, which beats the caller's background. */
const ROW_CONTROL = `inline-flex size-[var(--component-tree-control-size)] shrink-0 cursor-pointer items-center justify-center rounded-sm text-text-muted motion-safe:transition-colors motion-safe:duration-fast motion-safe:ease-standard hover:bg-surface-hover hover:text-text-body disabled:cursor-not-allowed ${FOCUS}`;
const CELL = 'border-b-[length:var(--border-width-hairline)] border-border-default px-3 py-2 align-middle text-caption text-text-body';
/** The identity cell carries the row's own NAME, so it is set at body size: the column a reader scans
 *  should not be the smallest type on the screen. */
const ID_CELL = 'border-b-[length:var(--border-width-hairline)] border-border-default px-3 py-2 align-middle text-body text-text-body';
const HEAD = 'h-[var(--component-table-row-height)] border-b-[length:var(--border-width-hairline)] border-border-default bg-[var(--component-table-header-bg)] px-3 align-middle font-medium text-text-heading';
const IDENTITY = 'flex min-h-[var(--component-table-row-height)] min-w-0 items-center gap-1';
const VALUE_STACK = 'flex min-h-[var(--component-table-row-height)] min-w-0 flex-col justify-center';
type Row = Readonly<Record<string, unknown>>;

/**
 * Flatten the tree in depth-first order.
 *
 * @param ids - Root ids to walk.
 * @param children - Child ids by parent id.
 * @returns All ids in depth-first order.
 */
const flatAll = (ids: readonly string[], children: Readonly<Record<string, readonly string[]>>): string[] =>
  ids.flatMap((id) => [id, ...flatAll(children[id]!, children)]);

/**
 * Return the text alignment class for a column alignment.
 *
 * @param a - The column alignment.
 * @returns The alignment class name.
 */
const alignClass = (a: 'left' | 'right' | 'center'): string =>
  a === 'right' ? 'text-end' : a === 'center' ? 'text-center' : 'text-start';
/**
 * The same three alignments for a flex COLUMN. `text-align` does not move a flex item, so a right-aligned
 * cell whose value stack was only `text-end` left its second line stranded at the far left of the column,
 * beside the previous column's text.
 *
 * @param a - The column alignment.
 * @returns The flex alignment class name.
 */
const itemsAlign = (a: 'left' | 'right' | 'center'): string =>
  a === 'right' ? 'items-end' : a === 'center' ? 'items-center' : 'items-start';
const FLAGS: Record<string, boolean> = { true: true, false: false };
/**
 * A part attribute arrives as `string | boolean | undefined`; an ARIA flag is a boolean or nothing.
 *
 * @param v - The raw attribute value.
 * @returns The boolean flag, or undefined.
 */
const flag = (v: string | boolean | undefined): boolean | undefined =>
  v === undefined ? undefined : FLAGS[String(v)];

export const TreeGrid = forwardRef<HTMLTableElement, TreeGridProps>(function TreeGrid(
  { id, columns, dataSource, rowKey, childrenField, loadChildren, selectionMode, editable, loading, error, narrow, locale, status, onQueryChange, onToggle, onSelectionChange, onCellChange, className, 'aria-label': accessibleName, ...rest },
  ref,
) {
  const t = translatorFor('tree-grid');
  const { ref: widthRef, width } = useWidth<HTMLDivElement>();
  const breakpointPx = useMemo(() => tokenPx(typeof document === 'undefined' ? null : document.documentElement, narrow?.breakpoint ?? 'breakpoint.sm', 640), [narrow?.breakpoint]);
  // The indent step is the token's value, read once: depth is never a class.
  const indentPx = useMemo(() => tokenPx(typeof document === 'undefined' ? null : document.documentElement, 'component.tree.indent.step', 16), []);
  const mode = selectionMode ?? 'none';
  const props: TGProps = useMemo(() => ({
    id, columns, dataSource, rowKey, childrenField, loadChildren, selectionMode: mode,
    editable: editable ?? false, loading: loading ?? false, error: error ?? null, narrow: narrow ?? null,
    locale: locale ?? 'en-US', viewportWidth: width, breakpointPx, status,
  }), [id, columns, dataSource, rowKey, childrenField, loadChildren, mode, editable, loading, error, narrow, locale, width, breakpointPx, status]);

  const { store, state, attrs, baseId } = useCore(core, props);
  const s = state as TGState;
  useDataSource(store, dataSource);
  useEmits(store, {
    onQueryChange: onQueryChange as ((p: unknown) => void) | undefined,
    onToggle: onToggle as ((p: unknown) => void) | undefined,
    onSelectionChange: onSelectionChange as ((p: unknown) => void) | undefined,
    onCellChange: onCellChange as ((p: unknown) => void) | undefined,
  });

  const loadRef = useLatest(loadChildren);
  useEffect(() => store.onEmit((e) => {
    if (e.name !== '$loadChildren') return;
    const key = (e.payload as { rowKey: string }).rowKey;
    const row = treeOf(store.get(), store.props()).rows[key] as Row;
    const run = loadRef.current;
    Promise.resolve(run!(row))
      .then((rows) => store.dispatch({ type: 'childrenLoaded', id: key, rows } as TGAction))
      .catch(() => store.dispatch({ type: 'childrenFailed', id: key } as TGAction));
  }), [store, loadRef]);

  const tree = treeOf(s, props);
  const revealed = useMemo(() => new Set(visibleIds(tree, s.expanded)), [tree, s.expanded]);
  const order = useMemo(() => flatAll(tree.roots, tree.children), [tree]);
  /** The columns that are DRAWN. The column menu moved `s.visible` and the grid ignored it, so the control
   *  did nothing; the draw order is now the declaration order filtered by what the reader has chosen. */
  const shown = useMemo(
    () => s.visible.map((k) => columns.find((c) => c.key === k)).filter((c): c is TreeColumn => Boolean(c)),
    [s.visible, columns],
  );
  const identityKey = useMemo(() => treeColumnKey(props, s.visible), [props, s.visible]);
  const tableRef = useRef<HTMLTableElement | null>(null);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const focusKey = s.focus && s.focus.kind === 'row' ? s.focus.id : null;
  /**
   * The roving tab stop. It must exist at REST, before any row has been focused: `s.focus` starts null
   * and is written only by a row's own `onFocus`, so a tab stop derived from it alone left every row
   * `tabindex="-1"`, Tab never entered the grid, and the whole key map below was dead. The first row a
   * reader can see carries it until focus moves.
   */
  const roving = focusKey ?? order.find((id) => revealed.has(id)) ?? null;

  /**
   * The tab stop follows the row the reader actually sees. Both frames keep their copy in the document,
   * and the one that is off is `display:none` — a node with no `offsetParent`, and a node `focus()` does
   * nothing to. Looking up the row alone left the keyboard dead below the breakpoint.
   */
  const focusRow = useCallback((key: string) => {
    const sel = `[data-row-key="${CSS.escape(key)}"]`;
    const candidates = [
      tableRef.current?.parentElement?.querySelector(`[data-part="card"]${sel}`) ?? null,
      tableRef.current?.querySelector(`[data-part="row"]${sel}`) ?? null,
    ];
    const target = candidates.find((el) => el !== null && (el as HTMLElement).offsetParent !== null) as HTMLElement | undefined;
    target?.focus();
  }, []);

  const setTable = useCallback((node: HTMLTableElement | null) => {
    tableRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as MutableRefObject<HTMLTableElement | null>).current = node;
  }, [ref]);

  /**
   * The grid's key gestures belong to the ROW, never to a control inside it: Space on the expander is that
   * button's own activation, and Enter on a sortable header is the header's sort. Both bubbled here and
   * were answered a second time — a keyboard press that did two things.
   */
  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    if (typeof target.closest !== 'function') return;
    // A row is a <tr> or a card; the gesture belongs to both.
    if (target.closest('[data-part="row"], [data-part="card"]') === null) return;
    if (target.closest('button, a, input, select, textarea') !== null) return;
    const name = keyName(e.key);
    if (!name || !store.key(name)) return;
    e.preventDefault();
    const f = store.get().focus;
    focusRow((f as { kind: 'row'; id: string }).id);
  };

  const tx = texts(s, props, { baseId, t });
  const st = treeStates(s, props);
  const isEmpty = st.includes('empty');
  const failed = st.includes('error');
  const busy = st.includes('loading');
  const pages = Math.max(1, Math.ceil((s.fetch.result?.count ?? 0) / s.query.pageSize));
  const bodyState = order.length === 0 || busy || failed;
  const skeleton = busy ? Math.min(s.query.pageSize, 5) : 0;
  const phone = attrs.root['data-frame'] === 'card';
  const layout = narrow?.layout ?? 'card';
  const showLabels = narrow?.labels !== false;
  // Pager belongs to rows: with none to page, the range contradicts the error.
  const showPager = !isEmpty && !failed;
  /** Whether there are rows for a total to be a total OF. */
  const filled = !busy && !failed && order.length > 0;

  const cellText = (c: TreeColumn, row: Row): string => {
    const raw = row[c.key];
    if (c.formatter) return c.formatter(raw) ?? '';
    return raw === null || raw === undefined ? '' : String(raw);
  };
  /** What the frame is, in one sentence: the caller's own name for it, else the base table's caption. */
  const title = accessibleName ?? tx.range;
  const path = (key: string): string[] => {
    const out: string[] = [];
    for (let x = tree.parent[key]; x; x = tree.parent[x]) {
      const row = tree.rows[x];
      const first = columns.find((c) => c.key === identityKey);
      out.unshift(first && row ? String(row[first.key] ?? x) : x);
    }
    return out;
  };
  const triOf = (key: string): 'true' | 'false' | 'mixed' => {
    const kids = tree.children[key]!;
    if (!kids.length) return s.checked.includes(key) ? 'true' : 'false';
    const states = kids.map(triOf);
    return states.every((x) => x === 'true') ? 'true' : states.every((x) => x === 'false') ? 'false' : 'mixed';
  };
  /**
   * A parent's roll-up: the sum of the rows BELOW it, under the row's own value and only when it says
   * something the value does not. Both halves of the line are muted, so the row's own number stays the
   * only prominent one in the cell -- a reader must never have to work out which of two numbers is the
   * row. The label names the relation, not just the arithmetic: "Subtotal" alone left "the sum of what?"
   * to be guessed.
   */
  const rollup = (c: TreeColumn, key: string): ReactNode => {
    const sub = subtotalOf(tree, props, key, c.key);
    if (sub === null || !rollupDiffers(tree, props, key, c.key)) return null;
    return (
      <span className="ds-icon-travel-in flex min-w-0 items-baseline gap-1 text-caption text-text-muted">
        <span data-part="rollup-label" className="whitespace-nowrap">{c.aggregate?.label ?? tx['rollup-label']}</span>
        <span data-part="subtotal" className="whitespace-nowrap text-text-muted">{sub}</span>
      </span>
    );
  };
  /** The table's own total over the rows on screen -- through the BASE's `formatTotal`, so the footer is
   *  formatted exactly as the cell above it is. The local copy this replaced never reached the column's
   *  formatter, so a money column read `$1,200.50` in the row and `1,200.5` in the footer. */
  const totalOf = (c: TreeColumn): string =>
    formatTotal(c, aggregateValue(c.aggregate!.op, s.rows.map((r) => r[c.key])), props.locale!);
  /** The depth guides: one rule per ancestor level, a structural cue that survives greyscale. */
  const guides = (depth: number) => Array.from({ length: depth }, (_, i) => (
    <span
      key={i}
      aria-hidden="true"
      data-part="guide"
      className="w-[var(--component-tree-indent-step)] shrink-0 self-stretch border-s border-[var(--component-tree-guide)]"
    />
  ));

  /** Expander, selection control and the label — the three the table cell and the card both carry. */
  const identity = (key: string, row: Row, options: { guides: boolean; depth: number; label: ReactNode; count: number }): ReactNode => {
    const parent = isParent(tree, key);
    const open = s.expanded.includes(key);
    const firstCol = columns.find((c) => c.key === identityKey) ?? columns[0]!;
    const name = cellText(firstCol, row) || key;
    const tri = triOf(key);
    // single mode reads the row's own membership; cascade keeps tri.
    const marked = mode === 'single' ? (s.checked.includes(key) ? 'true' : 'false') : tri;
    const act = t(open ? 'collapse' : 'expand');
    // Count is announced with its control; the badge itself is decoration.
    const named = !open && options.count > 0 ? `${act} ${name}, ${t('children', { count: options.count })}` : `${act} ${name}`;
    return (
      <>
        {options.guides ? guides(options.depth) : null}
        {parent ? (
          <Button
            bare
            data-part="control"
            // The name is row data plus a catalogue verb: composed, not authored copy.
            data-part-label=""
            aria-expanded={open}
            aria-label={named}
            onActivate={() => store.dispatch({ type: 'toggle', id: key })}
            className={ROW_CONTROL}
          >
            <Icon key={String(open)} data-part="icon" name={open ? 'chevron-down' : 'chevron-right'} size="md" className="ds-flag-pop" />
          </Button>
        ) : (
          // A leaf keeps the expander column so labels line up across depths.
          <span aria-hidden="true" className="inline-block size-[var(--component-tree-control-size)] shrink-0" />
        )}
        {mode !== 'none' ? (
          // Indicator is the control; nesting an input fails axe nested-interactive.
          <span
            data-part="indicator"
            data-part-label=""
            role={mode === 'cascade' ? 'checkbox' : undefined}
            aria-hidden={mode === 'cascade' ? undefined : true}
            aria-checked={mode === 'cascade' ? tri : undefined}
            aria-label={mode === 'cascade' ? name : undefined}
            tabIndex={mode === 'cascade' ? -1 : undefined}
            onClick={() => store.dispatch({ type: 'check', id: key } as TGAction)}
            // 44px targets owe 8px between them; margin on the box keeps the gutter.
            className="ms-2 inline-flex size-[var(--component-tree-control-size)] shrink-0 cursor-pointer items-center justify-center rounded-sm"
          >
            <span
              aria-hidden="true"
              className={`inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center rounded-sm border-[length:var(--border-width-hairline)] ${
                marked === 'false' ? 'border-border-control bg-surface-raised' : 'border-transparent bg-surface-brand text-text-on-brand shadow-sm'
              }`}
            >
              {marked === 'mixed'
                ? <Icon key="mixed" data-part="icon" name="minus" size="sm" className="ds-flag-pop" />
                : marked === 'true' ? <Icon key="true" data-part="icon" name="check" size="sm" className="ds-flag-pop" /> : null}
            </span>
          </span>
        ) : null}
        <span className="min-w-0 flex-1">{options.label}</span>
      </>
    );
  };

  /**
   * A sortable header that looks the same whether or not it is the sorted one leaves the reader to open
   * a screen reader to find out. The glyph carries the direction and the active column is the only one
   * drawn in full ink at the heavier weight; an unsorted sortable column shows the faint pair that says
   * "this can be sorted", and nothing else on the screen shows that.
   */
  const renderHead = (c: TreeColumn) => {
    const sort = s.query.sort;
    const dir = sort?.field === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none';
    const active = dir !== 'none';
    return (
      <th
        key={c.key}
        data-part="column-header"
        scope="col"
        data-column={c.key}
        aria-sort={c.sortable ? dir : undefined}
        data-align={defaultAlign(c)}
        tabIndex={c.sortable ? 0 : undefined}
        onClick={c.sortable ? () => store.dispatch({ type: 'sort', field: c.key } as TGAction) : undefined}
        onKeyDown={c.sortable ? (event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          store.dispatch({ type: 'sort', field: c.key } as TGAction);
        } : undefined}
        className={`${HEAD} ${alignClass(defaultAlign(c))} ${c.sortable ? 'cursor-pointer select-none focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-inset' : ''}`}
      >
        {/* Glyph sits against the word it sorts, not at the far column edge. */}
        <span className={`inline-flex w-full min-w-0 items-center gap-1 ${defaultAlign(c) === 'right' ? 'justify-end' : ''}`}>
          <span className={`block min-w-0 truncate ${active ? 'font-semibold text-text-heading' : ''}`} title={c.header}>{c.header}</span>
          {c.sortable ? (
            <Icon
              data-part="icon"
              name={dir === 'ascending' ? 'arrow-up' : dir === 'descending' ? 'arrow-down' : 'chevrons-up-down'}
              size="sm"
              className={active ? 'text-text-heading' : 'text-text-muted ds-suspends'}
            />
          ) : null}
        </span>
      </th>
    );
  };

  /** One card of the narrow frame: the base table's own layout — a title, the inline values beside it,
   *  the rest as label/value pairs — with the tree's controls in front of the title and the row's depth
   *  stated as a breadcrumb rather than as indentation a 320px card cannot afford. */
  const renderCard = (key: string) => {
    const row = tree.rows[key];
    if (!row || !shown.length) return null;
    const on = revealed.has(key);
    const depth = depthOf(tree, key);
    const ra = rowAttrs(s, props, key);
    const title = cardLayout(props, s.visible);
    const titleCol = title.title ? columns.find((c) => c.key === title.title) : undefined;
    const titleText = titleCol ? cellText(titleCol, row) : String(key);
    const kids = tree.children[key]!;
    const collapsedCount = !s.expanded.includes(key) && kids.length > 0 ? kids.length : 0;
    const trail = path(key);
    const selected = mode === 'single' && s.checked.includes(key);
    const editing = s.editing === key && cellEditable(tree, props, key);
    return (
      <div
        key={key}
        data-part="card"
        // A card's name is row data: composed, never read as authored copy.
        data-part-label=""
        data-row-key={key}
        role="row"
        aria-level={Number(ra.row!['aria-level'])}
        aria-busy={ra.row?.['aria-busy'] === 'true' ? true : undefined}
        aria-selected={flag(ra.row?.['aria-selected'])}
        aria-expanded={flag(ra.row?.['aria-expanded'])}
        hidden={!on}
        inert={!on || undefined}
        tabIndex={roving === key ? 0 : -1}
        onFocus={() => store.dispatch({ type: 'focus', focus: { kind: 'row', id: key } })}
        // Child card indents one step; the grid frame indents its cell the same.
        style={depth > 0 ? { marginInlineStart: `${depth * indentPx}px` } : undefined}
        className={`rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 ${layout === 'list' ? 'shadow-none' : 'shadow-sm'} ${FOCUS} ${selected ? 'bg-surface-selected' : ''}`}
      >
        {/* Row content must be a cell: axe requires gridcell children. */}
        <div role="gridcell" className="min-w-0">
        <div className="flex items-start gap-1">
          {identity(key, row, {
            guides: false,
            depth,
            count: collapsedCount,
            label: (
              <span className="flex min-w-0 flex-col gap-1">
                <span data-part="ancestors" className="block max-w-full truncate text-caption text-text-muted" title={trail.join(' / ')}>
                  {trail.join(' / ')}
                </span>
                <span className="flex min-w-0 items-center gap-2">
                  <span data-part="card-title" className={`min-w-0 truncate text-body ${isParent(tree, key) ? 'font-semibold text-text-heading' : 'text-text-body'}`} title={titleText}>{titleText}</span>
                  {collapsedCount > 0 ? (
                    <span key={collapsedCount} data-part="badge" aria-hidden="true" className="ds-flag-pop inline-flex size-[var(--size-6)] shrink-0 items-center justify-center rounded-[var(--component-badge-radius)] bg-[var(--component-badge-bg)] text-caption text-[var(--component-badge-fg)]">
                      {collapsedCount}
                    </span>
                  ) : null}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  {title.inline.map((k) => {
                    const c = columns.find((x) => x.key === k)!;
                    return (
                      <span key={k} data-part="field-value" className="whitespace-nowrap text-caption text-text-body">{cellText(c, row)}</span>
                    );
                  })}
                </span>
              </span>
            ),
          })}
        </div>
        {/* 44px targets side by side owe an 8px gap, not gap-1's 4px. */}
        <dl className="mt-2 flex flex-col gap-3">
          {title.fields.map(({ key: k, label }) => {
            const c = shown.find((x) => x.key === k)!;
            return (
              <div key={k} className="flex items-baseline justify-between gap-3">
                {showLabels && label ? (
                  <dt data-part="field-label" className="max-w-[45%] truncate text-caption text-text-muted" title={c.header}>{c.header}</dt>
                ) : null}
                <dd data-part="field-value" className="flex min-w-0 flex-col items-end text-caption text-text-body">
                  {editing ? (
                    // The card is the leaf cell here, so the editor travels with it.
                    <input
                      type="text"
                      autoComplete="off"
                      aria-label={c.header}
                      defaultValue={row[c.key] === null || row[c.key] === undefined ? '' : String(row[c.key])}
                      onChange={(e) => store.dispatch({ type: 'cellChange', id: key, column: c.key, value: e.currentTarget.value } as TGAction)}
                      className={`min-h-[var(--component-field-height)] w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-end text-body text-text-body ${FOCUS}`}
                    />
                  ) : (
                    <>
                      <span className="whitespace-nowrap">{cellText(c, row)}</span>
                      {rollup(c, key)}
                    </>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
        </div>
      </div>
    );
  };

  return (
    <div
      ref={widthRef}
      // Root frame holds toolbar, pager and states; table keeps data-ui="tree-grid".
      data-part="root"
      aria-busy={busy ? 'true' : 'false'}
      className="flex w-full min-w-0 flex-col gap-2 ds-suspends"
    >
      {/* Subject first: the grid is what you read; the toolbar is what you do. */}
      {accessibleName ? <p className="text-heading font-semibold text-text-heading">{accessibleName}</p> : null}
      <div data-part="toolbar" className="flex w-full flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          data-part="control"
          className="min-w-[var(--component-tree-control-size)]"
          aria-expanded={columnsOpen}
          aria-controls={`${baseId}-columns-panel`}
          onActivate={() => setColumnsOpen((v) => !v)}
        >
          <Icon data-part="icon" name="columns-2" size="sm" />
          <span className="whitespace-nowrap">{t('columns')}</span>
        </Button>
        {columnsOpen && (
          <div id={`${baseId}-columns-panel`} role="group" aria-label={t('columns')} className="ds-menu-drop flex w-full flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
            {columns.map((c) => (
              <InputCheckbox
                key={c.key}
                data-part="select"
                className="ds-flag-pop"
                label={c.header}
                value={s.visible.includes(c.key)}
                // The last drawn column is not optional; a grid needs one.
                disabled={c.key === rowKey || (s.visible.includes(c.key) && s.visible.length <= 1)}
                onChange={() => store.dispatch({ type: 'toggleColumn', key: c.key } as TGAction)}
              />
            ))}
          </div>
        )}
        {/* Status is always in frame, declared one, confirming selection. */}
        <span data-part="status" role="status" aria-live="polite" className="ms-auto whitespace-nowrap text-caption text-text-body">
          {s.checked.length > 0 ? t('selected', { count: s.checked.length }) : ''}
        </span>
      </div>

      {/* Table stays hidden below sm so every declared part stays reachable. */}
      <table
        {...rest}
        {...attrs.root}
        aria-label={accessibleName}
        ref={setTable}
        data-ui="tree-grid"
        data-part="root"
        aria-multiselectable={mode === 'cascade' ? true : undefined}
        onKeyDown={onKeyDown}
        className={['w-full table-fixed border-collapse ds-suspends', phone ? 'hidden' : '', className ?? ''].filter(Boolean).join(' ')}
      >
        {/* Named once: the caller's aria-label, else this hidden caption. */}
        {accessibleName ? null : <caption className="sr-only">{tx.range}</caption>}
        <colgroup>
          {shown.map((c) => {
            // A numeric width is px; a unitless string is dropped by the browser.
            const width = typeof c.width === 'number' ? `${c.width}px` : c.width ? String(c.width) : c.key === identityKey ? '40%' : `${Math.round(60 / Math.max(1, shown.length - 1))}%`;
            return <col key={c.key} style={{ width }} />;
          })}
        </colgroup>
        <thead {...attrs.header} data-part="header">
          <tr>{shown.map(renderHead)}</tr>
        </thead>
        <tbody {...attrs.body} role="rowgroup" data-part="body">
          {/* The body-state row is in every frame: rowgroup never has zero rows. */}
          <tr>
            <td colSpan={Math.max(1, shown.length)} className={bodyState ? 'px-3 py-4' : 'p-0'}>
              {Array.from({ length: skeleton }, (_, i) => (
                <div key={i} {...attrs.skeleton} data-part="skeleton" aria-hidden="true" className="mt-1 h-[var(--component-table-row-height)] w-full ds-pulse rounded-md bg-surface-hover motion-reduce:animate-none" />
              ))}
            </td>
          </tr>
          {!busy && !failed && order.map((key, index) => {
            const row = tree.rows[key];
            if (!row || !shown.length) return null;
            const on = revealed.has(key);
            const depth = depthOf(tree, key);
            const ra = rowAttrs(s, props, key);
            const kids = tree.children[key]!;
            const collapsedCount = !s.expanded.includes(key) && kids.length > 0 ? kids.length : 0;
            const owns = isParent(tree, key);
            const selected = mode === 'single' && s.checked.includes(key);
            // The edited leaf cell comes from s.editing, which the view read.
            const editing = s.editing === key && cellEditable(tree, props, key);
            return (
              <tr
                key={key}
                {...ra.row}
                data-part="row"
                data-row-key={key}
                hidden={!on}
                inert={!on || undefined}
                tabIndex={roving === key ? 0 : -1}
                onFocus={() => store.dispatch({ type: 'focus', focus: { kind: 'row', id: key } })}
                className={`ds-row-enter  hover:bg-surface-hover ${FOCUS} ${selected ? 'bg-surface-selected' : ''}`}
                style={{ '--i': Math.min(index, 8) } as CSSProperties}
              >
                {shown.map((c) => {
                  const raw = cellText(c, row);
                  // The part's rule is whole; a declared text rule overrides it.
                  const rule = textRule(c.text ?? 'whole', raw);
                  if (c.key === identityKey) {
                    return (
                      <td key={c.key} data-part="cell" role="gridcell" data-column={c.key} data-align="left" className={ID_CELL}>
                        <div className={IDENTITY}>
                          {identity(key, row, {
                            guides: true,
                            depth,
                            count: collapsedCount,
                            label: (
                              <>
                                {/* Guides in table; breadcrumb in card. */}
                                {/* Count sits next to the name it counts. */}
                                <span className="flex min-w-0 flex-1 flex-col">
                                  <span className="flex min-w-0 items-center gap-2">
                                    {/* Parent rows heavier: depth at a glance. */}
                                    <span {...rule} className={`min-w-0 ${rule.className} ${owns ? 'font-semibold text-text-heading' : ''}`}>{raw}</span>
                                    {collapsedCount > 0 ? (
                                      <span key={collapsedCount} data-part="badge" aria-hidden="true" className="ds-flag-pop inline-flex size-[var(--size-6)] shrink-0 items-center justify-center rounded-[var(--component-badge-radius)] bg-[var(--component-badge-bg)] text-caption text-[var(--component-badge-fg)]">
                                        {collapsedCount}
                                      </span>
                                    ) : null}
                                  </span>
                                  {rollup(c, key)}
                                </span>
                              </>
                            ),
                          })}
                        </div>
                      </td>
                    );
                  }
                  const field = row[c.key];
                  return (
                    <td key={c.key} data-part="cell" role="gridcell" data-column={c.key} data-align={defaultAlign(c)} className={CELL}>
                      {editing ? (
                        // Edited cell is a real input via core enterCell/cellChange.
                        <input
                          type="text"
                          autoComplete="off"
                          aria-label={c.header}
                          defaultValue={field === null || field === undefined ? '' : String(field)}
                          onChange={(e) => store.dispatch({ type: 'cellChange', id: key, column: c.key, value: e.currentTarget.value } as TGAction)}
                          className={`min-h-[var(--component-field-height)] w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body text-text-body ${alignClass(defaultAlign(c))} ${FOCUS}`}
                        />
                      ) : (
                        <div className={`${VALUE_STACK} ${alignClass(defaultAlign(c))} ${itemsAlign(defaultAlign(c))}`}>
                          <span {...rule} className={`block ${rule.className}`}>{raw}</span>
                          {rollup(c, key)}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
          {!busy && !failed && pendingRows(s, props).map((p) => (
            <tr key={`lazy-${p.rowKey}`} aria-hidden="true">
              <td colSpan={Math.max(1, shown.length)} className="px-3 py-1">
                <div {...attrs.skeleton} data-part="skeleton" data-level={String(p.level)} className="h-[var(--component-table-row-height)] w-full ds-pulse rounded-md bg-surface-hover motion-reduce:animate-none" />
              </td>
            </tr>
          ))}
        </tbody>
        {/* Totals band names its total and shows numbers only when rows exist. */}
        <tfoot role="rowgroup" data-part="footer">
          <tr className="bg-[var(--component-table-header-bg)]">
            {shown.map((c, index) => {
              const total = c.aggregate && filled ? totalOf(c) : '';
              if (index === 0) {
                return (
                  <th key={c.key} scope="row" data-part="total-label" className={`border-t-[length:var(--border-width-hairline)] border-border-default px-3 py-2 align-middle text-caption ${alignClass(defaultAlign(c))}`}>
                    <span className="flex items-center justify-between gap-2">
                      {/* Band keeps geometry; silent when empty. */}
                      {filled ? <span className="whitespace-nowrap font-semibold text-text-heading">{c.aggregate?.label ?? t('total')}</span> : null}
                      {total ? <span data-part="total" className="whitespace-nowrap font-semibold text-text-heading">{total}</span> : null}
                    </span>
                  </th>
                );
              }
              return (
                <td key={c.key} data-column={c.key} data-align={defaultAlign(c)} className={`border-t-[length:var(--border-width-hairline)] border-border-default px-3 py-2 align-middle text-caption ${alignClass(defaultAlign(c))}`}>
                  {total ? <span data-part="total" className="whitespace-nowrap font-semibold text-text-heading">{total}</span> : null}
                </td>
              );
            })}
          </tr>
        </tfoot>
      </table>

      {/* Below sm, cards are the grid; the hidden table leaves the tree. */}
      {phone ? (
        <div
          role="treegrid"
          aria-label={title}
          aria-busy={busy ? 'true' : 'false'}
          aria-multiselectable={mode === 'cascade' ? true : undefined}
          // Key gestures live on the visible frame; the hidden table hears none.
          onKeyDown={onKeyDown}
          className="flex w-full flex-col gap-2"
        >
          {!busy && !failed ? order.map(renderCard) : null}
          {busy ? Array.from({ length: Math.min(3, skeleton) }, (_, i) => (
            <div key={i} {...attrs.skeleton} data-part="skeleton" className="h-[var(--size-12)] w-full ds-pulse rounded-md bg-surface-hover motion-reduce:animate-none" />
          )) : null}
        </div>
      ) : null}

      {/* Both frames draw their own state; the hidden table cannot. */}
      <div {...attrs.empty} data-part="empty" hidden={!isEmpty} className="w-full">
        <p key={String(isEmpty)} className="ds-field-enter w-full text-center text-caption text-text-muted">{tx.empty}</p>
      </div>
      <div {...attrs.error} data-part="error" hidden={!failed} className="w-full">
        <div key={String(failed)} className="ds-field-shake flex w-full flex-col items-center gap-2">
          <p className="w-full text-center text-caption text-error [overflow-wrap:anywhere]">{tx.error}</p>
          <Button
            variant="outline"
            size="sm"
            data-part="control"
            className="min-w-[var(--component-tree-control-size)]"
            onActivate={() => store.dispatch({ type: 'reload' })}
          >
            {tx.retry}
          </Button>
        </div>
      </div>

      {/* Wrap pager items; parts stay hidden, never absent. */}
      <div
        hidden={!showPager}
        className={showPager ? 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2' : undefined}
      >
        <span data-part="range" className="whitespace-nowrap text-caption text-text-muted">{tx.range}</span>
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          {/* Equal arrow widths on desktop; at phone width each fits its word. */}
          <Button
            variant="outline"
            size="sm"
            data-part="control"
            className={phone ? '' : 'min-w-[var(--component-pager-button-width)]'}
            disabled={s.query.page <= 1}
            onActivate={() => store.dispatch({ type: 'page', page: s.query.page - 1 })}
          >
            {t('previous')}
          </Button>
          <span key={s.query.page} data-part="page-indicator" className="ds-flag-pop whitespace-nowrap text-caption text-text-body">{tx['page-indicator']}</span>
          <Button
            variant="outline"
            size="sm"
            data-part="control"
            className={phone ? '' : 'min-w-[var(--component-pager-button-width)]'}
            disabled={s.query.page >= pages}
            onActivate={() => store.dispatch({ type: 'page', page: s.query.page + 1 })}
          >
            {t('next')}
          </Button>
        </span>
        {/* Page-size and go-to stay hidden, never removed, in both frames. */}
        <span hidden={phone} className={phone ? undefined : 'flex items-center gap-2'}>
          <InputSelect
            data-part="page-size"
            aria-label={t('rowsPerPage')}
            options={PAGE_SIZES.map((n) => ({ value: String(n), label: `${n} ${t('rowsPerPage')}` }))}
            value={String(s.query.pageSize)}
            onChange={(value) => store.dispatch({ type: 'pageSize', pageSize: Number(value) } as TGAction)}
            className="w-auto!"
          />
          <Label
            htmlFor={`${baseId}-go-to-page`}
            data-part="go-to-page"
            className="inline-flex min-h-[var(--component-tree-control-size)] items-center gap-2 whitespace-nowrap text-caption text-text-body w-auto!"
          >
            {t('goTo')}
          </Label>
          <input
            id={`${baseId}-go-to-page`}
            type="number"
            inputMode="numeric"
            enterKeyHint="go"
            autoComplete="off"
            min={1}
            max={pages}
            defaultValue={String(s.query.page)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              // A consumer may embed the grid in a form; Enter must not submit it.
              e.preventDefault();
              store.dispatch({ type: 'page', page: Number(e.currentTarget.value) });
            }}
            className={`min-h-[var(--component-tree-control-size)] w-[var(--component-page-number-width)] rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-end text-body text-text-body ${FOCUS}`}
          />
        </span>
      </div>
    </div>
  );
});
