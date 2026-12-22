/**
 * MentionView: inline mention chip for user, entity and work-item mentions.
 */
import { forwardRef, type HTMLAttributes } from 'react';
import { useTranslator } from '../messages';
import { FOCUS, TARGET } from '../editor-shell/styles';

export interface MentionViewProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onRemove'> {
  label: string;
  subtitle?: string;
  kind?: 'user' | 'entity' | 'work-item';
  avatar?: string | null;
  icon?: string | null;
  removable?: boolean;
  selected?: boolean;
  onRemove?: () => void;
  ariaLabel?: string;
}

const KIND_GLYPH: Record<string, string> = {
  user: '\u{1F464}',
  entity: '◈',
  'work-item': '▦',
};

export const MentionView = forwardRef<HTMLSpanElement, MentionViewProps>(function MentionView(
  {
    label,
    subtitle,
    kind = 'user',
    avatar = null,
    icon = null,
    removable = false,
    selected = false,
    onRemove,
    ariaLabel,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('mention-view');
  return (
    <span
      {...rest}
      ref={ref}
      role="group"
      aria-label={ariaLabel ?? t('ariaLabel', { label })}
      data-ui="mention-view"
      data-part="root"
      data-state={selected ? 'selected' : undefined}
      data-kind={kind}
      className={[
        'inline-flex max-w-full min-w-0 items-center gap-1 rounded-[var(--radius-full)] border-[length:var(--border-width-hairline)] px-1.5 py-0.5 text-[length:var(--font-size-sm)] text-text-body',
        selected ? 'border-border-selected bg-surface-selected' : 'border-border-default bg-surface-raised',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {avatar ? (
        <span data-part="avatar" className="inline-flex size-[var(--icon-size-md)] shrink-0 overflow-hidden rounded-full bg-surface-sunken">
          <img src={avatar} alt="" className="size-full object-cover" />
        </span>
      ) : (
        <span data-part="icon" aria-hidden="true" className="inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center rounded-full bg-surface-sunken text-[length:var(--font-size-xs)]">
          {icon ?? KIND_GLYPH[kind] ?? '•'}
        </span>
      )}
      <span data-part="label" className="truncate font-medium">
        {label}
      </span>
      {subtitle ? (
        <span data-part="description" className="truncate text-[length:var(--font-size-xs)] text-text-muted">
          {subtitle}
        </span>
      ) : null}
      {removable ? (
        <button
          type="button"
          data-part="close"
          aria-label={t('remove', { label })}
          className={`inline-flex items-center justify-center rounded-full border-0 bg-transparent text-text-muted hover:text-text-body cursor-pointer ${TARGET} ${FOCUS}`}
          onClick={() => onRemove?.()}
        >
          <span aria-hidden="true">×</span>
        </button>
      ) : null}
    </span>
  );
});
