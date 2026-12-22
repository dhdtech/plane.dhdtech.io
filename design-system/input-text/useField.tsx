/**
 * The field family's React binding: one mount of the headless field core, the parts every labelled
 * input renders, and the platform mechanisms that keep an invalid value out of a submit. The four
 * other fields import it, so one rule change reaches all five and no member carries half of it.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import type { Attrs, Core, Emit, Env, PartAttrs } from '../core/_kit/core';
import { helperText, type FieldProps, type FieldState } from '../core/_shared/field/core';
import { LOCALE_KEY } from '../core/_shared/locale/core';
import { useTranslator } from '../messages';
import { useCore } from '../core/_kit/use-store';
import { Label } from '../label/Label';

/**
 * Join truthy class fragments into one class string.
 *
 * @param parts - Class fragments to include when truthy.
 * @returns The space-separated class string.
 */
export const cn = (...parts: (string | false | null | undefined)[]): string => parts.filter(Boolean).join(' ');

/** The field cluster's box: full width, one column, and never under the 44px floor the contract declares. */
export const FIELD_ROOT = cn(
  'flex w-full min-w-0 max-w-full flex-col gap-1 text-text-body',
  'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)]',
);
/** The focus ring every control in the library shares. The geometry comes from the tokens the ring
 *  colour already does -- never the literal `ring-2`/`ring-offset-2`, which no re-skin can reach
 *  (the shape drawer/Drawer.tsx:40-41 already draws from `--focus-ring-width`/`--focus-ring-offset`). */
export const FIELD_FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
/** The field box's own border: the component tier's token -- never `border-border-default`, whose role
 *  is the hairline, not the form control's frame. */
export const FIELD_BORDER = '[border:var(--component-field-border)]';
export const FIELD_BORDER_INVALID = '[border:var(--component-field-border-invalid)]';
/**
 * The field box draws ONE border, never two competing declarations: the token, or the invalid token.
 *
 * @param states - The core's reported state names.
 * @returns The border utility for the state.
 */
export const borderOf = (states: readonly string[]): string =>
  states.includes('invalid') || states.includes('error') ? FIELD_BORDER_INVALID : FIELD_BORDER;
/** The box every §10 field control draws: the fill, the type, the 44px floor, the disabled paint and the
 *  focus surface. One owner, so a style change reaches every field in the family through this constant --
 *  a field that re-declares it is a field a re-skin misses. Padding is composed on top, per field. */
export const FIELD_BOX = cn(
  'block w-full min-w-0 max-w-full rounded-md bg-surface-sunken',
  'text-body text-text-body placeholder:text-text-muted',
  'min-h-[var(--component-field-height)]',
  'outline-none motion-safe:transition-[border-color,box-shadow] motion-safe:duration-fast motion-safe:ease-standard',
  'disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-text-muted',
);
/** The 44x44 floor a control's own box must clear. */
export const FIELD_TARGET = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)]';
/** The row a control sits in when the field draws an affix or a trigger beside it. */
export const FIELD_ROW = 'flex w-full min-w-0 items-center gap-2';
/** The field box, and its one owner: border, height, radius, focus ring and the invalid frame all live here. */
export const FIELD_CONTROL = cn(
  FIELD_BOX,
  'px-2',
  FIELD_BORDER,
  'aria-[invalid=true]:[border:var(--component-field-border-invalid)]',
  FIELD_FOCUS_RING,
);
/** The control variant for a §10 field that sizes to its own content instead of the cluster's full width --
 *  the numeric fields. The `w-auto!` is important on purpose: `cn` is a plain join, so the `w-full` inside
 *  FIELD_CONTROL is only overridden by an equally-specific utility marked important. One owner, so a numeric
 *  field consumes this instead of re-declaring the shared control to widen itself. */
export const FIELD_CONTROL_INTRINSIC = cn(
  FIELD_CONTROL,
  'w-auto! min-w-[var(--component-number-input-width-min)] max-w-full [field-sizing:content]',
);
/** The label row, above the control at every width. `text: single` -- the full copy stays in the control's name.
 *  The type is the family's `text-caption` role, never the raw `text-sm` Label already carries. */
