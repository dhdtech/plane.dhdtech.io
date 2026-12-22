/**
 * §60 Pivot Table — two dimensions crossed, many measures. Every axis,
 * cell, subtotal and total is computed by the API over the filtered set:
 * the component renders what arrives and never sums or filters in the
 * client. A group's expansion re-issues the fetch at the new level.
 */
import { forwardRef, useCallback, useMemo, useRef, type CSSProperties, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  core, grid, pathKey, phoneFrame, phoneGroups, queryOf,
  type PVAction, type PVProps, type PVState, type PivotMeasure, type PivotQuery, type PivotResult, type ValueColumn,
} from '../core/pivot-table/core';
import { keyName, tokenPx, useCore, useDataSource, useEmits, useWidth } from '../core/_kit/react';
import { translatorFor } from '../messages';
// Each part from its own file, never ../index, to avoid the whole barrel graph.
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import type { PivotDimension } from '../types';

export interface PivotTableProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  id: string;
  dimensions: readonly PivotDimension[];
  measures: readonly PivotMeasure[];
  dataSource: (query: PivotQuery) => Promise<PivotResult>;
  showSubtotals?: boolean;
  narrow?: { dimension?: string; breakpoint?: string } | null;
  /** Binding inputs, never contract props. */
  locale?: string;
  status?: readonly string[];
  onQueryChange?: (query: PivotQuery) => void;
  onGroupToggle?: (payload: { path: readonly string[]; level: number; expanded: boolean }) => void;
  onRetry?: () => void;
}

const FOCUS = 'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
/**
 * The focus mark for a table band -- and NOT the `FOCUS` ring above.
 *
 * Measured, pixel for pixel, on this table: an outline on the `<tr>` changed 0 of 6 sampled pixels, an
 * outline on the row's `<th>` changed 0, and an inset box-shadow on the `<th>` changed 0 -- this table is
 * `border-collapse`, and neither outline nor shadow is painted on a row or a cell of one. A background on
 * the row changed 3 and an inline-start border on the `<th>` changed 1, so those are the two that paint.
 * The bar is reserved at every row (transparent when unfocused) so gaining it never shifts the label.
 */
const ROW_FOCUS = 'focus-visible:outline-none focus-visible:bg-surface-selected focus-visible:[&>th]:[border-inline-start-color:var(--color-focus-ring)]';
const ROW_BAR = '[border-inline-start-width:var(--focus-ring-width)] [border-inline-start-color:transparent]';
const VALUE = 'whitespace-nowrap text-body tabular-nums text-text-body';
// The label column is declared; value columns take what is left under table-fixed.
const LABEL_COL = 'w-[calc(var(--size-12)*4)] text-start';
const VALUE_COL = 'min-w-[calc(var(--size-12)*2)] text-end';
/** The row's own inline padding PLUS the chevron slot and the gap after it: a subtotal band's label lines
 *  up with the group label it totals, not with the group's chevron. Measured, the two sat 12px apart. */
const SUBTOTAL_INSET = 'ps-[calc(var(--space-3)+var(--size-4)+var(--size-2))]';
/** The skeleton bar: the grid's own row height, the shared shimmer, and the same staggered delay. */
const SKELETON = 'h-[var(--component-table-row-height)] w-full rounded-md bg-surface-hover ds-skeleton-shimmer [animation-delay:calc(var(--i)*var(--stagger-step))] [background-image:linear-gradient(90deg,transparent,color-mix(in_srgb,var(--color-surface-raised)_55%,transparent),transparent)]';
/**
 * Build a stable id from a prefix and a group path.
 *
 * @param prefix - Id prefix.
 * @param path - Group path segments.
 * @returns Sanitized element id.
 */
const idOf = (prefix: string, path: readonly string[]): string => `${prefix}-${pathKey(path).replace(/[^A-Za-z0-9_-]/g, '-') || 'all'}`;

