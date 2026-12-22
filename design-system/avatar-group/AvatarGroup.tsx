/**
 * AvatarGroup stacks avatars with an overflow badge and a roster list.
 */
import { forwardRef, useEffect, useState, type ComponentPropsWithoutRef, type CSSProperties } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Button } from '../index';
import { translatorFor } from '../messages';
import type { Avatar as AvatarData } from '../types';

/** §31: the cap below `breakpoint.sm` and at or above it, unless `max` overrides both. */
const NARROW_CAP = 3;
const WIDE_CAP = 5;
/** The `+N` stops at `+99`, so the label never grows unbounded. */
const MAX_BADGE = 99;

/**
 * The cap follows the same breakpoint token the stylesheet reads -- never a second literal for it.
 *
 * @returns The breakpoint token value in px.
 */
const breakpointToken = (): string => {
  if (typeof document === 'undefined') return '640px';
  return getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-sm').trim() || '640px';
};

/**
 * Tracks whether the viewport is at or above the avatar-group wide breakpoint.
 *
 * @returns True when the viewport matches the wide breakpoint query.
 */
function useIsWide(): boolean {
  const [wide, setWide] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(`(min-width: ${breakpointToken()})`).matches
      : true,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia(`(min-width: ${breakpointToken()})`);
    const sync = () => setWide(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  return wide;
}

export interface AvatarGroupProps extends ComponentPropsWithoutRef<'div'> {
  avatars?: AvatarData[] | null;
  max?: number | null;
  /** Overlap spacing in pixels between stacked avatars; unset keeps the shipped 8px overlap. */
  overlapSpacing?: number | null;
  onOverflowClick?: () => void;
}

const ROOT = 'inline-flex flex-col items-start gap-2';
const STACK = 'group flex items-center motion-safe:transition-transform motion-safe:duration-slow motion-safe:ease-standard';
// Stack slot only: Avatar owns the frame, and its size token aligns item and +N.
const ITEM =
  'relative inline-flex size-[var(--component-field-height)] shrink-0 items-center justify-center rounded-full ' +
  '-ms-2 first:ms-0 ring-[length:var(--focus-ring-width)] ring-surface-raised ' +
  'ds-flag-pop [animation-delay:calc(var(--i)*var(--stagger-step))] ' +
  'motion-safe:transition-[transform,scale,box-shadow] motion-safe:duration-aggressive motion-safe:ease-standard ' +
  '';
// `bare` yields the frame, so +N uses the avatar circle token and inverse fill.
const BADGE = 'inline-flex shrink-0 cursor-pointer -ms-2 size-[var(--component-field-height)] items-center justify-center rounded-full bg-surface-inverse text-caption font-medium text-text-inverse ring-[length:var(--focus-ring-width)] ring-surface-raised  motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-[transform,scale,translate] motion-safe:duration-aggressive motion-safe:ease-standard';
const ROSTER =
  'flex w-full list-none flex-col gap-1 rounded-md bg-surface-raised p-2 text-body text-text-body shadow-sm';

export const AvatarGroup = forwardRef<HTMLDivElement, AvatarGroupProps>(function AvatarGroup(
  { avatars, max, overlapSpacing, onOverflowClick, className, ...rest },
  ref,
) {
  const wide = useIsWide();
  const people = avatars ?? [];
  const cap = max === undefined || max === null ? (wide ? WIDE_CAP : NARROW_CAP) : Math.max(0, Math.trunc(max));
  const visible = people.slice(0, cap);
  const overflowed = Math.max(0, people.length - visible.length);
  const [open, setOpen] = useState(false);
  const t = translatorFor('avatar-group');

  const count = Math.min(overflowed, MAX_BADGE);
  const overlap = overlapSpacing != null && Number.isFinite(overlapSpacing) ? Math.max(0, overlapSpacing) : null;
  const itemStyle = (index: number): CSSProperties | undefined =>
    overlap === null ? undefined : index === 0 ? undefined : { marginInlineStart: `-${overlap}px` };
  const label = t('overflow', { count });

  return (
    <div
      {...rest}
      ref={ref}
      className={[ROOT, className].filter(Boolean).join(' ')}
      data-ui="avatar-group"
      data-part="root"
      data-overlap-spacing={overlap ?? undefined}
      role="group"
    >
      <div className={STACK}>
        {visible.map((person, index) => (
          <span
            key={`${person.name}-${index}`}
            style={{ ...(itemStyle(index) ?? { '--i': Math.min(index, 8) } as CSSProperties), ...(itemStyle(index) ? ({ '--i': Math.min(index, 8) } as CSSProperties) : {}) }}
            className={ITEM}
            data-part="item"
            title={person.name}
          >
            {/* Member is Avatar: status dot and size token come from the primitive. */}
            <Avatar name={person.name} src={person.src} status={person.status} size="md" />
          </span>
        ))}
        <Button
          bare
          style={overlap !== null && visible.length > 0 ? { marginInlineStart: `-${overlap}px` } : undefined}
          className={`${BADGE} ${overflowed > 0 && !open ? '' : ''}`}
          data-part="badge"
          data-count={count}
          hidden={overflowed === 0}
          /* Accessible name contains +N (WCAG 2.5.3); bare count is on data-count. */
          aria-label={label}
          aria-expanded={overflowed === 0 ? undefined : open}
          onActivate={() => {
            setOpen((prev) => !prev);
            onOverflowClick?.();
          }}
        >
          {label}
        </Button>
      </div>
      {/* Roster is a list of li members; open state lives on the list itself. */}
      <ul
        className={`${ROSTER} ${open ? 'ds-list-enter' : ''}`}
        data-state={open ? 'open' : 'closed'}
        hidden={!open}
      >
        {people.map((person, index) => (
          <li
            className="truncate ds-list-enter [animation-delay:calc(var(--i)*var(--stagger-step))]"
            key={`${person.name}-${index}`}
            style={{ '--i': Math.min(index, 8) } as CSSProperties}
            data-part="member"
            title={person.name}
          >
            {person.name}
          </li>
        ))}
      </ul>
    </div>
  );
});
