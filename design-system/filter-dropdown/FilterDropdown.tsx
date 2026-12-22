/**
 * FilterDropdown — legacy filter dropdown and per-entity property filter panel (FILT-04).
 * One config-driven panel serves the eight documented entities (member, project, label, state, priority,
 * cycle, module, ticket-type). Selection applies immediately and syncs the host query state; the legacy
 * props (title, icon, miniIcon, placement, disabled, applied) and immediate-apply events are preserved while
 * the panel delegates to the shared property-panel renderer.
 */
import { forwardRef, useEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent } from 'react';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';

/** One selectable option; grouped options render under an expandable header, children nest beneath. */
export interface FilterDropdownOption {
  id: string;
  label: string;
  icon?: string | null;
  color?: string | null;
  group?: string | null;
  children?: Array<FilterDropdownOption>;
  selected?: boolean;
  disabled?: boolean;
}

/** Query state emitted immediately on every selection. */
export interface FilterQueryState {
  entity: string;
  value: Array<string>;
}

export interface FilterDropdownProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'title'> {
  /** The property panel entity; each entity renders the same config-driven option list. */
  entity?: 'member' | 'project' | 'label' | 'state' | 'priority' | 'cycle' | 'module' | 'ticket-type';
  options?: Array<FilterDropdownOption>;
  /** Selected option ids (controlled when supplied). */
  value?: Array<string>;
  title?: string | null;
  icon?: string | null;
  miniIcon?: string | null;
  placement?: 'bottom' | 'top' | 'start' | 'end';
  open?: boolean;
  disabled?: boolean;
  /** Applied indicator: the panel has active filters. */
  applied?: boolean;
  variant?: 'dropdown' | 'panel';
  onChange?: (value: Array<string>) => void;
  onQueryStateChange?: (query: FilterQueryState) => void;
  onOpenChange?: (open: boolean) => void;
}

const ENTITY_TITLE: Record<string, string> = {
  member: 'entityMember',
  project: 'entityProject',
  label: 'entityLabel',
  state: 'entityState',
  priority: 'entityPriority',
  cycle: 'entityCycle',
  module: 'entityModule',
  'ticket-type': 'entityTicketType',
};

const PLACE: Record<string, string> = {
  bottom: 'top-full left-0 mt-1',
  top: 'bottom-full left-0 mb-1',
  start: 'top-0 right-full mr-1',
  end: 'top-0 left-full ml-1',
};

const ROOT = 'relative inline-flex min-w-0 max-w-full flex-col items-start text-text-body';
const TRIGGER =
  'inline-flex min-h-[44px] min-w-[44px] max-w-full cursor-pointer items-center gap-2 rounded-md ' +
  'border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-3 text-sm text-text-body ' +
  'hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] ' +
  'focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] motion-safe:transition-colors motion-safe:duration-fast';
const INDICATOR =
  'inline-flex min-h-[var(--icon-size-md)] min-w-[var(--icon-size-md)] items-center gap-1 text-sm text-text-muted';
const PANEL =
  'absolute z-[var(--layer-popover)] flex max-h-[var(--component-sheet-height-max,20rem)] w-[min(18rem,calc(100vw-var(--space-4)))] ' +
  'flex-col gap-1 overflow-y-auto rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-overlay p-2 shadow-lg focus-visible:outline-none';
const GROUP_HEADING =
  'flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-sm px-2 text-left text-sm font-medium ' +
  'text-text-heading hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const ITEM =
  'flex min-h-[44px] w-full cursor-pointer items-center gap-2 rounded-sm px-2 text-left text-sm text-text-body ' +
  'hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-[var(--opacity-disabled)]';
const EMPTY = 'p-2 text-sm text-text-muted';

/**
 * Keep Tab focus inside the open listbox panel.
 *
 * @param event - The panel's keydown event.
 * @param container - The panel element.
 */
