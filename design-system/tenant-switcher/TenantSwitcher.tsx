/**
 * Persistent application chrome naming the acting organisation and environment.
 * A variant of `menu`: same trigger, panel, item and keyboard model, plus the acting scope
 * and its risk state. Rules live in core/tenant-switcher/core.ts; this is the React binding.
 */
import { Fragment, forwardRef, useEffect, useRef, type ComponentPropsWithRef, type CSSProperties, type KeyboardEvent } from 'react';
import { Building2, Check, TriangleAlert } from 'lucide-react';
import { Button, type ButtonProps } from '../button/Button';
import type { TenantScope } from '../types';
import type { Attrs } from '../core/_kit/core';
import { keyName } from '../core/_kit/react';
import { useCore } from '../core/_kit/use-core';
import type { TSAction, TSProps, TSState } from '../core/tenant-switcher/core';
import { core, itemAttrs, markerWord } from '../core/tenant-switcher/core';
import { toReactAttrs as dom } from '../core/_kit/attrs';
import { useAnchorBox } from '../core/_shared/anchored/useAnchorBox';
import { bodyPortal } from '../core/_shared/anchored/portal';

export interface TenantSwitcherProps extends Omit<ComponentPropsWithRef<'div'>, 'onChange'> {
  /** The instance key of the persisted last scope (`ui:tenant:last:<instance id>`). */
  id: string;
  scope: TenantScope;
  scopes: readonly TenantScope[];
  label?: string | null;
  marker?: boolean;
  open?: boolean;
  onScopeChange?: (scope: TenantScope) => void;
  onOpenChange?: (open: boolean) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default';

const ROOT = 'relative isolate inline-flex min-w-0 max-w-full items-center gap-2 text-text-body ds-suspends max-sm:flex-wrap';

const TRIGGER =
  // No shrink-0: the trigger shrinks to its min-w floor so the name's truncate engages.
  'group inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center gap-2 rounded-md [&>[data-part=label]]:min-w-0 ' +
  `border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-sm font-medium text-text-body ${FOCUS} ` +
  'motion-safe:transition-[background-color,box-shadow,transform] motion-safe:duration-base motion-safe:ease-standard ' +
  'motion-safe:active:scale-[var(--motion-press-scale)]  ';

/** text: whole -- the environment word is never ellipsised, at any width. */
const STATE =
  'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[var(--component-badge-radius)] border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-raised px-2 py-1 text-caption font-semibold text-warning data-[environment=training]:text-info';

/** The panel anchors to the trigger at every width, clamped inside the viewport. */
const PANEL =
  'pointer-events-auto fixed z-[var(--layer-popover)] m-0 flex w-max min-w-[var(--size-widget-min)] max-w-[min(var(--component-popover-width-max),calc(100vw-2*var(--space-2)))] list-none flex-col gap-2 overflow-y-auto rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-border-card bg-surface-raised p-2 shadow-lg [scrollbar-width:thin] ' +
  'motion-safe:transition-[opacity,transform] motion-safe:duration-base motion-safe:ease-standard ds-menu-drop [animation-duration:var(--duration-aggressive)] [animation-timing-function:var(--easing-standard)]';
const ANCHOR = {
  gapToken: '--space-2',
  edgeToken: '--space-2',
  widthToken: '--component-popover-width-max',
  matchTriggerWidth: false,
};

const ITEM =
  'group flex min-h-[var(--component-field-height)] w-full min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-md px-2 text-start text-sm ' +
  `text-text-body ${FOCUS} hover:bg-surface-hover data-[active=true]:bg-surface-hover ` +
  // Risk is a token word in the accessible name, never colour alone.
  'data-[risk=elevated]:text-warning data-[risk=degraded]:text-error ' +
  'data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-text-muted ' +
  'data-[state=disabled]:[opacity:var(--opacity-muted)] ' +
  'motion-safe:transition-[background-color,transform] motion-safe:duration-base motion-safe:ease-standard ' +
  'motion-safe:active:scale-[var(--motion-press-scale)] ';

/** Every glyph takes its box from an icon-size token, so the set stays one size. */
const ICON_MD = 'size-[var(--icon-size-md)]';
const ICON_SM = 'size-[var(--icon-size-sm)]';

const SEPARATOR = 'h-px w-full shrink-0 bg-border-default';

/** The trigger is §12's Button; the `label` part is the Button's own text slot. */
const TRIGGER_PART = { 'data-part': 'trigger' } as ButtonProps;

export const TenantSwitcher = forwardRef<HTMLDivElement, TenantSwitcherProps>(function TenantSwitcher(
  { id, scope, scopes, label = null, marker = true, open, onScopeChange, onOpenChange, className, ...rest },
  ref,
) {
  const props: TSProps = { id, scope, scopes, label, marker, open };
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const wasOpen = useRef(false);
  const pendingFocus = useRef(false);

  const binding = useCore<TSProps, TSState, TSAction>(core, props, (event) => {
    if (event.name === 'onScopeChange') onScopeChange?.(event.payload as TenantScope);
    if (event.name === 'onOpenChange') onOpenChange?.(event.payload as boolean);
  });
  const { attrs, state } = binding;
  const isOpen = state.open;
  const box = useAnchorBox(isOpen, triggerRef, panelRef, ANCHOR);
  const panelStyle: CSSProperties = {
    left: box?.left ?? 0,
    top: box?.top ?? 0,
    maxHeight: box ? `min(${box.maxHeight}px, var(--component-sheet-height-max))` : 'var(--component-sheet-height-max)',
  };
  const static_ = attrs.trigger?.['data-static'] !== undefined;

  // The shell owns the acting scope: a changed scope prop re-seeds the core.
  const scopeId = scope?.id ?? '';
  const seenScope = useRef(scopeId);
  useEffect(() => {
    if (scopeId === seenScope.current) return;
    seenScope.current = scopeId;
    binding.dispatch({ type: 'scope', id: scopeId });
  }, [scopeId, binding]);

  // `open` is controlled too: a page closes the panel, and the toggle reports back.
  const seenOpen = useRef(open);
  useEffect(() => {
    if (open === undefined || open === seenOpen.current) return;
    seenOpen.current = open;
    binding.dispatch({ type: open ? 'open' : 'close' });
  }, [open, binding]);

  // focus.entry is the active item; focus.return is the trigger, on every close path.
  useEffect(() => {
    if (!isOpen) {
      if (wasOpen.current) triggerRef.current?.focus({ preventScroll: true });
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const active = panelRef.current?.querySelector<HTMLElement>('[data-part="item"][data-active]');
    (active ?? panelRef.current)?.focus({ preventScroll: true });
    // Only the open transition moves focus; hover never drags the keyboard.
  }, [isOpen]);

  // A move lands next render: dispatch is batched, so focus follows state.active.
  useEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    panelRef.current?.querySelector<HTMLElement>('[data-part="item"][data-active]')?.focus({ preventScroll: true });
  }, [state.active]);

  // A real pointer press outside every box the component owns dismisses the panel.
  useEffect(() => {
    if (!isOpen) return undefined;
    const down = (event: Event) => {
      const target = event.target as Node | null;
      if (target && triggerRef.current?.contains(target)) return;
      if (target && panelRef.current?.contains(target)) return;
      binding.dispatch({ type: 'close' });
    };
    document.addEventListener('pointerdown', down, true);
    return () => document.removeEventListener('pointerdown', down, true);
  }, [isOpen, binding]);

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const name = keyName(event.key);
    if (name === undefined) return;
    // Enter/Space on the trigger is its own click; binding them would toggle twice.
    if (event.target === triggerRef.current && (name === 'Enter' || name === 'Space')) return;
    if (!binding.press(name)) return;
    event.preventDefault();
    if (name === 'Escape') triggerRef.current?.focus();
    else pendingFocus.current = true;
  };

