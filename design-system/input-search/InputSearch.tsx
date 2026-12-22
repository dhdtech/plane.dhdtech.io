/**
 * InputSearch renders a search field with a magnifier, clear trigger and suggestion list.
 */
import { Search, X } from 'lucide-react';
import { forwardRef, useEffect, useId, useMemo, useRef, type CSSProperties, type InputHTMLAttributes } from 'react';
import { IconButton, type IconButtonProps } from '../icon-button/IconButton';
import { core as searchCore, optionAttrs, suggestionsOf, type ISAction, type ISProps, type ISState } from '../core/input-search/core';
import { useCore } from '../core/_kit/use-store';
import type { Env } from '../core/_kit/core';
import { helperLine } from '../core/_shared/required/core';
import { Label, type LabelProps } from '../label/Label';
import { borderOf, FIELD_BOX, FIELD_FOCUS_RING, FIELD_HELPER } from '../input-text/useField';
import { translatorFor } from '../messages';
import type { Option } from '../types';
import { toReactAttrs as dom } from '../core/_kit/attrs';

/** The root is a region, not a control: it carries no press kick. */
const ROOT_MOTION =
  'ds-suspends data-[dirty=true]:[animation-play-state:paused] data-[state~=focused]:[animation-play-state:paused]';

/** A search box: a leading magnifier, a clear trigger and Enter to submit. Not an option picker --
 *  `results` are the page's own suggestions for the typed query, never a client-side filter. */
export interface InputSearchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'placeholder' | 'results'> {
  value?: string | null;
  placeholder?: string | null;
  results?: Array<Option> | null;
  label?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  disabled?: boolean;
  required?: boolean;
  onSearch?: (value: string) => void;
  /** `server` (default) hands the query to the page through `onSearch` and renders the `results` it
   *  returns. `local` narrows the `results` the page already handed over, in the component, and hands no
   *  QUERY over -- the two are exclusive about the query, the way a table's `tableAction` is. Activating a
   *  suggestion emits `onSearch` with that row's value in either mode. */
  searchAction?: 'server' | 'local';
}

/** The field cluster's required mark is the bare `*`, never the message catalogue's word: `marker="symbol"`
 *  is what keeps this component's mark the one the rest of the field family draws. */
const LABEL_PART = { 'data-part': 'label', marker: 'symbol' } as LabelProps;

const FIELD_ROOT = 'relative flex w-fit max-w-full flex-col gap-2';
const TARGET_44 = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)]';
// Search at 320: value gives way; z-10 lifts the magnifier over the 60% field fill.
const LEAD = 'pointer-events-none absolute inset-y-0 start-[var(--space-3)] z-10 flex w-[var(--icon-size-md)] items-center justify-center text-text-body';
// Trailing placement lives on the wrapper; Button's own relative wins over utilities.
const CLEAR = 'absolute inset-y-0 end-[var(--space-1)] my-auto flex items-center';
const CLEAR_CONTROL = 'cursor-pointer text-text-muted hover:bg-surface-hover hover:text-text-body ' + FIELD_FOCUS_RING + ' ' + TARGET_44;
// List is a layer anchored to the relative row, not an in-flow child pushing the page.
const LIST =
  'ds-list-enter absolute inset-x-0 top-full z-[var(--layer-popover)] flex flex-col overflow-y-auto overscroll-contain ' +
  'max-h-[var(--component-list-max-height)] rounded-md bg-surface-raised [border:var(--component-field-border)]';

