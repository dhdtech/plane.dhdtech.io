/** Radio group with roving tabindex, arrow-key traversal and semantic tones. */
import { forwardRef, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent } from 'react';
import { Label, type LabelProps } from '../label/Label';
import { helperLine } from '../core/_shared/required/core';
import { Icon } from '../icon/Icon';
import { ChoiceFieldHelper, ChoiceFieldStatus, FIELD_CHOICE_ROOT, useSubmitGuard } from '../input-text/useField';
import { translatorFor } from '../messages';
import type { Option } from '../types';

/** The root is a region, not a control: it carries no press kick. */
const ROOT_MOTION =
  'ds-suspends data-[state~=focused]:[animation-play-state:paused]';

/** A radio group with roving tabindex and arrow-key traversal. `data-part` is declared because a
 *  composite stamps its OWN part name on the group's root, exactly as it does on the selects and the
 *  field it composes -- the name belongs to the caller, not to this primitive. */
export interface InputRadioGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children' | 'defaultValue'> {
  name?: string;
  options?: Array<Option>;
  value?: string;
  label?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  disabled?: boolean;
  required?: boolean;
  /** Lay the options across in a wrapping grid rather than down a column. Off by default. */
  inline?: boolean;
  onChange?: (value: string) => void;
  'data-part'?: string;
}

/** The composed label hook: the group's label element IS the `label` component's root, so one node
 *  carries both `data-ui="label"` and `data-part="label"` (contract-reference §3). */
const LABEL_PART = { 'data-part': 'label' } as LabelProps;

const FIELD_ITEMS = 'flex w-full min-w-0 flex-col gap-2';
// inline is a wrapping flex row, not a grid; each option is a content-sized chip.
const FIELD_ITEMS_INLINE = 'flex w-full min-w-0 flex-wrap items-start gap-x-4 gap-y-2';
// Radio options stack vertically at every width; the whole row is the target.
const FIELD_ITEM = 'relative flex min-h-[var(--component-field-height)] w-full min-w-0 items-center gap-2';
// Inline, the row is a content-sized chip that may shrink but never overflows.
const FIELD_ITEM_INLINE = 'relative flex min-h-[var(--component-field-height)] w-fit max-w-full min-w-0 items-center gap-2';
const DOT = 'flex size-[var(--icon-size-md)] shrink-0 items-center justify-center rounded-full border-[length:var(--border-width-hairline)] transition-[background-color,border-color] duration-fast ease-standard';
const PUPIL = 'size-[var(--icon-size-sm)] rounded-full bg-surface-raised motion-safe:transition-[transform,opacity] motion-safe:duration-fast motion-safe:ease-standard';

// Tones are semantic tokens only; each tone draws a glyph so hue is never the signal.
/** The dot's ring at rest: the tone shows before the choice is taken. */
const RING_TONE: Record<string, string> = {
  neutral: 'border-border-strong',
  success: 'border-success',
  warning: 'border-warning',
  error: 'border-error',
  info: 'border-info',
  critical: 'border-critical',
};
/** The dot's fill once chosen: the token fills the mark the ring drew. */
const DOT_TONE: Record<string, string> = {
  neutral: 'border-transparent bg-surface-brand',
  success: 'border-success bg-success',
  warning: 'border-warning bg-warning',
  error: 'border-error bg-error',
  info: 'border-info bg-info',
  critical: 'border-critical bg-critical',
};
/** The option's own word carries the same tone as its mark, at AA on both surfaces in both themes. */
const TEXT_TONE: Record<string, string> = {
  neutral: 'text-text-body',
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-error',
  info: 'text-info',
  critical: 'text-critical',
};
/** The tone's non-colour carrier: one distinct glyph per tone, so the meaning is read from the shape and
 *  survives grayscale and every colour-vision deficiency -- the hue only ever reinforces it. `neutral` is
 *  the absence of a meaning and draws nothing. Names are the pack's own registry (icon/Icon.tsx). */
const TONE_GLYPH: Record<string, string> = {
  neutral: '',
  success: 'circle-check',
  warning: 'triangle-alert',
  error: 'circle-x',
  info: 'circle-alert',
  critical: 'circle-slash',
};

