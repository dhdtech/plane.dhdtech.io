/** List component rendering plain, grouped, virtualised or selectable rows. */
import { forwardRef, useCallback, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { EmptyState } from '../empty-state/EmptyState';
import { useTranslator } from '../messages';
import type { Item } from '../types';

export interface ListRow extends Item {
  /** The end of the row: a status badge or another short, non-interactive mark. A selected row that has one
   *  carries a bar on its start edge instead of the tick, which would read as part of the badge. */
  trailing?: ReactNode;
}

export interface ListProps extends Omit<HTMLAttributes<HTMLUListElement>, 'onChange'> {
  items?: Array<ListRow>;
  dividers?: boolean;
  grouped?: boolean;
  selectable?: boolean;
  /** The selected row, owned by the page; `null` selects none. Unset, the list keeps its own selection. */
  value?: string | null;
  /** Every row takes part in the page's own flow, at any count: the surface around the list scrolls, not the list. */
  flow?: boolean;
  onChange?: (id: string) => void;
}

/** Above this many rows the list virtualises; below it, every row is a real node. */
const VIRTUAL_THRESHOLD = 50;
/** Only the virtualizer's first-pass guess: every mounted band is measured, so this never places a row. */
const ROW_ESTIMATE = 44;

type Band = { kind: 'group'; name: string; key: string } | { kind: 'item'; item: ListRow; index: number } | { kind: 'separator'; key: string };

/**
 * Groups are runs of adjacent rows sharing a `subtitle`; a row without one renders ungrouped. The band's text
 * is the page's own string, never copy the component makes up. A header is keyed by its POSITION, not its
 * name, so two non-adjacent runs of the same subtitle stay two distinct bands. Separators and headers are
 * bands too, so the virtualised branch renders them exactly as the plain one does.
 *
 * @param items - Rows to lay out.
 * @param grouped - Whether adjacent subtitles form group bands.
 * @param dividers - Whether separator bands are inserted.
 * @returns The ordered band list.
 */
function bandsOf(items: Array<ListRow>, grouped: boolean, dividers: boolean): Array<Band> {
  const bands: Array<Band> = [];
  let name: string | null = null;
  let seq = 0;
  items.forEach((item, index) => {
    if (grouped) {
      const next = item.subtitle ?? null;
      if (next !== name) {
        name = next;
        if (next) bands.push({ kind: 'group', name: next, key: `group-${seq++}` });
      }
    }
    bands.push({ kind: 'item', item, index });
    if (dividers && index < items.length - 1) bands.push({ kind: 'separator', key: `sep-${item.id}` });
  });
  return bands;
}

export const List = forwardRef<HTMLUListElement, ListProps>(function List(
  { items = [], dividers = false, grouped = false, selectable = false, value, flow = false, onChange, className, ...rest },
  ref,
) {
  const listRef = useRef<HTMLUListElement | null>(null);
  // The empty frame's copy is the catalogue's list.empty, never a literal.
  const t = useTranslator('list');
  const rowRefs = useRef(new Map<string, HTMLLIElement>());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [ownSelectedId, setSelectedId] = useState<string | null>(null);
  const selectedId = value === undefined ? ownSelectedId : value;

  // The page shows this row's record, so neither the pointer nor the focus repaints it.
  const keepsFill = (id: string) => value !== undefined && value === id;

  const virtual = !flow && items.length > VIRTUAL_THRESHOLD;
  // Virtualise over bands: group headers and separators are rows too.
  const bands = useMemo(() => bandsOf(items, grouped, dividers), [items, grouped, dividers]);

  const rowVirtualizer = useVirtualizer({
    count: bands.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => ROW_ESTIMATE,
    overscan: 6,
    enabled: virtual,
  });

  const reachable = useMemo(() => items.filter((item) => !item.disabled), [items]);
  // A filtered-out row cannot hold the tab stop, or none could be reached.
  const rollover = [activeId, value].find((id) => id && reachable.some((item) => item.id === id)) ?? reachable[0]?.id ?? null;

  const attach = useCallback((id: string, node: HTMLLIElement | null) => {
    if (node) rowRefs.current.set(id, node);
    else rowRefs.current.delete(id);
  }, []);

  const activate = useCallback(
    (item: ListRow) => {
      if (item.disabled) return;
      setSelectedId(item.id);
      onChange?.(item.id);
    },
    [onChange],
  );

  /** The rollover: Arrow moves it, Enter and Space activate it. It is the row, never the whole list. */
  const move = useCallback(
    (delta: number | 'first' | 'last') => {
      if (!reachable.length) return;
      // The key starts where the reader is; the first Arrow lands on the first row.
      const current = activeId === null ? -1 : reachable.findIndex((item) => item.id === activeId);
      const base = current < 0 ? (delta === -1 ? reachable.length : -1) : current;
      const next =
        delta === 'first' ? 0 : delta === 'last' ? reachable.length - 1 : Math.min(Math.max(base + delta, 0), reachable.length - 1);
      const item = reachable[next]!;
      setActiveId(item.id);
      rowRefs.current.get(item.id)?.focus();
    },
    [activeId, reachable],
  );

  const onKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    const rolloverItem = items.find((item) => item.id === rollover);
    const handlers: Record<string, () => void> = {
      ArrowDown: () => move(1),
      ArrowUp: () => move(-1),
      Home: () => move('first'),
      End: () => move('last'),
      Enter: () => rolloverItem && activate(rolloverItem),
      ' ': () => rolloverItem && activate(rolloverItem),
    };
    const handler = handlers[event.key];
    if (!handler) return;
    event.preventDefault();
    handler();
  };

  const stateOf = (item: ListRow): string | undefined => {
    const list = [
      selectable && selectedId === item.id ? 'selected' : null,
      activeId === item.id ? 'active' : null,
      item.disabled ? 'disabled' : null,
    ].filter(Boolean);
    return list.length ? list.join(' ') : undefined;
  };

  /**
   * `enter` is the row's own index in the plain branch, where the stagger runs; the virtual branch places
   * rows by transform and passes no index, so a virtualised row never animates in from a stale offset.
   */
  const row = (item: ListRow, style?: CSSProperties, enterIndex?: number, virtualIndex?: number) => (
    <li
      key={item.id}
      ref={(node: HTMLLIElement | null) => {
        attach(item.id, node);
        // A mounted row reports its height; the estimate seeds the first pass.
        if (node && virtual) rowVirtualizer.measureElement(node);
      }}
      data-index={virtualIndex}
      data-part="item"
      data-state={stateOf(item)}
      style={enterIndex === undefined ? style : ({ ...(style ?? {}), '--i': Math.min(enterIndex, 8) } as CSSProperties)}
      {...(selectable
        ? {
            role: 'option' as const,
            'aria-selected': selectedId === item.id,
          }
        : {})}
      aria-disabled={item.disabled || undefined}
      // The row carries the tab stop in both modes, so AT focus can reach it.
      tabIndex={rollover === item.id ? 0 : -1}
      className={`relative flex w-full min-h-[var(--component-field-height)] cursor-pointer items-center gap-3 px-3 py-2 whitespace-normal break-words ${keepsFill(item.id) ? '' : 'hover:bg-surface-hover'} active:bg-surface-pressed focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-inset ${
        // The muted token alone carries "disabled": dimming the row as well drops its text under 4.5:1.
        item.disabled ? 'cursor-not-allowed text-text-muted' : 'text-text-body'
      } ${selectable && selectedId === item.id ? 'bg-surface-selected' : ''} ${activeId === item.id && !keepsFill(item.id) ? 'bg-surface-hover' : ''}${enterIndex !== undefined ? ' ds-row-enter motion-safe:active:[animation:ds-row-confirm_var(--duration-base)_var(--easing-standard)_both]' : ''}`}
      onFocus={() => setActiveId(item.id)}
      onClick={() => activate(item)}
    >
      {item.avatar ? (
        <img data-part="icon" src={item.avatar} alt="" aria-hidden="true" className="size-[var(--icon-size-lg)] shrink-0 rounded-full object-cover ds-flag-pop" />
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col">
        {/* Primary line outranks secondary in type scale, not only colour. */}
        <span className="min-w-0 text-body [overflow-wrap:anywhere]" title={item.title}>
          {item.title}
        </span>
        {item.subtitle && !grouped ? (
          <span className={`min-w-0 text-caption text-text-muted ${item.trailing != null ? 'truncate' : '[overflow-wrap:anywhere]'}`} title={item.subtitle}>
            {item.subtitle}
          </span>
        ) : null}
      </span>
      {item.trailing == null ? (
        <span data-part="indicator" aria-hidden="true" className="shrink-0 whitespace-nowrap text-caption text-text-body">
          {selectable && selectedId === item.id ? <span className="ds-check-pop inline-block">✓</span> : ''}
        </span>
      ) : (
        <>
          {selectable && selectedId === item.id ? (
            <span
              data-part="indicator"
              aria-hidden="true"
              className="absolute inset-y-0 start-0 border-s-[length:var(--component-nav-row-current-bar)] border-surface-brand"
            />
          ) : null}
          <span data-part="trailing" className="shrink-0">
            {item.trailing}
          </span>
        </>
      )}
    </li>
  );

  const band = (entry: Band, style?: CSSProperties, virtualIndex?: number) => {
    if (entry.kind === 'group') {
      return (
        <li
          key={entry.key}
          data-part="group"
          // In a listbox a li is an implicit listitem; group is the legal child.
          {...(selectable ? { role: 'group' as const, 'aria-label': entry.name } : {})}
          style={style}
          data-index={virtualIndex}
          ref={virtualIndex === undefined ? undefined : (node: HTMLLIElement | null) => { if (node) rowVirtualizer.measureElement(node); }}
          className="sticky top-0 z-[var(--layer-sticky)] w-full truncate bg-surface-raised px-3 py-2 text-caption font-semibold text-text-heading ds-list-enter"
          title={entry.name}
        >
          {entry.name}
        </li>
      );
    }
    if (entry.kind === 'separator') {
      return (
        <li
          key={entry.key}
          data-part="separator"
          role="presentation"
          aria-hidden="true"
          style={style}
          data-index={virtualIndex}
          ref={virtualIndex === undefined ? undefined : (node: HTMLLIElement | null) => { if (node) rowVirtualizer.measureElement(node); }}
          className="w-full border-b-[length:var(--border-width-hairline)] border-border-default ds-active-wash"
        />
      );
    }
    return row(entry.item, style, virtualIndex === undefined ? entry.index : undefined, virtualIndex);
  };

  const empty = items.length === 0;

  return (
    <ul
      {...rest}
      ref={(node) => {
        listRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as React.RefObject<HTMLUListElement | null>).current = node;
      }}
      data-ui="list"
      data-part="root"
      data-state={empty ? 'empty' : undefined}
      role={selectable ? 'listbox' : 'list'}
      // A selectable list roves the tab stop on the option; a plain one is the target.
      tabIndex={selectable ? -1 : 0}
      onKeyDown={onKeyDown}
      className={`relative flex w-full flex-col ds-suspends focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ${virtual ? 'overflow-y-auto' : ''} ${className ?? ''}`}
      style={virtual ? { height: 'var(--component-list-max-height)' } : undefined}
    >
      {empty ? (
        // EmptyState copy from list.empty; li carries a parent-permitted role.
        <li data-part="empty" {...(selectable ? { role: 'group' as const } : {})} className="w-full">
          <EmptyState title={t('empty')} />
        </li>
      ) : virtual ? (
        rowVirtualizer.getVirtualItems().map((virtualRow) => {
          const entry = bands[virtualRow.index];
          if (!entry) return null;
          return band(
            entry,
            {
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              transform: `translateY(${virtualRow.start}px)`,
            },
            virtualRow.index,
          );
        })
      ) : (
        bands.map((entry) => band(entry))
      )}
    </ul>
  );
});
