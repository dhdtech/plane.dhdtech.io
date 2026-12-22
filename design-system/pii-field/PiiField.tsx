/**
 * §68 -- a read-only variant of §10 input-text that masks a sensitive
 * identifier until a justification is typed and recorded. The rule lives in
 * the core (core/pii-field/core.ts); this file is the React binding. The raw
 * value is never in the DOM while the field is collapsed: the control renders
 * the mask band and the value is written in only in the expanded state.
 * Field chrome is the family's own (input-text/useField). Every control is
 * the Button primitive -- no hand-rolled button lives in this file.
 */
import { forwardRef, useEffect, useMemo, useRef, useState, type ComponentPropsWithRef, type KeyboardEvent } from 'react';
import { Button } from '../button/Button';
import type { Actor, MaskedValue } from '../types';
import { useCore } from '../core/_kit/use-core';
import { keyName } from '../core/_kit/react';
import { translatorFor } from '../messages';
import { core, maskOf, pfHelper, shownText, type PFAction, type PFProps, type PFState } from '../core/pii-field/core';
import { toReactAttrs as dom } from '../core/_kit/attrs';
import { cn, FieldHelper, FieldLabel, FIELD_CONTROL, FIELD_TARGET } from '../input-text/useField';

export interface PiiFieldProps extends Omit<ComponentPropsWithRef<'div'>, 'onCopy' | 'children'> {
  /** The sensitive identifier. Never rendered while the field is `collapsed`. */
  value?: string | null;
  revealed?: boolean;
  requiresJustification?: boolean;
  minJustificationLength?: number;
  /** Required: an unset actor blocks the reveal, so an anonymous reveal is not a path this offers. */
  actor: Actor | null;
  label?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  disabled?: boolean | null;
  required?: boolean;
  /** Epoch ms to stamp the reveal with. Absent, the clock is read when the reveal reduces -- never the
   *  mount time, which recorded the page load as the moment the identifier was read. */
  now?: number;
  onReveal?: (value: MaskedValue) => void;
  onCopy?: (value: MaskedValue) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default';

const ROOT = 'group flex w-fit min-w-0 max-w-full flex-col gap-2 text-text-body motion-safe:transition-colors';

/** The mask sits on its own surface, distinct from the raised surface the control sits on. */
/** text: whole -- the mask band is one line, in full, and it never gives way to the copy control. */
const MASK = 'shrink-0 rounded-sm bg-surface-mask px-2 py-1 font-mono whitespace-nowrap text-text-body';

/** text: whole -- nothing may be lost: the value BREAKS rather than clips. `overflow-wrap: anywhere`
 *  lets it break inside a long identifier and shrink the row with it, so the reader can read and select
 *  the whole value instead of a silent cut. No ellipsis and no `overflow: hidden`. */
const VALUE = 'min-w-0 max-w-full font-mono text-text-body [overflow-wrap:anywhere]';

const JUSTIFICATION =
  `block min-h-[var(--component-field-height)] w-full min-w-0 max-w-full rounded-md border-[length:var(--border-width-hairline)] border-border-default ` +
  `bg-surface-raised px-2 text-base text-text-body placeholder:text-text-muted ${FOCUS} ` +
  'motion-safe:transition-[box-shadow] motion-safe:duration-fast motion-safe:ease-standard ' +
  'aria-[invalid=true]:border-error';

/** text: single -- the justification's own hint: one line, in full, with the full copy in `title`. */
const HINT = 'block w-full max-w-full truncate text-sm text-text-muted';

export const PiiField = forwardRef<HTMLDivElement, PiiFieldProps>(function PiiField(
  {
    value = null,
    revealed = false,
    requiresJustification = true,
    minJustificationLength = 10,
    actor,
    label = null,
    helper = null,
    error = null,
    success = null,
    disabled = false,
    required = false,
    now: nowProp,
    onReveal,
    onCopy,
    className,
    ...rest
  },
  ref,
) {
  // now is a getter so the stamp is the reveal moment, not mount time.
  const props: PFProps = useMemo(
    () => ({
      value, revealed, requiresJustification, minJustificationLength, actor, label, helper, error, success, disabled, required,
      get now(): number { return nowProp ?? Date.now(); },
    }),
    [value, revealed, requiresJustification, minJustificationLength, actor, label, helper, error, success, disabled, required, nowProp],
  );

  const [focus, setFocus] = useState<'reveal' | 'justification' | null>(null);
  const revealRef = useRef<HTMLButtonElement | null>(null);
  const justificationRef = useRef<HTMLInputElement | null>(null);

  const handle = useRef<(name: string, payload: unknown) => void>(() => {});
  handle.current = (name, payload) => {
    if (name === '$focus') setFocus(payload as 'reveal' | 'justification');
    if (name === 'onReveal') onReveal?.(payload as MaskedValue);
    if (name === 'onCopy') onCopy?.(payload as MaskedValue);
  };

  const binding = useCore<PFProps, PFState, PFAction>(core, props, (event) => handle.current(event.name, event.payload));
  const { attrs, state } = binding;

  // Focus applies after commit: core emits $focus while the input is out of DOM.
  useEffect(() => {
    if (focus === null) return;
    setFocus(null);
    if (focus === 'reveal') revealRef.current?.focus();
    else justificationRef.current?.focus();
  }, [focus, state]);

  const line = pfHelper(state, props, binding.env);
  const masked = maskOf(value);
  const shown = shownText(state, props);
  const t = translatorFor('pii-field');
  /** Enter and Space arrive on the button as its own click; only Escape needs the keydown map. */
  const onRevealKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (keyName(event.key) !== 'Escape') return;
    if (binding.press('Escape')) event.preventDefault();
  };
  const asking = attrs.justification !== undefined;
  /** The copy outcome, announced through its own polite live region: the shared `FieldHelper` carries the
   *  message tone and no live region of its own, so the announcement lives beside it. */
  const announce = state.copy === 'copied' ? t('copied') : state.copy === 'failed' ? t('copyFailed') : '';
  /** The visible hint carries the field's name: one string for the reader's eye and the reader's AT alike. */
  const justificationHint = `${binding.env.baseId}-justification-hint`;

  return (
    <div
      {...rest}
      ref={ref}
      className={[ROOT, className].filter(Boolean).join(' ')}
      data-ui="pii-field"
      data-part="root"
      {...attrs.root}
    >
      {/* Label row is the family's: Label draws truncation and required marker. */}
      <FieldLabel binding={binding} label={label} required={required} />

      {/* Value line, then a full-width reveal target below it for phones. */}
      <div className="flex w-full min-w-0 max-w-full flex-col gap-2">
        <div className="flex w-full min-w-0 max-w-full items-stretch gap-2">
          {/* Control is the family field box; only the read layout is added. */}
          {/* data-part-label is empty: control text is the core's mask, not args. */}
          <output {...attrs.control} data-part="control" data-part-label="" tabIndex={0} className={cn(FIELD_CONTROL, 'flex items-center gap-2')}>
            <span {...attrs.mask} data-part="mask" className={MASK} hidden={state.revealed}>
              {masked}
            </span>
            {/* Mask-to-value swap is instant; no entrance on the revealed value. */}
            {state.revealed ? <span className={VALUE}>{shown}</span> : null}
          </output>
          <Button
            variant="outline"
            size="sm"
            {...attrs.copy}
            data-part="copy"
            className={FIELD_TARGET}
            /* Copy announces the MaskedValue trace only while expanded. */
            onActivate={() => {
              binding.dispatch({ type: 'copy' });
              // Never write unrevealed ids; copy outcome returns as its own action.
              if (!state.revealed || value === null || value === undefined) return;
              const clip = navigator.clipboard;
              if (!clip?.writeText) {
                binding.dispatch({ type: 'copyFailed' });
                return;
              }
              void clip.writeText(value).then(
                () => binding.dispatch({ type: 'copied' }),
                () => binding.dispatch({ type: 'copyFailed' }),
              );
            }}
          >
            {t('copy')}
          </Button>
        </div>

        {/* Reveal opens justification; hidden while asking, label follows state. */}
        <span hidden={asking}>
          <Button
            variant="outline"
            {...attrs.reveal}
            ref={revealRef}
            data-part="reveal"
            className={cn(FIELD_TARGET, 'w-full sm:w-auto sm:self-start')}
            onActivate={() => binding.dispatch({ type: 'ask' })}
            onKeyDown={onRevealKey}
          >
            {state.revealed ? t('hide') : t('reveal')}
          </Button>
        </span>

        {asking && attrs.justification ? (
          <div className="flex w-full min-w-0 max-w-full flex-col gap-2 ds-card-enter">
            {/* Hint names the field: visible line, title in title, aria-labelledby. */}
            <span id={justificationHint} title={t('justification')} className={HINT}>
              {t('justification')}
            </span>
            {/* ≥16px so focusing it never zooms (M8). */}
            <input
              {...dom(attrs.justification)}
              ref={justificationRef}
              data-part="justification"
              className={JUSTIFICATION}
              type="text"
              inputMode="text"
              autoComplete="off"
              enterKeyHint="done"
              aria-label={undefined}
              aria-labelledby={justificationHint}
              value={state.justification}
              onChange={(event) => binding.dispatch({ type: 'type', text: event.currentTarget.value })}
              onKeyDown={(event) => {
                const name = keyName(event.key);
                // enterKeyHint=done confirms on Enter; Escape cancels the form.
                if ((name === 'Enter' || name === 'Escape') && binding.press(name)) event.preventDefault();
              }}
            />
            {/* Confirm reveals; cancel leaves; pointer-only readers not trapped. */}
            <div className="flex w-full min-w-0 max-w-full flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                {...attrs.confirm}
                data-part="confirm"
                className={FIELD_TARGET}
                onActivate={() => binding.dispatch({ type: 'confirm' })}
              >
                {t('confirmReveal')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                data-part="cancel"
                onActivate={() => binding.dispatch({ type: 'cancel' })}
              >
                {t('cancel')}
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      {/* FieldHelper wraps text; its error node announces on appear. */}
      <div key={line ? line.text : ''} className="ds-total-roll">
        <FieldHelper binding={{ attrs: binding.attrs, message: line?.text ?? null, tone: line?.tone }} />
      </div>
      {/* Copy outcome announces in its own polite live region. */}
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>
    </div>
  );
});
