/** Entity card for project, cycle and module variants with cover, logo, metadata, progress and quick actions. */
import { forwardRef, useId, useMemo, type HTMLAttributes } from 'react';
import { Button } from '../button/Button';
import { translatorFor } from '../messages';
import { Progress } from '../progress/Progress';
import type { RowAction } from '../types';

export interface EntityCardMeta {
  label: string;
  value: string;
}

export interface EntityCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'onSelect'> {
  id?: string;
  variant?: 'project' | 'cycle' | 'module';
  title: string;
  identifier?: string | null;
  description?: string | null;
  cover?: string | null;
  logo?: string | null;
  metadata?: Array<EntityCardMeta>;
  progress?: number | null;
  quickActions?: Array<RowAction>;
  selected?: boolean;
  disabled?: boolean;
  loading?: boolean;
  onActivate?: (id: string) => void;
  onQuickAction?: (event: { id: string; action: string }) => void;
}

const RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT =
  'group relative flex w-full min-w-0 flex-col overflow-hidden rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised text-text-body shadow-sm motion-safe:transition-[border-color,box-shadow] motion-safe:duration-fast motion-safe:ease-standard data-[state~=selected]:border-[color:var(--color-surface-brand)] aria-disabled:opacity-[var(--opacity-disabled)]';
const COVER = 'block h-[calc(var(--space-6)*2)] w-full object-cover';
const BODY = 'flex min-w-0 flex-col gap-3 p-4';
const HEAD = 'flex min-w-0 items-start gap-3';
const LOGO_BOX =
  'flex size-[var(--icon-size-lg)] shrink-0 items-center justify-center overflow-hidden rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken text-caption font-semibold text-text-heading';
const MARK = 'text-caption font-semibold text-text-heading';
const TRIGGER =
  'min-w-0 cursor-pointer bg-transparent p-0 text-start text-body font-semibold text-text-heading focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed';
const TITLE = 'block min-w-0 break-words';
const IDENTIFIER = 'shrink-0 whitespace-nowrap text-caption text-text-muted';
const DESCRIPTION = 'text-caption text-text-body break-words';
const META_LIST = 'flex flex-wrap items-center gap-x-4 gap-y-1';
const META = 'inline-flex min-w-0 items-baseline gap-1 text-caption';
const META_LABEL = 'whitespace-nowrap text-text-muted';
const META_VALUE = 'min-w-0 break-words text-text-body';
const ACTIONS = 'flex flex-wrap items-center gap-2';
const QUICK =
  'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const SKELETON = 'h-4 w-full rounded-sm bg-surface-mask';
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';

/**
 * Allows only http(s), relative paths and inline image data as an image source.
 *
 * @param url - Candidate source.
 * @returns A safe source or null.
 */
function safeImage(url: string | null | undefined): string | null {
  if (!url) return null;
  const value = url.trim();
  if (!value) return null;
  return /^(https?:\/\/|\/|\.\/|\.\.\/|data:image\/)/i.test(value) ? value : null;
}

export const EntityCard = forwardRef<HTMLElement, EntityCardProps>(function EntityCard(
  {
    id,
    variant = 'project',
    title,
    identifier = null,
    description = null,
    cover = null,
    logo = null,
    metadata = [],
    progress = null,
    quickActions = [],
    selected = false,
    disabled = false,
    loading = false,
    onActivate,
    onQuickAction,
    className,
    ...rest
  },
  ref,
) {
  const t = useMemo(() => translatorFor('entity-card'), []);
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const titleId = `${baseId}-title`;
  const coverSrc = safeImage(cover);
  const logoSrc = safeImage(logo);
  const identity = id ?? title;
  const stateList = [selected ? 'selected' : null, disabled ? 'disabled' : null, loading ? 'loading' : null].filter(Boolean) as Array<string>;
  const percent = typeof progress === 'number' && Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : null;
  const mark = variant === 'project' ? 'PR' : variant === 'cycle' ? 'CY' : 'MD';

  return (
    <article
      {...rest}
      ref={ref}
      data-ui="entity-card"
      data-part="root"
      data-variant={variant}
      data-state={stateList.length ? stateList.join(' ') : undefined}
      role="article"
      aria-labelledby={titleId}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {coverSrc && !loading ? <img data-part="cover" src={coverSrc} alt="" className={COVER} /> : null}
      <div className={BODY}>
        {loading ? (
          <div className="flex w-full flex-col gap-2" aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <div key={index} data-part="skeleton" className={SKELETON} />
            ))}
          </div>
        ) : (
          <>
            <div className={HEAD}>
              {logoSrc ? (
                <span className={LOGO_BOX}>
                  <img data-part="logo" src={logoSrc} alt="" className="size-full object-cover" />
                </span>
              ) : (
                <span className={LOGO_BOX}>
                  <span data-part="mark" className={MARK} aria-hidden="true">
                    {mark}
                  </span>
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex min-w-0 items-baseline gap-2">
                  <Button
                    bare
                    data-part="trigger"
                    id={titleId}
                    className={TRIGGER}
                    disabled={disabled}
                    onActivate={() => onActivate?.(identity)}
                  >
                    <span data-part="title" className={TITLE}>
                      {title}
                    </span>
                  </Button>
                  {identifier ? (
                    <span data-part="identifier" className={IDENTIFIER}>
                      {identifier}
                    </span>
                  ) : null}
                </span>
                {description ? (
                  <p data-part="description" className={DESCRIPTION}>
                    {description}
                  </p>
                ) : null}
              </span>
            </div>
            {metadata.length ? (
              <div className={META_LIST}>
                {metadata.map((entry) => (
                  <span key={`${entry.label}-${entry.value}`} data-part="metadata" className={META}>
                    <span data-part="label" className={META_LABEL}>
                      {entry.label}
                    </span>
                    <span data-part="value" className={META_VALUE}>
                      {entry.value}
                    </span>
                  </span>
                ))}
              </div>
            ) : null}
            {percent !== null ? (
              <div data-part="progress" className="w-full min-w-0">
                <Progress value={percent} aria-label={t('progress', { title })} />
              </div>
            ) : null}
            <div data-part="actions" className={ACTIONS}>
              {quickActions.map((action) => (
                <Button
                  key={action.id}
                  bare
                  data-part="quick-action"
                  className={`${QUICK} ${FOCUS}`}
                  disabled={disabled}
                  aria-label={`${action.label} ${title}`}
                  onActivate={() => onQuickAction?.({ id: identity, action: action.id })}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          </>
        )}
      </div>
    </article>
  );
});
