/** ErrorState component rendering an icon, message and optional retry action. */
import { forwardRef, useId, type HTMLAttributes } from 'react';
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import { translatorFor } from '../messages';

/** §20 — an icon, the message and a retry action; a page, a table, a KPI card or any card. */
export interface ErrorStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  icon?: string;
  message?: string;
  onRetry?: () => void;
  /** The `data-part` the retry control carries; `trigger` when unset, which is the name §20's own contract
   *  declares. A composite whose own region names that control something else -- lineage-graph's key calls
   *  it `retry` -- passes its name here, and the frame it composes then carries ONE control, under the name
   *  that composite's contract already declares, instead of a second one nobody wired. The same escape the
   *  `Button` primitive ships for its own `data-part`. */
  retryPart?: string;
}

const ROOT = 'flex w-full max-w-[var(--size-message-max)] flex-col items-center gap-3 text-center';

// colour.error carries the mark; the entrance is a shake-then-settle, not a red glyph.
const ICON = 'shrink-0 text-error ds-error-shake';

// text wrap: a server token with no break opportunity moves to its own line.
const BODY = 'w-full text-body text-text-body [overflow-wrap:anywhere] ds-link-enter [animation-delay:calc(var(--i)*var(--stagger-step)*3)]';

// The retry target is the library's primary button; the caller sets only its frame.
const TRIGGER =
  'w-full cursor-pointer sm:w-auto motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ' +
  'ease-[var(--easing-standard)]  motion-safe:active:scale-[var(--motion-press-scale)]';

/** The root's scoped motion: the ambient opacity breath. The press kick is the control's. */
const ROOT_MOTION =
  'ds-flag-breathe';

export const ErrorState = forwardRef<HTMLDivElement, ErrorStateProps>(function ErrorState(
  { icon, message, onRetry, retryPart, className, ...rest },
  ref,
) {
  const t = translatorFor('error-state');
  const bodyId = useId();
  const hasMessage = typeof message === 'string' && message !== '';
  const hasRetry = typeof onRetry === 'function';
  const named = typeof icon === 'string' && icon !== '';

  return (
    <div
      {...rest}
      ref={ref}
      className={[ROOT, ROOT_MOTION, className].filter(Boolean).join(' ')}
      data-ui="error-state"
      data-part="root"
      data-state="error"
      // role=alert IS the live region: the message text is what it announces.
      role="alert"
      // The declared naming channel -- the message names the alert.
      aria-labelledby={hasMessage ? bodyId : undefined}
    >
      {/* Every declared part is a real node; an empty part is hidden. */}
      {/* Icon's glyph registry draws an empty box for an unmapped name. */}
      {/* `hidden` is not an SVG prop, so the unnamed slot uses inline style. */}
      <Icon
        name={icon ?? ''}
        data-part="icon"
        aria-hidden="true"
        className={ICON}
        style={named ? undefined : { display: 'none' }}
      />

      <p id={bodyId} data-part="body" data-text="wrap" className={BODY} style={{ '--i': 1 } as Record<string, number>}>
        {message}
      </p>

      {/* The retry label is whole and comes from the catalogue, never a literal. */}
      {/* Retry renders only with a handler; an unbound trigger is a dead button. */}
      <Button
        variant="primary"
        data-part={retryPart ?? 'trigger'}
        className={TRIGGER}
        hidden={hasRetry ? undefined : true}
        onActivate={() => onRetry?.()}
      >
        {t('retry')}
      </Button>
    </div>
  );
});