const trapTab = (event: KeyboardEvent<HTMLDivElement>, container: HTMLElement | null): void => {
  if (event.key !== 'Tab' || !container) return;
  const focusable = Array.from(
    container.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
  );
  if (focusable.length === 0) {
    event.preventDefault();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
};

export const FilterDropdown = forwardRef<HTMLDivElement, FilterDropdownProps>(function FilterDropdown(
  {
    entity = 'priority',
    options,
    value,
    title = null,
    icon = null,
    miniIcon = null,
    placement = 'bottom',
    open = false,
    disabled = false,
    applied = false,
    variant = 'dropdown',
    onChange,
    onQueryStateChange,
    onOpenChange,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('filter-dropdown');
  const safeOptions = Array.isArray(options) ? options : [];
  const [selected, setSelected] = useState<Array<string>>(value ?? []);
  const [isOpen, setIsOpen] = useState(open);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (value !== undefined) setSelected(value);
  }, [value]);

  useEffect(() => {
    setIsOpen(open);
  }, [open]);

  useEffect(() => {
    if (!isOpen) return;
    const first = panelRef.current?.querySelector<HTMLElement>('[data-part="item"], [data-part="group-heading"]');
    (first ?? panelRef.current)?.focus({ preventScroll: true });
  }, [isOpen]);

  const effectiveApplied = applied || selected.length > 0;
  const states = [isOpen ? 'open' : '', disabled ? 'disabled' : '', effectiveApplied ? 'applied' : ''].filter(Boolean);
  const resolvedTitle = title ?? t(ENTITY_TITLE[entity] ?? 'entityPriority');
  const groups: Array<{ label: string | null; options: Array<FilterDropdownOption> }> = [];
  for (const option of safeOptions) {
    const label = option.group ?? null;
    let group = groups.find((entry) => entry.label === label);
    if (!group) {
      group = { label, options: [] };
      groups.push(group);
    }
    group.options.push(option);
  }

  const toggle = (id: string) => {
    if (disabled) return;
    const next = selected.includes(id) ? selected.filter((entry) => entry !== id) : [...selected, id];
    setSelected(next);
    onChange?.(next);
    onQueryStateChange?.({ entity, value: next });
  };

  const toggleOpen = () => {
    if (disabled) return;
    const next = !isOpen;
    setIsOpen(next);
    onOpenChange?.(next);
  };

  const closeAndFocus = () => {
    setIsOpen(false);
    onOpenChange?.(false);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const renderItem = (option: FilterDropdownOption, depth: number) => (
    <div
      key={`${option.id}-${depth}`}
      data-part="item"
      role="option"
      aria-selected={selected.includes(option.id)}
      aria-disabled={option.disabled ? 'true' : undefined}
      tabIndex={option.disabled ? -1 : 0}
      className={ITEM}
      style={depth > 0 ? { paddingLeft: `${depth * 16}px` } : undefined}
      onClick={() => {
        if (!option.disabled) toggle(option.id);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (!option.disabled) toggle(option.id);
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>('[data-part="item"], [data-part="group-heading"]') ?? []);
          if (items.length === 0) return;
          const index = items.indexOf(event.currentTarget);
          event.preventDefault();
          const next = event.key === 'ArrowDown' ? (index + 1 + items.length) % items.length : (index - 1 + items.length) % items.length;
          items[next]?.focus();
        }
      }}
    >
      {option.color ? (
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: option.color }} />
      ) : null}
      <span className="min-w-0 flex-1 truncate">{option.label}</span>
      {selected.includes(option.id) ? <span aria-hidden="true">✓</span> : null}
    </div>
  );

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="filter-dropdown"
      data-part="root"
      data-state={states.length ? states.join(' ') : undefined}
      data-entity={entity}
      data-placement={placement}
      data-variant={variant}
      role="group"
      aria-label={resolvedTitle}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <button
        type="button"
        ref={triggerRef}
        data-part="trigger"
        className={TRIGGER}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        disabled={disabled}
        onClick={toggleOpen}
      >
        <Icon name={icon ?? 'filter'} size="sm" data-part="icon" />
        <span className="min-w-0 truncate">{resolvedTitle}</span>
        <span data-part="indicator" className={INDICATOR}>
          <Icon name={miniIcon ?? icon ?? 'filter'} size="sm" data-part="mini" />
          {effectiveApplied ? t('appliedCount', { count: selected.length }) : ''}
        </span>
      </button>

      {isOpen ? (
        <div
          ref={panelRef}
          data-part="panel"
          role="listbox"
          aria-multiselectable="true"
          aria-label={resolvedTitle}
          tabIndex={-1}
          className={`${PANEL} ${PLACE[placement] ?? PLACE.bottom}`}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              closeAndFocus();
              return;
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-part="item"], [data-part="group-heading"]'));
              if (items.length === 0) return;
              const index = items.indexOf(document.activeElement as HTMLElement);
              event.preventDefault();
              const next = event.key === 'ArrowDown' ? (index + 1 + items.length) % items.length : (index - 1 + items.length) % items.length;
              items[next]?.focus();
              return;
            }
            trapTab(event, event.currentTarget);
          }}
        >
          {safeOptions.length === 0 ? (
            <div data-part="empty" className={EMPTY}>{t('empty')}</div>
          ) : (
            groups.map((group) => {
              const key = group.label ?? '__ungrouped';
              const isCollapsed = group.label !== null && collapsed[key] === true;
              return (
                <div key={key} data-part="group" className="flex w-full flex-col gap-1">
                  {group.label !== null ? (
                    <button
                      type="button"
                      data-part="group-heading"
                      className={GROUP_HEADING}
                      aria-expanded={!isCollapsed}
                      onClick={() => setCollapsed((prev) => ({ ...prev, [key]: !isCollapsed }))}
                    >
                      <span className="min-w-0 truncate">{group.label}</span>
                      <span aria-hidden="true">{isCollapsed ? '+' : '−'}</span>
                    </button>
                  ) : null}
                  {isCollapsed
                    ? null
                    : group.options.map((option) => (
                        <div key={option.id} className="flex w-full flex-col gap-1">
                          {renderItem(option, 0)}
                          {(option.children ?? []).map((child) => renderItem(child, 1))}
                        </div>
                      ))}
                </div>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
});
