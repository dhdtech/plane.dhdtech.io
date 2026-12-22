/** Inline alert component with tones, live-region role, dismiss and action parts. */
import { forwardRef, useCallback, useRef, useState, type HTMLAttributes } from 'react';
import { CircleAlert, CircleCheck, CircleX, TriangleAlert, X } from 'lucide-react';
import { Button, type ButtonProps } from '../button/Button';
import { IconButton, type IconButtonProps } from '../icon-button/IconButton';
import { translatorFor } from '../messages';

export type InlineAlertTone = 'success' | 'warning' | 'error' | 'info';

export interface InlineAlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onDismiss' | 'title'> {
  tone?: InlineAlertTone;
  title?: string;
  description?: string;
  dismissible?: boolean;
  action?: () => void;
  actionLabel?: string;
  onDismiss?: () => void;
}

const GLYPH: Record<InlineAlertTone, typeof CircleAlert> = {
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleX,
  info: CircleAlert,
};

/** The tone backs the root's leading edge; the glyph carries it too, on the surface the contract declares. */
const TONE_EDGE: Record<InlineAlertTone, string> = {
  success: 'border-s-success',
  warning: 'border-s-warning',
  error: 'border-s-error',
  info: 'border-s-info',
};

const TONE_TEXT: Record<InlineAlertTone, string> = {
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-error',
  info: 'text-info',
};

/** The urgent tones interrupt; the rest are announced politely, as a live status. */
const URGENT: ReadonlyArray<InlineAlertTone> = ['error', 'warning'];

const ROOT =
  'isolate flex w-full flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-card border-s-[length:var(--component-alert-edge-width)] ' +
  'bg-surface-alert p-4 text-text-body ' +
  'motion-safe:transition-opacity motion-safe:duration-[var(--duration-base)] motion-safe:ease-[var(--easing-standard)]';

/** The composed parts: the icon-only close is §12's IconButton, the worded action is its Button. */
const TRIGGER_PART = { 'data-part': 'trigger' } as ButtonProps;

export const InlineAlert = forwardRef<HTMLDivElement, InlineAlertProps>(function InlineAlert(
  { tone = 'info', title, description, dismissible = false, action, actionLabel, onDismiss, className, ...rest },
  ref,
) {
  const t = translatorFor('inline-alert');
  const [dismissed, setDismissed] = useState(false);
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  const dismiss = useCallback(() => {
    setDismissed(true);
    dismissRef.current?.();
  }, []);

  const Glyph = GLYPH[tone] ?? GLYPH.info;
  /** The close part: icon-only, so its name is the catalogue's word and never visible text. */
  const closePart = { 'data-part': 'close', label: t('dismiss') } as IconButtonProps;
  const urgent = URGENT.includes(tone);
  const state = dismissed ? 'closed' : 'open';
  const rootClassName = [
    ROOT,
    TONE_EDGE[tone] ?? TONE_EDGE.info,
    // Resting frame is opacity-100; ds-alert-enter is the gated entrance keyframe.
    'opacity-100 ds-alert-enter',
    dismissed ? 'hidden' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      {...rest}
      ref={ref}
      role={urgent ? 'alert' : 'status'}
      aria-label={title}
      className={rootClassName}
      data-ui="inline-alert"
      data-part="root"
      data-state={state}
    >
      <div className="flex items-start gap-3">
        {/* Glyph keeps its size token, never shrinks, and sits on the first line. */}
        <span className="mt-[var(--component-alert-glyph-offset)] inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center">
          <Glyph
            data-part="icon"
            aria-hidden="true"
            focusable="false"
            className={`size-full ${TONE_TEXT[tone] ?? TONE_TEXT.info}`}
          />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {/* text: wrap -- both lines break between words, and neither is cut. */}
          <h3 className="text-body font-semibold break-words" data-part="header" hidden={!title}>
            {title}
          </h3>
          <p className="text-body break-words" data-part="body" hidden={!description}>
            {description}
          </p>
        </div>
        {/* Icon-only close: built-in name; only the padding nudge is local. */}
        <IconButton
          {...(dismissible ? {} : { hidden: true })}
          {...closePart}
          style="ghost"
          className={dismissible ? 'text-text-body -me-1 -mt-1' : undefined}
          onActivate={dismiss}
        >
          <X aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" />
        </IconButton>
      </div>
      {/* text: whole; 44px floor is layout only, never a frame override. */}
      <Button
        {...TRIGGER_PART}
        variant="outline"
        size="sm"
        {...(action ? {} : { hidden: true })}
        className={action ? 'w-full min-h-11 sm:w-auto sm:self-start' : undefined}
        onActivate={() => action?.()}
      >
        {actionLabel ?? t('action')}
      </Button>
    </div>
  );
});
