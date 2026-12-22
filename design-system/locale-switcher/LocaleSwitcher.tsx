/** React binding over the locale-switcher core store. */
// Every option renders its locale tag; header/footer use a listbox, profile radios.
import { forwardRef, useEffect, useRef, useState, type ComponentPropsWithRef, type CSSProperties, type KeyboardEvent } from 'react';
import { createStore, type Store } from '../core/_kit/core';
import { useAnchorBox } from '../core/_shared/anchored/useAnchorBox';
import { bodyPortal } from '../core/_shared/anchored/portal';
import {
  core,
  localeItemAttrs,
  localesOf,
  type LSAction,
  type LSProps,
  type LSState,
  type LSVariant,
} from '../core/locale-switcher/core';
import { countryOfLocale, LOCALE_KEY, type Country } from '../core/_shared/locale/core';
import { FLAG, flagSrc } from '../core/_shared/locale/flag';
import { LOCALE_EVENT } from '../messages-provider/context';
import { Button } from '../button/Button';
import { Label } from '../label/Label';

export interface LocaleSwitcherProps extends Omit<ComponentPropsWithRef<'div'>, 'onChange' | 'value'> {
  value?: string | null;
  locales?: readonly string[] | null;
  variant?: LSVariant | null;
  onChange?: (locale: string) => void;
}

let uid = 0;
/**
 * Generate the next unique locale-switcher id.
 * @returns Unique identifier string.
 */
const nextId = () => `locale-switcher-${++uid}`;

/**
 * Read the stored locale key from local storage.
 * @returns Stored locale value or null.
 */
const readStored = (): string | null => {
  try { return globalThis.localStorage?.getItem(LOCALE_KEY) ?? null; } catch { return null; }
};
/**
 * Persist the locale key and notify same-window listeners.
 * @param value - Locale value to store.
 */
const writeStored = (value: string): void => {
  try {
    globalThis.localStorage?.setItem(LOCALE_KEY, value);
    // Announce the same-window write on the shared event MessagesProvider listens for.
    globalThis.dispatchEvent?.(new Event(LOCALE_EVENT));
  } catch { /* a blocked store never breaks the switcher */ }
};

/**
 * Normalise keyboard key names the core expects.
 * @param key - Raw keyboard event key.
 * @returns Normalised key name.
 */
const keyName = (key: string) => (key === ' ' || key === 'Spacebar' ? 'Space' : key);

const ROOT = 'relative inline-flex items-center ds-suspends motion-safe:transition-transform';
const TRIGGER =
  'inline-flex h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md px-2 ' +
  'bg-surface-raised focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
// The panel anchors to the trigger at every width, clamped inside the viewport.
const PANEL =
  'pointer-events-auto fixed z-[var(--layer-popover)] flex w-max max-w-[min(100vw-2rem,32rem)] flex-wrap items-center gap-2 overflow-y-auto rounded-md bg-surface-raised p-2 shadow-lg';
const ANCHOR = {
  gapToken: '--space-2',
  edgeToken: '--space-2',
  widthToken: '--component-popover-width-max',
  matchTriggerWidth: false,
};
// `profile` has no panel; it is the inline radio row, never the absolute PANEL.
const PROFILE_ROW = 'flex flex-wrap items-center gap-2';
const ITEM =
  'cursor-pointer inline-flex h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center gap-2 rounded-md px-2 ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'data-[active=true]:bg-surface-hover data-[state=selected]:bg-surface-selected ' +
  // The current choice carries a 2px inset brand edge for the 3:1 contrast floor.
  'data-[state=selected]:shadow-[inset_0_0_0_var(--border-width-thin)_var(--color-surface-brand)]';
const RADIO =
  'absolute inset-0 block size-full cursor-pointer appearance-none rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-raised checked:border-[length:var(--border-width-thin)] checked:border-surface-brand ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';

