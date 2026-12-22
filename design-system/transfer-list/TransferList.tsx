/** Transfer list component partitioning items between available and assigned panes. */
import { forwardRef, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Plus, Minus } from 'lucide-react';
// Import parts from their own files; the barrel would graph all components.
import { IconButton } from '../icon-button/IconButton';
import { InputSearch } from '../input-search/InputSearch';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import { filterItems } from '../core/transfer-list/core';
import { translatorFor } from '../messages';
import type { TransferItem } from '../types';

export interface TransferListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  available?: TransferItem[];
  assigned?: TransferItem[];
  disabled?: boolean;
  phone?: boolean;
  onChange?: (assignedIds: string[]) => void;
}

type Side = 'available' | 'assigned';

const ROOT = 'flex w-full flex-col gap-3 sm:flex-row sm:items-stretch ds-suspends';
const PANE = 'flex min-w-0 flex-1 flex-col gap-2 rounded-lg border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2 shadow-sm ds-row-enter motion-safe:hover:ring-[length:var(--focus-ring-width)] motion-safe:hover:ring-focus-ring';
const LIST = 'm-0 flex max-h-[var(--component-list-max-height)] list-none flex-col gap-1 overflow-y-auto overscroll-contain p-0';
const ITEM =
  'group flex min-h-[var(--component-social-height)] cursor-pointer select-none items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-transparent px-3 py-2 ' +
  'text-body text-text-body transition-colors duration-fast ease-standard  motion-safe:active:scale-[var(--motion-press-scale)] ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-raised aria-selected:border-border-strong aria-selected:bg-surface-selected aria-selected:font-semibold';

