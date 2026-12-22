/** Tab selector: horizontal tab strip that fits as one row, wrapped rows, or a scroll strip. */
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
} from 'react';
import type { TabIndicator, TabItem } from '../types';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { Tooltip } from '../tooltip/Tooltip';
// The headless core owns the fit rule and keyboard map, so the binding cannot drift.
import { core as tabCore, measuredForm, type StripForm, type TSState } from '../core/tab-selector/core';

export type { StripForm };
export type TabSelectorVariant = 'underline' | 'pill' | 'segmented';

export interface TabSelectorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'> {
  items: TabItem[];
  variant?: TabSelectorVariant;
  value?: string;
  onChange?: (value: string) => void;
  /** Names what the tabs switch between ('Section', 'Billing'). Without it the tablist has no name of
   *  its own and falls back to naming itself after a tab's own label. */
  label?: string;
}

const DEFAULT_VARIANT: TabSelectorVariant = 'underline';
const DEFAULT_ITEMS: TabItem[] = [];
const FALLBACK_BREAKPOINT_PX = 640;

/** One scale, one source: every trigger reads the same row and touch floor. */
const TARGET =
  'min-h-[var(--component-nav-row-height)] min-w-[var(--component-nav-row-height)] items-center justify-center';
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default';

/** The indicator behind the selected trigger, per variant: the slide is the one motion this component owns. */
const INDICATOR: Record<TabSelectorVariant, string> = {
  // border-strong is a hairline divider colour, so the underline vanished.
  underline: 'rounded-none border-b-[length:var(--border-width-thin)] border-surface-brand bg-transparent',
  pill: 'rounded-full bg-surface-selected',
  segmented: 'rounded-md bg-surface-raised shadow-sm',
};

/** The sliding indicator is off when the strip wraps or scrolls, so the current tab must still say so: a
 *  static cue per variant (wayfinding), drawn from the same tokens the indicator would have used. */
const WRAPPED: Record<TabSelectorVariant, string> = {
  underline: 'aria-selected:border-b-[length:var(--border-width-thin)] aria-selected:border-surface-brand',
  pill: 'aria-selected:bg-surface-selected',
  segmented: 'aria-selected:bg-surface-raised aria-selected:shadow-sm',
};

/** One-row touch scroll: native swipe only, snap proximity, a hidden scrollbar and ring room. */
const SCROLL =
  'flex-nowrap overflow-x-auto overflow-y-hidden px-1.5 py-1.5 -my-1.5 [overscroll-behavior-inline:contain] [scroll-snap-type:x_proximity] ' +
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden';
const SCROLL_TRIGGER = '[scroll-snap-align:start]';

/** The label is `whole` at every width, so the trigger sizes from it and the strip wraps or scrolls. */
const TRIGGER =
  `relative z-10 inline-flex shrink-0 cursor-pointer rounded-md px-3 py-2 text-body whitespace-nowrap text-text-body ${TARGET} ${FOCUS} ` +
  'transition-colors duration-fast ease-standard hover:bg-surface-hover aria-selected:font-medium aria-selected:text-text-heading ' +
  'aria-disabled:cursor-not-allowed aria-disabled:[opacity:var(--opacity-disabled)] ' +
  'motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard motion-safe:active:scale-[var(--motion-press-scale)] ';

const PANEL = 'w-full text-body text-text-body focus-visible:outline-none ' + FOCUS;

/**
 * Returns the item's indicator only when it has a positive finite count.
 *
 * @param item - Tab item whose indicator is read.
 * @returns The indicator data, or null when absent or empty.
 */
function itemIndicator(item: TabItem | undefined): TabIndicator | null {
  const indicator = item?.indicator ?? null;
  if (!indicator || !Number.isFinite(indicator.count) || indicator.count <= 0) return null;
  return indicator;
}

/**
 * Builds the accessible phrase for an indicator count and tone.
 *
 * @param indicator - Indicator data.
 * @returns Phrase such as "3 warnings" or "1 error".
 */
function indicatorPhrase(indicator: TabIndicator): string {
  const state = indicator.tone === 'error' ? 'error' : 'warning';
  return `${indicator.count} ${state}${indicator.count === 1 ? '' : 's'}`;
}

/**
 * Builds a tab's accessible name including its indicator state when present.
 *
 * @param label - Tab label.
 * @param indicator - Optional indicator data.
 * @returns Name with the count and tone, or undefined when there is no indicator.
 */
