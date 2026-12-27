/** Gantt chart component wrapping frappe-gantt with contract parts and keyboard navigation. */
import Gantt from 'frappe-gantt';
// Package stylesheet is repointed to library tokens in GanttChart.css, never forked.
import './GanttChart.css';
import {
  forwardRef, useCallback, useEffect, useRef, useState,
  type FormEvent, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type MutableRefObject, type ReactNode,
} from 'react';
import { fromMs, isOverdue, toMs, UNIT_MS, type GLane, type GRow, type Time, type Zoom } from '../core/gantt-chart/core';
import { InputSelect } from '../input-select/InputSelect';
import { Legend } from '../legend/Legend';
import { translatorFor } from '../messages';
import type { LegendItem, RecordRef, Slot } from '../types';

export interface GanttChartProps extends Omit<HTMLAttributes<HTMLElement>, 'id'> {
  id: string;
  rows: ReadonlyArray<GRow>;
  lanes: ReadonlyArray<GLane>;
  window: { start: Time; end: Time };
  zoom?: Zoom;
  dependencyField?: string;
  todayMarker?: boolean;
  now?: number;
  status?: ReadonlyArray<string>;
  formatTime?: (ms: number) => string;
  onBarChange?: (payload: { id: string; start: Time; end: Time }) => void;
  onBarSelect?: (record: unknown) => void;
  /** Quarter zoom level: renders a quarter axis scale with the Month view. */
  quarterScale?: boolean;
  /** Fullscreen mode: renders in a full-window overlay; exit returns focus to the trigger. */
  fullscreen?: boolean;
  onFullscreenChange?: (open: boolean) => void;
  /** Bulk and range selection of bars. */
  selectable?: boolean;
  selection?: ReadonlyArray<string>;
  onSelectionChange?: (ids: Array<string>) => void;
  /** Resize handles for block end dates with validation. */
  resizeHandles?: boolean;
  /** Reorder drag-and-drop and its keyboard alternative. */
  reorderable?: boolean;
  onRowReorder?: (payload: { id: string; targetId: string; position: string }) => void;
  /** Inline add row on a selected date. */
  addRow?: boolean;
  addDate?: string | null;
  onAddRow?: (payload: { label: string; start: string; end: string; laneId: string }) => void;
  /** Horizontal infinite scroll and lazy vertical rows. */
  hasMore?: boolean;
  onLoadMore?: () => void;
  loadingMore?: boolean;
  lazyRows?: number;
  /** Sync the sidebar and timeline scroll positions and honor a row-height override. */
  scrollSync?: boolean;
  rowHeight?: number | null;
  /** Optional, and the page's: the chart renders exactly these rows, in this order. `color` is a
   *  token name and `value` is the count the legend prints after the label. */
  legend?: LegendItem[];
  /** Optional leading icons keyed by row id, rendered before the row label in the sidebar list. */
  rowIcons?: Readonly<Record<string, ReactNode>>;
  /** Optional bar/popup labels keyed by row id; the sidebar and accessible names keep the full row label. */
  barLabels?: Readonly<Record<string, string>>;
}

const ROW_HEIGHT = 'h-[var(--component-timeline-row-height)]';
/**
 * Formats a timestamp as an ISO date day string.
 * @param ms - the timestamp in milliseconds.
 * @returns the ISO date string.
 */
const isoDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

/** frappe-gantt's own four built-in view modes, by this component's zoom name. */
const VIEW_MODE: Record<Zoom, string> = { hour: 'Hour', day: 'Day', week: 'Week', month: 'Month' };
const QUARTER_MS = 7_776_000_000;

/** The package draws a task in `bar_height + padding`, and the row itself is the declared token — so the
 *  bar is a FRACTION of that token and the padding is the remainder, rather than the package's 30 / 18.
 *  Reading both off the token is what keeps the reserved skeleton and the drawn chart the same height. */
const BAR_FRACTION = 0.6;
const FALLBACK_ROW_PX = 40;
/** The contract's target floor: a `[data-part=schedule-bar]` offers no smaller a hit box. */
const MIN_TARGET_PX = 44;
const SVG_NS = 'http://www.w3.org/2000/svg';
/** The pattern that marks an overdue bar without relying on hue (WCAG 1.4.1). */
const HATCH_ID = 'gantt-overdue-hatch';

