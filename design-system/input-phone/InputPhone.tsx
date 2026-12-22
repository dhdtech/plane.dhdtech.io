/**
 * InputPhone: an international phone number field with a country selector panel.
 */
import {
  AsYouType, getCountryCallingCode, getExampleNumber, parsePhoneNumberFromString, validatePhoneNumberLength,
} from 'libphonenumber-js';
import examples from 'libphonenumber-js/examples.mobile.json';
import { forwardRef, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type InputHTMLAttributes, type RefObject } from 'react';
import { useCore } from '../core/_kit/use-store';
import { useAnchorBox } from '../core/_shared/anchored/useAnchorBox';
import { bodyPortal } from '../core/_shared/anchored/portal';
import type { Env } from '../core/_kit/core';
import {
  core as phoneCore, countryItemAttrs, countryList, countryName, type PHAction, type PHProps, type PHState, type PhoneEngine,
} from '../core/input-phone/core';
import { caretAfterDigits, digitsBefore } from '../core/_shared/field/core';
import { LOCALE_KEY, resolveLocale, type Country } from '../core/_shared/locale/core';
import { FLAG, flagSrc } from '../core/_shared/locale/flag';
import { helperLine } from '../core/_shared/required/core';
import { borderOf, FIELD_BOX, FIELD_CHOICE_STATUS, FIELD_FOCUS_RING, FIELD_HELPER } from '../input-text/useField';
import { keyName } from '../core/_kit/react';
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import { Label, type LabelProps } from '../label/Label';
import { translatorFor } from '../messages';
import { toReactAttrs as dom } from '../core/_kit/attrs';

/** The root is a region, not a control: it carries no press kick. */
const ROOT_MOTION =
  'ds-suspends data-[dirty=true]:[animation-play-state:paused] data-[state~=focused]:[animation-play-state:paused]';

/** Phone number field with a country selector part -- the selector is `trigger` + `panel` + `item`,
 *  never a separate export. */
export interface InputPhoneProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'onBlur' | 'onFocus' | 'placeholder' | 'type' | 'inputMode'> {
  value?: string | null;
  defaultCountry?: Country | null;
  countries?: Array<Country> | null;
  placeholder?: string | null;
  label?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  disabled?: boolean;
  required?: boolean;
  onChange?: (value: string) => void;
  onCountryChange?: (country: Country) => void;
  onBlur?: () => void;
}

/**
 * Strips a text value down to its digits.
 *
 * @param text - The text to strip.
 * @returns The digits only.
 */
const nationalDigits = (text: string): string => text.replace(/\D/g, '');

/**
 * The country's maximum national length, from metadata: trim while the engine refutes the number
 * as too long.
 *
 * @param digits - The national digits.
 * @param country - The selected country.
 * @returns The trimmed digits.
 */
function clampNational(digits: string, country: Country): string {
  let out = digits;
  while (out.length > 0 && validatePhoneNumberLength(out, country) === 'TOO_LONG') out = out.slice(0, -1);
  return out;
}

/** libphonenumber-js, injected as the core's engine -- no calling code, length or format is stored here. */
const phoneEngine: PhoneEngine = {
  parse(text, country) {
    const parsed = parsePhoneNumberFromString(text, country);
    if (!parsed) return { e164: null, country: null, valid: false, possible: false, national: nationalDigits(text) };
    return {
      e164: parsed.isValid() ? parsed.number : null,
      country: (parsed.country as Country | undefined) ?? null,
      valid: parsed.isValid(),
      possible: parsed.isPossible(),
      national: parsed.nationalNumber ?? '',
    };
  },
  asYouType(text, country) {
    const digits = clampNational(nationalDigits(text), country);
    return digits === '' ? '' : new AsYouType(country).input(digits);
  },
  callingCode: (country) => getCountryCallingCode(country),
  example: (country) => getExampleNumber(country, examples)?.formatNational() ?? null,
};

const LABEL_PART = { 'data-part': 'label' } as LabelProps;

const FIELD_ROOT = 'relative flex w-fit max-w-full flex-col gap-2';
const FIELD_ROW = 'flex w-full min-w-0 items-center gap-2';
const TARGET_44 = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)]';
const TRIGGER =
  'flex shrink-0 cursor-pointer items-center gap-2 rounded-md bg-surface-sunken px-3 text-body text-text-body ' +
  'motion-safe:transition-colors duration-fast ease-standard [border:var(--component-field-border)] hover:bg-surface-hover ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ' + FIELD_FOCUS_RING + ' ' + TARGET_44;