function tabAccessibleName(label: string, indicator: TabIndicator | null): string | undefined {
  return indicator ? `${label}, ${indicatorPhrase(indicator)}` : undefined;
}

/**
 * Renders a tab indicator as a DS Badge inside a DS Tooltip, with a visually hidden phrase so the
 * state is not carried by colour alone.
 *
 * @param props - Indicator data.
 * @returns The tooltip-wrapped badge.
 */
function TabIndicatorBadge({ indicator }: { indicator: TabIndicator }) {
  const phrase = indicatorPhrase(indicator);
  return (
    <Tooltip content={indicator.tooltip} placement="top" className="shrink-0">
      <span className="inline-flex items-center">
        <Badge
          tone={indicator.tone}
          count={indicator.count}
          aria-hidden="true"
          className="[&>[data-part=icon]]:hidden!"
        />
        <span className="sr-only">{`, `}{phrase}</span>
      </span>
    </Tooltip>
  );
}

/**
 * §6 -- a horizontal tab strip whose fit is a decision: one row, two rows, or a horizontal scroll
 * strip. The strip is measured, because "the whole labels do not fit two rows" is a question about
 * the rendered labels and the room they are given, which no class can answer. The root stays a
 * tablist at every width; the scroll form keeps every tab rendered and scrolls the selected one
 * into view.
 */