  const word = markerWord(props, binding.env);
  const list = scopes ?? [];

  return (
    <div
      {...rest}
      ref={ref}
      className={[ROOT, className].filter(Boolean).join(' ')}
      data-ui="tenant-switcher"
      data-part="root"
      {...attrs.root}
      onKeyDown={onKey}
    >
      <Button
        {...dom(attrs.trigger)}
        {...TRIGGER_PART}
        ref={triggerRef}
        variant="outline"
        className={TRIGGER}
        onActivate={() => {
          if (!static_) binding.dispatch({ type: 'toggle' });
        }}
      >
        {/* One flex row holds glyph and name on one line at --icon-size-md. */}
        <span className="inline-flex min-w-0 max-w-full items-center gap-2">
          <Building2 {...dom(attrs.icon)} data-part="icon" width={20} height={20} className={`${ICON_MD} motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard motion-safe:group-active:rotate-[-8deg]`} />
          {/* text: single -- one line, ellipsised; full name in title. */}
          <span className="min-w-0 max-sm:max-w-[var(--size-widget-min)] truncate text-sm" title={scope?.name ?? undefined}>
            {scope?.name}
          </span>
        </span>
      </Button>

      {/* Marker is text plus glyph, never colour alone; production renders none. */}
      <span {...dom(attrs.state)} data-part="state" className={`${STATE}${word === null ? '' : ' ds-ts-scope'}`}>
        <TriangleAlert {...dom(attrs.icon)} data-part="icon" width={16} height={16} className={ICON_SM} />
        <span className="whitespace-nowrap">{word ?? ''}</span>
      </span>

      {bodyPortal(
      <div
        {...dom(attrs.panel)}
        ref={panelRef}
        data-part="panel"
        data-scroll-container
        style={panelStyle}
        className={PANEL}
        tabIndex={-1}
      >
        {list.map((entry, index) => {
          const item = itemAttrs(state, props, binding.env, index);
          const barred = entry.disabled === true;
          return (
            <Fragment key={entry.id}>
              {index > 0 ? <div {...dom(attrs.separator)} data-part="separator" className={`${SEPARATOR} ds-active-wash`} /> : null}
              <div
                {...dom(item)}
                data-part="item"
                className={`${ITEM} ds-field-enter [animation-duration:var(--duration-base)] [animation-delay:calc(var(--i,0)*var(--stagger-step))]`}
                style={{ '--i': Math.min(index, 8) } as CSSProperties}
                tabIndex={-1}
                onClick={() => {
                  if (!barred) binding.dispatch({ type: 'choose', index });
                }}
                onPointerEnter={() => binding.dispatch({ type: 'hover', index })}
              >
                {entry.id === state.scopeId ? (
                  <Check {...dom(attrs.icon)} data-part="icon" width={16} height={16} className={`${ICON_SM} ds-check-pop`} />
                ) : (
                  <Building2 {...dom(attrs.icon)} data-part="icon" width={16} height={16} className={`${ICON_SM} motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard`} />
                )}
                {/* text: single -- item laid out at full sheet width, whole. */}
                <span className="min-w-0 flex-1 truncate" data-part="label" title={entry.name}>
                  {entry.name}
                </span>
              </div>
            </Fragment>
          );
        })}
      </div>,
      )}
    </div>
  );
});
