/**
 * FilterRow — config-driven filter row and condition builder for Plane filter surfaces (FILT-01).
 * Composes property popovers, operator search-selects, value slots, an add-filter menu, invalid-condition
 * fallbacks, loading skeletons, clear/save/update-view controls and header/modal variants over a shared
 * filter state draft. The component renders host-supplied config and emits every change; it never fetches.
 */
import {
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';

/** One filter condition; a missing property, operator or value makes it invalid and excludes it from applied state. */
export interface FilterCondition {
  id: string;
  propertyId: string | null;
  operatorId: string | null;
  value: string | null;
  /** Optional inclusive upper bound for range-like properties; start after end is invalid. */
  end?: string | null;
  /** Host-marked invalid condition; input is preserved and a fallback is shown. */
  invalid?: boolean;
}

/** One operator choice for a property. */
export interface FilterOperatorOption {
  id: string;
  label: string;
}

/** One value choice for a property. */
export interface FilterValueOption {
  id: string;
  label: string;
}

/** Host-supplied property configuration for the property popover and operator/value slots. */
export interface FilterPropertyOption {
  id: string;
  label: string;
  icon?: string | null;
  color?: string | null;
  operators: Array<FilterOperatorOption>;
  values: Array<FilterValueOption>;
}

export interface FilterRowProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'title'> {
  /** Controlled conditions; when omitted the row keeps its own draft seeded from defaultConditions. */
  conditions?: Array<FilterCondition>;
  /** Conditions the Clear control resets to; defaults to an empty list. */
  defaultConditions?: Array<FilterCondition>;
  /** Property configuration: names, icons, operators and values. */
  properties?: Array<FilterPropertyOption>;
  /** `header` renders the in-row bar; `modal` renders the same row inside a bounded modal frame. */
  variant?: 'header' | 'modal';
  title?: string | null;
  /** Accessible name of the region; defaults to the translated title. */
  label?: string | null;
  /** Loading skeleton reserves layout and pauses the primary actions while retaining entered values. */
  loading?: boolean;
  disabled?: boolean;
  /** Host-marked invalid row; per-condition validity is derived from the condition data as well. */
  invalid?: boolean;
  /** Unsaved-view state supplied by the host; a local edit also marks the row dirty. */
  dirty?: boolean;
  /** Accessible error message; entered inputs are preserved when it renders. */
  error?: string | null;
  onConditionsChange?: (conditions: Array<FilterCondition>) => void;
  onAddFilter?: () => void;
  onClear?: () => void;
  onSave?: (conditions: Array<FilterCondition>) => void;
  onUpdateView?: (conditions: Array<FilterCondition>) => void;
}

type OpenMenu =
  | { type: 'add' }
  | { type: 'property'; conditionId: string }
  | { type: 'operator'; conditionId: string }
  | null;

const ROOT =
  'flex w-full min-w-0 max-w-full flex-col gap-2 text-text-body focus-visible:outline-none';
const HEADER = 'flex w-full min-w-0 items-center justify-between gap-2';
const CONTENT = 'flex w-full min-w-0 flex-col gap-2';
const CONDITION =
  'flex w-full min-w-0 flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2';
const CONTROL =
  'inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-border-default bg-surface-default px-3 text-sm text-text-body hover:bg-surface-hover ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ' +
  'motion-safe:transition-colors motion-safe:duration-fast';
const PRIMARY = `${CONTROL} border-transparent bg-surface-brand text-text-on-brand hover:bg-brand-600`;
const SELECT =
  'min-h-[44px] min-w-[44px] max-w-full rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-default px-2 text-sm text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const PANEL =
  'absolute left-0 top-full z-[var(--layer-popover)] mt-1 flex max-h-[var(--component-sheet-height-max,20rem)] w-[min(18rem,calc(100vw-var(--space-4)))] ' +
  'flex-col gap-1 overflow-y-auto rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-overlay p-2 shadow-lg focus-visible:outline-none';
const ITEM =
  'flex min-h-[44px] w-full cursor-pointer items-center gap-2 rounded-sm px-2 text-left text-sm text-text-body ' +
  'hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const FALLBACK = 'w-full text-sm text-error';
const SKELETON = 'h-[var(--size-6)] w-full max-w-full rounded-sm bg-surface-sunken motion-safe:animate-pulse';
const INDICATOR = 'text-sm text-state-dirty';
const STATUS = 'text-sm text-text-muted';
const ERROR = 'w-full text-sm text-error';

/**
 * A condition is invalid when it misses a property, operator or value, references a property/operator the
 * config no longer offers, is host-marked invalid, or has a range whose start follows its end.
 *
 * @param condition - The condition to validate.
 * @param property - The resolved property config for the condition's propertyId, if any.
 * @returns True when the condition cannot be applied.
 */
const isInvalid = (condition: FilterCondition, property: FilterPropertyOption | undefined): boolean => {
  if (condition.invalid) return true;
  if (!condition.propertyId || !condition.operatorId) return true;
  if (condition.value === null || condition.value === '') return true;
  if (!property) return true;
  if (!property.operators.some((operator) => operator.id === condition.operatorId)) return true;
  if (condition.end !== undefined && condition.end !== null && condition.end < condition.value) return true;
  return false;
};

/**
 * Keep Tab focus inside an open panel so it cannot escape to background controls.
 *
 * @param event - The panel's keydown event.
 * @param container - The open panel element.
 */
const trapTab = (event: KeyboardEvent<HTMLDivElement>, container: HTMLElement | null): void => {
  if (event.key !== 'Tab' || !container) return;
  const focusable = Array.from(
    container.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'),
  ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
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

export const FilterRow = forwardRef<HTMLDivElement, FilterRowProps>(function FilterRow(
  {
    conditions,
    defaultConditions = [],
    properties = [],
    variant = 'header',
    title,
    label,
    loading = false,
    disabled = false,
    invalid = false,
    dirty = false,
    error = null,
    onConditionsChange,
    onAddFilter,
    onClear,
    onSave,
    onUpdateView,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('filter-row');
  const [draft, setDraft] = useState<Array<FilterCondition>>(conditions ?? defaultConditions);
  const [localDirty, setLocalDirty] = useState(false);
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const counter = useRef(0);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const lastTrigger = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (conditions !== undefined) {
      setDraft(conditions);
      setLocalDirty(false);
    }
  }, [conditions]);

  useEffect(() => {
    if (!openMenu) return;
    const panel = panelRef.current;
    if (!panel) return;
    const first = panel.querySelector<HTMLElement>('[data-part="search"]') ?? panel.querySelector<HTMLElement>('[data-part="item"]');
    (first ?? panel).focus({ preventScroll: true });
  }, [openMenu]);

  useEffect(() => {
    if (!openMenu) return undefined;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (lastTrigger.current?.contains(target)) return;
      setOpenMenu(null);
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [openMenu]);

  const byId = useMemo(() => new Map(properties.map((property) => [property.id, property])), [properties]);
  const anyInvalid = draft.some((condition) => isInvalid(condition, condition.propertyId ? byId.get(condition.propertyId) : undefined));
  const blocked = loading || disabled;
  const states = [
    loading ? 'loading' : '',
    disabled ? 'disabled' : '',
    invalid || anyInvalid ? 'invalid' : '',
    dirty || localDirty ? 'dirty' : '',
  ].filter(Boolean);
  const resolvedTitle = title ?? t('title');

  const emit = (next: Array<FilterCondition>) => {
    setDraft(next);
    setLocalDirty(true);
    onConditionsChange?.(next);
  };

  const closeMenu = (restoreFocus = true) => {
    setOpenMenu(null);
    if (restoreFocus) lastTrigger.current?.focus({ preventScroll: true });
  };

  const patch = (id: string, change: Partial<FilterCondition>) => {
    emit(draft.map((condition) => (condition.id === id ? { ...condition, ...change } : condition)));
  };

  const selectProperty = (conditionId: string, property: FilterPropertyOption) => {
    const current = draft.find((condition) => condition.id === conditionId);
    const keepOperator = current?.operatorId && property.operators.some((operator) => operator.id === current.operatorId);
    patch(conditionId, {
      propertyId: property.id,
      operatorId: keepOperator ? current?.operatorId ?? null : property.operators[0]?.id ?? null,
      value: null,
      end: null,
      invalid: false,
    });
    closeMenu();
  };

  const handleAddFilter = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const nextId = `filter-condition-${counter.current++}`;
    const next = [...draft, { id: nextId, propertyId: null, operatorId: null, value: null }];
    setDraft(next);
    setLocalDirty(true);
    onConditionsChange?.(next);
    onAddFilter?.();
    lastTrigger.current = event.currentTarget;
    setQuery('');
    setOpenMenu({ type: 'add' });
  };

  const handleClear = () => {
    const reset = [...defaultConditions];
    setDraft(reset);
    setLocalDirty(false);
    setStatus(t('cleared'));
    onConditionsChange?.(reset);
    onClear?.();
  };

  const handleSave = () => {
    setLocalDirty(false);
    setStatus(t('saved'));
    onSave?.(draft);
  };

  const handleUpdateView = () => {
    setLocalDirty(true);
    setStatus(t('viewUpdated'));
    onUpdateView?.(draft);
  };

  const handleRemove = (id: string) => {
    emit(draft.filter((condition) => condition.id !== id));
  };

  const operatorChoices = (condition: FilterCondition): Array<FilterOperatorOption> => {
    const property = condition.propertyId ? byId.get(condition.propertyId) : undefined;
    if (!property) return [];
    const needle = query.trim().toLocaleLowerCase();
    return needle ? property.operators.filter((operator) => operator.label.toLocaleLowerCase().includes(needle)) : property.operators;
  };

  const renderPropertyPanel = (condition: FilterCondition) => (
    <div
      ref={panelRef}
      role="listbox"
      aria-label={t('property')}
      data-part="panel"
      tabIndex={-1}
      className={PANEL}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeMenu();
          return;
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          const options = Array.from(
            (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[data-part="item"]:not([aria-disabled="true"])'),
          );
          if (options.length === 0) return;
          const index = options.indexOf(document.activeElement as HTMLElement);
          event.preventDefault();
          const next = event.key === 'ArrowDown' ? (index + 1 + options.length) % options.length : (index - 1 + options.length) % options.length;
          options[next].focus();
          return;
        }
        trapTab(event, event.currentTarget);
      }}
    >
      {properties.length === 0 ? (
        <div data-part="empty" className="p-2 text-sm text-text-muted">{t('noProperties')}</div>
      ) : (
        properties.map((property) => (
          <div
            key={property.id}
            data-part="item"
            role="option"
            aria-selected={condition.propertyId === property.id}
            tabIndex={-1}
            className={ITEM}
            onClick={() => selectProperty(condition.id, property)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                selectProperty(condition.id, property);
              }
            }}
          >
            <Icon name={property.icon ?? 'filter'} size="sm" data-part="icon" />
            <span className="min-w-0 truncate">{property.label}</span>
          </div>
        ))
      )}
    </div>
  );

  const renderOperatorPanel = (condition: FilterCondition) => {
    const choices = operatorChoices(condition);
    const hasOperators = (condition.propertyId ? byId.get(condition.propertyId)?.operators.length ?? 0 : 0) > 0;
    return (
      <div
        ref={panelRef}
        role="listbox"
        aria-label={t('operator')}
        data-part="panel"
        tabIndex={-1}
        className={PANEL}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            closeMenu();
            return;
          }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            const options = Array.from(
              (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[data-part="item"]:not([aria-disabled="true"])'),
            );
            if (options.length === 0) return;
            const index = options.indexOf(document.activeElement as HTMLElement);
            event.preventDefault();
            const next = event.key === 'ArrowDown' ? (index + 1 + options.length) % options.length : (index - 1 + options.length) % options.length;
            options[next].focus();
            return;
          }
          trapTab(event, event.currentTarget);
        }}
      >
        <input
          data-part="search"
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-autocomplete="list"
          aria-label={t('searchOperators')}
          placeholder={t('searchOperators')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className={`${SELECT} w-full`}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              const first = event.currentTarget.parentElement?.querySelector<HTMLElement>('[data-part="item"]');
              if (first) {
                event.preventDefault();
                first.focus();
              }
            } else if (event.key === 'Enter' && choices[0]) {
              event.preventDefault();
              patch(condition.id, { operatorId: choices[0].id });
              closeMenu();
            }
          }}
        />
        {choices.length === 0 ? (
          <div data-part="empty" className="p-2 text-sm text-text-muted">
            {hasOperators ? t('noResults') : t('noOperators')}
          </div>
        ) : (
          choices.map((operator) => (
            <div
              key={operator.id}
              data-part="item"
              role="option"
              aria-selected={condition.operatorId === operator.id}
              tabIndex={-1}
              className={ITEM}
              onClick={() => {
                patch(condition.id, { operatorId: operator.id });
                closeMenu();
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  patch(condition.id, { operatorId: operator.id });
                  closeMenu();
                }
              }}
            >
              <span className="min-w-0 truncate">{operator.label}</span>
            </div>
          ))
        )}
      </div>
    );
  };

  const renderAddPanel = () => (
    <div
      ref={panelRef}
      role="listbox"
      aria-label={t('addFilter')}
      data-part="panel"
      tabIndex={-1}
      className={`${PANEL} relative`}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeMenu();
          return;
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          const options = Array.from((event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[data-part="item"]'));
          if (options.length === 0) return;
          const index = options.indexOf(document.activeElement as HTMLElement);
          event.preventDefault();
          const next = event.key === 'ArrowDown' ? (index + 1 + options.length) % options.length : (index - 1 + options.length) % options.length;
          options[next].focus();
          return;
        }
        trapTab(event, event.currentTarget);
      }}
    >
      {properties.length === 0 ? (
        <div data-part="empty" className="p-2 text-sm text-text-muted">{t('noProperties')}</div>
      ) : (
        properties.map((property) => (
          <div
            key={property.id}
            data-part="item"
            role="option"
            aria-selected={false}
            tabIndex={-1}
            className={ITEM}
            onClick={() => {
              const target = draft[draft.length - 1];
              if (target && !target.propertyId) selectProperty(target.id, property);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                const target = draft[draft.length - 1];
                if (target && !target.propertyId) selectProperty(target.id, property);
              }
            }}
          >
            <Icon name={property.icon ?? 'filter'} size="sm" data-part="icon" />
            <span className="min-w-0 truncate">{property.label}</span>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="filter-row"
      data-part="root"
      data-state={states.length ? states.join(' ') : undefined}
      data-variant={variant}
      role="region"
      aria-label={label ?? resolvedTitle}
      aria-busy={loading || undefined}
      className={[ROOT, variant === 'modal' ? 'max-h-[var(--component-sheet-height-max,28rem)] overflow-y-auto rounded-lg border-[length:var(--border-width-hairline)] border-border-default bg-surface-overlay p-4' : '', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div data-part="header" className={HEADER}>
        <span data-part="title" className="min-w-0 truncate text-sm font-medium text-text-heading">{resolvedTitle}</span>
        <span data-part="indicator" className={INDICATOR} hidden={!(dirty || localDirty)}>{t('dirty')}</span>
      </div>

      <div data-part="content" className={CONTENT}>
        {loading ? (
          <div className="flex w-full flex-col gap-2" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} data-part="skeleton" className={SKELETON} />
            ))}
          </div>
        ) : null}

        {draft.length === 0 && !loading ? (
          <div data-part="empty" className="w-full text-sm text-text-muted">{t('empty')}</div>
        ) : null}

        {draft.map((condition) => {
          const property = condition.propertyId ? byId.get(condition.propertyId) : undefined;
          const bad = isInvalid(condition, property);
          const menuOpen = openMenu && openMenu.type !== 'add' && openMenu.conditionId === condition.id;
          return (
            <div
              key={condition.id}
              data-part="condition"
              data-state={bad ? 'invalid' : undefined}
              className={`${CONDITION} ${bad ? 'border-error' : ''} relative`}
            >
              <button
                type="button"
                data-part="property"
                className={CONTROL}
                aria-haspopup="listbox"
                aria-expanded={openMenu?.type === 'property' && openMenu.conditionId === condition.id}
                disabled={blocked}
                onClick={(event) => {
                  lastTrigger.current = event.currentTarget;
                  setQuery('');
                  setOpenMenu(openMenu?.type === 'property' && openMenu.conditionId === condition.id ? null : { type: 'property', conditionId: condition.id });
                }}
              >
                {property ? <Icon name={property.icon ?? 'filter'} size="sm" data-part="icon" /> : null}
                <span className="min-w-0 truncate">{property?.label ?? t('selectProperty')}</span>
              </button>

              <button
                type="button"
                data-part="operator"
                className={CONTROL}
                aria-haspopup="listbox"
                aria-expanded={openMenu?.type === 'operator' && openMenu.conditionId === condition.id}
                disabled={blocked || !property}
                onClick={(event) => {
                  lastTrigger.current = event.currentTarget;
                  setQuery('');
                  setOpenMenu(openMenu?.type === 'operator' && openMenu.conditionId === condition.id ? null : { type: 'operator', conditionId: condition.id });
                }}
              >
                <span className="min-w-0 truncate">
                  {property?.operators.find((operator) => operator.id === condition.operatorId)?.label ?? t('selectOperator')}
                </span>
              </button>

              <select
                data-part="value"
                aria-label={t('value')}
                className={SELECT}
                value={condition.value ?? ''}
                disabled={blocked || !property}
                onChange={(event) => patch(condition.id, { value: event.target.value === '' ? null : event.target.value, invalid: false })}
              >
                <option value="">{t('selectValue')}</option>
                {(property?.values ?? []).map((option) => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>

              <button
                type="button"
                data-part="remove"
                className={CONTROL}
                aria-label={t('remove')}
                disabled={blocked}
                onClick={() => handleRemove(condition.id)}
              >
                {t('remove')}
              </button>

              {bad ? <div data-part="fallback" className={FALLBACK}>{t('invalidCondition')}</div> : null}

              {menuOpen && openMenu?.type === 'property' ? renderPropertyPanel(condition) : null}
              {menuOpen && openMenu?.type === 'operator' ? renderOperatorPanel(condition) : null}
            </div>
          );
        })}

        {openMenu?.type === 'add' ? renderAddPanel() : null}

        <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
          <button
            type="button"
            data-part="add-filter"
            className={CONTROL}
            aria-haspopup="listbox"
            aria-expanded={openMenu?.type === 'add'}
            disabled={blocked}
            onClick={handleAddFilter}
          >
            {t('addFilter')}
          </button>
          <button
            type="button"
            data-part="clear"
            className={CONTROL}
            disabled={blocked}
            onClick={handleClear}
          >
            {t('clear')}
          </button>
          <button
            type="button"
            data-part="update-view"
            className={CONTROL}
            disabled={blocked}
            onClick={handleUpdateView}
          >
            {t('updateView')}
          </button>
          <button
            type="button"
            data-part="save"
            className={PRIMARY}
            disabled={blocked}
            onClick={handleSave}
          >
            {t('save')}
          </button>
        </div>

        <div data-part="error" role="alert" className={ERROR} hidden={!error}>{error ?? ''}</div>
        <span data-part="status" role="status" aria-live="polite" className={STATUS}>
          {loading ? t('loading') : status}
        </span>
      </div>
    </div>
  );
});