export const LocaleSwitcher = forwardRef<HTMLDivElement, LocaleSwitcherProps>(function LocaleSwitcher(
  { value = null, locales = null, variant = null, onChange, className, ...rest },
  ref,
) {
  const baseId = useRef(nextId());
  const env = useRef({ baseId: baseId.current, t: (k: string) => core.messages[k] ?? k }).current;
  const stored = useRef<string | null>(readStored());
  const browser = useRef<string | null>(typeof navigator === 'undefined' ? null : navigator.language).current;

  // A prop change re-seeds the core; rebuild store when value or locales change.
  const storeKey = `${value ?? ''}\u0000${locales ? locales.join(',') : ''}\u0000${variant ?? ''}`;
  const props: LSProps = { value, locales, variant, stored: stored.current, browser };
  const held = useRef<{ key: string; store: Store<LSProps, LSState, LSAction> } | null>(null);
  if (held.current === null || held.current.key !== storeKey) {
    held.current = { key: storeKey, store: createStore(core, props, env) };
  }
  const store = held.current.store;

  const [, force] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);
  const pendingFocus = useRef<'item' | 'trigger' | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => store.subscribe(() => force((n) => n + 1)), [store]);

  useEffect(
    () =>
      store.onEmit((emit) => {
        if (emit.name === '$focus') pendingFocus.current = emit.payload as 'item' | 'trigger';
        if (emit.name === '$persist') {
          const next = (emit.payload as Record<string, unknown>)[LOCALE_KEY];
          if (typeof next === 'string') writeStored(next);
        }
        if (emit.name === 'onChange') onChangeRef.current?.(emit.payload as string);
      }),
    [store],
  );

  // Focus applies after commit: the core emits `$focus` while the panel is hidden.
  useEffect(() => {
    const target = pendingFocus.current;
    if (target === null) return;
    pendingFocus.current = null;
    if (target === 'trigger') triggerRef.current?.focus();
    else itemRefs.current[store.get().active]?.focus();
  });

  const state = store.get();
  const attrs = store.attrs();
  const profile = (variant ?? 'header') === 'profile';
  const list = localesOf(props);
  // §83 behaviour 3: an empty array renders no item.
  const rendered = locales !== null && locales.length === 0 ? [] : list;

  const open = state.open && !profile;
  const box = useAnchorBox(open, triggerRef, panelRef, ANCHOR);
  const panelStyle: CSSProperties = {
    left: box?.left ?? 0,
    top: box?.top ?? 0,
    maxHeight: box?.maxHeight,
  };

  // Outside pointer down closes the panel and re-emits focus to the trigger.
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      const node = rootRef.current;
      const target = event.target;
      const inside = target instanceof Node && (node?.contains(target) || panelRef.current?.contains(target));
      if (node && !inside) store.dispatch({ type: 'close' });
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, store]);

  const currentCountry = countryOfLocale(state.value);

  const handleTriggerKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const key = keyName(event.key);
    // Enter and Space open via the button's own click; binding them here toggles twice.
    if (key !== 'ArrowDown' && key !== 'Escape') return;
    if (store.key(key)) event.preventDefault();
  };

  const handleItemKey = (index: number) => (event: KeyboardEvent<HTMLElement>) => {
    const key = keyName(event.key);
    if (!store.key(key)) return;
    event.preventDefault();
    if (key === 'Escape') triggerRef.current?.focus();
    else if (key.startsWith('Arrow')) itemRefs.current[store.get().active]?.focus();
  };

  const flagNode = (country: Country | null, extra?: Record<string, unknown>, index?: number, sway = false) =>
    country === null ? null : (
      <img
        {...extra}
        className={sway ? `${FLAG} ds-suspends group-data-[state=open]:[animation-play-state:paused]` : FLAG}
        data-part="image"
        src={flagSrc(country)}
        alt=""
        aria-hidden="true"
        key={index}
      />
    );

  const itemNode = (index: number) => {
    const locale = rendered[index];
    if (locale === undefined) return null;
    const { item, image } = localeItemAttrs(state, props, env, index);
    const country = countryOfLocale(locale);
    const selected = locale === state.value;

    if (profile) {
      // The core writes DOM attribute names; React needs the property name (tabIndex).
      const { tabindex, checked, ...radio } = item;
      return (
        // The chip carries the 44px target; the absolute radio covers the whole row.
        <Label bare className="relative inline-flex w-auto! min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center gap-2 rounded-md px-2" key={locale}>
          <input
            {...radio}
            className={RADIO}
            data-part="item"
            data-state={selected ? 'selected' : undefined}
            type="radio"
            tabIndex={tabindex === undefined ? undefined : Number(tabindex)}
            ref={(node) => { itemRefs.current[index] = node; }}
            checked={checked === true}
            onChange={() => store.dispatch({ type: 'choose', index })}
            onKeyDown={handleItemKey(index)}
          />
          {/* The flag carries the `image` attributes; the input is the target. */}
          {country === null ? null : (
            <img {...image} className={FLAG} data-part="image" src={flagSrc(country)} alt="" aria-hidden="true" />
          )}
          {/* The visible locale tag separates English locales with a shared flag. */}
          <span className="pointer-events-none relative text-body text-text-body">{locale}</span>
        </Label>
      );
    }
    return (
      <div
        {...item}
        className={`${ITEM} ds-flag-pop`}
        style={{ '--i': Math.min(index, 8) } as CSSProperties}
        data-part="item"
        data-state={selected ? 'selected' : undefined}
        key={locale}
        tabIndex={-1}
        ref={(node) => { itemRefs.current[index] = node; }}
        onClick={() => store.dispatch({ type: 'choose', index })}
        onKeyDown={handleItemKey(index)}
      >
        {flagNode(country, image, index)}
        <span className="text-body text-text-body">{locale}</span>
      </div>
    );
  };

  return (
    <div
      {...rest}
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
      }}
      className={[ROOT, className].filter(Boolean).join(' ')}
      data-ui="locale-switcher"
      data-part="root"
      data-state={store.states()[0]}
      {...attrs.root}
    >
      {profile ? null : (
        <>
          <Button
            variant="ghost"
            size="sm"
            {...attrs.trigger}
            ref={triggerRef}
            /* The declared trigger is the field-height box the flag fills. */
            className={`${TRIGGER} bg-surface-raised! px-2! group`}
            data-part="trigger"
            data-state={open ? 'open' : 'closed'}
            onActivate={() => store.dispatch(state.open ? { type: 'close' } : { type: 'open' })}
            onKeyDown={handleTriggerKey}
          >
            {/* The flag and tag need their own flex row to sit centred with a gap. */}
            <span className="flex items-center gap-2">
              {flagNode(currentCountry, attrs.image, undefined, true)}
              {/* The chosen tag; the flag alone cannot tell locales apart. */}
              <span className="text-body text-text-body">{state.value}</span>
            </span>
          </Button>
          {bodyPortal(
          <div
            {...attrs.panel}
            ref={panelRef}
            className={`${PANEL}${open ? ' ds-menu-drop' : ''}`}
            data-part="panel"
            /* The trigger's own name, the current locale, names this listbox. */
            aria-labelledby={typeof attrs.trigger?.id === 'string' ? attrs.trigger.id : undefined}
            data-state={open ? 'open' : 'closed'}
            style={panelStyle}
            hidden={attrs.panel?.hidden === true}
          >
            {rendered.map((_, index) => itemNode(index))}
          </div>,
          )}
        </>
      )}
      {profile ? <div className={PROFILE_ROW}>{rendered.map((_, index) => itemNode(index))}</div> : null}
    </div>
  );
});