// panel: anchored under the field row at every width; hidden closes it.
const PANEL =
  'pointer-events-auto fixed z-[var(--layer-popover)] flex flex-wrap items-center gap-2 overflow-y-auto overscroll-contain rounded-md bg-surface-raised p-2 shadow-lg ' +
  '[border:var(--component-field-border)] ' +
  // panel animates in as it leaves hidden; nothing moves under reduced motion
  'motion-safe:transition-[display,opacity,transform] motion-safe:transition-discrete ' +
  'motion-safe:duration-base motion-safe:ease-standard ' +
  'motion-safe:starting:opacity-0 motion-safe:starting:translate-y-[var(--space-1)]';
const ANCHOR = {
  gapToken: '--space-1',
  edgeToken: '--space-2',
  widthToken: '--component-popover-width-max',
  matchTriggerWidth: true,
};
const PANEL_MAX_WIDTH = 'min(var(--component-popover-width-max), calc(100vw - 2 * var(--space-2)))';
// row: flag + country name; selected adds brand ring and check glyph
const ITEM =
  'cursor-pointer inline-flex h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center gap-2 rounded-md px-3 text-body text-text-body ' +
  'hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'data-[active=true]:bg-surface-selected data-[selected=true]:ring-[length:var(--focus-ring-width)] data-[selected=true]:ring-surface-brand';

