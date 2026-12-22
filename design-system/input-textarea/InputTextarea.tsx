/** Multi-line textarea with a native limit and live character count badge. */
import { forwardRef, useEffect, useId, useLayoutEffect, useMemo, useRef, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { CONTRACT_VERSION, type Env } from '../core/_kit/core';
import { useCore } from '../core/_kit/use-store';
import type { Core } from '../core/_kit/core';
import { controlAttrs, fieldAttrs, fieldInit, fieldReduce, fieldStates, type FieldAction, type FieldCodec, type FieldProps, type FieldState } from '../core/_shared/field/core';
import { helperLine } from '../core/_shared/required/core';
import { Label, type LabelProps } from '../label/Label';
import { borderOf, FIELD_BOX, FIELD_FOCUS_RING, FIELD_HELPER, useSubmitGuard } from '../input-text/useField';
import { translatorFor } from '../messages';
import { toReactAttrs as dom } from '../core/_kit/attrs';

/** Multi-line text with the native limit and a live character count in the badge. */
export interface InputTextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'defaultValue' | 'onChange' | 'disabled'>,
  FieldProps {
  value?: string | null;
  maxLength?: number;
  rows?: number;
  onChange?: (value: string) => void;
  /** Visual field mode: `primary`, `transparent` or `true-transparent`. */
  mode?: 'primary' | 'transparent' | 'true-transparent';
  /** Field size scale; `md` keeps the 44px field height. */
  size?: 'xs' | 'sm' | 'md';
  /** Grow and shrink with content without an internal scrollbar. */
  autoResize?: boolean;
  /** Optional control rendered at the end of the label row (e.g. a field-level action). */
  labelAction?: ReactNode;
}

interface TAProps extends FieldProps { value?: string | null }

const MESSAGES = { required: 'This field is required', saved: 'Saved!', charCount: '{count} / {max}' } as const;

const text: FieldCodec<string> = { parse: (value) => value, format: (value) => value };

// The textarea carries the §10 field cluster state machine like every sibling input.
const textareaCore: Core<TAProps, FieldState<string>, FieldAction<string>> = {
  id: 'input-textarea', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => fieldInit(p.value ?? '', text),
  reduce: (s, a, p) => fieldReduce(s, a, p, text, MESSAGES.required),
  states: fieldStates,
  keyboard: {},
  attrs: (s, p, env) => fieldAttrs(s, p, env, controlAttrs('input-textarea')),
  persistKeys: () => [],
};

const LABEL_PART = { 'data-part': 'label' } as LabelProps;

const FIELD_ROOT = 'relative flex w-full max-w-full flex-col gap-2';
// A past-rows textarea scrolls: styled scrollbar and overscroll-contain, no chaining.
const SCROLLBAR =
  '[scrollbar-width:thin] [scrollbar-color:var(--color-border-default)_transparent] ' +
  '[&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-default ' +
  '[&::-webkit-scrollbar-track]:bg-transparent';

export const InputTextarea = forwardRef<HTMLTextAreaElement, InputTextareaProps>(function InputTextarea(
  { value = '', maxLength, rows = 4, label = null, helper = null, error = null, success = null, disabled = false, required = false, mode = 'primary', size = 'md', autoResize = false, onChange, className, labelAction = null,
    'data-part': callerPart, 'aria-label': callerLabel, 'aria-describedby': callerDescribedBy, ...rest }: InputTextareaProps & { 'data-part'?: string },
  ref,
) {
  const areaRef = useRef<HTMLTextAreaElement | null>(null);
  // The platform guard every sibling field installs: invalid controls block submit.
  useSubmitGuard();
  const controlId = `${useId().replace(/[^a-zA-Z0-9]/g, '')}-control`;
  const env = useMemo<Env>(() => ({ baseId: controlId.slice(0, -'-control'.length), t: translatorFor('input-textarea') }), [controlId]);
  const coreProps: TAProps = { value, label, helper, error, success, disabled, required };
  const store = useCore<TAProps, FieldState<string>, FieldAction<string>>(
    textareaCore, coreProps, env,
    (e) => { if (e.name === 'onChange') onChange?.(e.payload as string); },
  );
  const seenValue = useRef(value ?? '');
  useEffect(() => {
    const next = value ?? '';
    if (next === seenValue.current) return;
    seenValue.current = next;
    store.dispatch({ type: 'value', value: next });
  }, [store, value]);
  const t = translatorFor('input-textarea');
  const state = store.get();
  const attrs = textareaCore.attrs(state, coreProps, env);
  const states = textareaCore.states(state, coreProps);
  const line = helperLine({ error, validation: state.validation, success, helper });
  const count = state.text.length;
  const atLimit = maxLength !== undefined && count >= maxLength;
  // Count clamps to maxLength so an over-limit value never reads "24 / 20".
  const shownCount = maxLength === undefined ? count : Math.min(count, maxLength);
  const badgeId = `${env.baseId}-badge`;

  // Auto-resize follows content height and collapses again when the value shrinks.
  useLayoutEffect(() => {
    if (!autoResize) return;
    const el = areaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [autoResize, state.text]);

  const valueBox =
    mode === 'primary'
      ? FIELD_BOX
      : 'block w-full min-w-0 max-w-full rounded-md text-body text-text-body placeholder:text-text-muted outline-none disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-text-muted min-h-[var(--component-field-height)] outline-none motion-safe:transition-[border-color,box-shadow] motion-safe:duration-fast motion-safe:ease-standard';
  const modeBox =
    mode === 'primary'
      ? 'bg-surface-sunken [border:var(--component-field-border)]'
      : mode === 'transparent'
        ? 'bg-transparent [border:var(--component-field-border)]'
        : 'bg-transparent border-transparent [border-width:var(--border-width-hairline)]';
  const sizing =
    size === 'xs'
      ? 'min-h-[var(--size-8)] px-2 text-caption'
      : size === 'sm'
        ? 'min-h-[var(--size-10)] px-2 text-caption'
        : 'min-h-[var(--component-field-height)] px-3 text-body';

  return (
    <div
      data-ui="input-textarea"
      data-part="root"
      data-state={states.join(' ') || undefined}
      className={[FIELD_ROOT, 'ds-suspends', className].filter(Boolean).join(' ')}
    >
      {labelAction ? (
        <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Label {...LABEL_PART} for={controlId} id={`${env.baseId}-label`} required={required}>
            {label}
          </Label>
          <div className="min-w-0 max-w-full sm:shrink-0">{labelAction}</div>
        </div>
      ) : (
        <Label {...LABEL_PART} for={controlId} id={`${env.baseId}-label`} required={required}>
          {label}
        </Label>
      )}
      <textarea
        {...rest}
        ref={(node) => {
          areaRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) (ref as { current: HTMLTextAreaElement | null }).current = node;
        }}
        {...dom(attrs.control)}
          data-part={callerPart ?? 'control'}
          required={required}
          aria-label={callerLabel}
          // The count is determinable via aria-describedby, not only painted.
          aria-describedby={[callerDescribedBy ?? (attrs.control?.['aria-describedby'] as string | undefined), maxLength === undefined ? undefined : badgeId].filter(Boolean).join(' ') || undefined}
        rows={rows}
        // The limit is native, so paste and IME composition are never truncated.
        maxLength={maxLength}
        value={state.text}
        onChange={(e) => store.dispatch({ type: 'input', text: e.target.value })}
        onBlur={(e) => { store.dispatch({ type: 'blur' }); rest.onBlur?.(e); }}
        onFocus={(e) => { store.dispatch({ type: 'focus' }); rest.onFocus?.(e); }}
        data-mode={mode}
        data-size={size}
        data-auto-resize={autoResize ? 'true' : undefined}
        className={[
          valueBox,
          modeBox,
          sizing,
          'py-2',
          FIELD_FOCUS_RING,
          borderOf(states),
          autoResize ? 'resize-none overflow-hidden' : 'resize-none overscroll-contain',
          SCROLLBAR,
          'ds-field-enter motion-safe:ease-[var(--easing-standard)]',
          states.includes('invalid') ? 'ds-error-shake' : '',
        ].join(' ')}
        style={autoResize ? { ...rest.style, height: 'auto' } : rest.style}
      />
      <div className="flex w-full flex-wrap items-baseline gap-2">
        <p {...dom(attrs.helper)} data-part="helper" hidden={!line} className={[FIELD_HELPER, 'min-w-0 flex-1'].join(' ')}>
          {line?.text ?? ''}
        </p>
        {/* badge: one in every frame; silent until a limit is set. */}
        {/* Count announces only at the limit, not on every keystroke. */}
        <span
          id={badgeId}
          data-part="badge"
          hidden={maxLength === undefined}
          role={atLimit ? 'status' : undefined}
          className={['ms-auto shrink-0 whitespace-nowrap text-caption tabular-nums', atLimit ? 'text-warning ds-save-pop' : 'text-text-muted'].join(' ')}
        >
          {/* Dot marks the counter and holds still; count at full strength. */}
          <span
            aria-hidden="true"
            className="me-1 inline-block size-2 shrink-0 rounded-full align-middle bg-current"
          />
          {maxLength === undefined ? '' : t('charCount', { count: shownCount, max: maxLength })}
        </span>
      </div>
    </div>
  );
});
