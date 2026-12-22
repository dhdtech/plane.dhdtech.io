/**
 * FilterChips — applied-filter chip list and clear-all bar (FILT-06).
 * Maps filter property ids to names, colours and icons, renders per-property chips with a +N overflow control
 * beyond the display limit, groups nested condition chips under their parent condition, hides the applied
 * area when empty, and honours a host-supplied editable flag for chip dismissal and clear-all.
 */
import { forwardRef, useEffect, useMemo, useState, type HTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';

/** Property metadata mapping a filter id to its display name, colour and icon. */
export interface FilterPropertyMeta {
  id: string;
  label: string;
  color?: string | null;
  icon?: string | null;
}

/** One applied filter chip; children are nested condition chips grouped under the parent condition. */
export interface FilterChipItem {
  id: string;
  propertyId: string;
  value: string;
  propertyLabel?: string | null;
  color?: string | null;
  icon?: string | null;
  children?: Array<FilterChipItem>;
}

export interface FilterChipsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'title'> {
  filters?: Array<FilterChipItem>;
  properties?: Array<FilterPropertyMeta>;
  /** Host-supplied editable flag: false blocks chip dismissal and clear-all. */
  editable?: boolean;
  disabled?: boolean;
  /** Number of top-level chips visible before the remainder collapses behind the +N control. */
  limit?: number;
  label?: string | null;
  onRemove?: (id: string) => void;
  onClearAll?: () => void;
  onOverflowChange?: (open: boolean) => void;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-2 text-text-body focus-visible:outline-none';
const TOOLBAR =
  'flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-md ' +
  'border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2';
const LIST = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const GROUP = 'flex min-w-0 max-w-full flex-col gap-1';
const CHIP =
  'inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border-[length:var(--border-width-hairline)] ' +
  'border-border-default bg-surface-default pl-3 pr-1 text-sm text-text-body';
const INDICATOR = 'size-2 shrink-0 rounded-full bg-text-muted';
const ACTION =
  'inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-md ' +
  'border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-3 text-sm text-text-body ' +
  'hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] ' +
  'focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] motion-safe:transition-colors motion-safe:duration-fast';
const STATUS = 'text-sm text-text-muted';

export const FilterChips = forwardRef<HTMLDivElement, FilterChipsProps>(function FilterChips(
  {
    filters,
    properties,
    editable = true,
    disabled = false,
    limit = 4,
    label = null,
    onRemove,
    onClearAll,
    onOverflowChange,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('filter-chips');
  const sourceFilters = Array.isArray(filters) ? filters : [];
  const safeProperties = Array.isArray(properties) ? properties : [];
  const filtersKey = useMemo(() => JSON.stringify(sourceFilters), [sourceFilters]);
  const [localFilters, setLocalFilters] = useState<Array<FilterChipItem>>(sourceFilters);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    setLocalFilters(Array.isArray(filters) ? filters : []);
  }, [filtersKey]);

  const byId = useMemo(() => new Map(safeProperties.map((property) => [property.id, property])), [safeProperties]);
  const max = Math.max(0, Math.floor(limit));
  const visible = max === 0 ? [] : localFilters.slice(0, max);
  const hidden = max === 0 ? localFilters : localFilters.slice(max);
  const canEdit = editable && !disabled;
  const states = [disabled ? 'disabled' : ''].filter(Boolean);
  const hasFilters = localFilters.length > 0;

  const resolve = (item: FilterChipItem) => {
    const meta = byId.get(item.propertyId);
    return {
      label: item.propertyLabel ?? meta?.label ?? item.propertyId,
      color: item.color ?? meta?.color ?? null,
      icon: item.icon ?? meta?.icon ?? 'filter',
    };
  };

  const remove = (id: string) => {
    if (!canEdit) return;
    setLocalFilters((prev) => prev.filter((item) => item.id !== id));
    setStatus(t('chipRemoved'));
    onRemove?.(id);
  };

  const clearAll = () => {
    if (!canEdit) return;
    setLocalFilters([]);
    setOverflowOpen(false);
    setStatus(t('cleared'));
    onClearAll?.();
  };

  const toggleOverflow = () => {
    if (disabled) return;
    const next = !overflowOpen;
    setOverflowOpen(next);
    setStatus(next ? t('overflowRevealed', { count: hidden.length }) : t('overflowCollapsed'));
    onOverflowChange?.(next);
  };

  const renderChip = (item: FilterChipItem, nested: boolean) => {
    const resolved = resolve(item);
    return (
      <div
        key={item.id}
        data-part="chip"
        data-nested={nested ? 'true' : undefined}
        className={nested ? `${CHIP} border-dashed` : CHIP}
      >
        <Icon name={resolved.icon} size="sm" data-part="icon" />
        <span
          data-part="indicator"
          aria-hidden="true"
          className={INDICATOR}
          style={resolved.color ? { backgroundColor: resolved.color } : undefined}
        />
        <span data-part="property" className="max-w-[10rem] truncate font-medium">{resolved.label}</span>
        <span data-part="value" className="max-w-[10rem] truncate text-text-muted">{item.value}</span>
        <button
          type="button"
          data-part="chip-remove"
          className={ACTION}
          aria-label={t('removeFilter', { name: resolved.label })}
          disabled={!canEdit}
          onClick={() => remove(item.id)}
        >
          <Icon name="x" size="sm" data-part="icon" />
        </button>
      </div>
    );
  };

  const renderTop = (item: FilterChipItem) => (
    <li key={item.id} data-part="group" className={GROUP}>
      {renderChip(item, false)}
      {item.children && item.children.length > 0 ? (
        <ul data-part="list" className={`${LIST} pl-4`}>
          {item.children.map((child) => (
            <li key={child.id} data-part="group" className={GROUP}>
              {renderChip(child, true)}
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="filter-chips"
      data-part="root"
      data-state={states.length ? states.join(' ') : undefined}
      data-editable={editable ? 'true' : 'false'}
      role="region"
      aria-label={label ?? t('regionLabel')}
      hidden={!hasFilters}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="toolbar" className={TOOLBAR}>
        <span data-part="filter-count" className="text-sm text-text-muted">
          {t('filterCount', { count: localFilters.length })}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {hidden.length > 0 || overflowOpen ? (
            <button
              type="button"
              data-part="overflow"
              className={ACTION}
              aria-expanded={overflowOpen}
              aria-label={overflowOpen ? t('showLess') : t('overflowLabel', { count: hidden.length })}
              disabled={disabled}
              onClick={toggleOverflow}
            >
              {overflowOpen ? t('showLess') : t('overflow', { count: hidden.length })}
            </button>
          ) : null}
          <button
            type="button"
            data-part="clear-filters"
            className={ACTION}
            disabled={!canEdit || !hasFilters}
            onClick={clearAll}
          >
            {t('clearAll')}
          </button>
        </div>
      </div>

      <ul data-part="list" className={LIST}>
        {visible.map(renderTop)}
        {overflowOpen ? hidden.map(renderTop) : null}
      </ul>

      <span data-part="status" role="status" aria-live="polite" className={STATUS}>{status}</span>
    </div>
  );
});