export const TransferList = forwardRef<HTMLDivElement, TransferListProps>(function TransferList(
  { available = [], assigned = [], disabled = false, phone = false, onChange, className, style, ...rest },
  ref,
) {
  const t = translatorFor('transfer-list');
  // Single-pane mode comes only from the phone prop; viewport never overrides it.
  const single = phone;

  const [query, setQuery] = useState<Record<Side, string>>({ available: '', assigned: '' });
  const [selected, setSelected] = useState<string[]>([]);
  const [rollover, setRollover] = useState<Record<Side, number>>({ available: 0, assigned: 0 });
  const [side, setSide] = useState<Side>('available');
  // Bumped on every move so rows re-key and replay staggered arrival motion.
  const [moveSeq, setMoveSeq] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);

  // Component owns the partition; onChange returns the full assigned id list.
  const [sides, setSides] = useState<Record<Side, TransferItem[]>>(() => ({ available, assigned }));
  const seeded = useRef({ available, assigned });
  if (seeded.current.available !== available || seeded.current.assigned !== assigned) {
    seeded.current = { available, assigned };
    setSides({ available, assigned });
  }

  const labelOf = (id: string) => [...sides.available, ...sides.assigned].find((i) => i.id === id)!.label;
  // Filtering uses core filterItems per side; refining one leaves the other intact.
  const shown: Record<Side, TransferItem[]> = {
    available: filterItems(sides.available, query.available),
    assigned: filterItems(sides.assigned, query.assigned),
  };

  /** One partition: a move takes the ids out of one side and into the other, keeping each side's order. */
  const moveTo = (ids: string[], target: Side) => {
    const moving = new Set(ids.filter(Boolean));
    if (disabled || moving.size === 0) return;
    const next: Record<Side, TransferItem[]> = {
      available:
        target === 'available'
          ? [...sides.available, ...sides.assigned.filter((i) => moving.has(i.id))]
          : sides.available.filter((i) => !moving.has(i.id)),
      assigned:
        target === 'assigned'
          ? [...sides.assigned, ...sides.available.filter((i) => moving.has(i.id))]
          : sides.assigned.filter((i) => !moving.has(i.id)),
    };
    setSides(next);
    setSelected((prev) => prev.filter((id) => !moving.has(id)));
    onChange?.(next.assigned.map((i) => i.id));
    setMoveSeq((n) => n + 1);
  };

  const toggleSelection = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const chosenOn = (items: TransferItem[]) => items.filter((i) => selected.includes(i.id)).map((i) => i.id);

  /** The declared keyboard map: arrows move the rollover, Space selects (wide) or assigns (phone). */
  const onListKeys = (from: Side) => (event: KeyboardEvent<HTMLUListElement>) => {
    const items = shown[from];
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (items.length === 0) return;
      const next = (rollover[from] + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      setRollover((prev) => ({ ...prev, [from]: next }));
      const options = rootRef.current?.querySelectorAll<HTMLElement>(`[data-part="item"][data-side="${from}"]`);
      options?.[next]?.focus();
      return;
    }
    if (event.key === ' ' || event.key === 'Spacebar' || event.key === 'Enter') {
      const item = items[rollover[from]];
      if (!item) return;
      if (event.key !== 'Enter') event.preventDefault();
      if (single) moveTo([item.id], from === 'available' ? 'assigned' : 'available');
      else toggleSelection(item.id);
    }
  };

  const moveButton = (from: Side, spec: { key: string; name: string; ids: string[]; all: boolean }) => {
    const target: Side = from === 'available' ? 'assigned' : 'available';
    const glyph = from === 'available' ? (spec.all ? ChevronsRight : ChevronRight) : spec.all ? ChevronsLeft : ChevronLeft;
    const Icon = glyph;
    return (
      <IconButton
        key={spec.key}
        data-part="move"
        data-state={disabled ? 'disabled' : undefined}
        label={spec.name}
        title={spec.name}
        disabled={disabled || spec.ids.length === 0}
        style="outline"
        onActivate={() => moveTo(spec.ids, target)}
        className="shrink-0 cursor-pointer disabled:opacity-[var(--opacity-disabled)] motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard  motion-safe:active:scale-[var(--motion-press-scale)]"
      >
        <Icon aria-hidden="true" className="ds-suspends size-[var(--icon-size-md)]" />
      </IconButton>
    );
  };

  const pane = (from: Side, items: TransferItem[]) => {
    const visible = shown[from];
    const label = t(from);
    return (
      <div key={from} data-side={from} style={{ '--i': from === 'available' ? 0 : 1 } as CSSProperties} className={PANE}>
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-caption font-semibold uppercase [letter-spacing:var(--type-caption-letter-spacing)] text-text-muted">{label}</span>
          {/* text: whole -- one line, in full. */}
          <span
            key={visible.length}
            data-part="count"
            data-state={visible.length === 0 ? 'empty' : undefined}
            className="ds-flag-pop whitespace-nowrap text-caption text-text-muted"
          >
            {visible.length}
          </span>
        </div>
        <InputSearch
          data-part="search"
          aria-label={`${t('search')} ${label}`}
          placeholder={t('search')}
          value={query[from]}
          onSearch={(next) => {
            setQuery((q) => ({ ...q, [from]: next }));
            // Reset this side's rollover so the tab stop stays on the list.
            setRollover((prev) => ({ ...prev, [from]: 0 }));
          }}
          className="w-full"
        />
        <ul
          data-part="list"
          data-side={from}
          role="listbox"
          aria-label={label}
          aria-multiselectable={true}
          className={LIST}
          onKeyDown={onListKeys(from)}
        >
          {visible.map((item, index) => {
            const isSelected = selected.includes(item.id);
            const onAssigned = from === 'assigned';
            // Clamp the rollover so exactly one surviving option carries the tab stop.
            const row = Math.min(rollover[from], Math.max(0, visible.length - 1));
            const state = [(!single && isSelected) ? 'selected' : '', onAssigned ? 'checked' : '', disabled ? 'disabled' : '']
              .filter(Boolean)
              .join(' ');
            return (
              <li
                key={`${moveSeq}-${item.id}`}
                data-part="item"
                data-side={from}
                role="option"
                aria-selected={single ? onAssigned : isSelected}
                aria-disabled={disabled || undefined}
                data-state={state || undefined}
                style={{ '--i': Math.min(index, 8) } as CSSProperties}
                tabIndex={index === row ? 0 : -1}
                title={item.label}
                className={`ds-list-enter ${ITEM}${disabled ? ' cursor-not-allowed opacity-[var(--opacity-muted)]' : ''}`}
                onFocus={() => setRollover((prev) => ({ ...prev, [from]: index }))}
                onClick={() => {
                  if (disabled) return;
                  if (single) moveTo([item.id], from === 'available' ? 'assigned' : 'available');
                  else toggleSelection(item.id);
                }}
                onDoubleClick={() => moveTo([item.id], from === 'available' ? 'assigned' : 'available')}
              >
                {/* Single line with ellipsis; full label in name and title. */}
                <span className="motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard  min-w-0 flex-1 truncate">{item.label}</span>
                {/* Phone toggle is decorative; option carries aria-selected state. */}
                {single ? (
                  onAssigned
                    ? <Minus aria-hidden="true" className="ds-flag-pop shrink-0 size-[var(--icon-size-md)] text-text-muted" />
                    : <Plus aria-hidden="true" className="ds-flag-pop shrink-0 size-[var(--icon-size-md)] text-text-muted" />
                ) : null}
              </li>
            );
          })}
        </ul>
        {/* A real empty frame per side, never a blank box. */}
        <div
          key={visible.length === 0 ? 'empty' : 'filled'}
          data-part="empty"
          hidden={visible.length > 0}
          data-state={visible.length === 0 ? 'empty' : undefined}
          className="ds-field-enter px-2 py-4 text-caption text-text-muted"
        >
          {t('empty')}
        </div>
      </div>
    );
  };

  const moveColumn = (from: Side) => {
    const items = sides[from];
    const target: Side = from === 'available' ? 'assigned' : 'available';
    const chosen = chosenOn(items);
    return [
      {
        key: `one-${from}`,
        // No selection: the name still differs from the move-all control.
        name: chosen.length
          ? `${t('move')} ${chosen.map(labelOf).join(', ')} → ${t(target)}`
          : `${t('move')} ${t('empty')} → ${t(target)}`,
        ids: chosen,
        all: false,
      },
      { key: `all-${from}`, name: `${t('move')} ${t(from)} → ${t(target)}`, ids: items.map((i) => i.id), all: true },
    ].map((spec) => moveButton(from, spec));
  };

  return (
    <div
      {...rest}
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      style={style}
      data-ui="transfer-list"
      data-part="root"
      data-phone={single ? 'true' : undefined}
      data-state={disabled ? 'disabled' : undefined}
      className={[ROOT, single ? 'flex-col' : '', className].filter(Boolean).join(' ')}
    >
      {single ? (
        <>
          <SegmentedControl
            aria-label={t('move')}
            value={side}
            onChange={(next) => setSide(next as Side)}
            options={[
              { value: 'available', label: t('available') },
              { value: 'assigned', label: t('assigned') },
            ]}
            className="w-full"
          />
          {pane(side, sides[side])}
        </>
      ) : (
        <>
          {pane('available', sides.available)}
          <div className="flex shrink-0 items-center justify-center gap-2 sm:flex-col">
            {moveColumn('available')}
            {moveColumn('assigned')}
          </div>
          {pane('assigned', sides.assigned)}
        </>
      )}
    </div>
  );
});
