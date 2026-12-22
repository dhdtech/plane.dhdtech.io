/** Generic work-item property dropdown for state, assignee, priority, cycle, module, project, estimate and intake. */
import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';
import type { Option } from '../types';

export type PropertyKind = 'state' | 'assignee' | 'priority' | 'cycle' | 'module' | 'project' | 'estimate' | 'intake';

export interface PropertyDropdownProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onSelect'> {
  property?: PropertyKind;
  variant?: 'border' | 'background' | 'transparent';
  withText?: boolean;
  showIcon?: boolean;
  tooltip?: string | null;
  options?: Array<Option> | null;
  /** Async, project-scoped option loader; called when the panel opens. */
  loadOptions?: ((query: string) => Promise<Array<Option>>) | null;
  value?: string | null;
  selected?: boolean;
  createPermission?: boolean;
  disabled?: boolean;
  loading?: boolean;
  error?: string | null;
  label?: string | null;
  onSelect?: (value: string) => void;
  onCreate?: (query: string) => void;
  onOpenChange?: (open: boolean) => void;
}

const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-1 text-text-body';
const TRIGGER =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] max-w-full cursor-pointer items-center justify-center gap-2 rounded-md border-[length:var(--border-width-hairline)] px-3 text-body text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const VARIANTS: Record<string, string> = {
  border: 'border-border-default bg-surface-raised',
  background: 'border-transparent bg-surface-sunken',
  transparent: 'border-transparent bg-transparent',
};
const PANEL =
  'absolute inset-x-0 top-full z-[var(--layer-popover)] mt-1 flex max-h-[var(--component-field-list-max-height)] w-full min-w-0 flex-col overflow-y-auto overscroll-contain rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-1 shadow-lg';
const ITEM =
  'flex min-h-[var(--component-field-height)] w-full cursor-pointer items-center gap-2 rounded-sm px-3 text-start text-body text-text-body hover:bg-surface-hover ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50';
const ITEM_CHOSEN = 'bg-surface-selected font-medium';
const CHIP = 'inline-flex h-[var(--component-chip-height)] max-w-full items-center gap-1 rounded-[var(--component-badge-radius)] bg-surface-selected px-2 text-caption text-text-body';
const MESSAGE = 'px-3 py-2 text-caption text-text-muted';
const ERROR = 'px-3 py-2 text-caption text-error';
const HELPER = 'm-0 text-caption text-error';

export const PropertyDropdown = forwardRef<HTMLDivElement, PropertyDropdownProps>(function PropertyDropdown(
  {
    property = 'state',
    variant = 'border',
    withText = true,
    showIcon = true,
    tooltip = null,
    options = null,
    loadOptions = null,
    value = null,
    selected = false,
    createPermission = false,
    disabled = false,
    loading = false,
    error = null,
    label = null,
    onSelect,
    onCreate,
    onOpenChange,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('property-dropdown');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Array<Option>>(options ?? []);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const panelId = `${uid}-panel`;

  useEffect(() => { if (options) setRows(options); }, [options]);

  useEffect(() => {
    if (!open || !loadOptions) return undefined;
    let cancelled = false;
    setBusy(true);
    setLoadError(null);
    loadOptions('')
      .then((result) => { if (!cancelled) setRows(result); })
      .catch(() => { if (!cancelled) setLoadError(t('loadError')); })
      .finally(() => { if (!cancelled) setBusy(false); });
    return () => { cancelled = true; };
  }, [open, loadOptions, t]);

  const isDisabled = disabled || loading;
  const isBusy = busy || loading;
  const isError = Boolean(error || loadError);
  const isSelected = selected || value !== null;
  const states = [isDisabled ? 'disabled' : '', isBusy ? 'loading' : '', isError ? 'error' : '', isSelected ? 'selected' : ''].filter(Boolean).join(' ');
  const chosen = rows.find((r) => r.value === value) ?? null;
  const titleText = label ?? t(property);

  const close = () => {
    setOpen(false);
    onOpenChange?.(false);
    triggerRef.current?.focus();
  };
  const toggle = () => {
    if (isDisabled) return;
    if (open) close();
    else { setOpen(true); onOpenChange?.(true); }
  };
  const choose = (next: string) => {
    onSelect?.(next);
    close();
  };
  const create = () => { onCreate?.(t('createQuery', { property: titleText })); };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="property-dropdown"
      data-part="root"
      data-state={states || undefined}
      data-property={property}
      data-variant={variant}
      role="group"
      aria-label={titleText}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
        <button
          ref={triggerRef}
          type="button"
          data-part="trigger"
          className={[TRIGGER, VARIANTS[variant] ?? VARIANTS.border].join(' ')}
          title={tooltip ?? undefined}
          aria-label={tooltip ?? titleText}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={panelId}
          disabled={isDisabled}
          onClick={toggle}
          onKeyDown={(event) => { if (event.key === 'Escape' && open) { event.preventDefault(); close(); } }}
        >
          {showIcon ? (
            <span data-part="icon" aria-hidden="true" className="inline-flex size-[var(--icon-size-md)] items-center justify-center">
              <Icon name="circle" size="sm" aria-hidden="true" />
            </span>
          ) : null}
          {withText ? (
            <span data-part="label" className="truncate">{chosen?.label ?? titleText}</span>
          ) : null}
          <Icon name="chevron-down" size="sm" aria-hidden="true" />
        </button>
        {chosen ? (
          <span data-part="chip" className={CHIP}>
            <span className="min-w-0 truncate">{chosen.label}</span>
          </span>
        ) : null}
      </div>

      <div
        id={panelId}
        data-part="panel"
        role="listbox"
        aria-label={titleText}
        hidden={!open}
        className={PANEL}
      >
        <span data-part="empty" role={isBusy ? 'status' : undefined} hidden={!isBusy && (isError || rows.length > 0)} className={MESSAGE}>
          {isBusy ? t('loading') : t('empty')}
        </span>
        <span data-part="error" role="alert" hidden={!isError} className={ERROR}>{error ?? loadError ?? ''}</span>
        {rows.map((option) => (
          <button
            key={option.value}
            type="button"
            role="option"
            aria-selected={option.value === value}
            data-part="item"
            data-value={option.value}
            disabled={option.disabled || isDisabled}
            className={[ITEM, option.value === value ? ITEM_CHOSEN : ''].join(' ')}
            onClick={() => choose(option.value)}
          >
            <span className="min-w-0 flex-1 truncate">{option.label}</span>
          </button>
        ))}
        {createPermission ? (
          <button type="button" data-part="create" className={ITEM} disabled={isDisabled} onClick={create}>
            {t('create', { property: titleText })}
          </button>
        ) : null}
      </div>

      <p data-part="helper" role={isError ? 'alert' : undefined} hidden={!isError} className={HELPER}>{error ?? loadError ?? ''}</p>
    </div>
  );
});