export const FIELD_LABEL = 'w-full max-w-full text-caption font-medium text-text-body';
/** An affix is `whole`: one line, in full, and it never gives way to the value. */
export const FIELD_AFFIX = 'shrink-0 whitespace-nowrap text-caption text-text-muted';
export const FIELD_HELPER = cn(
  'm-0 block w-full max-w-full text-caption text-text-muted break-words',
  'data-[tone=error]:text-error data-[tone=success]:text-success',
);

export interface FieldBinding<S> {
  state: S;
  /** The per-part attributes the core declares, keyed by the contract's part name. */
  attrs: PartAttrs;
  /** The terminal states the core reports, in vocabulary names. */
  states: readonly string[];
  /** What the helper part says -- the core's own single-message precedence, already resolved. */
  message: string | null;
  /** How the helper part paints it. */
  tone: string | undefined;
  controlId: string;
  helperId: string;
  dispatch(action: unknown): void;
  key(name: string): boolean;
  /** The core's own `focus` action, owned here so every §10 field marks its control focused the same way:
   *  a controlled parent echoes every `onChange` back as a new `value`, and while the reader is inside the
   *  field that echo must not overwrite their text. A member that re-types `{type:'focus'}` is a member a
   *  fix can miss -- so the dispatch lives on the shared binding, not in each component. */
  focus(): void;
}

/**
 * force_locale's own chain: a stored choice, then the browser's. Read once; it cannot change mid-frame.
 *
 * @returns The stored locale choice and the browser locale.
 */
export function useLocaleChain(): { stored: string | null; browser: string | null } {
  return useMemo(() => {
    let stored: string | null = null;
    try {
      stored = globalThis.localStorage?.getItem(LOCALE_KEY) ?? null;
    } catch {
      stored = null;
    }
    return { stored, browser: typeof navigator === 'undefined' ? null : navigator.language || null };
  }, []);
}

/**
 * One mount of a field core. The core stays the only place the rules live: this hook reduces its actions,
 * reads its attributes and hands back its message -- and it never derives a rule of its own.
 *
 * @param core - Field core definition.
 * @param props - Field props.
 * @param onEmit - Callback receiving emitted events.
 * @param idPrefix - Optional id prefix for generated element ids.
 * @returns The field binding for the component.
 */
export function useField<P extends FieldProps, S extends FieldState<unknown>, A>(
  core: Core<P, S, A>,
  props: P,
  onEmit: (e: Emit) => void,
  idPrefix?: string | undefined,
): FieldBinding<S> {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const t = useTranslator(core.id);
  const env = useMemo<Env>(
    () => ({ baseId: idPrefix ?? `field-${uid}`, t }),
    [idPrefix, uid, t],
  );
  const emitRef = useRef(onEmit);
  emitRef.current = onEmit;
  // One store per instance, created once, like every other component in the library.
  const store = useCore<P, S, A>(core, props, env, (event) => emitRef.current(event));

  // A changed value prop is external; a focused control keeps the reader's keystrokes.
  const value = (props as { value?: unknown }).value;
  const seen = useRef(value);
  useEffect(() => {
    if (value === seen.current) return;
    seen.current = value;
    store.dispatch({ type: 'value', value } as unknown as A);
  }, [store, value]);

  const state = store.get();
  // Message and tone read from the same props, so a frame cannot show them apart.
  const attrs = store.attrs();

  return {
    state,
    attrs,
    states: store.states(),
    message: helperText(state, store.props()),
    tone: attrs.helper?.['data-tone'] as string | undefined,
    controlId: `${env.baseId}-control`,
    helperId: `${env.baseId}-helper`,
    dispatch: store.dispatch as (action: unknown) => void,
    key: store.key,
    focus: () => store.dispatch({ type: 'focus' } as unknown as A),
  };
}

/**
 * The caret the reduced state carries is where the binding puts the reader back after a reformat.
 *
 * @param controlRef - Ref to the input control.
 * @param state - The reduced field state.
 * @returns Nothing.
 */
export function useCaret<S>(controlRef: RefObject<HTMLInputElement | null>, state: S): void {
  const applied = useRef<number | null>(null);
  useLayoutEffect(() => {
    const caret = (state as { caret?: number | null }).caret ?? null;
    const control = controlRef.current;
    if (caret === null || control === null || caret === applied.current) return;
    applied.current = caret;
    control.setSelectionRange(caret, caret);
  });
}

/**
 * An invalid control carries a non-empty validity message, which is what makes the platform itself refuse
 * the form's submit and move focus to the first invalid field in document order.
 *
 * @param controlRef - Ref to the form control.
 * @param message - The validity message, or null when valid.
 * @returns Nothing.
 */