export const InputPhone = forwardRef<HTMLInputElement, InputPhoneProps>(function InputPhone(
  {
    value = '', defaultCountry = null, countries = null, placeholder = null,
    label = null, helper = null, error = null, success = null, disabled = false, required = false,
    onChange, onCountryChange, onBlur, className, ...rest
  },
  ref,
) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLUListElement | null>(null);
  const fieldRowRef = useRef<HTMLDivElement | null>(null);
  const caret = useRef<number | null>(null);
  const wantFocus = useRef<'item' | 'control' | 'trigger' | null>(null);
  const controlId = `${useId().replace(/[^a-zA-Z0-9]/g, '')}-control`;
  const env = useMemo<Env>(() => ({ baseId: controlId.slice(0, -'-control'.length), t: translatorFor('input-phone') }), [controlId]);

  const coreProps: PHProps = {
    value, defaultCountry, countries, placeholder, label, helper, error, success, disabled, required,
    engine: phoneEngine,
    stored: typeof localStorage === 'undefined' ? null : localStorage.getItem(LOCALE_KEY),
    browser: typeof navigator === 'undefined' ? null : navigator.language,
  };
  const store = useCore<PHProps, PHState, PHAction>(phoneCore, coreProps, env, (e) => {
    if (e.name === 'onChange') onChange?.(e.payload as string);
    if (e.name === 'onCountryChange') onCountryChange?.(e.payload as Country);
    if (e.name === 'onBlur') onBlur?.();
    if (e.name === '$focus') wantFocus.current = e.payload as 'item' | 'control' | 'trigger';
  });
  const t = translatorFor('input-phone');
  const state = store.get();
  const attrs = phoneCore.attrs(state, coreProps, env);
  const states = phoneCore.states(state, coreProps);
  const list = countryList(coreProps);
  const code = phoneEngine.callingCode(state.country);
  const locale = resolveLocale({ stored: coreProps.stored, browser: coreProps.browser });
  const helperText = helperLine({ error, validation: state.validation, helper })?.text ?? null;
  const box = useAnchorBox(state.open, fieldRowRef, panelRef as RefObject<HTMLElement | null>, ANCHOR);

  // Reformat keeps the caret after the same digit, never the same character index
  useLayoutEffect(() => {
    const el = inputRef.current;
    const n = caret.current;
    caret.current = null;
    if (!el || n === null) return;
    const at = caretAfterDigits(el.value, n);
    el.setSelectionRange(at, at);
  }, [state.text]);

  // Focus follows the active item while open; otherwise control or trigger as asked
  useEffect(() => {
    const w = wantFocus.current;
    wantFocus.current = null;
    if (w === 'control') { inputRef.current?.focus(); return; }
    if (w === 'trigger') { triggerRef.current?.focus(); return; }
    if (!state.open) return;
    const active = panelRef.current?.querySelector<HTMLElement>('[data-active="true"]') ?? panelRef.current;
    if (active && document.activeElement !== active) active.focus();
  });

  // An outside pointerdown detaches the panel; a press on the trigger does not.
  useEffect(() => {
    if (!state.open) return;
    const onDown = (e: Event) => {
      const node = e.target as Node | null;
      if (panelRef.current?.contains(node) || triggerRef.current?.contains(node)) return;
      store.dispatch({ type: 'closeCountries' });
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [state.open, store]);

  return (
    <div
      data-ui="input-phone"
      data-part="root"
      data-state={states.join(' ') || undefined}
      data-dirty={state.text !== '' ? true : undefined}
      onBlur={(e) => {
        const next = e.relatedTarget as Node | null;
        if (!e.currentTarget.contains(next) && !panelRef.current?.contains(next)) store.dispatch({ type: 'closeCountries', refocus: false });
      }}
      className={[FIELD_ROOT, 'group', ROOT_MOTION, className].filter(Boolean).join(' ')}
    >
      {/* Leaving the component dismisses the panel; nothing is left locked. */}
      <Label {...LABEL_PART} for={controlId} id={`${env.baseId}-label`} required={required}>
        {label}
      </Label>
      {/* At 320 the trigger shows flag and code only; Tab reaches both controls. */}
      <div ref={fieldRowRef} className={`${FIELD_ROW} relative ds-field-enter`}>
        <Button
          bare
          type="button"
          ref={triggerRef}
          data-part="trigger"
          {...dom(attrs.trigger)}
          aria-label={`${t('country')}: ${countryName(state.country, locale)} +${code}`}
          className={`${TRIGGER} motion-safe:active:scale-[var(--motion-press-scale)] `}
          onClick={() => store.dispatch({ type: state.open ? 'closeCountries' : 'openCountries' })}
          onKeyDown={(e) => {
            if (!e.altKey && !e.ctrlKey && !e.metaKey && store.key(keyName(e.key) ?? e.key)) e.preventDefault();
          }}
        >
          <img data-part="image" {...dom(attrs.image)} src={flagSrc(state.country)} className={FLAG} />
          <span data-part="prefix" {...dom(attrs.prefix)} className="whitespace-nowrap tabular-nums">
            +{code}
          </span>
        </Button>
        <input
          {...rest}
          ref={(node) => {
            inputRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) (ref as { current: HTMLInputElement | null }).current = node;
          }}
          {...dom(attrs.control)}
          data-part="control"
          required={required}
          enterKeyHint={rest.enterKeyHint ?? 'done'}
          value={state.text}
          onChange={(e) => {
            const el = e.target;
            caret.current = digitsBefore(el.value, el.selectionStart ?? el.value.length);
            store.dispatch({ type: 'type', text: el.value });
          }}
          onBlur={() => { store.dispatch({ type: 'blur' }); }}
          onFocus={() => { store.dispatch({ type: 'focus' }); }}
          className={[FIELD_BOX, FIELD_FOCUS_RING, TARGET_44, 'peer', 'px-3', borderOf(states), 'flex-1 whitespace-nowrap', 'motion-safe:active:scale-[var(--motion-press-scale)]', 'motion-safe:data-[state~=invalid]:[animation:ds-field-shake_var(--duration-aggressive)_var(--easing-standard)]'].join(' ')}
        />
        {/* Focus underline under the row: the ring alone does not say editing. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[var(--focus-ring-width)] [transform-origin:var(--origin-inline-start)] scale-x-0 bg-surface-brand motion-safe:transition-transform motion-safe:duration-aggressive motion-safe:ease-standard peer-" />
      </div>
      {bodyPortal(
      <ul
        ref={panelRef}
        data-part="panel"
        {...dom(attrs.panel)}
        tabIndex={-1}
        style={{
          left: box?.left ?? 0,
          top: box?.top ?? 0,
          width: box?.width,
          maxWidth: PANEL_MAX_WIDTH,
          maxHeight: box ? `min(${box.maxHeight}px, var(--component-sheet-height-max))` : undefined,
        }}
        className={PANEL}
        onKeyDown={(e) => {
          if (!e.altKey && !e.ctrlKey && !e.metaKey && store.key(keyName(e.key) ?? e.key)) e.preventDefault();
        }}
      >
        {list.map((option, index) => {
          const hooks = countryItemAttrs(state, coreProps, env, index);
          return (
            <li
              key={option}
              data-part="item"
              style={{ '--i': Math.min(index, 8) } as CSSProperties}
              {...dom(hooks.item)}
              // Not in tab order, but focusable for arrow keys and entry focus
              tabIndex={-1}
              className={`${ITEM} ds-row-enter`}
              onClick={() => store.dispatch({ type: 'chooseCountry', index })}
            >
              {/* Flag decorative; name is visible text; check is not colour alone. */}
              <img data-part="image" {...dom(hooks.image)} src={flagSrc(option)} className={FLAG} />
              <span className="min-w-0 flex-1 truncate">{countryName(option, locale)}</span>
              {option === state.country && <Icon name="check" size="sm" aria-hidden="true" className="shrink-0" />}
            </li>
          );
        })}
      </ul>,
      )}
      <p {...dom(attrs.helper)} key={`helper-${helperText ?? ''}`} data-part="helper" hidden={!helperText} className={[FIELD_HELPER, 'ds-field-enter'].join(' ')}>
        {helperText ?? ''}
      </p>
      {/* §81: success shows in status (whole), not helper, and names control. */}
      <span {...dom(attrs.status)} key={`status-${success ?? ''}`} data-part="status" hidden={!success} className={[FIELD_CHOICE_STATUS, 'ds-field-enter'].join(' ')}>
        {success ?? ''}
      </span>
    </div>
  );
});
