/** Generic data table with semantic primitives, faceting, sorting, selection and column visibility. */
import {
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { Button } from '../button/Button';
import { InputCheckbox } from '../input-checkbox/InputCheckbox';
import { translatorFor } from '../messages';
import type { RowAction, SortSpec } from '../types';

/** One declared column of a DataTable; `formatter` renders the value, else String(value). */
export interface DataTableColumn {
  key: string;
  header: string;
  sortable?: boolean;
  filterable?: boolean;
  hiddenByDefault?: boolean;
  align?: 'left' | 'center' | 'right';
  formatter?: (rawValue: unknown) => string | null;
}

export interface DataTableProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'caption'> {
  caption: string;
  columns: Array<DataTableColumn>;
  rows: Array<Record<string, unknown>>;
  rowKey?: string;
  searchable?: boolean;
  searchPlaceholder?: string | null;
  columnVisibility?: boolean;
  selectable?: boolean;
  actions?: Array<RowAction>;
  loading?: boolean;
  error?: string | null;
  /** Legacy render-prop table contract: no toolbar, facets or visibility controls; renderCell replaces the formatter. */
  legacy?: boolean;
  renderCell?: (column: DataTableColumn, row: Record<string, unknown>) => ReactNode | null;
  emptyMessage?: string | null;
  noResultsMessage?: string | null;
  onSortChange?: (sort: SortSpec | null) => void;
  onSelectionChange?: (ids: Array<string>) => void;
  onRowAction?: (event: { action: string; rowId: string }) => void;
  onRetry?: () => void;
}

const RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-raised';
const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-3 text-text-body';
const TOOLBAR = 'flex flex-wrap items-center gap-2';
const FIELD =
  'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-body text-text-body placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const FACET = 'flex min-w-0 flex-1 flex-col gap-1 text-caption text-text-muted';
const TABLE = 'w-full caption-top border-separate border-spacing-0 text-caption';
const CAPTION = 'pb-2 text-start text-caption font-semibold text-text-heading';
const TH =
  'h-[var(--component-table-row-height)] bg-[var(--component-table-header-bg)] px-3 align-middle text-badge font-semibold uppercase tracking-[0.07em] text-text-muted [box-shadow:inset_0_-1px_0_0_var(--color-border-default)]';
const TD =
  'h-[var(--component-table-row-height)] px-3 align-middle text-caption text-text-body [box-shadow:inset_0_-1px_0_0_var(--color-border-default)]';
const ACTION = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer rounded-md px-2 text-caption text-text-body hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const TOOLBAR_BUTTON = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-caption text-text-body hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const RETRY = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer rounded-md bg-surface-brand px-3 text-caption text-text-on-brand focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const EMPTY_TITLE = 'text-body font-semibold text-text-heading';
const EMPTY_BODY = 'text-caption text-text-muted';
const PANEL =
  'absolute end-0 top-[calc(var(--component-field-height)+var(--space-2))] z-[var(--layer-popover)] flex min-w-[var(--component-select-width)] flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3 shadow-lg';
const STATUS = 'sr-only';

const alignClass = (align: DataTableColumn['align']) =>
  align === 'right' ? 'text-end' : align === 'center' ? 'text-center' : 'text-start';

/**
 * Formats one cell value through the column's formatter when present.
 *
 * @param column - Column being rendered.
 * @param raw - Raw cell value.
 * @returns Display string; null and undefined become an empty string.
 */
function formatCell(column: DataTableColumn, raw: unknown): string {
  if (column.formatter) {
    try {
      return column.formatter(raw) ?? '';
    } catch {
      return '';
    }
  }
  return raw === null || raw === undefined ? '' : String(raw);
}

export const DataTable = forwardRef<HTMLDivElement, DataTableProps>(function DataTable(
  {
    caption,
    columns = [],
    rows = [],
    rowKey = 'id',
    searchable = false,
    searchPlaceholder = null,
    columnVisibility = true,
    selectable = false,
    actions = [],
    loading = false,
    error = null,
    legacy = false,
    renderCell,
    emptyMessage = null,
    noResultsMessage = null,
    onSortChange,
    onSelectionChange,
    onRowAction,
    onRetry,
    className,
    ...rest
  },
  ref,
) {
  const t = useMemo(() => translatorFor('data-table'), []);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const [sort, setSort] = useState<SortSpec | null>(null);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Array<string>>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const [visible, setVisible] = useState<Array<string>>(() =>
    columns.filter((column) => !column.hiddenByDefault).map((column) => column.key),
  );

  // Keep the visible set aligned when the column configuration changes.
  useEffect(() => {
    setVisible((prev) => {
      const keys = columns.map((column) => column.key);
      const kept = prev.filter((key) => keys.includes(key));
      const next = columns
        .filter((column) => !column.hiddenByDefault || kept.includes(column.key))
        .map((column) => column.key);
      const resolved = next.length ? next : [...keys];
      return prev.length === resolved.length && prev.every((key, index) => key === resolved[index]) ? prev : resolved;
    });
  }, [columns]);

  const visibleColumns = useMemo(
    () => columns.filter((column) => visible.includes(column.key)),
    [columns, visible],
  );

  const queryActive = search.trim() !== '' || Object.values(filters).some((value) => value.trim() !== '');

  const filteredRows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const activeFilters = Object.entries(filters)
      .map(([key, value]) => [key, value.trim().toLowerCase()] as const)
      .filter(([, value]) => value !== '');
    return rows.filter((row) => {
      if (needle) {
        const hit = visibleColumns.some((column) =>
          formatCell(column, row[column.key]).toLowerCase().includes(needle),
        );
        if (!hit) return false;
      }
      return activeFilters.every(([key, value]) => String(row[key] ?? '').toLowerCase().includes(value));
    });
  }, [filters, rows, search, visibleColumns]);

  const sortedRows = useMemo(() => {
    if (!sort) return filteredRows;
    const column = columns.find((entry) => entry.key === sort.field);
    return [...filteredRows].sort((a, b) => {
      const x = a[sort.field];
      const y = b[sort.field];
      const order =
        typeof x === 'number' && typeof y === 'number'
          ? x - y
          : formatCell(column ?? { key: sort.field, header: sort.field }, x).localeCompare(
              formatCell(column ?? { key: sort.field, header: sort.field }, y),
            );
      return sort.dir === 'asc' ? order : -order;
    });
  }, [columns, filteredRows, sort]);

  const rowIdOf = (row: Record<string, unknown>, index: number) => String(row[rowKey] ?? index);
  const isEmpty = !loading && !error && sortedRows.length === 0;
  const stateList = [loading ? 'loading' : null, error ? 'error' : null, isEmpty ? 'empty' : null].filter(Boolean) as Array<string>;
  const selectableCol = selectable ? 1 : 0;
  const actionCol = actions.length ? 1 : 0;
  const columnCount = selectableCol + visibleColumns.length + actionCol;

  const applySort = (column: DataTableColumn) => {
    if (!column.sortable) return;
    const next: SortSpec = {
      field: column.key,
      dir: sort && sort.field === column.key && sort.dir === 'asc' ? 'desc' : 'asc',
    };
    setSort(next);
    onSortChange?.(next);
  };

  const toggleRow = (rowId: string, checked: boolean) => {
    const next = checked ? [...selected.filter((id) => id !== rowId), rowId] : selected.filter((id) => id !== rowId);
    setSelected(next);
    onSelectionChange?.(next);
  };

  const toggleAll = (checked: boolean) => {
    const next = checked ? sortedRows.map((row, index) => rowIdOf(row, index)) : [];
    setSelected(next);
    onSelectionChange?.(next);
  };

  // Close the columns panel on Escape and hand focus back to its trigger.
  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setPanelOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [panelOpen]);

  // Focus the first visibility control when the panel opens.
  useEffect(() => {
    if (!panelOpen) return;
    const first = panelRef.current?.querySelector<HTMLElement>('input[type="checkbox"]');
    first?.focus();
  }, [panelOpen]);

  const toggleVisible = (key: string, checked: boolean) => {
    const next = checked ? [...visible, key] : visible.filter((entry) => entry !== key);
    if (next.length === 0) return;
    setVisible(next);
  };

  const allSelected = sortedRows.length > 0 && sortedRows.every((row, index) => selected.includes(rowIdOf(row, index)));
  const someSelected = selected.length > 0 && !allSelected;
  const showToolbar = !legacy && (searchable || columnVisibility || columns.some((column) => column.filterable));

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="data-table"
      data-part="root"
      data-state={stateList.length ? stateList.join(' ') : undefined}
      data-legacy={legacy ? 'true' : undefined}
      aria-busy={loading || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div
        ref={rootRef}
        className="relative flex min-w-0 flex-col gap-2"
      >
        {showToolbar ? (
          <div data-part="toolbar" className={TOOLBAR}>
            {searchable ? (
              <input
                data-part="search"
                type="search"
                aria-label={t('search')}
                placeholder={searchPlaceholder ?? t('searchPlaceholder')}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className={`${FIELD} min-w-[var(--component-select-width)] flex-1`}
              />
            ) : null}
            {columns
              .filter((column) => column.filterable)
              .map((column) => (
                <label key={column.key} data-part="facet" className={FACET}>
                  <span className="whitespace-nowrap">{column.header}</span>
                  <input
                    data-part="control"
                    type="search"
                    aria-label={t('filterColumn', { column: column.header })}
                    placeholder={t('filterColumn', { column: column.header })}
                    value={filters[column.key] ?? ''}
                    onChange={(event) => setFilters((prev) => ({ ...prev, [column.key]: event.target.value }))}
                    className={`${FIELD} w-full text-caption`}
                  />
                </label>
              ))}
            {columnVisibility ? (
              <Button
                bare
                ref={triggerRef}
                data-part="trigger"
                className={TOOLBAR_BUTTON}
                aria-label={t('columns')}
                aria-haspopup="dialog"
                aria-expanded={panelOpen}
                onActivate={() => setPanelOpen((open) => !open)}
              >
                {t('columns')}
              </Button>
            ) : null}
          </div>
        ) : null}
        {panelOpen && columnVisibility && !legacy ? (
          <div ref={panelRef} data-part="panel" role="dialog" aria-label={t('columns')} className={PANEL}>
            {columns.map((column) => (
              <InputCheckbox
                key={column.key}
                label={column.header}
                value={visible.includes(column.key)}
                disabled={visible.length === 1 && visible.includes(column.key)}
                onChange={(next) => toggleVisible(column.key, next)}
              />
            ))}
          </div>
        ) : null}
      </div>

      <div className="w-full min-w-0 max-w-full overflow-x-auto">
        <table data-part="table" role="table" className={TABLE}>
          <caption data-part="caption" className={CAPTION}>
            {caption}
          </caption>
          <thead data-part="header" className="bg-[var(--component-table-header-bg)]">
            <tr data-part="row">
              {selectable ? (
                <th scope="col" data-part="select-cell" className={`${TH} w-[var(--size-12)] px-2 text-start`}>
                  <InputCheckbox
                    data-part="select"
                    aria-label={t('selectAll')}
                    value={allSelected}
                    indeterminate={someSelected}
                    onChange={toggleAll}
                  />
                </th>
              ) : null}
              {visibleColumns.map((column) => {
                const dir = sort?.field === column.key ? sort.dir : null;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    data-part="column-header"
                    data-sorted={dir ?? undefined}
                    aria-sort={column.sortable ? (dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none') : undefined}
                    tabIndex={column.sortable ? 0 : undefined}
                    onClick={column.sortable ? () => applySort(column) : undefined}
                    onKeyDown={
                      column.sortable
                        ? (event: ReactKeyboardEvent<HTMLTableCellElement>) => {
                            if (event.key !== 'Enter' && event.key !== ' ') return;
                            event.preventDefault();
                            applySort(column);
                          }
                        : undefined
                    }
                    className={[
                      TH,
                      alignClass(column.align),
                      column.sortable ? `cursor-pointer select-none ${RING}` : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {column.header}
                  </th>
                );
              })}
              {actions.length ? (
                <th scope="col" data-part="actions-cell" className={`${TH} w-[var(--size-12)] text-end`}>
                  <span className="sr-only">{t('actions')}</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody data-part="body">
            {sortedRows.map((row, index) => {
              const rowId = rowIdOf(row, index);
              const checked = selected.includes(rowId);
              return (
                <tr key={rowId || index} data-part="row" data-state={checked ? 'selected' : undefined}>
                  {selectable ? (
                    <td data-part="cell" className={`${TD} w-[var(--size-12)] px-2`}>
                      <InputCheckbox
                        data-part="select"
                        aria-label={t('selectRow', { row: rowId })}
                        value={checked}
                        onChange={(next) => toggleRow(rowId, next)}
                      />
                    </td>
                  ) : null}
                  {visibleColumns.map((column) => {
                    const rendered = renderCell?.(column, row) ?? null;
                    const value = formatCell(column, row[column.key]);
                    return (
                      <td
                        key={column.key}
                        data-part="cell"
                        className={[TD, alignClass(column.align)].join(' ')}
                      >
                        {rendered !== null ? (
                          <span className="block min-w-0 max-w-full">{rendered}</span>
                        ) : (
                          <span className="block min-w-0 max-w-full break-words" title={value}>
                            {value}
                          </span>
                        )}
                      </td>
                    );
                  })}
                  {actions.length ? (
                    <td data-part="cell" className={`${TD} text-end`}>
                      <span className="inline-flex flex-wrap justify-end gap-1">
                        {actions.map((action) => (
                          <Button
                            key={action.id}
                            bare
                            data-part="action"
                            className={ACTION}
                            aria-label={`${action.label} ${rowId}`}
                            onActivate={() => onRowAction?.({ action: action.id, rowId })}
                          >
                            {action.label}
                          </Button>
                        ))}
                      </span>
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
          <tfoot data-part="footer">
            <tr data-part="row">
              {selectable ? <td data-part="cell" className={TD} /> : null}
              {visibleColumns.map((column, index) => (
                <td key={column.key} data-part="cell" className={[TD, alignClass(column.align)].join(' ')}>
                  {index === 0 ? t('totalRows', { count: sortedRows.length }) : ''}
                </td>
              ))}
              {actions.length ? <td data-part="cell" className={TD} /> : null}
            </tr>
          </tfoot>
        </table>
      </div>

      {loading ? (
        <div className="flex flex-col gap-2" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              data-part="skeleton"
              className="h-[var(--component-table-row-height)] w-full rounded-md bg-surface-mask"
            />
          ))}
        </div>
      ) : null}

      <div data-part="empty" hidden={!isEmpty} className="w-full p-4">
        {isEmpty ? (
          <div className="mx-auto flex w-full max-w-[min(100%,var(--size-message-max))] flex-col items-center gap-2 text-center">
            <p className={EMPTY_TITLE}>
              {queryActive ? (noResultsMessage ?? t('noResults')) : (emptyMessage ?? t('empty'))}
            </p>
            <p className={EMPTY_BODY}>{queryActive ? t('noResultsDescription') : t('emptyDescription')}</p>
          </div>
        ) : null}
      </div>

      <div data-part="error" hidden={!error} className="w-full p-4">
        {error ? (
          <div role="alert" className="mx-auto flex w-full max-w-[min(100%,var(--size-message-max))] flex-col items-center gap-2 text-center">
            <p className={EMPTY_BODY}>{error}</p>
          </div>
        ) : null}
        <Button bare data-part="retry" hidden={!error} disabled={!onRetry} className={RETRY} onActivate={() => onRetry?.()}>
          {t('retry')}
        </Button>
      </div>

      <span data-part="state" role="status" aria-live="polite" className={STATUS}>
        {loading ? t('loading') : error ? error : isEmpty ? (queryActive ? t('noResults') : t('empty')) : ''}
      </span>
    </div>
  );
});