export function useCustomValidity(
  controlRef: RefObject<HTMLInputElement | HTMLTextAreaElement | null>,
  message: string | null,
): void {
  useEffect(() => {
    const control = controlRef.current;
    if (!control || typeof control.setCustomValidity !== 'function') return;
    control.setCustomValidity(message ?? '');
  }, [controlRef, message]);
}

/**
 * The submit guard, for what the platform cannot see: a control the core reports invalid without a message
 * of its own, and a form that declares `novalidate`. One listener serves every field on the page.
 *
 * @param event - The submit event.
 * @returns Nothing.
 */
function blockInvalidSubmit(event: Event): void {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  // Prefer the focusable carrier inside the invalid node; else the invalid node.
  const first =
    form.querySelector<HTMLElement>('[aria-invalid="true"] [role="slider"]') ??
    form.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (!first) return;
  event.preventDefault();
  event.stopPropagation();
  first.focus();
}
let guards = 0;
/**
 * Install one shared submit listener that blocks invalid forms and focuses the first invalid field.
 *
 * @returns Nothing.
 */
export function useSubmitGuard(): void {
  useEffect(() => {
    if (guards === 0) document.addEventListener('submit', blockInvalidSubmit, true);
    guards += 1;
    return () => {
      guards -= 1;
      if (guards === 0) document.removeEventListener('submit', blockInvalidSubmit, true);
    };
  }, []);
}

/**
 * React spells two of the attributes the core declares differently: `for` is `htmlFor`, `inputmode` is `inputMode`.
 *
 * @param attrs - The core's declared attributes.
 * @returns The React-compatible attribute record.
 */
export function reactAttrs(attrs: Attrs): Record<string, unknown> {
  const { for: htmlFor, inputmode: inputMode, ...rest } = attrs;
  return {
    ...rest,
    ...(htmlFor === undefined ? {} : { htmlFor }),
    ...(inputMode === undefined ? {} : { inputMode }),
  };
}

export interface FieldLabelProps {
  binding: Pick<FieldBinding<unknown>, 'attrs'>;
  label?: string | null | undefined;
  required?: boolean | undefined;
}

/**
 * The label part IS the label component's root: one node, both hooks, associated with the control by
 * `for`/`id`. It is `text: single` -- a label longer than its row ends in an ellipsis while the full copy
 * stays in the control's accessible name -- and the required mark sits outside the truncating span, so the
 * mark is never the thing that gives way.
 *
 * It renders the design system's own `Label` rather than a second `<label>` of its own. This used to be a
 * hand-rolled copy -- same two hooks, same markup, its own `*` -- so the field family carried a label
 * implementation that no other component could inherit a fix from. `marker="symbol"` is what keeps the
 * `*` this family draws instead of the catalogue's word, and `data-part="label"` is what makes `Label`
 * treat its children as the composed case, so the node keeps both hooks with no second inner part.
 *
 * @param props - The label props.
 * @returns The label element.
 */
export function FieldLabel({ binding, label, required }: FieldLabelProps) {
  const text = label ?? null;
  // No label, no row: bare and hidden keep Label from fighting over display.
  const empty = text === null;
  return (
    <Label
      {...reactAttrs(binding.attrs.label ?? {})}
      data-part="label"
      marker="symbol"
      required={required}
      bare={empty}
      hidden={empty}
      className={empty ? 'hidden' : cn(FIELD_LABEL, 'truncate')}
    >
      {empty ? <span className="truncate" /> : text}
    </Label>
  );
}

export interface FieldHelperProps {
  binding: Pick<FieldBinding<unknown>, 'attrs' | 'message' | 'tone'>;
}

/**
 * The helper part is `one`: it is in every frame and says nothing when it has nothing to say. An error is
 * announced by the node that appears with it -- a live region a screen reader is already watching.
 *
 * @param props - The helper props.
 * @returns The helper element.
 */
export function FieldHelper({ binding }: FieldHelperProps) {
  const { message, tone } = binding;
  // Only the inner role node announces; drop aria-live from the helper p.
  const attrs = Object.fromEntries(
    Object.entries(binding.attrs.helper ?? {}).filter(([key]) => key !== 'aria-live'),
  );
  return (
    <p {...attrs} data-part="helper" className={FIELD_HELPER}>
      {message ? <span role={tone === 'error' ? 'alert' : tone === 'success' ? 'status' : undefined}>{message}</span> : null}
    </p>
  );
}

