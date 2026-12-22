/**
 * SegmentedControl: a row of selectable options with a sliding thumb and a
 * narrow-form select trigger.
 */
import { forwardRef, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent } from 'react';
import { Button } from '../button/Button';
import { useAnchorBox } from '../core/_shared/anchored/useAnchorBox';
import { bodyPortal } from '../core/_shared/anchored/portal';
import { Icon } from '../icon/Icon';
import type { Option } from '../types';

export interface SegmentedControlProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'> {
  options?: Array<Option>;
  value?: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
}

const ITEM =
  'relative z-10 inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] select-none items-center justify-center whitespace-nowrap ' +
  'rounded-[var(--component-button-radius)] px-3 text-caption font-medium transition-[color,transform] duration-fast ease-standard ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-inset ' +
  'cursor-pointer disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] motion-safe:active:scale-[var(--motion-press-scale)] ';

const TRIGGER =
  'inline-flex min-h-[var(--component-field-height)] w-full select-none items-center justify-between gap-2 rounded-[var(--component-button-radius)] border-[length:var(--border-width-hairline)] ' +
  'border-border-default bg-surface-raised px-3 text-body text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default disabled:cursor-not-allowed';

const LISTBOX = 'pointer-events-auto fixed z-[var(--layer-popover)] rounded-[var(--component-panel-radius)] border-[length:var(--border-width-hairline)] border-border-strong bg-surface-raised p-1 shadow-lg ds-menu-drop';
const ANCHOR = {
  gapToken: '--space-1',
  edgeToken: '--space-2',
  widthToken: '--component-popover-width-max',
  matchTriggerWidth: true,
};
const PANEL_MAX_WIDTH = 'min(var(--component-popover-width-max), calc(100vw - 2 * var(--space-2)))';

const OPTION =
  'flex min-h-[var(--component-field-height)] w-full select-none items-center rounded-md px-3 text-caption text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-inset';

