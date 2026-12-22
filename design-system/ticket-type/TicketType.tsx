/** Ticket type badge, icon and selector with emoji/icon/color logos and hierarchy validation. */
import { forwardRef, useEffect, useId, useState, type HTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';

export interface TicketTypeModel {
  id: string;
  name: string;
  logoKind: 'emoji' | 'icon' | 'color';
  emoji?: string | null;
  icon?: string | null;
  color?: string | null;
  active?: boolean;
  parentId?: string | null;
  hasChildren?: boolean;
  level?: number | null;
}

export interface TicketTypeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  types?: Array<TicketTypeModel> | null;
  value?: string | null;
  display?: 'badge' | 'icon' | 'selector';
  /** Live filtering: only active types are offered. */
  live?: boolean;
  /** Parent context: only types whose parentId matches are offered as children. */
  parentId?: string | null;
  /** The current type may have children; leaf-only restrictions apply. */
  hasChildren?: boolean;
  disabled?: boolean;
  loading?: boolean;
  empty?: boolean;
  error?: string | null;
  onChange?: (id: string) => void;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-2 text-text-body';
const BADGE =
  'inline-flex min-h-[var(--component-field-height)] max-w-full items-center gap-2 rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body';
const LOGO = 'inline-flex size-[var(--size-6)] shrink-0 items-center justify-center rounded-full text-body';
const LIST = 'flex w-full min-w-0 flex-col gap-1';
const OPTION =
  'flex min-h-[var(--component-field-height)] w-full cursor-pointer items-center gap-2 rounded-sm px-2 text-start text-body text-text-body hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const OPTION_SELECTED = 'bg-surface-selected font-medium';
const MESSAGE = 'm-0 text-caption text-error';
const EMPTY = 'm-0 text-caption text-text-muted';

function logoOf(type: TicketTypeModel, className: string, size: 'sm' | 'md' = 'sm') {
  if (type.logoKind === 'emoji') {
    return <span data-part="logo" className={className} aria-hidden="true">{type.emoji ?? '●'}</span>;
  }
  if (type.logoKind === 'icon') {
    return (
      <span data-part="logo" className={className} aria-hidden="true">
        <Icon name={type.icon ?? 'circle'} size={size} aria-hidden="true" />
      </span>
    );
  }
  return <span data-part="logo" className={className} style={{ backgroundColor: type.color ?? 'var(--color-surface-sunken)' }} aria-hidden="true" />;
}

/**
 * Reports whether choosing `candidate` under `current` would close a hierarchy cycle.
 *
 * @param candidate - Candidate type.
 * @param current - Current type id.
 * @param all - All known types.
 * @returns True when the candidate is a descendant of the current type.
 */
function wouldCycle(candidate: TicketTypeModel, current: string | null, all: Array<TicketTypeModel>): boolean {
  if (current === null || candidate.id === current) return false;
  let cursor: string | null | undefined = candidate.parentId ?? null;
  const seen = new Set<string>();
  while (cursor) {
    if (cursor === current) return true;
    if (seen.has(cursor)) return false;
    seen.add(cursor);
    cursor = all.find((t) => t.id === cursor)?.parentId ?? null;
  }
  return false;
}

export const TicketType = forwardRef<HTMLDivElement, TicketTypeProps>(function TicketType(
  {
    types = null,
    value = null,
    display = 'badge',
    live = false,
    parentId = null,
    hasChildren = false,
    disabled = false,
    loading = false,
    empty = false,
    error = null,
    onChange,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('ticket-type');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [all, setAll] = useState<Array<TicketTypeModel>>(types ?? []);
  const [selected, setSelected] = useState<string | null>(value);
  const [notice, setNotice] = useState<string | null>(null);

  // Accept new types from the host without losing any locally selected value.
  useEffect(() => { if (types !== null) setAll(types); }, [types]);
  useEffect(() => { setSelected(value); }, [value]);

  const current = selected ?? value;
  const offered = all.filter((type) => {
    if (live && type.active === false) return false;
    if (parentId !== null && (type.parentId ?? null) !== parentId) return false;
    if (hasChildren && parentId === null && type.hasChildren === true) return false;
    return true;
  });
  const currentType = all.find((type) => type.id === current) ?? null;
  const sealed = disabled || loading;
  const isEmpty = empty || offered.length === 0;
  const bad = Boolean(error || notice);
  const states = [sealed ? 'disabled' : '', loading ? 'loading' : '', bad ? 'error' : '', isEmpty ? 'empty' : ''].filter(Boolean).join(' ');
  const titleId = `${uid}-title`;

  const pick = (candidate: TicketTypeModel) => {
    if (sealed) return;
    if (wouldCycle(candidate, current, all)) {
      setNotice(t('cycle', { name: candidate.name }));
      return;
    }
    setNotice(null);
    setSelected(candidate.id);
    onChange?.(candidate.id);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="ticket-type"
      data-part="root"
      data-state={states || undefined}
      data-display={display}
      role="group"
      aria-label={t('selectorLabel')}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <span data-part="badge" className={BADGE} role="status" aria-label={currentType ? t('selectedNamed', { name: currentType.name }) : t('none')}>
        {currentType ? logoOf(currentType, LOGO) : <span className={LOGO} aria-hidden="true">●</span>}
        <span data-part="name" className="min-w-0 truncate">{currentType?.name ?? t('none')}</span>
      </span>

      <div data-part="list" role="group" aria-label={t('selectorLabel')} className={LIST} hidden={display !== 'selector'}>
        {offered.map((type) => {
          const chosen = type.id === current;
          return (
            <button
              key={type.id}
              type="button"
              data-part="option"
              data-value={type.id}
              aria-pressed={chosen}
              className={[OPTION, chosen ? OPTION_SELECTED : ''].join(' ')}
              disabled={sealed}
              onClick={() => pick(type)}
            >
              {logoOf(type, LOGO)}
              <span data-part="name" className="min-w-0 flex-1 truncate">{type.name}</span>
            </button>
          );
        })}
      </div>

      <p data-part="empty" role="status" hidden={!isEmpty} className={EMPTY}>
        {loading ? t('loading') : t('empty')}
      </p>
      <p data-part="message" role={bad ? 'alert' : undefined} aria-live="polite" hidden={!bad} className={MESSAGE}>{notice ?? error ?? ''}</p>
    </div>
  );
});