export const InputRadioGroup = forwardRef<HTMLDivElement, InputRadioGroupProps>(function InputRadioGroup(
  {
    name,
    options = [],
    value,
    label = null,
    helper = null,
    error = null,
    success = null,
    disabled = false,
    required = false,
    inline = false,
    onChange,
    id,
    className,
    'data-part': callerPart,
    'aria-label': callerLabel,
    'aria-describedby': callerDescribedBy,
    ...rest
  }: InputRadioGroupProps & { 'data-part'?: string },
  ref,
) {
  const t = translatorFor('input-radio-group');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const groupId = id ?? `${baseId}-group`;
  const labelId = `${baseId}-label`;
  const helperId = `${baseId}-helper`;
  const statusId = `${baseId}-status`;
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const [inner, setInner] = useState('');
  useSubmitGuard();

  const controlled = value !== undefined;
  const current = controlled ? String(value) : inner;
  const selectedIndex = options.findIndex((option) => option.value === current && !option.disabled);
  const validation = required && !current ? t('required') : null;
  const invalid = Boolean(error) || Boolean(validation);
  const line = helperLine({ error, validation, helper });
  const state = [current ? 'selected' : '', disabled ? 'disabled' : '', invalid ? 'invalid' : '', error ? 'error' : '']
    .filter(Boolean)
    .join(' ');

  const describedBy = [line ? helperId : '', success ? statusId : ''].filter(Boolean).join(' ') || undefined;
  // Roving tabindex: selected, else first enabled; disabled options never trap focus.
  const roving = selectedIndex >= 0 ? selectedIndex : Math.max(0, options.findIndex((o) => !o.disabled));

  const select = (index: number) => {
    const option = options[index];
    if (!option || option.disabled || disabled) return;
    if (!controlled) setInner(option.value);
    onChange?.(option.value);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (disabled) return;
    const reachable = options.map((_option, i) => i).filter((i) => !options[i]!.disabled);
    const at = reachable.indexOf(index);
    if (at < 0) return;
    let next: number;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = reachable[(at + 1) % reachable.length]!;
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = reachable[(at - 1 + reachable.length) % reachable.length]!;
    else if (event.key === ' ') next = index;
    else return;
    event.preventDefault();
    select(next);
    inputs.current[next]?.focus();
  };

  return (
    <div
      {...rest}
      ref={ref}
      id={groupId}
      data-ui="input-radio-group"
      data-part={callerPart ?? 'root'}
      role="radiogroup"
      aria-label={callerLabel ?? label ?? undefined}
      aria-invalid={invalid ? 'true' : undefined}
      aria-required={required ? 'true' : undefined}
      aria-describedby={callerDescribedBy ?? describedBy}
      data-state={state || undefined}
      className={[FIELD_CHOICE_ROOT, 'group', ROOT_MOTION, className].filter(Boolean).join(' ')}
    >
      <Label {...LABEL_PART} id={labelId} required={required} marker="symbol">
        {label}
      </Label>
      <div className={inline ? FIELD_ITEMS_INLINE : FIELD_ITEMS}>
        {options.map((option, index) => {
          const isSelected = option.value === current;
          const optionDisabled = disabled || Boolean(option.disabled);
          const tone = option.tone ?? 'neutral';
          return (
            <Label
              bare
              key={option.value}
              data-part="item"
              data-state={isSelected ? 'selected' : undefined}
              data-tone={option.tone ?? undefined}
              style={{ '--i': Math.min(index, 8) } as CSSProperties}
              className={[inline ? FIELD_ITEM_INLINE : FIELD_ITEM, 'ds-row-enter', optionDisabled ? 'cursor-not-allowed opacity-[var(--opacity-disabled)]' : 'cursor-pointer'].join(' ')}
            >
              {/* The radio spans the row, so the whole item is the 44px target. */}
              <input
                ref={(node) => {
                  inputs.current[index] = node;
                }}
                type="radio"
                data-part="control"
                className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer appearance-none opacity-0"
                name={name ?? groupId}
                value={option.value}
                checked={isSelected}
                disabled={optionDisabled}
                required={required}
                tabIndex={index === roving && !optionDisabled ? 0 : -1}
                aria-invalid={invalid ? 'true' : undefined}
                aria-describedby={describedBy}
                onChange={() => select(index)}
                onKeyDown={(event) => onKeyDown(event, index)}
              />
              {/* Ring and fill carry the tone; the word is the non-colour signal. */}
              <span
                aria-hidden="true"
                className={[
                  DOT,
                  isSelected
                    ? (DOT_TONE[tone] ?? DOT_TONE.neutral!)
                    : `${RING_TONE[tone] ?? RING_TONE.neutral!} bg-surface-sunken`,
                  invalid ? 'border-error' : '',
                  'peer-focus-visible:ring-[length:var(--focus-ring-width)] peer-focus-visible:ring-focus-ring peer-focus-visible:ring-offset-[length:var(--focus-ring-offset)] peer-focus-visible:ring-offset-surface-default',
                  'motion-safe:peer-active:scale-[var(--motion-press-scale)]',
                  isSelected ? 'ds-check-pop' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {/* The pupil is the dot's hole, shown only when unselected. */}
                <span className={[PUPIL, isSelected ? 'scale-0 opacity-0' : 'scale-100 opacity-100'].join(' ')} />
              </span>
              {/* The label never cuts; min-w-0 wraps it instead of overflowing. */}
              {/* The glyph carries tone by shape; neutral draws nothing. */}
              {TONE_GLYPH[tone] ? (
                <Icon
                  name={TONE_GLYPH[tone]!}
                  size="sm"
                  data-part="icon"
                  aria-hidden="true"
                  focusable="false"
                  className={['shrink-0', TEXT_TONE[tone]!].join(' ')}
                />
              ) : null}
              <span className={['min-w-0 text-body', TEXT_TONE[tone] ?? TEXT_TONE.neutral!].join(' ')}>{option.label}</span>
            </Label>
          );
        })}
      </div>
      <ChoiceFieldHelper id={helperId} line={line} />
      <ChoiceFieldStatus id={statusId} success={success} />
    </div>
  );
});