export const SegmentedControl = forwardRef<HTMLDivElement, SegmentedControlProps>(function SegmentedControl(
  { options, value, disabled = false, onChange, className, ...rest },
  ref,
) {
  const list = options ?? [];
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listboxRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [fits, setFits] = useState(true);
  const [pressed, setPressed] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState(value);
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  // Narrow popup is tied to its trigger: pointed at and named by it.
  const optionsId = useId();

  // Control owns selection: value seeds and syncs, but a tap moves item and thumb.
  useEffect(() => {
    setPicked(value);
  }, [value]);

  // §15: over three options or labels that do not fit uses the narrow form.
  const narrow = list.length > 3 || !fits;
  const anchor = useAnchorBox(open && narrow, triggerRef, listboxRef, ANCHOR);
  const listboxStyle: CSSProperties = {
    left: anchor?.left ?? 0,
    top: anchor?.top ?? 0,
    width: anchor?.width,
    maxWidth: PANEL_MAX_WIDTH,
    maxHeight: anchor?.maxHeight,
  };
  const selected = list.find((o) => o.value === picked);
  const selectedIndex = list.findIndex((o) => o.value === picked);
  const tabbable = selectedIndex >= 0 ? selectedIndex : list.findIndex((o) => !o.disabled);

  const setRefs = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  };

  // Measure item widths against room; kept across collapse and resizes.
  const widths = useRef<number[]>([]);
  const measure = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const live = [...root.querySelectorAll('[data-part="item"][role="radio"]')].map((el) =>
      (el as HTMLElement).offsetParent !== null ? (el as HTMLElement).scrollWidth : 0,
    );
    if (live.length > 0 && live.every((w) => w > 0)) widths.current = live;
    const w = widths.current;
    if (w.length === 0) return;
    const style = root.ownerDocument.defaultView?.getComputedStyle(root);
    const pad = style ? parseFloat(style.paddingInlineStart || '0') + parseFloat(style.paddingInlineEnd || '0') : 0;
    const gap = style ? parseFloat(style.columnGap || '0') : 0;
    const content = w.reduce((sum, n) => sum + n, 0) + gap * Math.max(0, w.length - 1) + pad;
    const given = root.parentElement?.clientWidth ?? root.clientWidth;
    setFits(content <= given + 1);
  }, []);

  useLayoutEffect(measure);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const view = root.ownerDocument.defaultView ?? window;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    if (root.parentElement) observer.observe(root.parentElement);
    view.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      view.removeEventListener('resize', measure);
    };
  }, [measure]);

  // The thumb tracks the selected item; the two boxes are what must agree.
  useLayoutEffect(() => {
    if (narrow) return;
    const item = itemRefs.current[selectedIndex];
    if (!item) {
      setBox(null);
      return;
    }
    setBox({ left: item.offsetLeft, top: item.offsetTop, width: item.offsetWidth, height: item.offsetHeight });
  }, [narrow, selectedIndex, list.length]);

  const select = useCallback(
    (next: string) => {
      const option = list.find((o) => o.value === next);
      if (!option || option.disabled) return;
      setPicked(next);
      onChange?.(next);
    },
    [list, onChange],
  );

  // Tap outside dismisses the narrow list; an option pick does not.
  useEffect(() => {
    if (!open) return;
    const doc = rootRef.current?.ownerDocument ?? document;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!rootRef.current?.contains(target) && !listboxRef.current?.contains(target)) setOpen(false);
    };
    doc.addEventListener('pointerdown', onDown);
    return () => doc.removeEventListener('pointerdown', onDown);
  }, [open]);

  // Read hold on the row: Button owns pointer handlers and shadows active.
  const clearPointer = () => setPressed(null);
  const onRowPointerDown = (event: { target: EventTarget | null }) => {
    const node = event.target instanceof HTMLElement ? event.target.closest('button') : null;
    const index = node ? itemRefs.current.indexOf(node as HTMLButtonElement) : -1;
    setPressed(index >= 0 ? list[index]?.value ?? null : null);
  };

  const move = (to: number) => {
    const option = list[to];
    if (!option || option.disabled) return;
    itemRefs.current[to]?.focus();
    select(option.value);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const step = (delta: number) => {
      const base = selectedIndex >= 0 ? selectedIndex : delta > 0 ? -1 : list.length;
      for (let i = 1; i <= list.length; i += 1) {
        const to = (base + delta * i + list.length * list.length) % list.length;
        if (!list[to]?.disabled) return move(to);
      }
    };
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      move(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      move(list.length - 1);
    } else if (e.key === ' ') {
      e.preventDefault();
      const focused = itemRefs.current.findIndex((el) => el === e.target);
      const item = list[focused];
      if (item) select(item.value);
    }
  };

  const rootState = [disabled ? 'disabled' : '', pressed ? 'active' : ''].filter(Boolean).join(' ') || undefined;
  // sizing.narrow=fill: below sm the row fills; ds-max-sm resolves at build.
  const rootClassName = [
    'relative isolate inline-flex items-center gap-[var(--segmented-gap,var(--space-2))] rounded-[var(--component-button-radius)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-1',
    narrow ? 'w-full' : 'ds-max-sm:w-full',
    'ds-suspends',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (narrow) {
    return (
      <div
        {...rest}
        ref={setRefs}
        className={rootClassName}
        data-ui="segmented-control"
        data-part="root"
        data-state={rootState}
        onPointerDown={onRowPointerDown}
        onPointerUp={clearPointer}
        onPointerLeave={clearPointer}
        onPointerCancel={clearPointer}
      >
        {/* thumb is declared one: present here, hidden since narrow has no track. */}
        <div data-part="thumb" hidden aria-hidden="true" className="pointer-events-none absolute rounded-[var(--component-button-radius)] bg-surface-selected shadow-sm" />
        <Button
          ref={triggerRef}
          data-part="narrow-select"
          variant="outline"
          className="w-full justify-between disabled:opacity-[var(--opacity-disabled)]"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={optionsId}
          onActivate={() => setOpen((v) => !v)}
        >
          <span className="whitespace-nowrap">{selected?.label ?? ''}</span>
          {/* No data-icon: this control reads label then chevron. */}
          <Icon name="chevron-down" data-part="icon" className={['size-[var(--icon-size-sm)] shrink-0 motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] motion-safe:ease-standard', open ? 'rotate-180' : ''].join(' ')} />
        </Button>
        {open ? bodyPortal(
          <div ref={listboxRef} id={optionsId} role="listbox" aria-label={selected?.label ?? undefined} style={listboxStyle} className={LISTBOX}>
            {list.map((o, i) => {
              const isSelected = o.value === picked;
              const state = [isSelected ? 'selected' : '', o.disabled ? 'disabled' : ''].filter(Boolean).join(' ');
              return (
                <Button
                  key={o.value}
                  role="option"
                  aria-selected={isSelected}
                  data-part="item"
                  data-state={state || undefined}
                  variant="ghost"
                  className="w-full justify-start px-3 text-caption ds-list-enter aria-selected:bg-surface-selected aria-selected:text-text-heading [animation-delay:calc(var(--i)*var(--stagger-step))]"
                  style={{ '--i': Math.min(i, 8) } as CSSProperties}
                  disabled={disabled || o.disabled}
                  onActivate={() => {
                    select(o.value);
                    setOpen(false);
                  }}
                >
                  <span className="whitespace-nowrap">{o.label}</span>
                </Button>
              );
            })}
          </div>,
        ) : null}
      </div>
    );
  }

  return (
    <div
      {...rest}
      ref={setRefs}
      className={rootClassName}
      data-ui="segmented-control"
      data-part="root"
      data-state={rootState}
      role="radiogroup"
      onKeyDown={onKeyDown}
      onPointerDown={onRowPointerDown}
      onPointerUp={clearPointer}
      onPointerLeave={clearPointer}
      onPointerCancel={clearPointer}
    >
      {/* thumb is declared one: present every frame behind tracked item. */}
      <div
        data-part="thumb"
        aria-hidden="true"
        className="pointer-events-none absolute rounded-[var(--component-button-radius)] bg-surface-selected shadow-sm motion-safe:transition-[left,top,width,height] motion-safe:duration-base motion-safe:ease-standard"
        style={box ? { left: box.left, top: box.top, width: box.width, height: box.height } : { left: 0, top: 0, width: 0, height: 0 }}
      />
      {list.map((o, i) => {
          const isSelected = o.value === picked;
          const state = [isSelected ? 'selected' : '', pressed === o.value ? 'active' : '', o.disabled ? 'disabled' : '']
            .filter(Boolean)
            .join(' ');
          return (
            <Button
              key={o.value}
              ref={(node) => {
                itemRefs.current[i] = node;
              }}
              role="radio"
              aria-checked={isSelected}
              data-part="item"
              data-state={state || undefined}
              tabIndex={i === tabbable ? 0 : -1}
              disabled={disabled || o.disabled}
              variant="ghost"
              className={`${ITEM} ${isSelected ? 'text-text-heading' : 'text-text-muted'}`}
              onActivate={() => select(o.value)}
            >
              <span className="whitespace-nowrap">{o.label}</span>
            </Button>
          );
      })}
    </div>
  );
});
