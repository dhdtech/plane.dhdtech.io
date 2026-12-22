/** Searchable timezone select with keyboard-friendly listbox and empty/loading/error states. */
import { forwardRef, useEffect, useId, useState, type HTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';

export interface TimezoneSelectProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onSelect' | 'value' | 'open' | 'label' | 'disabled' | 'loading' | 'empty' | 'error'> {
  value?: string | null;
  options?: Array<string> | null;
  open?: boolean;
  label?: string | null;
  disabled?: boolean;
  loading?: boolean;
  empty?: boolean;
  error?: string | null;
  onSelect?: (timezone: string) => void;
  onOpenChange?: (open: boolean) => void;
}

const DEFAULT_ZONES = [
  'UTC',
  'America/Sao_Paulo',
  'America/New_York',
  'Europe/London',
  'Europe/Lisbon',
  'Asia/Tokyo',
  'Asia/Kolkata',
  'Australia/Sydney',
];

const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-1 text-text-body';
const LABEL = 'w-full max-w-full text-caption font-medium text-text-body';
const ROW = 'flex w-full min-w-0 items-center gap-2';
const SEARCH =
  'block w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 py-2 min-h-[var(--component-field-height)] text-body text-text-body outline-none disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const TRIGGER =
  'inline-flex size-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const PANEL =
  'flex max-h-[var(--component-field-list-max-height)] w-full min-w-0 flex-col gap-1 overflow-y-auto overscroll-contain rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-1 shadow-md';
const OPTION =
  'flex min-h-[var(--component-field-height)] w-full cursor-pointer items-center gap-2 rounded-sm px-2 text-start text-body text-text-body hover:bg-surface-hover ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const OPTION_SELECTED = 'bg-surface-selected font-medium';
const MESSAGE = 'm-0 text-caption text-text-muted';
const ERROR = 'm-0 text-caption text-error';

export const TimezoneSelect = forwardRef<HTMLDivElement, TimezoneSelectProps>(function TimezoneSelect(
  {
    value = 'UTC',
    options = null,
    open = false,
    label = 'Timezone',
    disabled = false,
    loading = false,
    empty = false,
    error = null,
    onSelect,
    onOpenChange,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('timezone-select');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [query, setQuery] = useState('');
  const [innerOpen, setInnerOpen] = useState(open);
  const [selected, setSelected] = useState<string>(value ?? 'UTC');
  const zones = options ?? DEFAULT_ZONES;

  useEffect(() => { setInnerOpen(open); }, [open]);
  useEffect(() => { if (value !== null && value !== undefined) setSelected(value); }, [value]);

  const folded = query.trim().toLowerCase();
  const filtered = zones.filter((zone) => folded === '' || zone.toLowerCase().includes(folded));
  const sealed = disabled || loading;
  const isEmpty = empty || filtered.length === 0;
  const bad = Boolean(error);
  const states = [innerOpen ? 'open' : '', sealed ? 'disabled' : '', loading ? 'loading' : '', bad ? 'error' : '', isEmpty ? 'empty' : ''].filter(Boolean).join(' ');
  const labelId = `${uid}-label`;
  const listId = `${uid}-list`;

  const toggle = () => {
    if (sealed) return;
    const next = !innerOpen;
    setInnerOpen(next);
    onOpenChange?.(next);
  };

  const choose = (zone: string) => {
    if (sealed) return;
    setSelected(zone);
    setInnerOpen(false);
    onOpenChange?.(false);
    onSelect?.(zone);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="timezone-select"
      data-part="root"
      data-state={states || undefined}
      role="group"
      aria-labelledby={labelId}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <span id={labelId} data-part="label" className={LABEL}>{label ?? t('label')}</span>
      <div className={ROW}>
        <input
          data-part="search"
          type="search"
          inputMode="search"
          aria-label={t('searchLabel')}
          aria-controls={listId}
          placeholder={t('searchPlaceholder')}
          className={SEARCH}
          value={query}
          disabled={sealed}
          onChange={(event) => { setQuery(event.target.value); if (!innerOpen) { setInnerOpen(true); onOpenChange?.(true); } }}
          onKeyDown={(event) => { if (event.key === 'Escape' && innerOpen) { event.preventDefault(); setInnerOpen(false); onOpenChange?.(false); } }}
        />
        <button type="button" data-part="trigger" className={TRIGGER} aria-expanded={innerOpen} aria-controls={listId} aria-label={t('toggleLabel')} disabled={sealed} onClick={toggle}>
          <Icon name="globe" size="md" aria-hidden="true" />
        </button>
      </div>
      <div id={listId} data-part="panel" role="listbox" aria-label={t('listLabel')} hidden={!innerOpen} className={PANEL}>
        {filtered.map((zone) => (
          <button
            key={zone}
            type="button"
            role="option"
            data-part="option"
            data-value={zone}
            aria-selected={zone === selected}
            className={[OPTION, zone === selected ? OPTION_SELECTED : ''].join(' ')}
            disabled={sealed}
            onClick={() => choose(zone)}
          >
            <span className="min-w-0 flex-1 truncate">{zone}</span>
            {zone === selected ? <Icon name="check" size="sm" aria-hidden="true" /> : null}
          </button>
        ))}
      </div>
      <p data-part="empty" role="status" hidden={!isEmpty} className={MESSAGE}>
        {loading ? t('loading') : t('empty')}
      </p>
      <p data-part="error" role={bad ? 'alert' : undefined} hidden={!bad} className={ERROR}>{error ?? ''}</p>
    </div>
  );
});
