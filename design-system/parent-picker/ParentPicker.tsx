/** ParentPicker: parent/sub-issue hierarchy rules, allowed child types, cycle prevention and parent tag actions. */
import { forwardRef, useState, type HTMLAttributes } from 'react';
import { CircleAlert, CornerDownRight, Lock, Search, Trash2, X } from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, joinStates } from '../core/work-item/ui';
import type { ParentCandidate, TicketTypeOption } from '../core/work-item/types';

export interface ParentPickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  workItemId: string;
  ticketTypes?: TicketTypeOption[];
  currentType?: string;
  parent?: ParentCandidate | null;
  siblings?: ParentCandidate[];
  candidates?: ParentCandidate[];
  open?: boolean;
  loading?: boolean;
  error?: string | null;
  validationError?: string | null;
  onSelectParent?: (id: string) => void;
  onSelectType?: (type: string) => void;
  onRemoveParent?: () => void;
  onSearch?: (query: string) => void;
  onRetry?: () => void;
}

export const ParentPicker = forwardRef<HTMLDivElement, ParentPickerProps>(function ParentPicker(
  {
    workItemId, ticketTypes = [], currentType = 'task', parent = null, siblings = [], candidates = [],
    open = true, loading = false, error = null, validationError = null, onSelectParent, onSelectType,
    onRemoveParent, onSearch, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('parent-picker');
  const [localParent, setLocalParent] = useState<ParentCandidate | null>(parent);
  const [localType, setLocalType] = useState(currentType);
  const [query, setQuery] = useState('');
  const [cycleError, setCycleError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const currentOption = ticketTypes.find((tt) => tt.id === localType) ?? null;
  const canHaveChildren = currentOption?.canHaveChildren !== false;
  const parentAllowed = localParent?.allowedChildTypes ?? (
    localParent ? ticketTypes.find((tt) => tt.id === localParent.ticketType)?.allowedChildTypes ?? [] : []
  );
  const defaultsTo = localParent
    ? ticketTypes.find((tt) => tt.id === localParent.ticketType)?.defaultChildType ?? parentAllowed[0] ?? null
    : null;

  const isCycle = (candidate: ParentCandidate): boolean =>
    candidate.id === workItemId || Boolean(candidate.descendantIds?.includes(workItemId));
  const optionFor = (typeId: string): TicketTypeOption | null => ticketTypes.find((tt) => tt.id === typeId) ?? null;
  const canBeParent = (candidate: ParentCandidate): boolean => {
    const option = optionFor(candidate.ticketType);
    if (option && option.canHaveChildren === false) return false;
    if (isCycle(candidate)) return false;
    if (!canHaveChildren) return false;
    return true;
  };

  const trimmed = query.trim().toLowerCase();
  const filtered = candidates.filter((c) => !trimmed || c.identifier.toLowerCase().includes(trimmed) || c.title.toLowerCase().includes(trimmed));
  const eligible = filtered.filter(canBeParent);
  const showValidation = validationError ?? cycleError;
  const state = joinStates(
    open && 'open',
    loading && 'loading',
    Boolean(error) && 'error',
    Boolean(showValidation || cycleError) && 'invalid',
  );

  const chooseParent = (candidate: ParentCandidate) => {
    if (isCycle(candidate)) {
      setCycleError(t('cycleRejected', { label: `${candidate.identifier} ${candidate.title}`.trim() }));
      setAnnouncement('');
      return;
    }
    const option = optionFor(candidate.ticketType);
    if (option?.canHaveChildren === false) {
      setCycleError(null);
      setAnnouncement(t('noEligible'));
      return;
    }
    setCycleError(null);
    setLocalParent(candidate);
    const allowed = candidate.allowedChildTypes ?? option?.allowedChildTypes ?? [];
    if (allowed.length > 0 && !allowed.includes(localType)) {
      const next = option?.defaultChildType ?? allowed[0]!;
      setLocalType(next);
      setAnnouncement(t('typeRewritten', { type: next }));
      onSelectType?.(next);
    } else {
      setAnnouncement(t('parentSelected', { label: `${candidate.identifier}` }));
    }
    onSelectParent?.(candidate.id);
  };

  const chooseType = (typeId: string) => {
    if (parentAllowed.length > 0 && !parentAllowed.includes(typeId)) return;
    setLocalType(typeId);
    onSelectType?.(typeId);
  };

  const removeParent = () => {
    if (!localParent) return;
    setLocalParent(null);
    setCycleError(null);
    setAnnouncement(t('parentRemoved'));
    onRemoveParent?.();
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="parent-picker"
      data-part="root"
      data-state={state}
      role="region"
      aria-label={t('rootLabel')}
      className={cx('flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 text-body text-text-body', className)}
    >
      <header data-part="header" className="flex min-w-0 items-center justify-between gap-2">
        <h2 className="text-subtitle font-medium text-text-heading">{t('title')}</h2>
        <span className="whitespace-nowrap text-caption text-text-muted">{workItemId}</span>
      </header>

      {loading && (
        <div role="status" aria-live="polite" className="text-caption text-text-muted">{t('loading')}</div>
      )}
      {error && (
        <div data-part="validation" role="alert" className="flex flex-wrap items-center gap-2 text-caption text-error">
          <span>{error}</span>
          <button type="button" onClick={() => onRetry?.()} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
            {t('retry')}
          </button>
        </div>
      )}

      <div data-part="parent-tag" className="flex min-w-0 flex-wrap items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-2 py-1 text-caption">
        <span className="text-text-muted">{t('parentTag')}</span>
        <span data-text="single" className="min-w-0 truncate whitespace-nowrap text-text-body">
          {localParent ? `${localParent.identifier} ${localParent.title}` : t('noParent')}
        </span>
        <span className="min-w-0 flex-1" />
        <button
          type="button"
          data-part="remove"
          disabled={!localParent}
          aria-disabled={!localParent || undefined}
          aria-label={localParent ? t('removeNamed', { label: localParent.identifier }) : t('removeParent')}
          onClick={removeParent}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-error disabled:opacity-[var(--opacity-disabled)]`}
        >
          <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('removeParent')}
        </button>
      </div>

      {showValidation && (
        <div data-part="validation" role="alert" className="flex items-start gap-1 break-words text-caption text-error">
          <CircleAlert aria-hidden="true" className="mt-0.5 h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
          <span>{showValidation}</span>
        </div>
      )}
      {announcement && (
        <div data-part="notice" role="status" aria-live="polite" className="text-caption text-state-dirty">{announcement}</div>
      )}
      {!canHaveChildren && (
        <div data-part="message" className="flex items-center gap-1 text-caption text-text-muted">
          <Lock aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('cannotHaveChildren')}
        </div>
      )}

      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-caption text-text-muted">{t('currentType')}</span>
        <div data-part="ticket-type" className="flex min-w-0 flex-wrap items-center gap-1">
          {ticketTypes
            .filter((tt) => parentAllowed.length === 0 || parentAllowed.includes(tt.id))
            .map((tt) => {
              const active = tt.id === localType;
              return (
                <button
                  key={tt.id}
                  type="button"
                  data-part="type-option"
                  data-type={tt.id}
                  aria-pressed={active}
                  onClick={() => chooseType(tt.id)}
                  className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${active ? 'border-border-selected bg-surface-selected text-text-body' : 'bg-surface-default text-text-muted'}`}
                >
                  {tt.label}
                </button>
              );
            })}
        </div>
      </div>

      <div data-part="allowed-types" className="flex min-w-0 flex-wrap items-center gap-1 text-caption">
        <span className="text-text-muted">{t('allowedTypes')}</span>
        {parentAllowed.length === 0 && <span className="text-text-muted">{t('anyChildType')}</span>}
        {parentAllowed.map((childType) => {
          const option = optionFor(childType);
          return (
            <span key={childType} data-part="allowed-type" className="inline-flex items-center gap-1 rounded-sm bg-surface-selected px-2 text-caption text-text-body">
              <CornerDownRight aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
              {option?.label ?? childType}
              {defaultsTo === childType && <span className="text-text-muted">({t('defaultBadge')})</span>}
            </span>
          );
        })}
      </div>

      <div data-part="siblings" className="flex min-w-0 flex-wrap items-center gap-1 text-caption">
        <span className="text-text-muted">{t('siblings')}</span>
        {localParent && siblings.length > 0 ? (
          siblings.map((sibling) => (
            <span key={sibling.id} data-part="sibling" className="rounded-sm border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body">
              {sibling.identifier} {sibling.title}
            </span>
          ))
        ) : (
          <span className="text-text-muted">{localParent ? t('noSiblings') : t('siblingsCleared')}</span>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <label className="flex min-w-0 items-center gap-1 text-caption text-text-muted">
          <Search aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
          <input
            data-part="search"
            type="search"
            aria-label={t('searchPlaceholder')}
            placeholder={t('searchPlaceholder')}
            value={query}
            onChange={(e) => { setQuery(e.target.value); onSearch?.(e.target.value); }}
            className={`${FOCUS} min-h-[var(--component-field-height)] min-w-0 flex-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-2 text-caption text-text-body`}
          />
        </label>
        <div data-part="list" role="listbox" aria-label={t('parentCandidates')} className="flex min-w-0 flex-col gap-1">
          {filtered.length === 0 && (
            <div data-part="no-eligible" role="status" aria-live="polite" className="text-caption text-text-muted">
              {trimmed ? t('noMatch') : t('noEligible')}
            </div>
          )}
          {filtered.length > 0 && eligible.length === 0 && (
            <div data-part="no-eligible" role="status" aria-live="polite" className="text-caption text-text-muted">
              {t('noEligible')}
            </div>
          )}
          {filtered.map((candidate) => {
            const selectable = canBeParent(candidate);
            const active = localParent?.id === candidate.id;
            return (
              <button
                key={candidate.id}
                type="button"
                role="option"
                data-part="candidate"
                data-state={active ? 'selected' : !selectable ? 'disabled' : undefined}
                aria-selected={active}
                disabled={!selectable}
                aria-label={t('selectParent', { identifier: candidate.identifier })}
                onClick={() => chooseParent(candidate)}
                className={`${TOUCH} w-full justify-start border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${active ? 'border-border-selected bg-surface-selected' : 'bg-surface-default'} disabled:opacity-[var(--opacity-disabled)]`}
              >
                <span className="whitespace-nowrap font-medium text-text-heading">{candidate.identifier}</span>
                <span className="min-w-0 truncate whitespace-nowrap text-text-body">{candidate.title}</span>
                <span className="whitespace-nowrap text-text-muted">{candidate.ticketType}</span>
                {isCycle(candidate) && <X aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] text-error" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
});