/** The choice family's cluster (checkbox, toggle, radio): one root, one helper and one status, so the
 *  three cannot drift apart -- and none of them re-implements the field family's own chrome. */
export const FIELD_CHOICE_ROOT = cn('flex w-fit min-w-0 max-w-full flex-col gap-2');
export const FIELD_CHOICE_HELPER = cn(
  'w-full text-caption leading-normal text-text-muted',
  'data-[tone=error]:text-error data-[tone=success]:text-success',
);
/** The success line is a full sentence: it wraps like the family's helper (FIELD_HELPER carries `break-words`),
 *  never `whitespace-nowrap`, which forced the whole cluster past the viewport at 320/390px. */
export const FIELD_CHOICE_STATUS = 'w-full max-w-full break-words text-caption leading-normal text-success';

/**
 * The choice family's helper line: `wrap`, and the error is announced by the node that appears with it.
 *
 * @param props - The helper id and line.
 * @returns The helper element.
 */
export function ChoiceFieldHelper({ id, line }: { id: string; line: { tone: string; text: string } | null }) {
  return (
    <p id={id} data-part="helper" data-tone={line?.tone} hidden={!line} className={FIELD_CHOICE_HELPER}>
      {line ? <span role={line.tone === 'error' ? 'alert' : undefined}>{line.text}</span> : null}
    </p>
  );
}

/**
 * The choice family's success line: `whole`, in `status`, announced politely.
 *
 * @param props - The status id and success text.
 * @returns The status element.
 */
export function ChoiceFieldStatus({ id, success }: { id: string; success?: string | null }) {
  return (
    <span id={id} data-part="status" role="status" aria-live="polite" hidden={!success} className={FIELD_CHOICE_STATUS}>
      {success}
    </span>
  );
}

/**
 * The index of a single inserted character, or null when the change was not exactly one insertion.
 *
 * @param previous - The previous text.
 * @param next - The next text.
 * @returns The insertion index, or null.
 */
function insertionIndex(previous: string, next: string): number | null {
  if (next.length !== previous.length + 1) return null;
  for (let i = 0; i < previous.length; i += 1) {
    if (i > 0 && previous[i - 1] !== next[i - 1]) return null;
    if (next.slice(i + 1) === previous.slice(i)) return i;
  }
  return next.slice(0, previous.length) === previous ? previous.length : null;
}

/**
 * The locale's OTHER separator, typed once with no decimal of its own on screen, is the decimal when at
 * most `precision` digits follow it. Rewriting it here keeps the number the reader is typing and the
 * number the field emits in step -- the core's own live format would read the group separator instead.
 *
 * @param text - The typed text.
 * @param decimal - The locale decimal separator.
 * @param precision - The maximum fraction digits.
 * @returns The text with the separator rewritten when applicable.
 */
export function asDecimal(text: string, decimal: string, precision: number): string {
  const other = decimal === ',' ? '.' : ',';
  const digits = text.replace(/[^\d.,]/g, '');
  if (digits.includes(decimal) || digits.split(other).length !== 2) return text;
  const tail = digits.split(other)[1]!;
  return tail.length <= precision ? text.replace(other, decimal) : text;
}

/**
 * The reader typing the decimal separator into a value that already shows a fraction is REPLACING that
 * fraction, not appending to it. Without this the standing separator survives and `1.00` + `.` reads as the
 * malformed `1..00`.
 *
 * @param previous - The previous text.
 * @param next - The next text.
 * @param caret - The caret offset after the edit.
 * @param decimal - The locale decimal separator.
 * @param precision - The maximum fraction digits.
 * @returns The rewritten text and caret.
 */
export function retype(
  previous: string,
  next: string,
  caret: number,
  decimal: string,
  precision: number,
): { text: string; caret: number } {
  let text = asDecimal(next, decimal, precision);
  let at = caret;
  const inserted = insertionIndex(previous, text);
  if (inserted !== null && text[inserted] === decimal && text.split(decimal).length > 2) {
    const standing = text.lastIndexOf(decimal, inserted - 1);
    text = `${text.slice(0, standing < 0 ? inserted : standing)}${decimal}`;
    at = text.length;
  }
  return { text, caret: Math.min(at, text.length) };
}
