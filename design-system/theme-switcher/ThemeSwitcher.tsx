/**
 * ThemeSwitcher: light/dark/system mode control in compact, menu and inline variants.
 */
import { forwardRef, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { Contrast, Monitor, Moon, Sun } from 'lucide-react';
import { Button } from '../button/Button';
import { useAnchorBox } from '../core/_shared/anchored/useAnchorBox';
import { bodyPortal } from '../core/_shared/anchored/portal';
import { translatorFor } from '../messages';
import { applyThemeState, readStoredMode, systemMode } from './themeRuntime';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ThemeSwitcherVariant = 'compact' | 'menu' | 'inline';

export interface ThemeSwitcherProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'> {
  value?: ThemeMode;
  variant?: ThemeSwitcherVariant;
  /** When true the resolved mode's high-contrast token set is applied; it overrides any active custom palette. */
  contrast?: boolean;
  onChange?: (value: string) => void;
  onContrastChange?: (contrast: boolean) => void;
}

/** §37: `ui:theme:mode` is the only source of the theme, and it holds the CHOSEN light|dark|system. */
const MODES: Array<ThemeMode> = ['light', 'dark', 'system'];

/**
 * Apply the theme to the document and persist the chosen mode.
 *
 * @param mode - Chosen theme mode.
 * @param contrast - Whether the high-contrast token set is active.
 */
const applyTheme = (mode: ThemeMode, contrast: boolean): void => {
  // Store the chosen mode, never the resolved value, so system stays recoverable; high contrast wins over
  // any stored palette inside the runtime.
  applyThemeState(mode, { contrast });
};

const CONTROL =
  'group inline-flex min-h-[var(--component-field-height)] select-none items-center justify-center gap-2 rounded-[var(--component-button-radius)] border-[length:var(--border-width-hairline)] ' +
  'border-border-default bg-surface-raised px-3 text-caption font-medium text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default ' +
  'motion-safe:transition-[color,transform] motion-safe:duration-base motion-safe:ease-standard ' +
  'motion-safe:active:scale-[var(--motion-press-scale)]  ';

const ROW =
  'group flex min-h-[var(--component-field-height)] w-full select-none items-center gap-2 rounded-md px-3 text-caption text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-inset ' +
  'motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard ';

const MENU = 'pointer-events-auto fixed z-[var(--layer-popover)] min-w-[var(--size-widget-min)] max-w-[min(var(--component-popover-width-max),calc(100vw-2*var(--space-2)))] rounded-[var(--component-panel-radius)] border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-1 shadow-lg ds-menu-drop';
const ANCHOR = {
  gapToken: '--space-1',
  edgeToken: '--space-2',
  widthToken: '--component-popover-width-max',
  matchTriggerWidth: false,
};

