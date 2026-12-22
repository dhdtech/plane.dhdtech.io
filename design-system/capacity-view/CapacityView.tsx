/** Capacity view component rendering allocation bars, states, and commit controls. */
import { Lock, RotateCcw } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useRef, useState,
  type CSSProperties, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type MutableRefObject, type ReactNode,
} from 'react';
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { Button } from '../button/Button';
import {
  core as capacityCore, barsOf, canCommit, readout, rowAttrs, barAttrs, rowTexts, summaryText, measureText,
  rowLabelId, rowValueId, rowDeltaId,
  type CapacityRow, type CVAction, type CVProps, type CVState, type Period,
} from '../core/capacity-view/core';
import { useCore } from '../core/_kit/use-store';
import { Legend } from '../legend/Legend';
import type { LegendItem } from '../types';
import { translatorFor } from '../messages';

export interface CapacityViewProps extends Omit<HTMLAttributes<HTMLElement>, 'id'> {
  rows: ReadonlyArray<CapacityRow>;
  period: Period;
  mode?: 'proposed' | 'committed';
  atRiskThreshold?: number;
  allowOverload?: boolean;
  locale?: string;
  /** The API's own footer figures: a subtotal per period label and one total, already computed. */
  subtotals?: Record<string, number | string>;
  total?: number | string;
  status?: ReadonlyArray<string>;
  onCommit?: (payload: unknown) => void;
  onRowSelect?: (rowId: string) => void;
  onPeriodChange?: (period: Period) => void;
  onRetry?: () => void;
  /** Optional, and the page's: the chart renders exactly these rows, in this order. `color` is a
   *  token name and `value` is the count the legend prints after the label. */
  legend?: LegendItem[];
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center gap-2 rounded-sm ${FOCUS}`;
const BAR = 'h-[var(--component-capacity-bar-height)]';
const UNITS: ReadonlyArray<Period['unit']> = ['day', 'week', 'month'];

/**
 * The plot recharts draws for one capacity-bar, at module level so every render hands recharts the same
 * object. `layout="vertical"` is the horizontal bar: the category runs down the y axis and the value runs
 * along the x. Recharts animates a mark on by default; every mark in this library renders at its final
 * geometry, so animation is off on the bars themselves.
 */
const PLOT = {
  layout: 'vertical',
  margin: { top: 0, right: 0, bottom: 0, left: 0 },
  // The bar IS the band; a numeric gap is falsy and recharts uses its 10% fallback.
  barCategoryGap: '0%',
} as const;

/** One category, so nothing is ticked, lined or labelled: the axis exists only to give the stack its scale. */
const HIDDEN_AXIS = { hide: true } as const;

/**
 * The bar is a HORIZONTAL STACKED BarChart, out of the box: one category, one stack of two segments -- the
 * period's scheduled allocation, then the capacity left over it -- so the stack's own length is the API's
 * capacity and the filled segment is the API's scheduled value. Recharts owns the scale, the stack, the
 * marks and the reference layer; this file computes no coordinate and draws no path of its own. The
 * colours are tokens, and the declared `data-*` and `aria-*` attributes ride the recharts mark, which
 * renders them onto its own element.
 *
 * Two states are carried by a SECOND drawn difference, never by colour alone: at-risk outlines its mark
 * with a dashed stroke, and breached draws a reference line where the track ends -- so the filled segment
 * visibly crosses its own end.
 */
export const CapacityView = forwardRef<HTMLElement, CapacityViewProps>(function CapacityView(
  { rows, period, mode = 'proposed', atRiskThreshold = 0.9, allowOverload = false, locale, subtotals, total, status, onCommit, onRowSelect, onPeriodChange, onRetry, legend, className, ...rest },
  ref,
) {
  const t = translatorFor('capacity-view');
  const props: CVProps = {
    rows, period, mode, atRiskThreshold, allowOverload, locale,
    ...(status === undefined ? {} : { status }),
  };
  const env = { baseId: 'capacity', t };

  const host = useRef<HTMLElement | null>(null);
  const attach = useCallback((node: HTMLElement | null) => {
    host.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as MutableRefObject<HTMLElement | null>).current = node;
  }, [ref]);
  const [width, setWidth] = useState(0);
  const [breakpoint, setBreakpoint] = useState(640);
  useEffect(() => {
    const px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-sm'));
    if (Number.isFinite(px)) setBreakpoint(px);
  }, []);
  useEffect(() => {
    const el = host.current!;
    const measure = () => setWidth(el.getBoundingClientRect().width);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const phone = width > 0 && width <= breakpoint;

  const store = useCore<CVProps, CVState, CVAction>(capacityCore, { ...props, viewportWidth: width, breakpointPx: breakpoint }, env, (e) => {
    if (e.name === 'onCommit') onCommit?.(e.payload);
    else if (e.name === 'onRowSelect') onRowSelect?.(String(e.payload));
    else if (e.name === 'onPeriodChange') onPeriodChange?.(e.payload as Period);
    else onRetry?.();
  });
  const state = store.get();
  const attrs = store.attrs();
  const states = store.states();
  /** A figure whose source refused is not committed, whatever its rows say. */
  const enabled = canCommit(props) && !states.includes('error');
  const pinned = readout(state, props);

  // Move DOM focus with roving state so the focus ring follows the keyboard arrows.
  const focusRow = state.focus.row;
  const focusBar = state.focus.bar;
  const prevFocus = useRef(state.focus);
  useEffect(() => {
    const el = host.current!;
    const prev = prevFocus.current;
    prevFocus.current = { row: focusRow, bar: focusBar };
    if (focusRow !== prev.row) {
      el.querySelectorAll<HTMLElement>('[data-part="row"]')[focusRow]?.focus({ preventScroll: true });
    } else if (focusBar !== prev.bar) {
      el.querySelectorAll<HTMLElement>('[data-part="row"]')[focusRow]
        ?.querySelectorAll<HTMLElement>('[data-part="capacity-bar"]')[focusBar]?.focus({ preventScroll: true });
    }
  }, [focusRow, focusBar]);

  // The first row receives focus without tabbing through the unit buttons.
  useEffect(() => {
    host.current?.querySelector<HTMLElement>('[data-part="row"]')?.focus({ preventScroll: true });
  }, []);

  // Row activation handles Enter/Space only when the row itself is focused, not a bar.
  const onRowKeyDown = (index: number) => (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    e.stopPropagation();
    store.dispatch({ type: 'select', row: index });
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    const key = e.key === ' ' ? 'Space' : e.key;
    if (!store.key(key)) return;
    e.preventDefault();
  };

  const bar = (row: CapacityRow, index: number): ReactNode => {
    const bars = barsOf(props, index);
    return (
      <div className={`relative flex min-w-0 flex-1 items-center gap-1`}>
        {bars.map((b, j) => {
          const a = barAttrs(state, props, env, index, j);
          const pinnedHere = state.pinned?.row === index && state.pinned.bar === j;
          const focused = state.focus.row === index && state.focus.bar === j;
          // Fill is the API's allocation against capacity; the component sums nothing.
          const capacity = Math.max(0, b.capacity);
          const scheduled = Math.max(0, b.scheduled);
          const slack = Math.max(0, capacity - scheduled);
          const fill = b.state === 'breached' ? 'var(--color-state-breached)' : b.state === 'at-risk' ? 'var(--color-state-at-risk)' : 'var(--color-state-pending)';
          // Pin and at-risk declare a ring and a dashed heading-ink edge on the mark.
          const mark = pinnedHere
            ? { stroke: 'var(--color-focus-ring)', strokeWidth: 2 }
            : b.state === 'at-risk'
              ? { stroke: 'var(--color-text-heading)', strokeWidth: 2, strokeDasharray: '4 2' }
              : {};
          return (
            // Tap selects the bar, not the row; the 44px hit area frames the plot.
            <span className="contents" key={b.period} onClick={(event) => event.stopPropagation()}>
              <div
                data-hit-area=""
                onClick={() => store.dispatch({ type: 'tapBar', row: index, bar: j })}
                className="flex h-11 min-w-0 flex-1 cursor-pointer items-center"
              >
                {/* Plot height equals the 44px target; recharts draws the track. */}
                <div className={`${BAR} w-full`}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[{ category: b.period, scheduled, slack }]} {...PLOT} accessibilityLayer={false}>
                    {/* || 1 avoids a zero-width domain when values are absent. */}
                    <XAxis type="number" domain={[0, Math.max(capacity, scheduled) || 1]} {...HIDDEN_AXIS} />
                    <YAxis type="category" dataKey="category" {...HIDDEN_AXIS} />
                    {/* Over-allocation crosses its end at the reference line. */}
                    {b.state === 'breached' && (
                      <ReferenceLine x={capacity} stroke="var(--color-state-breached)" strokeWidth={2} data-pattern="cross" />
                    )}
                    <Bar dataKey="scheduled" stackId="capacity" name={b.period} fill={fill} isAnimationActive={false} className={b.state === 'at-risk' ? 'ds-dash-march' : undefined} {...mark}
                      data-part="capacity-bar"
                      data-period={b.period}
                      // Bar has no text; name it by period and the two values.
                      aria-label={`${b.period} — ${b.scheduled} / ${b.capacity}`}
                      {...a}
                      tabIndex={focused ? 0 : -1}
                    />
                    {/* Track is the stack remainder recharts draws for capacity. */}
                    <Bar dataKey="slack" stackId="capacity" data-track="" fill="var(--color-surface-sunken)" fillOpacity={0.4} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
                </div>
              </div>
            </span>
          );
        })}
      </div>
    );
  };

  const rowBody = (row: CapacityRow, index: number): ReactNode => {
    const texts = rowTexts(props, env, index);
    const available = row.available && row.capacity > 0;
    return (
      <>
        <span data-part="label" id={rowLabelId(env, row.id)} title={row.label} className="min-w-0 truncate text-body text-text-body">{row.label}</span>
        {available ? (
          <>
            {bar(row, index)}
            <span className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1">
              <span className="flex items-center gap-1 whitespace-nowrap text-caption text-text-muted">
                <span data-part="field-label" className="whitespace-nowrap">{t('allocated')}</span>
                <span data-part="value" id={rowValueId(env, row.id)} className="whitespace-nowrap text-body text-text-body">{texts?.value}</span>
              </span>
              <span className="flex items-center gap-1 whitespace-nowrap text-caption text-text-muted">
                <span data-part="field-label" className="whitespace-nowrap">{t('delta')}</span>
                <span data-part="delta" id={rowDeltaId(env, row.id)} className="whitespace-nowrap text-body text-text-body">{texts?.delta}</span>
              </span>
              {texts?.badge != null && (
                <span data-part="badge" className="ds-at-risk-pulse whitespace-nowrap rounded-sm bg-[color:color-mix(in_srgb,var(--color-state-at-risk)_calc(var(--opacity-tint)*100%),transparent)] px-1 text-caption text-state-at-risk-ink">{texts.badge}</span>
              )}
              {props.mode === 'committed' && <Lock aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0 text-state-committed" />}
            </span>
          </>
        ) : (
          // A row with no capacity is EMPTY, not zero; show the supplied reason.
          <span data-text="wrap" className="min-w-0 flex-1 break-words text-body text-text-muted">{row.reason ?? t('empty')}</span>
        )}
      </>
    );
  };

  const axisPeriods = barsOf(props, 0).map((b) => b.period);

  return (
    <section
      {...rest}
      ref={attach}
      data-ui="capacity-view"
      data-part="root"
      {...attrs.root}
      data-frame={phone ? 'cards' : 'grid'}
      onKeyDown={onKeyDown}
      className={`motion-safe:active:animate-[ds-save-pop_var(--duration-slow)_var(--easing-standard)] flex w-full min-w-0 flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised text-text-body shadow-sm ${className ?? ''}`}
    >
      <div data-part="header" {...attrs.header} className="flex min-w-0 flex-wrap items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default p-3">
        {/* Region is named by the period alone, not the header buttons. */}
        <span id={`${env.baseId}-title`} title={`${period.from} — ${period.to}`} className="min-w-0 flex-1 truncate text-body font-medium text-text-heading">
          {`${period.from} — ${period.to}`}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {UNITS.map((u) => (
            <Button
              key={u}
              variant="outline"
              size="sm"
              data-part="facet"
              {...(u === period.unit ? attrs.facet! : {})}
              data-unit={u}
              aria-pressed={u === period.unit}
              onActivate={() => store.dispatch({ type: 'unit', unit: u })}
              className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default! px-2 text-caption ${u === period.unit ? 'bg-surface-selected text-text-heading' : 'text-text-body'}`}
            >
              <span className="whitespace-nowrap">{u}</span>
            </Button>
          ))}
        </span>
      </div>

      <div data-part="axis" className="flex min-w-0 items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-3 py-1">
        {axisPeriods.map((p) => (
          <span key={p} className="min-w-0 flex-1 truncate whitespace-nowrap text-caption text-text-muted">{p}</span>
        ))}
      </div>

      <div data-part="grid" {...attrs.grid} className="flex min-w-0 flex-col">
        {states.includes('loading') &&
          [0, 1, 2].map((i) => (
            <span key={i} data-part="skeleton" {...attrs.skeleton} hidden={false} style={{ '--i': i } as CSSProperties} className={`ds-skeleton-shimmer ${BAR} m-3 block rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] [animation-delay:calc(var(--i)*var(--stagger-step)*3)] [background-image:linear-gradient(90deg,transparent,var(--color-surface-raised),transparent)]`} />
          ))}
        {/* Skeleton renders only while loading, never beside the data. */}
        {!states.includes('loading') &&
          rows.map((row, index) => {
            const available = row.available && row.capacity > 0;
            return (
              <div
                key={row.id}
                data-part="row"
                {...(() => { const { tabindex: _tabindex, ...rest } = rowAttrs(state, props, index); return { ...rest, tabIndex: _tabindex === '0' ? 0 : -1 }; })()}
                onClick={() => store.dispatch({ type: 'select', row: index })}
                onKeyDown={onRowKeyDown(index)}
                style={{ '--i': Math.min(index, 8) } as CSSProperties}
                className={`ds-node-enter flex min-w-0 cursor-pointer flex-col border-b-[length:var(--border-width-hairline)] border-border-default p-3 ${FOCUS}`}
              >
                {/* Row children must be grid cells carrying label and value text. */}
                <div
                  role="gridcell"
                  aria-labelledby={rowLabelId(env, row.id)}
                  aria-describedby={available ? `${rowValueId(env, row.id)} ${rowDeltaId(env, row.id)}` : undefined}
                  className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3"
                >
                  {rowBody(row, index)}
                </div>
              </div>
            );
          })}
      </div>

      {/* The pinned readout sits outside the grid; grid children must be rows. */}
      {pinned !== null && (
        <span data-part="value" id={`${env.baseId}-readout`} aria-live="polite" className="ds-list-enter whitespace-nowrap px-3 py-1 text-caption text-text-body">
          {`${pinned.period}: ${pinned.value}`}
        </span>
      )}

      <div data-part="summary" {...attrs.summary} className="px-3 py-1 text-caption text-text-body">
        <span className="whitespace-nowrap">{summaryText(props, env) ?? ''}</span>
      </div>

      <div data-part="footer" role="group" className="flex flex-wrap items-center gap-2 border-t-[length:var(--border-width-hairline)] border-border-default p-3">
        {/* Footer states API figures; unsent figures render nothing, never a dash. */}
        {axisPeriods.map((p) => {
          const v = subtotals?.[p];
          return (
            <span key={p} data-part="subtotal" className="whitespace-nowrap text-caption text-text-muted">
              {v != null ? `${p} — ${measureText(props, v)}` : ''}
            </span>
          );
        })}
        <span data-part="total" className="whitespace-nowrap text-caption font-medium text-text-heading">
          {total != null ? `${t('total')} — ${measureText(props, total)}` : ''}
        </span>
        <span className="min-w-0 flex-1" />
        <Button
          variant="primary"
          size="sm"
          data-part="commit"
          {...attrs.commit}
          aria-disabled={enabled ? undefined : true}
          onActivate={() => store.dispatch({ type: 'commit' })}
          className={`${TOUCH} bg-surface-brand px-3 text-caption text-text-on-brand aria-disabled:opacity-[var(--opacity-disabled)]`}
        >
          <span className="whitespace-nowrap">{t('commit')}</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          data-part="retry"
          {...attrs.retry}
          hidden={!states.includes('error')}
          onActivate={() => store.dispatch({ type: 'retry' })}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default! px-3 text-caption text-text-body`}
        >
          <RotateCcw data-icon aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          <span className="whitespace-nowrap">{t('retry')}</span>
        </Button>
      </div>

      <div data-part="empty" {...attrs.empty} hidden={!states.includes('empty')} data-text="wrap" className="break-words p-3 text-body text-text-muted">
        {t('empty')}
      </div>
      <div data-part="error" {...attrs.error} hidden={!states.includes('error')} data-text="wrap" className="break-words p-3 text-body text-error">
        {t('error')}
      </div>

      {/* The page supplies the legend; the shared Legend component renders it. */}
      {legend && legend.length > 0 ? <Legend items={legend} /> : null}
    </section>
  );
});