export const TabSelector = forwardRef<HTMLDivElement, TabSelectorProps>(function TabSelector(
  { items = DEFAULT_ITEMS, variant = DEFAULT_VARIANT, value, onChange, label, className, ...rest },
  ref,
) {
  const base = useId();
  const [internal, setInternal] = useState('');
  const [form, setForm] = useState<StripForm>('strip');
  const [indicator, setIndicator] = useState({ start: 0, size: 0 });
  // First placement is not a slide; arm the transition once the indicator is placed.
  const [placed, setPlaced] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggers = useRef<Array<HTMLButtonElement | null>>([]);
  const widths = useRef<number[]>([]);

  // Without a value, pick the first selectable tab; never selected-but-disabled.
  const firstSelectable = items.find((item) => !item.disabled)?.value ?? items[0]?.value ?? '';
  const selected = value ?? (internal || firstSelectable);
  const selectedIndex = Math.max(0, items.findIndex((item) => item.value === selected));

  const tabId = (v: string) => `${base}-tab-${v}`;
  const panelId = (v: string) => `${base}-panel-${v}`;

  /**
   * What the room allows, and where the indicator belongs: the declared fit rule read off the rendered
   * labels rather than guessed, and the indicator's box read off the trigger it must agree with. Both
   * are measurements of the live DOM, so both are re-taken whenever the strip's own boxes move.
   */
  const measure = useCallback(() => {
    const root = rootRef.current;
    const view = root?.ownerDocument.defaultView;
    if (!root || !view) return;
    const sm =
      parseFloat(view.getComputedStyle(root.ownerDocument.documentElement).getPropertyValue('--breakpoint-sm')) ||
      FALLBACK_BREAKPOINT_PX;
    const live = triggers.current.map((t) => (t && t.offsetParent !== null ? t.scrollWidth : 0));
    if (live.some((w) => w > 0)) widths.current = live;
    const gap = parseFloat(view.getComputedStyle(root).getPropertyValue('--space-2')) || 0;
    // The fit rule lives in the core only: the binding measures, the core decides.
    const form = measuredForm({
      widths: widths.current.length === items.length ? widths.current : undefined,
      container: root.clientWidth,
      gap,
      viewportWidth: view.innerWidth,
      breakpointPx: sm,
    });
    setForm(form);
    // Use rects, not offsetLeft/Width: offset values are rounded to whole pixels.
    const trigger = form === 'strip' ? triggers.current[selectedIndex] : null;
    const anchor = root.getBoundingClientRect();
    const box = trigger?.getBoundingClientRect();
    const next = box ? { start: box.left - anchor.left, size: box.width } : { start: 0, size: 0 };
    setIndicator((previous) => (previous.start === next.start && previous.size === next.size ? previous : next));
  }, [items.length, selectedIndex]);

  useLayoutEffect(measure);

  useEffect(() => {
    setPlaced(true);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const view = root?.ownerDocument.defaultView;
    if (!root || !view) return;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    for (const trigger of triggers.current) if (trigger) observer.observe(trigger);
    view.addEventListener('resize', measure);
    // A late web font resizes the strip without firing a resize event.
    let cancelled = false;
    view.document.fonts?.ready.then(() => {
      if (!cancelled) measure();
    });
    return () => {
      cancelled = true;
      observer.disconnect();
      view.removeEventListener('resize', measure);
    };
  }, [measure, items]);

  // Keep the selected tab visible in the single-row scroll strip.
  useEffect(() => {
    if (form !== 'scroll') return;
    const node = triggers.current[selectedIndex];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'auto' });
    }
  }, [form, selected, selectedIndex, items.length]);

  const pick = (index: number) => {
    const item = items[index];
    if (!item) return;
    // Focus moves with selection: the roving tabindex and screen reader follow it.
    triggers.current[index]?.focus();
    // A disabled tab takes focus but never activates or reports.
    if (item.disabled) return;
    if (item.value === selected) return;
    if (value === undefined) setInternal(item.value);
    onChange?.(item.value);
  };

  const onTriggerKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const key = event.key === ' ' ? 'Space' : event.key;
    const handler = tabCore.keyboard[key];
    if (!handler || items.length === 0) return;
    event.preventDefault();
    // Read the roving index from the DOM, never from mirrored state that can go stale.
    const from: TSState = {
      value: selected,
      focus: Math.max(0, triggers.current.indexOf(event.currentTarget)),
      form,
    };
    const action = handler(from, { items });
    if (action === null) return;
    pick(tabCore.reduce(from, action, { items }).state.focus);
  };

  return (
    <>
      <div
        {...rest}
        ref={(node) => {
          rootRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        data-ui="tab-selector"
        data-part="root"
        data-form={form}
        role="tablist"
        aria-label={label}
        aria-orientation="horizontal"
        // isolate is load-bearing: -z-10 and z-10 only stack inside a stacking context.
        className={[
          'relative isolate flex w-full items-center gap-2 ds-suspends',
          form === 'scroll' ? SCROLL : 'flex-wrap',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {items.map((item, index) => {
          const indicator = itemIndicator(item);
          return (
            <Button
              key={item.value}
              bare
              ref={(node) => {
                triggers.current[index] = node;
              }}
              id={tabId(item.value)}
              type="button"
              role="tab"
              data-part="trigger"
              data-state={[item.value === selected ? 'selected' : '', item.disabled ? 'disabled' : '']
                .filter(Boolean)
                .join(' ') || undefined}
              aria-controls={panelId(item.value)}
              aria-selected={item.value === selected}
              aria-disabled={item.disabled || undefined}
              aria-label={tabAccessibleName(item.label, indicator)}
              tabIndex={item.value === selected ? 0 : -1}
              className={`${TRIGGER}${form !== 'strip' ? ` ${WRAPPED[variant]}` : ''}${
                form === 'scroll' ? ` ${SCROLL_TRIGGER}` : ''
              }`}
              onClick={() => pick(index)}
              onKeyDown={onTriggerKey}
            >
              <span className="inline-flex items-center gap-[var(--space-1)]">
                <span>{item.label}</span>
                {indicator ? <TabIndicatorBadge indicator={indicator} /> : null}
              </span>
            </Button>
          );
        })}
        {/* Indicator box under the active tab, dropped when tabs wrap or scroll. */}
        <span
          aria-hidden="true"
          data-part="indicator"
          hidden={form !== 'strip'}
          /* The measured box is inline; geometry is what the play holds it to. */
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            insetInlineStart: `${indicator.start}px`,
            width: `${indicator.size}px`,
          }}
          className={
            '-z-10 ' +
            (placed
              ? 'motion-safe:transition-[inset-inline-start,width] motion-safe:duration-slow motion-safe:ease-standard '
              : '') +
            INDICATOR[variant]
          }
        />
      </div>

      {/* backwards not both: a settled transform would trap fixed children. */}
      {items.map((item) => (
        <div
          key={item.value}
          id={panelId(item.value)}
          role="tabpanel"
          data-part="panel"
          aria-labelledby={tabId(item.value)}
          tabIndex={0}
          hidden={item.value !== selected}
          className={`${PANEL} ds-field-enter [animation-fill-mode:backwards]`}
        >
          {item.content}
        </div>
      ))}
    </>
  );
});