export const PivotTable = forwardRef<HTMLDivElement, PivotTableProps>(function PivotTable(
  { id, dimensions, measures, dataSource, showSubtotals, narrow, locale, status, onQueryChange, onGroupToggle, onRetry, className, ...rest },
  ref,
) {
  const t = translatorFor('pivot-table');
  const { ref: widthRef, width } = useWidth<HTMLDivElement>();
  const breakpointPx = useMemo(() => tokenPx(typeof document === 'undefined' ? null : document.documentElement, narrow?.breakpoint ?? 'breakpoint.sm', 640), [narrow?.breakpoint]);
  const props: PVProps = useMemo(() => ({
    id, dimensions, measures, dataSource, showSubtotals: showSubtotals !== false, narrow: narrow ?? null,
    locale: locale ?? 'en-US', viewportWidth: width, breakpointPx, status,
  }), [id, dimensions, measures, dataSource, showSubtotals, narrow, locale, width, breakpointPx, status]);

  const { store, state, attrs, baseId } = useCore(core, props);
  const s = state as PVState;
  useDataSource(store, dataSource);
  useEmits(store, {
    onQueryChange: onQueryChange as ((p: unknown) => void) | undefined,
    onGroupToggle: onGroupToggle as ((p: unknown) => void) | undefined,
    onRetry: onRetry as ((p: unknown) => void) | undefined,
  });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRoot = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    // Width observer lives on root: toolbar, summary and states sit inside it.
    (widthRef as { current: HTMLDivElement | null }).current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref && typeof ref === 'object') (ref as { current: HTMLDivElement | null }).current = node;
  }, [ref, widthRef]);

  const focusGroup = useCallback((path: readonly string[]) => {
    const key = pathKey(path);
    const el = rootRef.current?.querySelector(`[data-group="${key}"]`) as HTMLElement | null;
    el?.focus();
  }, []);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const name = keyName(e.key);
    if (!name || !store.key(name)) return;
    e.preventDefault();
    const key = store.get().focus;
    focusGroup(key!.split('/').map(decodeURIComponent));
  };

  const phone = phoneFrame(props);
  const g = grid(s, props);
  // On refetch, cells clear; header bands stay; skeleton keeps frame geometry.
  const head = g ?? (s.fetch.loading && s.fetch.result ? grid({ ...s, fetch: { ...s.fetch, loading: false } }, props) : null);
  const showGrid = g ? g.rows.length > 0 : s.fetch.loading;
  const stack = phoneGroups(s, props);
  const st = store.states();
  const rowDim = dimensions[0];
  const colDim = dimensions[1];
  // Caption: row axis by column axis, shared by corner title and badge.
  const caption = `${rowDim?.label ?? ''}${colDim ? ` × ${colDim.label}` : ''}`;
  // Table semantics live on the table; core role is dropped from the root div.
  const rootAttrs = useMemo(() => {
    const { role: _role, ...rest2 } = attrs.root;
    return rest2;
  }, [attrs.root]);
  const visibleMeasures: PivotMeasure[] = measures.filter((m) => s.config.measures.includes(m.key));
  const measureLabel = (m: PivotMeasure): string => m.label || m.key;
  // focus.entry: first expandable group header, or the toolbar.
  const firstGroup = g?.rows.find((row) => !row.isSubtotal);
  const firstGroupKey = firstGroup ? pathKey(firstGroup.path) : null;

  const rowHeadId = (path: readonly string[]) => idOf(`${baseId}-row`, path);
  const measureHeadId = (key: string) => idOf(`${baseId}-m`, [key]);
  const columnHeadId = (v: ValueColumn) => idOf(`${baseId}-c`, [v.measure.key, ...v.column.path]);

  // One sentence per value naming row, column value and measure.
  const cellLabel = (rowLabel: string, v: ValueColumn, value: string): string =>
    [rowLabel, v.column.label, `${measureLabel(v.measure)} ${value}`].filter((x): x is string => !!x).join(', ');
  const cellHeaders = (row: { path: readonly string[] }, v: ValueColumn): string =>
    [rowHeadId(row.path), measureHeadId(v.measure.key), g?.columns.length ? columnHeadId(v) : ''].filter(Boolean).join(' ');

  return (
    <div
      {...rest}
      {...rootAttrs}
      ref={setRoot}
      data-ui="pivot-table"
      data-part="root"
      onKeyDown={onKeyDown}
      className={['flex w-full min-w-0 flex-col gap-2', 'ds-suspends', className ?? ''].filter(Boolean).join(' ')}
    >
      <div {...attrs.toolbar} data-part="toolbar" className="flex w-full flex-wrap items-center gap-2">
        {/* One named toggle per measure shows which measures carry value columns. */}
        {measures.length > 1 && (
          <div role="group" aria-label={t('measures')} className="flex min-w-0 flex-wrap items-center gap-2">
            {measures.map((m) => {
              const on = s.config.measures.includes(m.key);
              return (
                <Button
                  key={m.key}
                  // Give the Button its own part so it does not shadow root lookups.
                  data-part="filter-chip"
                  variant="outline"
                  size="sm"
                  aria-pressed={on}
                  // Last measure cannot be turned off; core refuses empty set.
                  disabled={on && s.config.measures.length === 1}
                  className="min-w-[var(--component-field-height)] aria-pressed:bg-surface-selected aria-pressed:font-medium"
                  onActivate={() => store.dispatch({
                    type: 'measures',
                    keys: measures.map((x) => x.key).filter((k) => (k === m.key ? !on : s.config.measures.includes(k))),
                  } as PVAction)}
                >
                  {/* Glyph marks on state; fixed slot avoids toggle shift. */}
                  {/* data-icon keeps the icon in its slot, else 2.5px high. */}
                  <span data-icon aria-hidden="true" className="inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center">{on ? <Icon data-part="icon" name="check" size="sm" /> : null}</span>
                  {measureLabel(m)}
                </Button>
              );
            })}
          </div>
        )}
        {/* What the frame shows beside its control; cross named in corner. */}
        <span data-part="badge" className="block max-w-full truncate text-caption text-text-muted ds-flag-pop">
          {`${t('measures')}: ${visibleMeasures.length}`}
        </span>
        {phone && stack && (
          <span className="flex w-full flex-wrap items-center gap-2">
            {stack.chips.map((c) => (
              <Button
                key={pathKey(c.path)}
                data-part="filter-chip"
                // The value name comes from the API column axis, not authored copy.
                data-part-label=""
                variant="outline"
                size="sm"
                aria-pressed={c.pressed}
                className="min-w-[var(--component-field-height)] aria-pressed:bg-surface-selected aria-pressed:font-medium"
                onActivate={() => store.dispatch({ type: 'pickColumn', path: c.path } as PVAction)}
              >
                <span data-icon aria-hidden="true" className="inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center">{c.pressed ? <Icon data-part="icon" name="check" size="sm" /> : null}</span>
                {c.label}
              </Button>
            ))}
          </span>
        )}
      </div>

      <div className="w-full min-w-0">
        {phone && stack ? (
          <div className="flex w-full min-w-0 flex-col gap-3">
            {stack.groups.map((grp, gi) => (
              <section key={pathKey(grp.path)} className="flex w-full flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-card p-3 ds-field-enter [animation-delay:calc(var(--i)*var(--stagger-step))]" style={{ '--i': Math.min(gi, 8) } as CSSProperties}>
                {/* Group heading is the Tab stop and owes the 44px touch floor. */}
                <h3 data-part="row" data-part-label="" data-group={pathKey(grp.path)} tabIndex={0} onFocus={() => store.dispatch({ type: 'focus', path: grp.path } as PVAction)} className={`flex min-h-[var(--component-table-row-height)] w-full items-center break-words text-body font-medium text-text-heading ${FOCUS}`}>
                  {grp.label}
                </h3>
                {grp.fields.map((f, fi) => (
                  <div key={f.label} className="flex w-full flex-wrap items-baseline justify-between gap-2 ds-list-enter [animation-delay:calc(var(--i)*var(--stagger-step))]" style={{ '--i': Math.min(fi, 8) } as CSSProperties}>
                    <span data-part="field-label" className="whitespace-nowrap text-caption text-text-muted">{f.label}</span>
                    <span data-part="value" className={VALUE}>{f.value}</span>
                  </div>
                ))}
                {grp.footer && grp.footer.length > 0 && (
                  <div className="flex w-full flex-col gap-1 border-t-[length:var(--border-width-hairline)] border-border-default pt-1">
                    <span data-part="field-label" className="w-full text-caption font-medium text-text-heading">{t('subtotal')}</span>
                    {grp.footer.map((f) => (
                      <div key={`total-${f.label}`} className="flex w-full flex-wrap items-baseline justify-between gap-2">
                        <span data-part="field-label" className="whitespace-nowrap text-caption text-text-muted">{f.label}</span>
                        <span data-part="value" className={`${VALUE} font-semibold`}>{f.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        ) : phone ? (
          // Phone skeleton uses stack geometry: loading and loaded frames match.
          <div className="flex w-full min-w-0 flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex w-full flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-card p-3">
                <div data-part="skeleton" aria-hidden="true" className="h-[var(--type-body-line-height)] w-1/2 rounded-md bg-surface-hover ds-skeleton-shimmer [animation-delay:calc(var(--i)*var(--stagger-step))]" style={{ '--i': i } as CSSProperties} />
                <div data-part="skeleton" aria-hidden="true" className="h-[var(--type-body-line-height)] w-full rounded-md bg-surface-hover ds-skeleton-shimmer [animation-delay:calc(var(--i)*var(--stagger-step))]" style={{ '--i': i } as CSSProperties} />
              </div>
            ))}
          </div>
        ) : showGrid ? (
          <div className="w-full overflow-x-auto">
            {/* table-auto, not fixed: fixed ignores min-w and clips. */}
            <table className="w-full table-auto border-collapse">
              <caption className="sr-only">{caption}</caption>
              <thead>
                {/* Two-level header: measure over column axis, held on refetch. */}
                {head ? (
                  <>
                    <tr>
                      <td rowSpan={head.columns.length ? 2 : 1} className={`border-b border-border-default px-3 py-2 align-bottom text-caption font-semibold text-text-heading ${LABEL_COL}`}>
                        <div data-part="column-header" title={caption} className="block max-w-full truncate">
                          <span>{rowDim?.label ?? ''}</span>
                          {colDim && <span className="text-text-muted">{` × ${colDim.label}`}</span>}
                        </div>
                      </td>
                      {head.groups.map((grp) => (
                        <th
                          key={grp.measure.key}
                          id={measureHeadId(grp.measure.key)}
                          scope={head.columns.length ? 'colgroup' : 'col'}
                          colSpan={head.columns.length ? grp.span : 1}
                          className="border-b border-border-default px-3 py-2 text-center text-caption font-semibold text-text-heading"
                        >
                          <div data-part="column-header" title={measureLabel(grp.measure)} className="block max-w-full truncate">{measureLabel(grp.measure)}</div>
                        </th>
                      ))}
                    </tr>
                    {head.columns.length > 0 && (
                      <tr>
                        {head.valueColumns.map((vc) => (
                          <th key={vc.key} id={columnHeadId(vc)} scope="col" className={`border-b border-border-default px-3 py-1 text-caption font-normal text-text-muted ${VALUE_COL}`}>
                            <div data-part="column-header" title={vc.column.label} className="block max-w-full truncate">{vc.column.label}</div>
                          </th>
                        ))}
                      </tr>
                    )}
                  </>
                ) : (
                  // First load: header band loads as a skeleton of its own height.
                  <tr>
                    <td colSpan={2} className="border-b border-border-default px-3 py-2">
                      <div data-part="skeleton" aria-hidden="true" className={SKELETON} style={{ '--i': 0 } as CSSProperties} />
                    </td>
                  </tr>
                )}
              </thead>
              <tbody>
                {g ? g.rows.map((row) => {
                  const open = s.expanded.includes(pathKey(row.path));
                  const expandable = !row.isSubtotal;
                  const key = pathKey(row.path);
                  // Roving stop: first group header gets Tab entry when unfocused.
                  const tabbable = s.focus === key || (s.focus === null && expandable && key === firstGroupKey);
                  return (
                    <tr
                      key={key}
                      data-part={row.isSubtotal ? 'subtotal' : 'row'}
                      data-group={key}
                      data-level={row.level + 1}
                      tabIndex={tabbable ? 0 : -1}
                      onFocus={() => store.dispatch({ type: 'focus', path: row.path } as PVAction)}
                      onClick={() => expandable && store.dispatch({ type: 'toggleGroup', path: row.path, level: row.level } as PVAction)}
                      className={`h-[var(--component-table-row-height)] ${ROW_FOCUS}${expandable ? ' cursor-pointer motion-safe:transition-colors motion-safe:duration-[var(--duration-fast)] hover:bg-surface-hover' : ''}`}
                    >
                      <th
                        scope="row"
                        id={rowHeadId(row.path)}
                        aria-expanded={expandable ? open : undefined}
                        className={`${ROW_BAR} border-b border-border-default px-3 py-2 text-start ${row.isSubtotal ? `${SUBTOTAL_INSET} text-caption font-normal text-text-muted` : 'text-body font-medium text-text-body'}`}
                      >
                        <span className="inline-flex items-center gap-2">
                          {expandable && (
                            <span aria-hidden="true" className="inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center text-text-muted">
                              <Icon data-part="icon" name={open ? 'chevron-down' : 'chevron-right'} size="sm" />
                            </span>
                          )}
                          <span title={row.label} className="block min-w-0 truncate">{row.label}</span>
                        </span>
                      </th>
                      {row.values.map((v, i) => {
                        const vc = g.valueColumns[i]!;
                        return (
                          <td
                            key={vc.key}
                            data-part="cell"
                            headers={cellHeaders(row, vc)}
                            aria-label={cellLabel(row.label, vc, v)}
                            className={`border-b border-border-default px-3 py-2 ${VALUE_COL}`}
                          >
                            <span data-part="value" className={`${VALUE}${row.isSubtotal ? ' text-text-muted' : ''}`}>{v}</span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                }) : Array.from({ length: 3 }, (_, i) => (
                  // Body skeleton: label bar plus one bar per value column.
                  <tr key={i} className="h-[var(--component-table-row-height)]">
                    <td className={`border-b border-border-default px-3 py-2 ${LABEL_COL}`}>
                      <div data-part="skeleton" aria-hidden="true" className={SKELETON} style={{ '--i': i } as CSSProperties} />
                    </td>
                    {Array.from({ length: head ? head.valueColumns.length : 2 }, (_, j) => (
                      <td key={j} className={`border-b border-border-default px-3 py-2 ${VALUE_COL}`}>
                        <div data-part="skeleton" aria-hidden="true" className={SKELETON} style={{ '--i': i } as CSSProperties} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              {g && g.total && (
                <tfoot>
                  {/* Total band has one cell per value column, like a body row. */}
                  <tr data-part="total" className="h-[var(--component-table-row-height)]">
                    <th scope="row" className={`border-t border-border-default bg-surface-raised px-3 py-2 text-start text-body font-semibold text-text-heading ${LABEL_COL}`}>
                      <span data-part="value">{t('grandTotal')}</span>
                    </th>
                    {g.total.map((v, i) => {
                      const vc = g.valueColumns[i]!;
                      // No headers here; row header scope=row supplies association.
                      return (
                        <td key={vc.key} className={`border-t border-border-default bg-surface-raised px-3 py-2 ${VALUE_COL}`}>
                          <span data-part="value" className={`${VALUE} font-semibold`}>{v}</span>
                        </td>
                      );
                    })}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        ) : null}
      </div>

      <p data-part="summary" className="w-full break-words text-caption text-text-muted ds-total-roll">
        {g ? `${rowDim?.label ?? ''}: ${g.counts.rows}${colDim ? ` · ${colDim.label}: ${g.counts.columns}` : ''}` : ''}
      </p>

      <div {...attrs.empty} data-part="empty" hidden={!st.includes('empty')} className="w-full">
        <p role="status" className="w-full text-center text-body text-text-body">{t('empty')}</p>
      </div>
      <div {...attrs.error} data-part="error" hidden={!st.includes('error')} className="w-full">
        <div className="flex w-full flex-col items-center gap-2">
          <p className="w-full text-center text-body text-text-body">{t('error')}</p>
        </div>
      </div>
      <Button {...attrs.retry} data-part="retry" variant="outline" size="sm" hidden={!st.includes('error')} className={st.includes('error') ? 'min-w-[var(--component-field-height)] cursor-pointer' : 'hidden'} onActivate={() => store.dispatch({ type: 'retry' } as PVAction)}>
        {t('retry')}
      </Button>
    </div>
  );
});
