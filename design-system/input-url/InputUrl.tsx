/** InputUrl component: a text field validated as an absolute URL with scheme ghosting. */
import { forwardRef, useCallback, useLayoutEffect, useRef, useState, type InputHTMLAttributes } from 'react';
import type { Emit } from '../core/_kit/core';
import type { FieldAction, FieldProps, FieldState } from '../core/_shared/field/core';
import { core, normaliseUrl, type IUProps } from '../core/input-url/core';
import {
  cn,
  FieldHelper,
  FieldLabel,
  FIELD_AFFIX,
  FIELD_CONTROL,
  FIELD_ROOT,
  useCaret,
  useCustomValidity,
  useField,
  reactAttrs,
  useSubmitGuard,
} from '../input-text/useField';

/** §10 -- a text field validated as an absolute URL. The grey completion is two real elements around a
 *  real control -- a leading prefix and a trailing suffix -- never a transparent input over an overlay. */
export interface InputUrlProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'type' | 'disabled' | 'required'>,
    FieldProps {
  value?: string | null;
  onChange?: (value: string) => void;
}

/** The scheme the field completes a bare domain with: the same target the validator normalises against. */
const SCHEME = 'https://';

/** True when the text carries a scheme of its own: a colon before the first dot (`http:`, `ftp://x`),
 *  as opposed to a host with a port (`example.com:8080`). A reader's own scheme is completed into
 *  nothing, so `http://example.com` is never shipped as the nonsense `https://http://example.com`.
 *  @param text - Raw text being typed into the field.
 *  @returns Whether the text carries its own scheme. */
const hasOwnScheme = (text: string): boolean => {
  const colon = text.indexOf(':');
  return colon !== -1 && (text.indexOf('.') === -1 || text.indexOf('.') > colon);
};

export const InputUrl = forwardRef<HTMLDivElement, InputUrlProps>(function InputUrl(
  {
    value = null,
    onChange,
    label = null,
    helper = null,
    error = null,
    success = null,
    disabled = false,
    required = false,
    id,
    className,
    ...rest
  },
  ref,
) {
  const controlRef = useRef<HTMLInputElement | null>(null);
  const overlayRef = useRef<HTMLSpanElement | null>(null);
  const emit = useCallback(
    (event: Emit) => {
      if (event.name === 'onChange') onChange?.(String(event.payload));
    },
    [onChange],
  );
  const binding = useField<IUProps, FieldState<string>, FieldAction<string>>(
    core,
    { value, label, helper, error, success, disabled, required },
    emit,
    id,
  );

  useCaret(controlRef, binding.state);
  useSubmitGuard();
  useCustomValidity(controlRef, binding.tone === 'error' ? binding.message : null);

  // The value is always absolute, so caret, select-all and copy share the visible text.
  const text = binding.state.text;
  const typingScheme = text !== '' && SCHEME.startsWith(text);
  // `auto` marks a scheme the field supplied, which the ghost renders as completion.
  const hasScheme = text.startsWith(SCHEME);
  const [auto, setAuto] = useState(false);
  // A reader-written scheme other than the ghosted https:// stands as their own text.
  const ownScheme = hasOwnScheme(text) && !hasScheme;
  // With a placeholder, the scheme ghost is suppressed to avoid overlapping text.
  const showPlaceholder = text === '' && (rest.placeholder ?? '') !== '';
  // Ghost scheme: leading for a host, trailing while typing it, whole when empty.
  const leading = !showPlaceholder && !ownScheme && (text === '' || auto || (!hasScheme && !typingScheme)) ? SCHEME : '';
  const trailing = typingScheme && !auto ? SCHEME.slice(text.length) : '';
  const typed = auto ? text.slice(SCHEME.length) : text;
  // Caret position in typed text, shifted past any scheme the field added.
  const wantCaret = useRef<number | null>(null);
  useLayoutEffect(() => {
    const caret = wantCaret.current;
    wantCaret.current = null;
    if (caret !== null) controlRef.current?.setSelectionRange(caret, caret);
  });

  return (
    <div ref={ref} {...binding.attrs.root} data-ui="input-url" data-part="root" className={cn('group', FIELD_ROOT, 'ds-suspends', className)}>
      <FieldLabel binding={binding} label={label} required={required} />

      <div className="flex w-full min-w-0 max-w-full items-center gap-2">
        {/* Overlay inside the control; transparent glyphs keep the caret aligned. */}
        <span className="relative flex min-w-0 flex-1 items-center">
          <input
            {...reactAttrs(binding.attrs.control)}
            {...rest}
            ref={controlRef}
            role="textbox"
            type="url"
            inputMode="url"
            autoComplete={rest.autoComplete ?? 'url'}
            autoCapitalize={rest.autoCapitalize ?? 'none'}
            spellCheck={rest.spellCheck ?? false}
            data-part="control"
            className={cn(FIELD_CONTROL, 'text-transparent caret-text-body text-ellipsis', '[-webkit-text-fill-color:transparent] disabled:text-transparent placeholder:[-webkit-text-fill-color:var(--color-text-muted)]', 'ds-field-enter motion-safe:ease-[var(--easing-standard)]', binding.tone === 'error' ? 'ds-error-shake' : '')}
            value={text}
            onScroll={(event) => {
              // Scroll the overlay with the control to keep the caret visible.
              const overlay = overlayRef.current!;
              overlay.scrollLeft = event.currentTarget.scrollLeft;
            }}
            disabled={disabled === true}
            required={required === true}
            onChange={(event) => {
              const control = event.currentTarget;
              const typed = control.value;
              const at = control.selectionStart ?? typed.length;
              // Typing the scheme or leaving it empty: field supplies nothing.
              if (typed === '' || SCHEME.startsWith(typed)) {
                setAuto(false);
                binding.dispatch({ type: 'input', text: typed });
                return;
              }
              // Past the scheme: another keystroke keeps the greyed prefix.
              if (typed.startsWith(SCHEME)) {
                binding.dispatch({ type: 'input', text: typed });
                return;
              }
              // Any reader-written scheme stands as typed; nothing is completed.
              if (hasOwnScheme(typed)) {
                setAuto(false);
                binding.dispatch({ type: 'input', text: typed });
                return;
              }
              // Otherwise add the scheme to the value too, so the caret aligns.
              setAuto(true);
              wantCaret.current = at + SCHEME.length;
              binding.dispatch({ type: 'input', text: `${SCHEME}${typed}` });
            }}
            onBlur={() => binding.dispatch({ type: 'blur' })}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center border-[length:var(--border-width-hairline)] border-transparent px-2 text-base leading-normal"
          >
            {/* Inner block clips the text; leading-normal matches control type. */}
            <span
              ref={overlayRef}
              className="min-w-0 flex-1 overflow-hidden whitespace-pre text-ellipsis"
            >
              {leading !== '' && (
                <span {...binding.attrs.affix} data-part="affix" className="text-text-muted ds-icon-travel-in">{leading}</span>
              )}
              <span className="text-text-body">{typed}</span>
              {trailing !== '' && (
                <span {...binding.attrs.affix} data-part="affix" className="text-text-muted ds-icon-travel-in">{trailing}</span>
              )}
            </span>
          </span>
        </span>
      </div>

      <FieldHelper binding={binding} />
    </div>
  );
});