export const InputSearch = forwardRef<HTMLInputElement, InputSearchProps>(function InputSearch(
  { value = '', placeholder = null, results = null, label = null, helper = null, error = null, success = null, disabled = false, required = false, searchAction = 'server', onSearch, className,
    'data-part': callerPart, 'aria-label': callerLabel, 'aria-describedby': callerDescribedBy, ...rest }: InputSearchProps & { 'data-part'?: string },
  ref,
) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  // List stays open while focus is inside the root and closes when focus leaves it.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controlId = `${useId().replace(/[^a-zA-Z0-9]/g, '')}-control`;
  const env = useMemo<Env>(() => ({ baseId: controlId.slice(0, -'-control'.length), t: translatorFor('input-search') }), [controlId]);
  const coreProps: ISProps = { value, placeholder, label, helper, error, success, disabled, required, searchAction, results };
  const store = useCore<ISProps, ISState, ISAction>(searchCore, coreProps, env, (e) => {
    if (e.name === 'onSearch') {
      // Submit cancels the pending debounce timer so one query emits once.
      if (timer.current) { clearTimeout(timer.current); timer.current = null; }
      onSearch?.(e.payload as string);
    }
    // onSearch is debounced; Enter submits at once through the core's own keyboard map.
    if (e.name === '$debounce') {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => { timer.current = null; store.dispatch({ type: 'flush' }); }, e.payload as number);
    }
    if (e.name === '$focus') inputRef.current?.focus();
  });
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const t = translatorFor('input-search');
  const state = store.get();
  const attrs = searchCore.attrs(state, coreProps, env);
  const states = searchCore.states(state, coreProps);
  const line = helperLine({ error, validation: state.validation, success, helper });
  const hasValue = state.text !== '';
  const open = state.open;
  // `local` filters what the page handed over; `server` renders exactly what came back.
  const suggestions = suggestionsOf(coreProps, state);
  /** The clear control is icon-only, so it is §12's IconButton, carrying this component's `trigger`
   *  part and the catalogue's own word as its name. */
  const triggerPart = { 'data-part': 'trigger', label: t('clear') } as IconButtonProps;

  return (
    <div
      data-ui="input-search"
      data-part="root"
      data-state={states.join(' ')}
      data-dirty={hasValue ? true : undefined}
      className={[FIELD_ROOT, 'group', ROOT_MOTION, className].filter(Boolean).join(' ')}
      onFocus={() => store.dispatch({ type: 'open' })}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) store.dispatch({ type: 'close' }); }}
    >
      <Label {...LABEL_PART} for={controlId} id={`${env.baseId}-label`} required={required}>
        {label}
      </Label>
      <div className="group relative flex w-full min-w-0 items-center ds-field-enter">
        <span className={LEAD}>
          <Search data-part="icon" {...dom(attrs.icon)} className="size-[var(--icon-size-md)] motion-safe:group-focus-within:[animation:ds-lens-hunt_var(--duration-aggressive)_var(--easing-standard)]" />
        </span>
        <input
          {...rest}
          ref={(node) => {
            inputRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) (ref as { current: HTMLInputElement | null }).current = node;
          }}
          {...dom(attrs.control)}
          data-part={callerPart ?? 'control'}
          required={required}
          // Name comes from label or caller aria-label, never the placeholder.
          aria-label={callerLabel}
          aria-describedby={callerDescribedBy ?? (attrs.control['aria-describedby'] as string | undefined)}
          autoCapitalize={rest.autoCapitalize ?? 'none'}
          spellCheck={rest.spellCheck ?? false}
          autoComplete={rest.autoComplete ?? 'off'}
          enterKeyHint="search"
          value={state.text}
          onChange={(e) => store.dispatch({ type: 'input', text: e.target.value })}
          onBlur={(e) => { store.dispatch({ type: 'blur' }); rest.onBlur?.(e); }}
          onFocus={(e) => { store.dispatch({ type: 'focus' }); rest.onFocus?.(e); }}
          onKeyDown={(e) => {
            if (!e.altKey && !e.ctrlKey && !e.metaKey && store.key(e.key)) e.preventDefault();
            rest.onKeyDown?.(e);
          }}
          className={[
            FIELD_BOX,
            FIELD_FOCUS_RING,
            TARGET_44,
            borderOf(states),
            'pl-[calc(var(--space-3)+var(--icon-size-md)+var(--space-2))]',
            hasValue ? 'pr-[calc(var(--component-field-height)+var(--space-1))]' : 'pr-[var(--space-3)]',
            // Single-line text with ellipsis; full value stays in title.
            'truncate',
            '[&::-webkit-search-cancel-button]:appearance-none',
            'peer',
            'motion-safe:active:scale-[var(--motion-press-scale)]',
            'motion-safe:data-[state~=invalid]:[animation:ds-field-shake_var(--duration-aggressive)_var(--easing-standard)]',
          ].filter(Boolean).join(' ')}
        />
        {/* Focus underline sweeps in under the control while editing. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[var(--focus-ring-width)] [transform-origin:var(--origin-inline-start)] scale-x-0 bg-surface-brand motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard peer-" />
        {attrs.trigger && (
          <span className={CLEAR}>
            <IconButton {...dom(attrs.trigger)} {...triggerPart} style="ghost" className={[CLEAR_CONTROL, 'ds-sp-in', 'motion-safe:active:[rotate:90deg]'].join(' ')} onActivate={() => store.dispatch({ type: 'clear' })}>
              <X aria-hidden focusable={false} className="size-[var(--icon-size-md)]" />
            </IconButton>
          </span>
        )}
        {open && suggestions.length > 0 && (
          <ul {...dom(attrs.listbox)} className={LIST}>
            {suggestions.map((option, index) => (
              <li
                {...dom(optionAttrs(state, coreProps, env, index))}
                key={option.value}
                data-part="result"
                // Rows stay out of tab order; preventDefault on mousedown keeps focus.
                tabIndex={-1}
                title={option.label}
                style={{ '--i': Math.min(index, 8) } as CSSProperties}
                className={[
                  'ds-row-enter flex min-h-[var(--component-field-height)] w-full min-w-0 items-center truncate px-3 text-body text-text-body',
                  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default',
                  option.disabled ? 'cursor-not-allowed opacity-[var(--opacity-disabled)]' : 'cursor-pointer hover:bg-surface-hover',
                ].join(' ')}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { if (!option.disabled) store.dispatch({ type: 'activate', index }); }}
              >
                {option.label}
              </li>
            ))}
          </ul>
        )}
      </div>
      <p {...dom(attrs.helper)} key={line?.text ?? ''} data-part="helper" hidden={!line} className={[FIELD_HELPER, 'ds-field-enter'].join(' ')}>
        {line?.text ?? ''}
      </p>
    </div>
  );
});