export const ThemeSwitcher = forwardRef<HTMLDivElement, ThemeSwitcherProps>(function ThemeSwitcher(
  { value, variant = 'compact', contrast, onChange, onContrastChange, className, ...rest },
  ref,
) {
  const [internal, setInternal] = useState<ThemeMode>(() => readStoredMode() ?? systemMode());
  const [internalContrast, setInternalContrast] = useState(false);
  const [open, setOpen] = useState(false);
  const [pressed, setPressed] = useState(false);
  const controlRef = useRef<HTMLButtonElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const inlineRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const t = translatorFor('theme-switcher');
  const mode = value ?? internal;
  const highContrast = contrast ?? internalContrast;
  const box = useAnchorBox(variant === 'menu' && open, controlRef, menuRef, ANCHOR);
  const menuStyle: CSSProperties = {
    left: box?.left ?? 0,
    top: box?.top ?? 0,
    maxHeight: box?.maxHeight,
  };

  const setRefs = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  };

  // A controlled switcher applies its value and contrast props on every render (§37).
  useEffect(() => {
    if (value) applyTheme(value, highContrast);
  });

  // Re-resolve System mode whenever the OS colour scheme changes.
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onScheme = () => {
      if (mode === 'system') applyTheme('system', highContrast);
    };
    mq.addEventListener('change', onScheme);
    return () => mq.removeEventListener('change', onScheme);
  }, [mode, highContrast]);

  // Escape closes the menu and restores focus; outside taps close it too.
  useEffect(() => {
    if (!open) return;
    const doc = rootRef.current!.ownerDocument;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        controlRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) setOpen(false);
    };
    doc.addEventListener('keydown', onKey);
    doc.addEventListener('pointerdown', onDown);
    return () => {
      doc.removeEventListener('keydown', onKey);
      doc.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const commit = (next: ThemeMode) => {
    if (value === undefined) setInternal(next);
    applyTheme(next, highContrast);
    onChange?.(next);
  };

  const toggleContrast = () => {
    const next = !highContrast;
    if (contrast === undefined) setInternalContrast(next);
    applyTheme(mode, next);
    onContrastChange?.(next);
  };

  // Opening the menu lands focus on the checked row so arrows start there.
  useEffect(() => {
    if (variant !== 'menu' || !open) return;
    const row =
      menuRef.current?.querySelector<HTMLElement>('[data-part="item"][aria-checked="true"]') ??
      menuRef.current?.querySelector<HTMLElement>('[data-part="item"]');
    row?.focus();
  }, [variant, open]);

  // Menu rows rove with Arrow/Home/End; Escape is handled by the effect above.
  const onMenuKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const list = Array.from(menuRef.current!.querySelectorAll<HTMLElement>('[data-part="item"]'));
    if (list.length === 0) return;
    event.preventDefault();
    const i = list.indexOf(event.target as HTMLElement);
    const n =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? list.length - 1
          : event.key === 'ArrowDown'
            ? (i + 1) % list.length
            : (i - 1 + list.length) % list.length;
    list[n]?.focus();
  };

  // Inline radiogroup: one Tab stop; arrows move selection and focus together.
  const onRadioKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!(event.target as HTMLElement).closest('[data-part="control"]')) return;
    const step =
      event.key === 'ArrowDown' || event.key === 'ArrowRight'
        ? 1
        : event.key === 'ArrowUp' || event.key === 'ArrowLeft'
          ? -1
          : 0;
    if (step === 0 && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const i = MODES.indexOf(mode);
    const n =
      event.key === 'Home' ? 0 : event.key === 'End' ? MODES.length - 1 : (i + step + MODES.length) % MODES.length;
    const next = MODES[n];
    commit(next);
    inlineRefs.current[next]?.focus();
  };

  // data-part rides the glyph svg itself, not its wrapping span.
  const glyph = (m: ThemeMode): ReactNode => {
    const Ico = m === 'light' ? Sun : m === 'dark' ? Moon : Monitor;
    return <Ico data-part="icon" aria-hidden="true" />;
  };

  const state = [pressed ? 'active' : '', 'selected'].filter(Boolean).join(' ');
  const slot = 'inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center [&>svg]:size-full';

  const control = (
    <Button
      bare
      ref={controlRef}
      type="button"
      data-part="control"
      data-state={state}
      className={CONTROL}
      // Accessible name carries the action; visible text is the mode (§37).
      aria-label={t(mode)}
      aria-expanded={variant === 'menu' ? open : undefined}
      aria-haspopup={variant === 'menu' ? 'menu' : undefined}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onBlur={() => setPressed(false)}
      onClick={() => {
        if (variant === 'menu') {
          setOpen((v) => !v);
          return;
        }
        if (variant === 'compact') commit(MODES[(MODES.indexOf(mode) + 1) % MODES.length]);
      }}
    >
      <span
        key={mode}
        className={`${slot} motion-safe:[animation:ds-check-pop_var(--duration-slow)_var(--easing-standard)_both]`}
      >
        {glyph(mode)}
      </span>
      {/* At 320 only the icon shows; the word returns at md and up. */}
      {variant === 'compact' && <span className="hidden whitespace-nowrap md:inline">{t(mode)}</span>}
    </Button>
  );

  const inlineRows = (
    <div className="flex flex-col gap-1">
      {MODES.map((m, i) => (
        <Button
          bare
          key={m}
          ref={(el) => {
            inlineRefs.current[m] = el;
          }}
          type="button"
          role="radio"
          aria-checked={m === mode}
          tabIndex={m === mode ? 0 : -1}
          data-part="control"
          data-state={m === mode ? 'selected' : undefined}
          className={`${ROW} ds-field-enter [animation-duration:var(--duration-base)] [animation-delay:calc(var(--i,0)*var(--stagger-step))] ${m === mode ? 'text-text-heading' : 'text-text-muted'}`}
          style={{ '--i': Math.min(i, 8) } as CSSProperties}
          onClick={() => commit(m)}
        >
          <span className={`${slot} motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard`}>
            {glyph(m)}
          </span>
          <span className="whitespace-nowrap">{t(m)}</span>
        </Button>
      ))}
    </div>
  );

  const contrastControl = (
    <Button
      bare
      type="button"
      data-part="contrast"
      data-state={highContrast ? 'active' : undefined}
      aria-pressed={highContrast}
      aria-label={highContrast ? t('contrastOn') : t('contrastOff')}
      className={`${CONTROL} px-2`}
      onClick={toggleContrast}
    >
      <span className={slot}>
        <Contrast aria-hidden="true" />
      </span>
      {/* At 320 only the glyph shows; the word returns at md and up. */}
      <span className="hidden whitespace-nowrap md:inline">{t('contrast')}</span>
    </Button>
  );

  return (
    <div
      {...rest}
      ref={setRefs}
      className={['relative inline-flex flex-wrap items-center gap-1 ds-suspends', variant === 'inline' ? 'w-full flex-col items-stretch' : '', className].filter(Boolean).join(' ')}
      data-ui="theme-switcher"
      data-part="root"
      data-state={state}
      role={variant === 'inline' ? 'radiogroup' : undefined}
      onKeyDown={variant === 'inline' ? onRadioKey : undefined}
    >
      {variant === 'inline' ? inlineRows : control}
      {contrastControl}
      {variant === 'menu' && open ? bodyPortal(
        <div
          role="menu"
          ref={menuRef}
          data-ui="menu"
          data-part="panel"
          onKeyDown={onMenuKey}
          style={menuStyle}
          className={MENU}
        >
          {MODES.map((m) => (
            <Button
              bare
              key={m}
              type="button"
              role="menuitemradio"
              aria-checked={m === mode}
              tabIndex={-1}
              data-ui="menu"
              data-part="item"
              className={ROW}
              onClick={() => {
                commit(m);
                setOpen(false);
                controlRef.current?.focus();
              }}
            >
              <span className={slot}>
                {glyph(m)}
              </span>
              <span className="whitespace-nowrap">{t(m)}</span>
            </Button>
          ))}
        </div>,
      ) : null}
    </div>
  );
});
