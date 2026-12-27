/**
 * §PLANE-CHART-6 — analytics insight table: built-in search input with expandable-width behaviour,
 * column export metadata, insight-specific header text, local search/filter animation (motion-safe),
 * row selection and a locally generated UTF-8 CSV export callback. Content renders inertly as text.
 */
import { forwardRef, useId, useState, type HTMLAttributes, type ReactNode } from 'react';
import { translatorFor } from '../messages';

/** One insight-table column. `exportLabel` overrides the CSV header text; `exportable` defaults true. */
export interface AnalyticsColumn {
  key: string;
  label: string;
  exportLabel?: string | null;
  exportable?: boolean;
  numeric?: boolean;
}

/** The payload of a locally generated CSV export, containing only the selected rows and columns. */
export interface ExportPayload {
  csv: string;
  filename: string;
  rowCount: number;
  columns: Array<string>;
}

export interface AnalyticsTableProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  columns: Array<AnalyticsColumn>;
  rows?: Array<Record<string, unknown>>;
  /** Insight-specific header text shown above the table. */
  headerText?: string;
  caption?: string;
  /** Controlled search text; the input filters locally when unset. */
  search?: string;
  /** Restricts exported columns to these keys when set. */
  selectedColumns?: Array<string> | null;
  selectable?: boolean;
  loading?: boolean;
  error?: string;
  /** Expands the search field to its full width. */
  expanded?: boolean;
  filename?: string;
  onRetry?: () => void;
  onSearchChange?: (value: string) => void;
  onExport?: (payload: ExportPayload) => void;
  onSelectionChange?: (value: Array<string>) => void;
  /** Optional per-cell renderer; search and CSV export still use the row's string value. */
  renderCell?: (column: AnalyticsColumn, value: unknown, row: Record<string, unknown>) => ReactNode;
}

const ROOT = 'flex w-full min-w-0 flex-col gap-3 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-wrap items-end justify-between gap-3';
const TITLE = 'min-w-0 break-words text-heading font-semibold text-text-heading';
const TOOLS = 'flex min-w-0 flex-wrap items-center gap-2';
const SEARCH =
  'min-h-[44px] w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-control bg-surface-raised px-3 text-body text-text-body ' +
  'motion-safe:transition-[width] motion-safe:duration-[var(--duration-base)] motion-safe:ease-[var(--easing-standard)] ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const COUNT = 'whitespace-nowrap text-caption tabular-nums text-text-muted';
const BUTTON =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-body text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)]';
const TABLE_WRAP = 'w-full min-w-0 overflow-x-auto';
const TABLE = 'w-full border-separate border-spacing-0 text-caption text-text-body';
const CAPTION = 'pb-2 text-start text-caption text-text-muted';
const TH = 'border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-2 text-start font-medium text-text-heading whitespace-nowrap';
const TD = 'border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-2 align-middle';
const ROW_SELECT =
  'inline-flex size-[44px] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised text-body text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const EMPTY = 'flex w-full items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-4 text-body text-text-muted';
const ERROR = 'flex w-full flex-col items-start gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-4';
const ERROR_TEXT = 'whitespace-normal break-words text-body text-error [overflow-wrap:anywhere]';
const INDICATOR = 'flex min-h-11 w-full items-center justify-center gap-2 text-caption text-text-muted';
const SPINNER = 'size-[var(--icon-size-md)] shrink-0 rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent ds-spin';
const STATUS = 'min-h-[1.25rem] text-caption text-text-muted';

/**
 * Quote one CSV cell when it contains a delimiter, quote or newline.
 * @param value - Cell text.
 * @returns CSV-safe cell.
 */