/** The package writes a task's label and its popup title through `innerHTML`, so the page's text is
 *  escaped before it is handed over and a label is never parsed as markup.
 * @param value - the raw text to escape.
 * @returns the escaped text.
 */
const escapeText = (value: string): string =>
  value.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

/** A legend `color` is a logical token name (`color.chart.series.1`) or a `--custom-property`; the same
 *  rule `Legend` resolves its own swatches by, so a key and the bar it names cannot disagree.
 * @param color - the legend color token or custom property name.
 * @returns the CSS var() expression, the raw name, or null.
 */
function tokenVar(color: string | undefined): string | null {
  const name = typeof color === 'string' ? color.trim() : '';
  if (name === '') return null;
  if (name.startsWith('--')) return `var(${name})`;
  return /^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+$/i.test(name) ? `var(--${name.replace(/\./g, '-')})` : name;
}

export const GanttChart = forwardRef<HTMLElement, GanttChartProps>(function GanttChart(
  {
    id, rows, lanes, window: timeWindow, zoom = 'day', dependencyField = 'dependsOn', todayMarker = true,
    now, status, onBarChange, onBarSelect, legend, quarterScale = false, fullscreen = false,
    onFullscreenChange, selectable = false, selection, onSelectionChange, resizeHandles = false,
    reorderable = false, onRowReorder, addRow = false, addDate = null, onAddRow, hasMore = false,
    onLoadMore, loadingMore = false, lazyRows = 0, scrollSync = false, rowHeight = null, rowIcons, barLabels, className, ...rest
  },
  ref,
) {
  const t = translatorFor('gantt-chart');
  const clock = useRef(Date.now());
  /** The today line and the overdue bars are the PAGE's clock, not the browser's: same frame, same run. */
  const today = now ?? clock.current;
  const loading = (status ?? []).includes('loading');
  const boardEmpty = rows.length === 0;
  const [selected, setSelected] = useState<string | null>(null);
  const [addedRows, setAddedRows] = useState<GRow[]>([]);
  useEffect(() => setAddedRows([]), [id]);
  const allRows = [...rows, ...addedRows];
  const [full, setFull] = useState(fullscreen);
  useEffect(() => setFull(fullscreen), [fullscreen]);
  const fullTrigger = useRef<HTMLElement | null>(null);
  const [selectedSet, setSelectedSet] = useState<ReadonlySet<string>>(() => new Set(selection ?? []));
  useEffect(() => { if (selection) setSelectedSet(new Set(selection)); }, [selection]);
  const selectAnchor = useRef<string | null>(null);
  const [lazyCount, setLazyCount] = useState(lazyRows);
  useEffect(() => setLazyCount(lazyRows), [lazyRows]);
  const [addLabel, setAddLabel] = useState('');
  const [announce, setAnnounce] = useState('');
  const loadMoreArmed = useRef(false);

  const host = useRef<HTMLDivElement | null>(null);
  const attach = useCallback((node: HTMLElement | null) => {
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as MutableRefObject<HTMLElement | null>).current = node;
  }, [ref]);

  const [width, setWidth] = useState(0);
  const [breakpoint, setBreakpoint] = useState(768);
  useEffect(() => {
    const px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-md'));
    if (Number.isFinite(px)) setBreakpoint(px);
  }, []);
  useEffect(() => {
    const el = host.current as HTMLDivElement;
    const measure = () => setWidth(el.getBoundingClientRect().width);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  /** Phone first: one lane at a time, the way the frame was built, never every lane at 320 px. */
  const narrow = width > 0 && width <= breakpoint;

  const [pickedLane, setPickedLane] = useState<string | null>(null);
  const lane = pickedLane ?? lanes[0]?.id ?? null;
  const drawn = (narrow ? allRows.filter((r) => r.laneId === lane) : allRows).slice(0, lazyRows > 0 ? lazyCount : allRows.length);

  const label = (r: GRow): string => (typeof r.label === 'string' ? r.label : r.id);
  const barLabel = (r: GRow): string => barLabels?.[r.id] ?? label(r);
  const rowOf = (barId: string): GRow | undefined =>
    allRows.find((r) => r.id === barId) ?? allRows.find((r) => r.id.replaceAll(' ', '_') === barId);
  /** The record a bar stands for, in the shape this library's other charts hand over. */
  const recordRef = (r: GRow): RecordRef => ({
    id: r.id, kind: 'record', label: label(r),
    href: typeof r.href === 'string' ? r.href : null,
    actor: lanes.find((l) => l.id === r.laneId) ?? null,
    deadline: null, state: typeof r.state === 'string' ? r.state : null, stale: false,
  });
  /** The series token a lane's bar wears — the SAME token its legend entry swatches, matched by name,
   *  so the key and the drawing cannot disagree about which colour is which lane. */
  const laneColor = (laneId: string | null | undefined): string | null => {
    const own = lanes.find((l) => l.id === laneId);
    const entry = legend?.find((e) => e.label === own?.name);
    return tokenVar(entry?.color);
  };

  /** The page's rows as the package's tasks. The package mutates what it is given, so it gets a fresh
   *  set on every build and `rows` is never rewritten. */
  const tasks = drawn.map((r) => ({
    id: r.id,
    name: escapeText(barLabel(r)),
    start: isoDay(toMs(r.start)),
    end: isoDay(toMs(r.end)),
    dependencies: (Array.isArray(r[dependencyField]) ? (r[dependencyField] as Array<unknown>) : [])
      .filter((dep): dep is string => typeof dep === 'string'),
    ...(isOverdue(r, today) ? { custom_class: 'gantt-bar-overdue' } : {}),
  }));
  /** The chart is rebuilt when the drawn plan changes — never on a re-render that carries the same one. */
  const plan = JSON.stringify({ tasks, lanes });

  // Handlers read through a ref so inline page callbacks do not rebuild the chart.
  const emits = useRef<{
    change: (row: GRow, start: number, end: number) => void;
    select: (record: RecordRef) => void;
    reorder: (id: string, targetId: string, position: string) => void;
    loadMore: () => void;
  } | null>(null);
  useEffect(() => {
    emits.current = {
      change: (row, start, end) => onBarChange?.({ id: row.id, start: fromMs(start, row.start), end: fromMs(end, row.end) }),
      select: (record) => {
        setSelected(record.id);
        onBarSelect?.(record);
      },
      reorder: (sourceId, targetId, position) => onRowReorder?.({ id: sourceId, targetId, position }),
      loadMore: () => onLoadMore?.(),
    };
  });

  useEffect(() => {
    const el = host.current as HTMLDivElement;
    el.replaceChildren();
    // A plan with nothing drawn is the empty state; the chart is not built.
    if (loading || tasks.length === 0) return;

    // Read the row height token off the frame so skeleton and chart match.
    const rowPx = rowHeight ?? (parseFloat(getComputedStyle(el).getPropertyValue('--component-timeline-row-height')) || FALLBACK_ROW_PX);
    const barPx = Math.round(rowPx * BAR_FRACTION);

    // frappe-gantt draws every mark; this component computes no coordinates.
    new Gantt(el, tasks, {
      view_mode: quarterScale ? 'Month' : VIEW_MODE[zoom],
      bar_height: barPx,
      padding: rowPx - barPx,
      infinite_padding: true,
      scroll_to: 'start',
      // Drag emits the moved bar; the plan is the page's, and progress is off.
      readonly_progress: true,
      move_dependencies: false,
      today_button: false,
      view_mode_select: false,
      on_date_change: (task, start, end) => {
        const row = rowOf(String(task.id));
        if (row) emits.current!.change(row, +start, +end);
      },
      on_click: (task) => {
        const row = rowOf(String(task.id));
        if (row) emits.current!.select(recordRef(row));
      },
    });

    // Name contract parts onto the package DOM; nothing is drawn or moved here.
    const mark = (selector: string, part: string): void => {
      el.querySelector(selector)?.setAttribute('data-part', part);
    };
    mark('.gantt-container', 'grid');
    mark('.grid-header', 'axis');
    mark('.current-highlight', 'marker');
    mark('.popup-wrapper', 'inspector');
    mark('g.arrow', 'edge');
    // Grid role rides the package svg; root and container hold non-row parts.
    el.querySelector('svg')?.setAttribute('role', 'grid');
    // Each lane row travels into place; its bar pops in with it.
    Array.from(el.querySelectorAll('.grid-row')).forEach((row, i) => {
      row.setAttribute('data-part', 'row');
      row.classList.add('ds-row-enter');
      (row as HTMLElement).style.setProperty('--i', String(Math.min(i, 8)));
    });

    // Overdue adds a hatch pattern, a drawing difference beyond hue.
    const svg = el.querySelector('svg') as SVGSVGElement | null;
    if (svg && drawn.some((r) => isOverdue(r, today)) && svg.querySelector(`#${HATCH_ID}`) === null) {
      const defs = document.createElementNS(SVG_NS, 'defs');
      const pattern = document.createElementNS(SVG_NS, 'pattern');
      pattern.setAttribute('id', HATCH_ID);
      pattern.setAttribute('patternUnits', 'userSpaceOnUse');
      pattern.setAttribute('width', '7');
      pattern.setAttribute('height', '7');
      pattern.setAttribute('patternTransform', 'rotate(45)');
      const slash = document.createElementNS(SVG_NS, 'line');
      slash.setAttribute('x1', '0');
      slash.setAttribute('y1', '0');
      slash.setAttribute('x2', '0');
      slash.setAttribute('y2', '7');
      slash.setAttribute('stroke', 'var(--color-text-on-brand)');
      slash.setAttribute('stroke-width', '2');
      pattern.appendChild(slash);
      defs.appendChild(pattern);
      svg.appendChild(defs);
    }

    Array.from(el.querySelectorAll<SVGGElement>('g.bar-wrapper')).forEach((wrapper, i) => {
      const barId = wrapper.getAttribute('data-id') ?? '';
      const row = rowOf(barId);
      const overdue = row !== undefined && isOverdue(row, today);
      wrapper.classList.add('ds-flag-pop');
      (wrapper as unknown as HTMLElement).style.setProperty('--i', String(Math.min(i, 8)));
      wrapper.setAttribute('data-part', 'schedule-bar');
      wrapper.setAttribute('data-bar-id', barId);
      // A bar states label, start, end; overdue also says so in its label.
      if (row) {
        const name = `${label(row)} — ${isoDay(toMs(row.start))} to ${isoDay(toMs(row.end))}`;
        wrapper.setAttribute('aria-label', overdue ? `${name}, overdue` : name);
      }
      // Label is authored from page rows, never a literal from the frame.
      wrapper.setAttribute('data-part-label', '');
      // The band is one grid row; the bar rect is its gridcell.
      wrapper.setAttribute('role', 'row');
      wrapper.setAttribute('tabindex', '0');

      const bar = wrapper.querySelector<SVGRectElement>('rect.bar');
      if (bar) {
        // The bar rect is the row's gridcell -- the one cell of a one-cell row.
        bar.setAttribute('role', 'gridcell');
        // Lane series token matches its legend swatch; overdue keeps overdue ink.
        const series = overdue ? null : laneColor(row?.laneId);
        if (series) bar.style.fill = series;
        const bb = bar.getBBox();
        const group = wrapper.querySelector('g.bar-group') ?? wrapper;
        if (overdue && bb.width > 0 && bb.height > 0) {
          const hatch = document.createElementNS(SVG_NS, 'rect');
          hatch.setAttribute('x', String(bb.x));
          hatch.setAttribute('y', String(bb.y));
          hatch.setAttribute('width', String(bb.width));
          hatch.setAttribute('height', String(bb.height));
          hatch.setAttribute('rx', bar.getAttribute('rx') ?? '0');
          hatch.setAttribute('fill', `url(#${HATCH_ID})`);
          hatch.setAttribute('pointer-events', 'none');
          group.appendChild(hatch);
        }
        // Transparent overlay carries the 44px target over a shorter bar.
        const hitH = Math.max(MIN_TARGET_PX, bb.height);
        const hit = document.createElementNS(SVG_NS, 'rect');
        hit.setAttribute('x', String(bb.x));
        hit.setAttribute('y', String(bb.y - (hitH - bb.height) / 2));
        hit.setAttribute('width', String(bb.width));
        hit.setAttribute('height', String(hitH));
        hit.setAttribute('fill', 'transparent');
        hit.setAttribute('pointer-events', 'all');
        group.appendChild(hit);
      }
    });

    // Reorder drag-and-drop rides the drawn bars when enabled.
    if (reorderable) {
      Array.from(el.querySelectorAll<SVGGElement>('g.bar-wrapper')).forEach((wrapper) => {
        wrapper.setAttribute('draggable', 'true');
        wrapper.addEventListener('dragstart', (event) => {
          const id = wrapper.getAttribute('data-bar-id') ?? '';
          try { (event as DragEvent).dataTransfer?.setData('text/plain', id); } catch { /* jsdom */ }
        });
        wrapper.addEventListener('dragover', (event) => { event.preventDefault(); });
        wrapper.addEventListener('drop', (event) => {
          event.preventDefault();
          const target = wrapper.getAttribute('data-bar-id') ?? '';
          let source = '';
          try { source = (event as DragEvent).dataTransfer?.getData('text/plain') ?? ''; } catch { source = ''; }
          if (source === '' || source === target) return;
          const rect = wrapper.getBoundingClientRect();
          const position = rect.height > 0 && (event as DragEvent).clientY < rect.top + rect.height / 2 ? 'above' : 'below';
          emits.current?.reorder(source, target, position);
        });
      });
    }

    // Sidebar/timeline scroll sync and horizontal infinite scroll.
    const container = el.querySelector<HTMLElement>('.gantt-container');
    const onScroll = (): void => {
      if (scrollSync) {
        const side = el.parentElement?.querySelector<HTMLElement>('[data-part="sidebar"]');
        if (side && Math.abs(side.scrollTop - (container?.scrollTop ?? 0)) > 1) side.scrollTop = container?.scrollTop ?? 0;
      }
      if (hasMore && !loadMoreArmed.current && container) {
        const edge = container.scrollWidth - (container.scrollLeft + container.clientWidth);
        if (edge <= 48) {
          loadMoreArmed.current = true;
          emits.current?.loadMore();
        }
      }
    };
    container?.addEventListener('scroll', onScroll);
    return () => {
      container?.removeEventListener('scroll', onScroll);
      el.replaceChildren();
    };
  }, [plan, zoom, loading, quarterScale, rowHeight, reorderable, scrollSync, hasMore, lazyCount, lazyRows]);

  // Reflect the bulk/range selection on the drawn bars for assistive tech and styling.
  useEffect(() => {
    const el = host.current as HTMLDivElement | null;
    if (el === null) return;
    el.querySelectorAll<SVGGElement>('g.bar-wrapper').forEach((wrapper) => {
      const id = wrapper.getAttribute('data-bar-id') ?? '';
      const on = selectedSet.has(id);
      wrapper.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) wrapper.setAttribute('data-selected', 'true'); else wrapper.removeAttribute('data-selected');
    });
  }, [selectedSet, plan]);

  /** The inspector a selected bar opens: a dialog while it is open, focus moved into it. */
  useEffect(() => {
    const el = host.current as HTMLDivElement;
    const popup = el.querySelector<HTMLElement>('.popup-wrapper');
    if (popup === null) return;
    if (selected !== null && !popup.classList.contains('hide')) {
      const row = rows.find((r) => r.id === selected);
      popup.setAttribute('role', 'dialog');
      popup.setAttribute('aria-modal', 'true');
      if (row) popup.setAttribute('aria-label', label(row));
      if (!popup.hasAttribute('tabindex')) popup.setAttribute('tabindex', '-1');
      popup.focus();
    } else {
      popup.removeAttribute('role');
      popup.removeAttribute('aria-modal');
    }
  }, [selected]);

  /** Close the inspector and hand focus back to the bar it opened from. */
  const closeInspector = (bar: HTMLElement | null): void => {
    host.current?.querySelector('.popup-wrapper')?.classList.add('hide');
    setSelected(null);
    bar?.focus();
  };

  const applySelection = (next: ReadonlySet<string>): void => {
    setSelectedSet(next);
    onSelectionChange?.([...next]);
  };
  const selectBar = (barId: string, shift: boolean): void => {
    if (!selectable) return;
    if (shift && selectAnchor.current !== null) {
      const ids = drawn.map((r) => r.id);
      const a = ids.indexOf(selectAnchor.current);
      const b = ids.indexOf(barId);
      if (a >= 0 && b >= 0) {
        const [lo, hi] = a < b ? [a, b] : [b, a];
        const next = new Set(selectedSet);
        ids.slice(lo, hi + 1).forEach((id) => next.add(id));
        applySelection(next);
        return;
      }
    }
    const next = new Set(selectedSet);
    if (next.has(barId)) next.delete(barId); else next.add(barId);
    selectAnchor.current = barId;
    applySelection(next);
  };
  const resizeEnd = (row: GRow, newEndMs: number): void => {
    const startMs = toMs(row.start);
    if (!Number.isFinite(newEndMs) || newEndMs < startMs) {
      setAnnounce(t('resizeRejected', { label: label(row) }));
      return;
    }
    emits.current?.change(row, startMs, newEndMs);
    setAnnounce(t('resized', { label: label(row), date: isoDay(newEndMs) }));
  };
  const addRowLocal = (text: string, start: string, end: string, laneId: string): void => {
    setAddedRows((prev) => [...prev, { id: `${id}-row-${Date.now()}`, label: text, start, end, laneId }]);
  };
  const submitAdd = (e: FormEvent): void => {
    e.preventDefault();
    const text = addLabel.trim();
    if (text === '') return;
    const day = addDate ?? isoDay(today);
    const end = isoDay(toMs(day) + 86_400_000);
    const laneId = lanes[0]?.id ?? '';
    addRowLocal(text, day, end, laneId);
    setAddLabel('');
    setAnnounce(t('added', { label: text, date: day }));
    onAddRow?.({ label: text, start: day, end, laneId });
  };

  /** The contract's keyboard map, read on the bars the package drew. */
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>): void => {
    const bar = (e.target as Element).closest('[data-part="schedule-bar"]') as HTMLElement | null;
    if (bar === null) return;
    const row = rowOf(bar.getAttribute('data-bar-id') ?? '');
    const unit = quarterScale ? QUARTER_MS : UNIT_MS[zoom];
    if (e.key === ' ' || e.key === 'Space') {
      if (!selectable) return;
      e.preventDefault();
      const barId = bar.getAttribute('data-bar-id') ?? '';
      selectBar(barId, e.shiftKey);
      return;
    }
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && reorderable) {
      e.preventDefault();
      const target = rowOf(bar.getAttribute('data-bar-id') ?? '');
      if (!target) return;
      const ids = drawn.map((r) => r.id);
      const at = ids.indexOf(target.id);
      const neighbour = drawn[at + (e.key === 'ArrowDown' ? 1 : -1)];
      if (neighbour) {
        emits.current?.reorder(target.id, neighbour.id, e.key === 'ArrowDown' ? 'below' : 'above');
        setAnnounce(t('reordered', { label: label(target), target: label(neighbour) }));
      }
      return;
    }
    if (e.key === 'Enter') {
      // The package's own path: a mouseup opens its popup, a click emits the selection.
      e.preventDefault();
      bar.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
      bar.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      return;
    }
    if (e.key === 'Escape') {
      if (selected === null) return;
      e.preventDefault();
      closeInspector(bar);
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const right = e.key === 'ArrowRight';
      // Arrows move the selected bar one zoom step; focus moves only with no selection.
      const target = (selected !== null ? rows.find((r) => r.id === selected) : undefined) ?? row;
      if (e.shiftKey) {
        // Shift extends the start left or the end right by one step.
        if (!target) return;
        emits.current!.change(
          target,
          right ? toMs(target.start) : toMs(target.start) - unit,
          right ? toMs(target.end) + unit : toMs(target.end),
        );
        return;
      }
      if (selected !== null && target) {
        // The selected bar moves whole: both ends travel one zoom step together.
        const d = right ? unit : -unit;
        emits.current!.change(target, toMs(target.start) + d, toMs(target.end) + d);
        return;
      }
      const all = Array.from((host.current as HTMLDivElement).querySelectorAll<HTMLElement>('[data-part="schedule-bar"]'));
      const i = all.indexOf(bar);
      all[Math.min(all.length - 1, Math.max(0, i + (right ? 1 : -1)))]?.focus();
    }
  };

  const states = [
    selected !== null || selectedSet.size > 0 ? 'selected' : null,
    // The resting plan is expanded: no lane folds while every lane draws.
    lanes.length > 0 ? 'expanded' : null,
    allRows.some((r) => isOverdue(r, today)) ? 'overdue' : null,
    allRows.length === 0 ? 'empty' : null,
    loading ? 'loading' : null,
    full ? 'fullscreen' : null,
    loadingMore ? 'loading-more' : null,
  ].filter((state): state is string => state !== null);

  return (
    <section
      {...rest}
      ref={attach}
      id={id}
      // Root is a named region; the grid role rides the drawn chart surface.
      role="region"
      aria-label={id}
      data-ui="gantt-chart"
      data-part="root"
      data-zoom={quarterScale ? 'quarter' : zoom}
      data-today={todayMarker ? undefined : 'off'}
      data-state={states.join(' ')}
      aria-busy={loading ? 'true' : undefined}
      className={`flex w-full min-w-0 flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised text-text-body shadow-sm motion-safe:transition-colors motion-safe:[animation:ds-row-enter_var(--duration-aggressive)_var(--easing-standard)_backwards] ${full ? 'fixed inset-0 z-[var(--layer-overlay)] p-3' : ''} ${className ?? ''}`}
    >
      <div data-part="header" className={narrow ? 'flex w-full flex-wrap items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default p-2' : 'contents'}>
        <div data-part="narrow-select" className={narrow ? 'flex min-w-0 flex-1' : 'hidden'}>
          {/* Phone frame picks the lane; the lane is the row set passed. */}
          {/* Empty plan has no lane to pick; skip select to keep empty note. */}
          {narrow && !boardEmpty && (
            <InputSelect
              filter="none"
              aria-label={t('lane')}
              options={lanes.map((l) => ({ value: l.id, label: l.name }))}
              value={lane ?? null}
              onChange={(next) => setPickedLane(typeof next === 'string' ? next : null)}
              className="w-full!"
            />
          )}
        </div>
        <div className="ms-auto flex flex-wrap items-center gap-1">
          {quarterScale && (
            <div data-part="tick-row" className="flex flex-wrap items-center gap-1">
              {[0, 1, 2, 3].map((q) => (
                <span key={q} data-part="tick" className="rounded-sm bg-surface-hover px-2 text-caption text-text-body">{t('quarter', { quarter: q + 1 })}</span>
              ))}
            </div>
          )}
          <button
            type="button"
            ref={(node) => { fullTrigger.current = node; }}
            data-part="fullscreen-toggle"
            aria-pressed={full}
            onClick={() => {
              const next = !full;
              setFull(next);
              onFullscreenChange?.(next);
              if (!next) fullTrigger.current?.focus();
            }}
            className={`inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring`}
          >
            {full ? t('exitFullscreen') : t('fullscreen')}
          </button>
        </div>
      </div>

      {addRow && (
        <form data-part="add-row" onSubmit={submitAdd} className="flex flex-wrap items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default p-2">
          <input
            data-part="add-row-input"
            aria-label={t('addRowLabel')}
            value={addLabel}
            placeholder={t('addRowPlaceholder')}
            onChange={(e) => setAddLabel(e.target.value)}
            className="inline-flex min-h-[var(--component-field-height)] min-w-[8rem] flex-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body text-text-body"
          />
          <span className="text-caption text-text-muted">{addDate ?? isoDay(today)}</span>
          <button
            type="submit"
            data-part="add-row-submit"
            className="inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md bg-surface-brand px-2 text-caption text-text-on-brand"
          >
            {t('add')}
          </button>
        </form>
      )}

      {(scrollSync || rowIcons !== undefined) && (
        <div data-part="sidebar" aria-label={t('rows')} className="max-h-[12rem] overflow-y-auto rounded-sm border-[length:var(--border-width-hairline)] border-border-default p-1">
          {drawn.map((r) => (
            <span key={r.id} className="block truncate text-caption text-text-body">
              {rowIcons?.[r.id] ? <span className="me-1 inline-flex items-center align-middle">{rowIcons[r.id]}</span> : null}
              {label(r)}
            </span>
          ))}
        </div>
      )}

      {loading && (
        <div aria-hidden="true" className="flex flex-col gap-1 p-2">
          {/* One skeleton row per scheduled record matches the frame shape. */}
          {Array.from({ length: Math.max(1, rows.length) }).map((_, i) => (
            <span key={i} data-part="skeleton" className={`block w-full rounded-sm bg-[color:color-mix(in_srgb,var(--color-surface-sunken)_calc(var(--opacity-surface-faint)*100%),transparent)] ${ROW_HEIGHT} ds-pulse`} />
          ))}
        </div>
      )}

      {/* frappe-gantt draws its svg here; key events read the drawn bars. */}
      <div
        ref={host}
        hidden={loading}
        onKeyDown={onKeyDown}
        onClick={(e) => {
          if (!selectable) return;
          const bar = (e.target as Element).closest('[data-part="schedule-bar"]');
          if (bar === null) return;
          selectBar(bar.getAttribute('data-bar-id') ?? '', e.shiftKey);
        }}
        className="relative w-full min-w-0"
      />

      {resizeHandles && (
        <div data-part="resize-layer" className="flex flex-wrap items-center gap-1 p-1">
          {drawn.map((r) => (
            <button
              key={r.id}
              type="button"
              data-part="resize-handle"
              data-bar-id={r.id}
              aria-label={t('resizeHandle', { label: label(r) })}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                e.preventDefault();
                const unit = quarterScale ? QUARTER_MS : UNIT_MS[zoom];
                resizeEnd(r, toMs(r.end) + (e.key === 'ArrowRight' ? unit : -unit));
              }}
              onPointerDown={(e) => {
                const startX = e.clientX;
                const originEnd = toMs(r.end);
                const span = toMs(timeWindow.end) - toMs(timeWindow.start);
                const pxWidth = host.current?.getBoundingClientRect().width || 600;
                const move = (ev: PointerEvent): void => {
                  const deltaMs = ((ev.clientX - startX) / Math.max(1, pxWidth)) * span;
                  resizeEnd(r, originEnd + deltaMs);
                };
                const up = (): void => {
                  window.removeEventListener('pointermove', move);
                  window.removeEventListener('pointerup', up);
                };
                window.addEventListener('pointermove', move);
                window.addEventListener('pointerup', up);
              }}
              className="inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-ew-resize items-center justify-center rounded-sm border-[length:var(--border-width-hairline)] border-border-default px-1 text-caption text-text-muted"
            >
              ↔
            </button>
          ))}
        </div>
      )}

      {(hasMore || (lazyRows > 0 && allRows.length > lazyCount)) && (
        <div className="flex flex-wrap items-center gap-2 p-1">
          {lazyRows > 0 && allRows.length > lazyCount && (
            <button
              type="button"
              data-part="lazy-more"
              onClick={() => setLazyCount((n) => n + lazyRows)}
              className="inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body"
            >
              {t('showMore', { count: allRows.length - lazyCount })}
            </button>
          )}
          {hasMore && (
            <button
              type="button"
              data-part="load-more"
              disabled={loadingMore}
              onClick={() => onLoadMore?.()}
              className="inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body"
            >
              {loadingMore ? t('loadingMore') : t('loadMore')}
            </button>
          )}
        </div>
      )}

      <span data-part="status" role="status" aria-live="polite" className="sr-only">{announce}</span>

      <div
        data-part="empty"
        {...(boardEmpty && !loading ? { role: 'status' } : {})}
        hidden={!boardEmpty || loading}
        data-text="wrap"
        className="ds-field-enter p-3 text-body text-text-muted"
      >
        {t('empty')}
      </div>

      {/* The page supplies the legend; the shared Legend component renders it. */}
      {legend && legend.length > 0 ? <Legend items={legend} /> : null}
    </section>
  );
});
