/** List item row component with avatar, text, selection state, and trailing action. */
import { forwardRef, useId, useState, type ComponentPropsWithoutRef, type KeyboardEvent } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { Button } from '../button/Button';
import { useTranslator } from '../messages';

/** The subset of `statesVocabulary` this row can be in, in the contract's own vocabulary. */
export type ListItemState = 'selected' | 'active' | 'disabled';

export interface ListItemProps extends Omit<ComponentPropsWithoutRef<'li'>, 'title' | 'onActivate'> {
  avatar?: string | null;
  title?: string | null;
  subtitle?: string | null;
  action?: (() => void) | null;
  /** Drives `data-state="selected"`. */
  selected?: boolean;
  /** Drives `data-state="active"` for a state the page owns; a real press drives it too. */
  active?: boolean;
  /** Drives `data-state="disabled"`: the row leaves the tab order and its trailing action goes inert. */
  disabled?: boolean;
  onActivate?: () => void;
}

const ROOT =
  'group flex w-fit min-w-0 min-h-[var(--component-field-height)] items-center gap-3 rounded-md bg-surface-raised px-3 ' +
  'text-body text-text-body motion-safe:transition-[transform,color,background-color,border-color] motion-safe:duration-fast ' +
  'ds-suspends motion-safe:active:scale-[var(--motion-press-scale)] data-[state=selected]:[animation-play-state:paused] ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'cursor-pointer aria-disabled:cursor-not-allowed aria-disabled:opacity-[var(--opacity-disabled)] ' +
  /* Hover applies only without data-state, so stateful frames keep their paint. */
  '[&:not([data-state])]:hover:bg-surface-hover ' +
  'data-[state=selected]:bg-surface-selected data-[state=active]:bg-surface-hover';
/** `whole` on the trigger: the glyph is the only content, so its name is the row's own title. The box is
 *  the trigger's own: it composes Button `bare`, so this class is the whole control, not a frame over one. */
const TRIGGER =
  'inline-flex size-[var(--component-field-height)] shrink-0 items-center justify-center whitespace-nowrap rounded-md ' +
  'text-text-muted focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default aria-disabled:cursor-not-allowed';

export const ListItem = forwardRef<HTMLLIElement, ListItemProps & { 'data-part'?: string }>(function ListItem(
  {
    avatar,
    title,
    subtitle,
    action,
    selected = false,
    active = false,
    disabled = false,
    onActivate,
    className,
    'data-part': callerPart,
    tabIndex,
    onPointerDown,
    onPointerUp,
    onPointerLeave,
    onPointerCancel,
    onBlur,
    onKeyDown,
    ...rest
  },
  ref,
) {
  const [pressed, setPressed] = useState(false);
  const labelId = useId();
  const t = useTranslator('list-item');

  const state: ListItemState | undefined = disabled
    ? 'disabled'
    : selected
      ? 'selected'
      : active || pressed
        ? 'active'
        : undefined;

  const release = () => setPressed(false);

  /* Row is a key control; Enter/Space act only when the row itself is focused. */
  const activateOnKey = (event: KeyboardEvent<HTMLLIElement>) => {
    onKeyDown?.(event);
    if (disabled || event.target !== event.currentTarget) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onActivate?.();
  };

  return (
    <li
      {...rest}
      ref={ref}
      className={[ROOT, className].filter(Boolean).join(' ')}
      data-ui="list-item"
      data-part={callerPart ?? 'root'}
      data-state={state}
      /* No explicit role=listitem; native <li> derives it from its list parent. */
      aria-labelledby={title ? labelId : undefined}
      aria-disabled={disabled ? 'true' : undefined}
      /* A native <li> cannot take aria-selected, so selected rides aria-current. */
      aria-current={selected ? 'true' : undefined}
      /* Disabled rows leave tab order; an explicit tabIndex wins the row's default. */
      tabIndex={tabIndex ?? (disabled ? undefined : 0)}
      onKeyDown={activateOnKey}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (!disabled) setPressed(true);
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        release();
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        release();
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        release();
      }}
      onBlur={(event) => {
        onBlur?.(event);
        release();
      }}
      /* Trigger presses stop propagation and never activate the row. */
      onClick={(event) => {
        if ((event.target as Element).closest('[data-part="trigger"]') !== null) {
          event.stopPropagation();
          return;
        }
        if (disabled) return;
        onActivate?.();
      }}
    >
      {/* Icon always renders hidden; its box uses the --size-10 token. */}
      <img
        className="size-[var(--size-10)] shrink-0 rounded-full object-cover ds-flag-pop [animation-delay:var(--stagger-step)]"
        data-part="icon"
        src={avatar ?? undefined}
        alt=""
        aria-hidden="true"
        hidden={avatar == null || avatar === ''}
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate" data-part="label" id={labelId} title={title ?? undefined}>
          {title}
        </span>
        {/* Muted text fails 4.5:1 on pressed/selected, so caption uses body. */}
        <span
          className="truncate text-caption text-text-muted group-data-[state=active]:text-text-body group-data-[state=selected]:text-text-body motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard motion-safe:translate-y-[1.5px] group-data-[state=active]:translate-y-0 group-data-[state=selected]:translate-y-0"
          data-part="caption"
          title={subtitle ?? undefined}
        >
          {subtitle}
        </span>
      </span>
      {/* Check glyph is the visible half of selected; it hides when unselected. */}
      <span
        data-part="check"
        aria-hidden="true"
        hidden={!selected}
        className="inline-flex shrink-0 items-center justify-center text-text-link"
      >
        <Check className="size-[var(--icon-size-sm)]" />
      </span>
      {/* Trigger composes bare Button; hidden without an action. */}
      <Button
        bare
        className={TRIGGER}
        data-part="trigger"
        hidden={!action}
        /* Chevron is aria-hidden; title falls back to the action label. */
        aria-label={title ?? t('action')}
        /* Use aria-disabled, not disabled, so the trigger stays in the tab order. */
        aria-disabled={disabled ? 'true' : undefined}
        onActivate={() => {
          if (disabled) return;
          action?.();
        }}
      >
        <ChevronRight
          aria-hidden="true"
          className="size-[var(--icon-size-sm)] ds-suspends group-hover:[animation-play-state:paused] group-focus-visible:[animation-play-state:paused] group-data-[state=selected]:[animation-play-state:paused]"
        />
      </Button>
    </li>
  );
});
