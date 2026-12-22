/** Breadcrumb navigation that collapses long paths to fit its measured width. */
import {
  Fragment,
  createElement,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type HTMLAttributes,
} from 'react';
import { ArrowLeft, ChevronDown, MoreHorizontal, icons } from 'lucide-react';
import { Button } from '../button/Button';
import { Link } from '../link/Link';
import { translatorFor } from '../messages';
import type { BreadcrumbItem } from '../types';

/** §32 — `default` is the path; `dropdown` adds a path menu; `search` adds a trail search field. */
export type BreadcrumbVariant = 'default' | 'dropdown' | 'search';

export interface BreadcrumbProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  items?: BreadcrumbItem[];
  separator?: string;
  /** The trail form: the plain path, a dropdown path menu, or a search field in the trail. */
  variant?: BreadcrumbVariant;
  /** Shows the loading skeleton and marks the nav busy. */
  loading?: boolean;
  /** The back control's accessible name; unset, it comes from messages. */
  backLabel?: string | null;
  onBack?: () => void;
  onSearch?: (query: string) => void;
}

/**
 * Accept only safe destinations: relative paths and http(s)/mailto/tel.
 *
 * @param href - Caller destination.
 * @returns The destination or undefined when rejected.
 */
function safeHref(href: string | null | undefined): string | undefined {
  if (!href) return undefined;
  if (/^[/#?]/.test(href)) return href;
  try {
    const url = new URL(href);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol) ? href : undefined;
  } catch {
    return undefined;
  }
}

const DEFAULT_SEPARATOR = '/';
const DEFAULT_ITEMS: BreadcrumbItem[] = [];

/** How many trailing crumbs the collapsed frame keeps beside the first. */
const TAIL = 2;

/**
 * Convert a pack icon name to its PascalCase export name.
 *
 * @param name - icon name from the chosen pack.
 * @returns PascalCase icon key.
 */
const pascal = (name: string) =>
  name
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
/**
 * Resolve an icon name from the icon pack.
 *
 * @param name - icon name from the chosen pack.
 * @returns the icon component, or null when the pack has none.
 */
const glyphFor = (name: string): ComponentType<Record<string, unknown>> | null => {
  const glyph = (icons as unknown as Record<string, unknown>)[pascal(name)];
  return typeof glyph === 'function' || (typeof glyph === 'object' && glyph !== null)
    ? (glyph as ComponentType<Record<string, unknown>>)
    : null;
};

/** §32 -- the item and the overflow control are both 44px targets, 8px apart, at every width. */
const TARGET = 'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center gap-2 rounded-md text-body';
/** §32 -- the separator is decoration in the same 44px flex row, centred against the crumb it divides. */
const SEPARATOR = 'inline-flex min-h-[var(--component-field-height)] shrink-0 items-center whitespace-nowrap text-text-muted';

/**
 * §32 -- the reading path in a nav landmark. A path longer than the frame holds is never scrolled (M2): it
 * collapses to the first crumb, one `overflow` control and the last two, and the control opens every crumb
 * that was hidden -- collapsing a path without offering the hidden items is losing them.
 *
 * Collapsing is a property of the measured width, not of the path's length: the full path is measured off
 * screen and compared with the nav's own width, so a wide header renders every crumb in full and only a
 * frame that cannot hold the path collapses it.
 */
export const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(function Breadcrumb(
  {
    items = DEFAULT_ITEMS,
    separator = DEFAULT_SEPARATOR,
    variant = 'default',
    loading = false,
    backLabel = null,
    onBack,
    onSearch,
    className,
    ...rest
  },
  ref,
) {
  const t = translatorFor('breadcrumb');
  const base = useId();
  const [open, setOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [query, setQuery] = useState('');
  const pathId = `${base}-path`;
  const menuId = `${base}-menu`;
  const rootElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!dropdownOpen) return;
    const onDown = (event: Event) => {
      const target = event.target as Node | null;
      if (target && rootElRef.current?.contains(target)) return;
      setDropdownOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [dropdownOpen]);

  const rootRef = useRef<HTMLElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const [collapsedByWidth, setCollapsedByWidth] = useState(false);
  const setRoot = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      rootElRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as { current: HTMLElement | null }).current = node;
    },
    [ref],
  );

  const collapsiblePath = items.length > TAIL + 2;
  const pathKey = `${separator}\u0001${items
    .map((item) => `${item.label}\u0000${item.href ?? ''}\u0000${item.icon ?? ''}`)
    .join('\u0001')}`;

  useLayoutEffect(() => {
    if (!collapsiblePath) {
      setCollapsedByWidth(false);
      return;
    }
    const root = rootRef.current!;
    const probe = measureRef.current!;
    const measure = () => {
      const available = root.getBoundingClientRect().width;
      const required = probe.getBoundingClientRect().width;
      // No layout box (SSR, jsdom): keep the whole path, never collapse.
      if (!(available > 0) || !(required > 0)) return;
      setCollapsedByWidth(required > available + 1);
    };
    measure();
    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(probe);
    return () => observer.disconnect();
  }, [collapsiblePath, pathKey]);

  const collapsible = collapsiblePath && collapsedByWidth;
  const tailStart = Math.max(1, items.length - TAIL);
  // Opening shows WHOLE path; hidden levels return to real position.
  const first = items[0];
  const shown = collapsible && !open && first ? [first, ...items.slice(tailStart)] : items;

  const Crumb = ({ item, current }: { item: BreadcrumbItem; current: boolean }) => {
    const Glyph = item.icon ? glyphFor(item.icon) : null;
    const glyph = Glyph
      ? createElement(Glyph, {
          // The declared `icon` part is the svg itself, sized by its own token (D1).
          'data-part': 'icon',
          // Composed through Link; stamping data-ui keeps the icon part attributable.
          'data-ui': 'breadcrumb',
          'aria-hidden': true,
          className:
            'size-[var(--icon-size-sm)] shrink-0 motion-safe:transition-transform motion-safe:duration-slow motion-safe:ease-standard ',
        })
      : null;
    // Single line, ellipsised; full text sits in the accessible name and overflow path.
    const label = (
      <span
        data-part="label"
        title={item.label}
        className="min-w-0 truncate motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard  motion-safe:active:translate-x-[var(--border-width-thin)]"
      >
        {item.label}
      </span>
    );
    // Only a linking crumb is a link; current is plain a without href.
    if (current) {
      return (
        <a
          data-part="item"
          data-state="current"
          aria-current="page"
          style={{ minWidth: 0 }}
          className={`${TARGET} min-w-0 cursor-default font-medium text-text-heading`}
        >
          {glyph}
          {label}
        </a>
      );
    }
    return (
      // Muted keeps its underline: non-colour navigation affordance.
      <Link data-part="item" href={item.href ?? undefined} variant="muted" className={`${TARGET} min-w-0 hover:text-text-heading`}>
        {glyph}
        {label}
      </Link>
    );
  };

  return (
    <nav
      {...rest}
      ref={setRoot}
      // Name the landmark unless the caller names it (WCAG 1.3.1 / 2.4.1).
      aria-label={(rest['aria-label'] as string) ?? t('label')}
      data-ui="breadcrumb"
      data-part="root"
      data-state={loading ? 'loading' : undefined}
      aria-busy={loading || undefined}
      role="navigation"
      className={['relative block w-full motion-safe:active:animate-[ds-save-pop_var(--duration-slow)_var(--easing-standard)]', className].filter(Boolean).join(' ')}
    >
      <button
        type="button"
        data-part="back"
        hidden={!onBack && backLabel == null}
        aria-label={backLabel ?? t('back')}
        onClick={() => onBack?.()}
        className={`${TARGET} shrink-0 cursor-pointer rounded-md text-text-body hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring`}
      >
        <ArrowLeft aria-hidden="true" className="size-[var(--icon-size-sm)] shrink-0" />
        <span className="sr-only">{backLabel ?? t('back')}</span>
      </button>

      <button
        type="button"
        data-part="toggle"
        hidden={variant !== 'dropdown'}
        aria-label={t('pathMenu')}
        aria-haspopup="menu"
        aria-expanded={dropdownOpen}
        aria-controls={menuId}
        onClick={() => setDropdownOpen((was) => !was)}
        className={`${TARGET} shrink-0 cursor-pointer rounded-md text-text-body hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring`}
      >
        <ChevronDown aria-hidden="true" className="size-[var(--icon-size-sm)] shrink-0" />
        <span className="sr-only">{t('pathMenu')}</span>
      </button>

      <input
        data-part="search"
        type="search"
        hidden={variant !== 'search'}
        aria-label={t('search')}
        placeholder={t('searchPlaceholder')}
        value={query}
        onChange={(event) => {
          const next = event.target.value;
          setQuery(next);
          onSearch?.(next);
        }}
        className="min-h-[var(--component-field-height)] min-w-0 flex-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body text-text-body focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring"
      />

      {loading ? (
      <div data-part="skeleton" aria-hidden="true" className="flex min-h-[var(--component-field-height)] items-center gap-2">
        <span className="h-[var(--space-4)] w-24 rounded-md bg-surface-raised" />
        <span className="h-[var(--space-4)] w-32 rounded-md bg-surface-raised" />
        <span className="h-[var(--space-4)] w-20 rounded-md bg-surface-raised" />
      </div>
      ) : null}

      <ol id={pathId} className="m-0 flex w-full list-none flex-wrap items-center gap-2 p-0">
        {shown.map((item, position) => {
          const index = collapsible && !open && position > 0 ? tailStart + position - 1 : position;
          const current = index === items.length - 1;
          const narrowCap = collapsible && position === 0 ? 'max-sm:max-w-[33%]' : '';
          const last = position === shown.length - 1;
          return (
            <Fragment key={`${base}-crumb-${index}`}>
              <li
                data-part="path-item"
                data-state={current ? 'current' : undefined}
                style={{ '--i': Math.min(position, 8) } as CSSProperties}
                className={['group ds-row-enter flex min-w-0 items-center gap-2', last ? 'min-w-0 flex-1' : '', narrowCap]
                  .filter(Boolean)
                  .join(' ')}
              >
                {position === 0 ? null : (
                  <span
                    data-part="separator"
                    aria-hidden="true"
                    className={`${SEPARATOR} ds-icon-travel-in motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard `}
                  >
                    {separator}
                  </span>
                )}
                <Crumb item={item} current={current} />
              </li>
              {/* Declared one; a path that fits hides the control. */}
              {position === 0 ? (
                <li
                  data-part="path-item"
                  hidden={!collapsible}
                  className="flex min-h-[var(--component-field-height)] items-center gap-2"
                >
                  <span data-part="separator" aria-hidden="true" className={SEPARATOR}>
                    {separator}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    data-part="overflow"
                    // Glyph only; the accessible name comes from the catalogue.
                    aria-expanded={open}
                    aria-controls={pathId}
                    className="min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer text-body text-text-muted hover:text-text-heading"
                    onActivate={() => setOpen((was) => !was)}
                  >
                    <MoreHorizontal aria-hidden="true" className="size-[var(--icon-size-sm)] shrink-0 motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard group-active:rotate-90" />
                    {/* Icon-only; the control states what it opens. */}
                    <span className="sr-only">{t('showPath')}</span>
                  </Button>
                </li>
              ) : null}
            </Fragment>
          );
        })}
      </ol>
      <div
        id={menuId}
        data-part="panel"
        role="menu"
        aria-label={t('pathMenu')}
        hidden={variant !== 'dropdown' || !dropdownOpen}
        className="absolute start-0 top-full z-[var(--layer-popover)] mt-1 flex min-w-[var(--size-widget-min)] flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-overlay p-1 shadow-lg"
      >
        {items.map((item, index) => (
          <a
            key={`${base}-menu-${index}`}
            role="menuitem"
            href={safeHref(item.href)}
            onClick={() => setDropdownOpen(false)}
            className="flex min-h-[var(--component-field-height)] items-center gap-2 rounded-md px-2 text-body text-text-body hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring"
          >
            {item.label}
          </a>
        ))}
      </div>
      {collapsiblePath ? (
        // Clipped copy of the full path at natural width; hidden from assistive tech.
        <div aria-hidden="true" className="pointer-events-none invisible absolute inset-0 overflow-hidden">
          <div ref={measureRef} className="flex w-max items-center gap-2 whitespace-nowrap">
            {items.map((item, index) => {
              const Glyph = item.icon ? glyphFor(item.icon) : null;
              const current = index === items.length - 1;
              return (
                <div key={`${base}-measure-${index}`} className="flex items-center gap-2">
                  {index === 0 ? null : (
                    <span aria-hidden="true" className={SEPARATOR}>
                      {separator}
                    </span>
                  )}
                  <span
                    className={`${TARGET} whitespace-nowrap${current ? ' font-medium text-text-heading' : ''}`}
                  >
                    {Glyph
                      ? createElement(Glyph, {
                          'aria-hidden': true,
                          className: 'size-[var(--icon-size-sm)] shrink-0',
                        })
                      : null}
                    {/* Generated content mirrors the label for width probing. */}
                    <span
                      data-label={item.label}
                      className="whitespace-nowrap before:content-[attr(data-label)]"
                    />
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </nav>
  );
});
