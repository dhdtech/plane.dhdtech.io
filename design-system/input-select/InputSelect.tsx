/** Select input with filtering, remote search, multiple chips and an anchored portaled list. */
import { forwardRef, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { core, controlText, isChosen, isMultiple, isOpen, modeOf, optionAttrs, optionsOf, type FilterMode, type SelAction, type SelProps, type SelState, type SelValue } from '../core/input-select/core';
import type { Emit } from '../core/_kit/core';
import { useAnchorBox } from '../core/_shared/anchored/useAnchorBox';
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import { Label } from '../label/Label';
import { translatorFor } from '../messages';
import type { Option } from '../types';
import { toReactAttrs } from '../core/_kit/attrs';

/** The remote call the binding owns: the core knows only that one was handed over. */
type SearchFn = (query: string, init?: { signal?: AbortSignal }) => Promise<Array<Option>>;

export interface InputSelectProps {
  options?: Array<Option> | null;
  /** One row, or an array of rows when `multiple`. The emitted payload keeps the shape it was handed. */
  value?: SelValue;
  /** The remote search: its result is the ONLY source of options, and it is required by `filter="server"`. */
  search?: (query: string, init?: { signal?: AbortSignal }) => Promise<Array<Option>>;
  /** How the list narrows. `none` keeps the plain select (letters jump, nothing is typed); `client` filters
   *  `options` here as the reader types; `server` calls `search`. Unset, `search` means `server`, `multiple`
   *  means `client`, and a plain select means `none`. */
  filter?: FilterMode | null;
  /** Hold as many rows as the reader takes. The panel stays open on a pick and the chosen rows ride in the
   *  control as removable chips. */
  multiple?: boolean | null;
  minSearchLength?: number | null;
  open?: boolean | null;
  label?: string | null;
  /** The resting word inside the control. Defaults to the search prompt; a caller whose options are a
   *  fixed list passes its own, so a select that cannot be typed into never invites a search. */
  placeholder?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  disabled?: boolean;
  required?: boolean;
  /** Panel placement reflected on the panel (`bottom-start` default; top placements flip above the trigger). */
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';
  /** CSS selector of the element to portal the panel into; defaults to document.body. */
  portalTarget?: string | null;
  /** Close the panel after a selection; multiple pickers default false, single pickers default true. */
  closeOnSelect?: boolean | null;
  /** Maximum chosen rows in a multiple picker; a further selection is refused and announced. */
  maxSelections?: number | null;
  /** Maximum panel height in pixels. */
  maxHeight?: number | null;
  /** Explicit typeahead: typing filters the supplied options client-side and announces the result count. */
  typeahead?: boolean;
  /** Custom trigger content rendered inside a select-only control. */
  trigger?: ReactNode;
  onChange?: (value: SelValue) => void;
  onOpenChange?: (open: boolean) => void;
  onQueryChange?: (query: string) => void;
  className?: string;
  id?: string;
}

/** The debounce the remote search runs behind, before the request is issued. */
const DEBOUNCE_MS = 300;

const ROOT = 'group relative flex w-full max-w-full flex-col gap-2 text-text-body ds-suspends';
const LABEL = 'flex min-w-0 items-baseline gap-1 text-caption font-medium text-text-heading';
// Single frames share one box element; multiple frames need two for chips.
const FRAME =
  'flex min-h-[var(--component-field-height)] w-full min-w-0 flex-1 items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] bg-surface-sunken px-3 py-1 text-start text-body text-text-body ' +
  'transition-colors duration-fast ease-standard motion-safe:transition-[transform,scale,box-shadow] motion-safe:duration-[var(--duration-base)] motion-safe:ease-[var(--easing-standard)] ' +
  'focus-within:outline-none focus-within:ring-[length:var(--focus-ring-width)] focus-within:ring-focus-ring focus-within:ring-offset-[length:var(--focus-ring-offset)] focus-within:ring-offset-surface-default ' +
  'cursor-pointer';
// Chips and input share one line until chips fill it, then the input wraps.
const INNER = 'flex min-w-0 flex-1 flex-wrap items-center gap-1';
const BOX = FRAME + ' focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] motion-safe:active:scale-[var(--motion-press-scale)]';
const INPUT_BOX = FRAME + ' focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] motion-safe:active:scale-[var(--motion-press-scale)]';
// Inside a multiple field this input is bare: the field owns frame and ring.
const INLINE_INPUT =
  'min-w-[var(--component-select-inline-min)] flex-1 bg-transparent text-body text-text-body outline-none placeholder:text-text-muted disabled:cursor-not-allowed';
const CHIP =
  'inline-flex h-[var(--component-chip-height)] max-w-full shrink-0 items-center gap-1 rounded-[var(--component-badge-radius)] bg-surface-selected ps-2 pe-0 text-caption text-text-body';
const CHIP_REMOVE =
  'relative inline-flex size-[var(--component-chip-height)] shrink-0 cursor-pointer items-center justify-center rounded-[var(--component-badge-radius)] ' +
  "before:absolute before:content-[''] before:-inset-2 " +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring enabled:hover:bg-surface-pressed ' +
  'motion-safe:transition-transform motion-safe:active:scale-[var(--motion-press-scale)]';
const PANEL_MAX_WIDTH = 'min(var(--component-popover-width-max), calc(100vw - 2 * var(--space-2)))';
const ANCHOR = {
  gapToken: '--space-2',
  edgeToken: '--space-2',
  widthToken: '--component-popover-width-max',
  matchTriggerWidth: true,
};
// The portaled list anchors to the control row, not the field stack.
const POPOVER =
  'pointer-events-auto fixed z-[var(--layer-popover)] flex max-h-[var(--component-sheet-height-max)] flex-col gap-1 overflow-y-auto overscroll-contain rounded-md border-[length:var(--border-width-hairline)] border-border-card ' +
  'bg-surface-raised p-1 shadow-lg ' +
  'motion-safe:transition-[display,opacity,transform] motion-safe:transition-discrete motion-safe:duration-base motion-safe:ease-standard ' +
  'motion-safe:starting:opacity-0 motion-safe:starting:translate-y-[var(--space-1)] ' +
  'motion-reduce:transition-none motion-reduce:translate-y-0 motion-reduce:opacity-100';
// An empty list still keeps its layer in the tree but paints nothing.
const POPOVER_QUIET = 'pointer-events-auto fixed z-[var(--layer-popover)] flex flex-col';
// Rows are bare Buttons: framed ones lose their background over the panel.
const ITEM =
  'flex min-h-[var(--component-field-height)] w-full items-center gap-2 rounded-sm px-3 text-start text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-raised ' +
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-[var(--opacity-disabled)]';
// One state, one colour pair: chosen and active rows set one background.
/** Picks the row tone for its chosen and active flags.
 *
 * @param chosen - Whether the row is chosen.
 * @param active - Whether the row is active.
 * @returns The row's class string.
 */
const itemTone = (chosen: boolean, active: boolean): string =>
  chosen ? 'bg-surface-brand font-medium text-text-on-brand'
    : active ? 'bg-surface-selected text-text-body'
      : 'text-text-body hover:bg-surface-hover';

/** Returns the border tone for the field's invalid state.
 *
 * @param bad - Whether the field is invalid.
 * @returns The border class.
 */
const tone = (bad: boolean) => (bad ? 'border-error' : 'border-border-control');

export const InputSelect = forwardRef<HTMLDivElement, InputSelectProps>(function InputSelect(props, ref) {
  const {
    options = null, value = null, search, filter, multiple = false, minSearchLength, open: openProp, label, placeholder = null, helper, error, success,
    disabled = false, required = false, placement = 'bottom-start', portalTarget = null, closeOnSelect = null, maxSelections = null, maxHeight = null,
    typeahead = false, trigger = null, onChange, onOpenChange, onQueryChange, className,
    'data-part': callerPart, 'aria-label': callerLabel, 'aria-describedby': callerDescribedBy, ...rest
  } = props as InputSelectProps & { 'data-part'?: string; 'aria-label'?: string; 'aria-describedby'?: string };
  const [notice, setNotice] = useState<string | null>(null);
  const t = translatorFor('input-select');
  const baseId = `ds${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const labelId = `${baseId}-label`;
  const helperId = `${baseId}-helper`;

  const coreProps: SelProps = { ...props, options, value, search, filter: typeahead ? 'client' : filter, multiple, minSearchLength, open: openProp, disabled, required };
  const [state, setState] = useState<SelState>(() => core.init(coreProps));
  const stateRef = useRef(state);
  stateRef.current = state;
  const propsRef = useRef(coreProps);
  propsRef.current = coreProps;
  const cbs = useRef({ onChange, onOpenChange, onQueryChange });
  cbs.current = { onChange, onOpenChange, onQueryChange };
  const rootRef = useRef<HTMLDivElement | null>(null);
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // One request lifecycle: debounce, abort the replaced request, drop stale replies.
  const timer = useRef<number | undefined>(undefined);
  const inflight = useRef<AbortController | null>(null);
  const latest = useRef(0);
  const post = (action: SelAction) => {
    // Selection limit: refuse an excess pick and announce it without mutating the value.
    if (action.type === 'choose' && propsRef.current.multiple && maxSelections != null) {
      const idx = action.index ?? stateRef.current.active;
      const opt = optionsOf(propsRef.current, stateRef.current)[idx];
      if (opt && !isChosen(stateRef.current, opt.value) && stateRef.current.chosen.length >= maxSelections) {
        setNotice(t('maxSelections', { max: maxSelections }));
        return;
      }
    }
    if (action.type === 'choose') setNotice(null);
    const r = core.reduce(stateRef.current, action, propsRef.current);
    stateRef.current = r.state;
    setState(r.state);
    if (action.type === 'choose' && propsRef.current.multiple && closeOnSelect === true && r.state.open) {
      postRef.current({ type: 'close' });
    }
    if (action.type === 'choose' && !propsRef.current.multiple && closeOnSelect === false && !r.state.open) {
      postRef.current({ type: 'open' });
    }
    for (const e of r.emit as readonly Emit[]) {
      if (e.name === 'onChange') cbs.current.onChange?.(e.payload as SelValue);
      else if (e.name === 'onOpenChange') cbs.current.onOpenChange?.(Boolean(e.payload));
      else if (e.name === '$focus') rootRef.current?.querySelector<HTMLElement>('[data-part="control"]')?.focus({ preventScroll: true });
      else if (e.name === '$debounce') window.setTimeout(() => postRef.current({ type: 'bufferReset' }), Number(e.payload));
      else if (e.name === '$fetch') {
        const { seq, query } = e.payload as { seq: number; query: string };
        latest.current = seq;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(async () => {
          // The core only needs a search function; the binding owns the props.
          const fn = propsRef.current.search as SearchFn | undefined;
          if (!fn) return;
          inflight.current?.abort();
          const ctrl = new AbortController();
          inflight.current = ctrl;
          try {
            const rows = (await fn(query, { signal: ctrl.signal })) ?? [];
            if (seq === latest.current) postRef.current({ type: 'results', seq, options: rows });
          } catch (err) {
            if (seq === latest.current) postRef.current({ type: 'failed', seq, error: err instanceof Error ? err.message : String(err) });
          }
        }, DEBOUNCE_MS);
      }
    }
  };
  const postRef = useRef(post);
  postRef.current = post;

  useEffect(() => () => {
    window.clearTimeout(timer.current);
    inflight.current?.abort();
  }, []);

  const attrs = core.attrs(state, propsRef.current, { baseId, t });
  const { for: labelFor, ...labelRest } = (attrs.label ?? {}) as { for?: string };
  const open = isOpen(state, propsRef.current);
  const states = core.states(state, propsRef.current);
  const rows = optionsOf(propsRef.current, state);
  const mode = modeOf(propsRef.current);
  const multi = isMultiple(propsRef.current);
  const text = controlText(state, propsRef.current);
  const bad = Boolean(propsRef.current.error || state.validation);
  const line = propsRef.current.error ?? state.validation ?? propsRef.current.helper ?? '';
  const badTone = Boolean(propsRef.current.error || state.validation);
  const box = useAnchorBox(open, anchorRef, panelRef, ANCHOR);
  const panelStyle: CSSProperties = {
    pointerEvents: 'auto',
    left: box?.left ?? 0,
    top: box?.top ?? 0,
    width: box?.width,
    maxWidth: PANEL_MAX_WIDTH,
    maxHeight:
      maxHeight != null
        ? `min(${maxHeight}px, ${box ? `${box.maxHeight}px` : '100vh'})`
        : box
          ? `min(${box.maxHeight}px, var(--component-sheet-height-max))`
          : undefined,
  };
  const portalHostNode =
    typeof document !== 'undefined' && portalTarget
      ? document.querySelector(portalTarget) ?? document.body
      : typeof document !== 'undefined'
        ? document.body
        : null;
  // An empty control still needs a name from label or labelId.
  const naming = callerLabel ? { 'aria-label': callerLabel } : label ? { 'aria-labelledby': labelId } : { 'aria-label': text || placeholder || t('placeholder') };

  // Opening the remote list loads its first page; minSearchLength gates it.
  useEffect(() => {
    if (open && propsRef.current.search) postRef.current({ type: 'query', text: stateRef.current.query });
  }, [open]);

  // The panel is the layer a real outside pointer detaches.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      postRef.current({ type: 'close' });
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [open]);

  // Leaving the field blurs; moving into its own popup does not close it.
  const onLeave = (e: React.FocusEvent<HTMLElement>) => {
    const next = e.relatedTarget as Node | null;
    if (next && (rootRef.current?.contains(next) || panelRef.current?.contains(next))) return;
    post({ type: 'blur' });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const action = core.keyboard[e.key]?.(stateRef.current, propsRef.current);
    if (action) {
      e.preventDefault();
      post(action);
      return;
    }
    // Select-only: a printable key navigates and is never displayed.
    if (mode === 'none' && e.key.length === 1 && e.key.trim() !== '' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      post({ type: 'letter', ch: e.key });
    }
  };

  const controlAttrs = toReactAttrs(attrs.control);

  // `one`: the indicator is in every frame, hidden while nothing is loading.
  const indicator = (
    <span
      data-part="indicator"
      hidden={!state.fetch.loading}
      aria-hidden="true"
      className="inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center"
    >
      <span className="size-[var(--icon-size-sm)] ds-spin motion-reduce:animate-none rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent" />
    </span>
  );

  const chevron = <Icon name="chevron-down" size="md" data-part="icon" aria-hidden="true" focusable="false" className={`shrink-0 motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] motion-safe:ease-[var(--easing-standard)] ${open ? 'rotate-180' : 'ds-suspends'}`} />;

  // Chosen rows render as chips with their own remove control, never in a Button.
  const chips = state.chosen.map((option) => (
    <span key={option.value} data-part="chip" className={`${CHIP} ds-bucket-in`}>
      <span className="min-w-0 truncate" title={option.label}>{option.label}</span>
      <Button
        bare
        data-part="chip-remove"
        type="button"
        aria-label={t('remove', { name: option.label })}
        className={CHIP_REMOVE}
        onActivate={() => post({ type: 'unpick', value: option.value })}
      >
        <X aria-hidden="true" className="size-[var(--icon-size-sm)]" />
      </Button>
    </span>
  ));

  const input = (className: string) => (
    <input
      {...controlAttrs}
      {...naming}
      ref={inputRef}
      data-part={callerPart ?? 'control'}
      type="text"
      inputMode="search"
      className={className}
      value={text}
      placeholder={multi && state.chosen.length > 0 ? '' : (placeholder ?? t('placeholder'))}
      autoComplete="off"
      enterKeyHint="search"
      spellCheck={false}
      aria-describedby={callerDescribedBy ?? (line ? helperId : undefined)}
      required={required}
      onChange={(e) => { post({ type: 'query', text: e.target.value }); onQueryChange?.(e.target.value); }}
      onFocus={() => post({ type: 'open' })}
      onBlur={onLeave}
    />
  );

  const control = multi ? (
    // The field owns frame and ring; clicking it focuses the inner input.
    <div
      data-part="field"
      className={[FRAME, tone(bad), disabled ? 'cursor-not-allowed opacity-[var(--opacity-disabled)]' : ''].filter(Boolean).join(' ')}
      onMouseDown={(e) => {
        if (disabled) return;
        if (e.target === e.currentTarget) {
          e.preventDefault();
          inputRef.current?.focus();
        }
      }}
    >
      <span className={INNER}>
        {chips}
        {input(INLINE_INPUT)}
      </span>
      {indicator}
      {chevron}
    </div>
  ) : mode !== 'none' ? (
    <>
      {input([INPUT_BOX, tone(bad)].filter(Boolean).join(' '))}
      {indicator}
    </>
  ) : (
    <Button
      bare
      {...controlAttrs}
      {...naming}
      data-part={callerPart ?? 'control'}
      type="button"
      className={[BOX, tone(bad)].filter(Boolean).join(' ')}
      aria-describedby={callerDescribedBy ?? (line ? helperId : undefined)}
      onClick={() => post({ type: open ? 'close' : 'open' })}
      onBlur={onLeave}
    >
      {indicator}
      {/* Custom trigger content when supplied; otherwise one line with ellipsis. */}
      {trigger !== null && trigger !== undefined ? (
        trigger
      ) : (
        <span className={`min-w-0 flex-1 truncate ${text ? '' : 'text-text-muted'}`} title={text || undefined}>
          {text || placeholder || t('placeholder')}
        </span>
      )}
      <Icon name="chevron-down" size="md" data-part="icon" aria-hidden="true" focusable="false" className={`shrink-0 motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] motion-safe:ease-[var(--easing-standard)] ${open ? 'rotate-180' : 'ds-suspends'}`} />
    </Button>
  );

  return (
    <div
      {...rest}
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref && typeof ref === 'object') (ref as { current: HTMLDivElement | null }).current = node;
      }}
      data-ui="input-select"
      data-part="root"
      data-state={states.join(' ')}
      className={[ROOT, className].filter(Boolean).join(' ')}
      onKeyDown={onKeyDown}
    >
      {/* aria-label field has no label row; the hidden node keeps the label part. */}
      <Label
        bare
        {...labelRest}
        htmlFor={labelFor}
        data-part="label"
        className={label ? LABEL : 'hidden'}
        hidden={!label}
      >
        {/* Hidden label still names the listbox via aria-labelledby. */}
        <span className="truncate">{label || t('placeholder')}</span>
        {label && required ? <span aria-hidden="true" className="shrink-0 text-error">*</span> : null}
      </Label>

      <div className="relative flex w-full min-w-0 flex-col gap-2">
        <div ref={anchorRef} className="flex w-full min-w-0 items-center gap-2">{control}</div>

        <p
          data-part="helper"
          id={helperId}
          data-tone={badTone ? 'error' : 'helper'}
          aria-live={badTone ? 'polite' : undefined}
          hidden={!line}
          className={`text-caption ${badTone ? 'text-error' : 'text-text-muted'}`}
        >
          {line}
        </p>

        {/* text: whole -- the saved word, one line, in full. */}
        <span data-part="status" role="status" aria-live="polite" hidden={!notice && !(open && typeahead) && !success} className={`whitespace-nowrap text-caption ${notice ? 'text-error' : typeahead ? 'text-text-muted' : 'text-success'}`}>
          {notice ?? (open && typeahead ? t('resultCount', { count: rows.length }) : success)}
        </span>

      </div>
      {typeof window !== 'undefined' && portalHostNode
        ? createPortal(
            <div
              ref={panelRef}
              hidden={!open}
              aria-live="off"
              data-placement={placement}
              className={rows.length === 0 && !states.includes('empty') ? POPOVER_QUIET : POPOVER}
              style={panelStyle}
              onPointerDown={(event) => event.stopPropagation()}
              onFocus={(event) => event.stopPropagation()}
            >
              {/* text: whole -- the zero-match line the narrowing renders. */}
              <span
                data-part="empty"
                hidden={!states.includes('empty')}
                aria-live="polite"
                className="whitespace-nowrap px-3 py-2 text-caption text-text-muted"
              >
                {t('noResults')}
              </span>
              {/* aria-busy keeps an empty list a valid listbox while it loads. */}
              <div
                {...(attrs.panel ?? {})}
                aria-busy={state.fetch.loading || rows.length === 0 ? 'true' : undefined}
                data-part="panel"
                className="flex min-h-0 flex-col"
              >
                {open && rows.map((option, i) => (
                  <Button
                    {...toReactAttrs(optionAttrs(state, propsRef.current, { baseId, t }, i))}
                    key={option.value}
                    bare
                    data-part="item"
                    tabIndex={-1}
                    className={[ITEM, 'ds-row-enter', itemTone(isChosen(state, option.value), i === state.active)].join(' ')}
                    style={{ '--i': Math.min(i, 8) } as CSSProperties}
                    onActivate={() => post({ type: 'choose', index: i })}
                  >
                    <span className="min-w-0 flex-1 truncate" title={option.label}>{option.label}</span>
                    {/* Multiple list marks chosen rows inline. */}
                    {multi && isChosen(state, option.value) && <Icon name="check" size="sm" aria-hidden="true" className="shrink-0" />}
                  </Button>
                ))}
              </div>
            </div>,
            portalHostNode,
          )
        : null}
    </div>
  );
});