function csvCell(value: unknown): string {
  const text = value == null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export const AnalyticsTable = forwardRef<HTMLDivElement, AnalyticsTableProps>(function AnalyticsTable(
  {
    columns, rows, headerText, caption, search, selectedColumns, selectable = false, loading = false,
    error, expanded = false, filename, onRetry, onSearchChange, onExport, onSelectionChange, renderCell,
    className, ...rest
  },
  ref,
) {
  const t = translatorFor('analytics-table');
  const id = useId();
  const [internalSearch, setInternalSearch] = useState('');
  const [focused, setFocused] = useState(false);
  const [selected, setSelected] = useState<Array<string>>([]);
  const [status, setStatus] = useState('');
  const query = search ?? internalSearch;
  const allRows = rows ?? [];
  const columnsList = columns ?? [];
  const locale = undefined;
  const numberFormat = new Intl.NumberFormat(locale ?? 'en-US', { maximumFractionDigits: 2 });

  const rowKey = (row: Record<string, unknown>, index: number) => String(row.id ?? row.key ?? index);
  const normalized = query.trim().toLocaleLowerCase();
  const visibleRows = normalized
    ? allRows.filter((row) => columnsList.some((column) => String(row[column.key] ?? '').toLocaleLowerCase().includes(normalized)))
    : allRows;

  const exportColumns = columnsList.filter(
    (column) => column.exportable !== false && (selectedColumns == null || selectedColumns.includes(column.key)),
  );
  const selectedSet = new Set(selected);
  const exportRows = selectable ? visibleRows.filter((row, index) => selectedSet.has(rowKey(row, index))) : visibleRows;
  const canExport = exportColumns.length > 0 && !loading && !error && (!selectable || selectedSet.size > 0);
  const wide = expanded || focused || query.trim().length > 0;
  const states = [loading ? 'loading' : null, error ? 'error' : null, expanded ? 'expanded' : null].filter(Boolean).join(' ');
  const exportHintId = `${id}-export-hint`;
  const disabledHint = selectable && selectedSet.size === 0 ? t('exportDisabledSelection') : exportColumns.length === 0 ? t('exportDisabledColumns') : '';

  const changeSearch = (value: string) => {
    setInternalSearch(value);
    onSearchChange?.(value);
  };

  const toggleRow = (key: string) => {
    const next = selectedSet.has(key) ? selected.filter((entry) => entry !== key) : [...selected, key];
    setSelected(next);
    onSelectionChange?.(next);
  };

  const cellText = (column: AnalyticsColumn, value: unknown) => {
    if (value == null) return '';
    if (column.numeric && typeof value === 'number') return numberFormat.format(value);
    return String(value);
  };

  const doExport = () => {
    if (!canExport) return;
    const headerRow = exportColumns.map((column) => csvCell(column.exportLabel ?? column.label));
    const bodyRows = exportRows.map((row) =>
      exportColumns.map((column) => csvCell(row[column.key])).join(','),
    );
    const csv = [headerRow.join(','), ...bodyRows].join('\n');
    const payload: ExportPayload = {
      csv,
      filename: filename ?? t('filename'),
      rowCount: exportRows.length,
      columns: exportColumns.map((column) => column.key),
    };
    setStatus(exportRows.length === 0 ? t('exportedZero') : t('exported', { count: exportRows.length }));
    onExport?.(payload);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="analytics-table"
      data-part="root"
      data-state={states || undefined}
      aria-busy={loading || undefined}
      role="region"
      aria-label={headerText ?? t('title')}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="header" className={HEADER}>
        <h2 data-part="title" className={TITLE}>
          {headerText ?? t('title')}
        </h2>
        <div className={TOOLS}>
          <input
            type="search"
            data-part="search"
            value={query}
            aria-label={t('searchLabel')}
            placeholder={t('searchPlaceholder')}
            onChange={(event) => changeSearch(event.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            className={[SEARCH, wide ? 'sm:w-80' : 'sm:w-40'].join(' ')}
          />
          <span data-part="count" aria-live="polite" className={COUNT}>
            {t('resultCount', { count: visibleRows.length })}
          </span>
          <button
            type="button"
            data-part="export"
            disabled={!canExport}
            aria-disabled={!canExport || undefined}
            aria-describedby={!canExport && disabledHint ? exportHintId : undefined}
            onClick={doExport}
            className={BUTTON}
          >
            {t('export')}
          </button>
          {!canExport && disabledHint ? (
            <span id={exportHintId} className="sr-only">
              {disabledHint}
            </span>
          ) : null}
        </div>
      </div>

      <span data-part="status" aria-live="polite" className={STATUS}>
        {status}
      </span>

      <div data-part="indicator" hidden={!loading} role="status" className={INDICATOR}>
        <span aria-hidden="true" className={SPINNER} />
        <span>{t('loading')}</span>
      </div>

      <div data-part="error" hidden={!error} role={error ? 'alert' : undefined} className={ERROR}>
        <p className={ERROR_TEXT}>{error ?? t('error')}</p>
        {onRetry ? (
          <button type="button" className={BUTTON} onClick={onRetry}>
            {t('retry')}
          </button>
        ) : null}
      </div>

      <div className={TABLE_WRAP} hidden={Boolean(error)}>
        <table data-part="table" className={TABLE}>
          <caption data-part="caption" className={CAPTION}>
            {caption ?? headerText ?? t('title')}
          </caption>
          <thead>
            <tr>
              {selectable ? (
                <th scope="col" data-part="column-header" className={TH}>
                  <span className="sr-only">{t('select')}</span>
                </th>
              ) : null}
              {columnsList.map((column) => (
                <th key={column.key} scope="col" data-part="column-header" className={TH}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, index) => {
              const key = rowKey(row, index);
              const active = selectedSet.has(key);
              return (
                <tr key={key} data-part="row" data-selected={active ? 'true' : undefined}>
                  {selectable ? (
                    <td className={TD}>
                      <button
                        type="button"
                        data-part="row-select"
                        aria-pressed={active}
                        aria-label={t('selectRow', { key })}
                        onClick={() => toggleRow(key)}
                        className={ROW_SELECT}
                      >
                        <span aria-hidden="true">{active ? '✓' : ''}</span>
                      </button>
                    </td>
                  ) : null}
                  {columnsList.map((column) => {
                    const value = row[column.key];
                    const rendered = renderCell ? renderCell(column, value, row) : null;
                    return (
                      <td key={column.key} data-part="cell" className={[TD, column.numeric ? 'text-end tabular-nums' : ''].filter(Boolean).join(' ')}>
                        {rendered ?? cellText(column, value)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div
        data-part="empty"
        data-reason={allRows.length === 0 ? 'empty' : 'no-results'}
        role={!loading && !error && visibleRows.length === 0 ? 'status' : undefined}
        hidden={loading || Boolean(error) || visibleRows.length > 0}
        className={EMPTY}
      >
        {allRows.length === 0 ? t('empty') : t('noResults', { query: query.trim() })}
      </div>
    </div>
  );
});
