/** Accordion React binding rendering sections with accessible disclosure buttons. */
import { Fragment, forwardRef, useEffect, useId, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '../button/Button';

/** The declared content channel: the component renders these into header/panel elements itself. */
export interface AccordionSection {
  id: string;
  title: string;
  content: ReactNode;
  disabled?: boolean;
}

/** The heading level every section header carries, so a reader can move between sections by heading. */
export type AccordionHeadingLevel = 2 | 3 | 4 | 5 | 6;

export interface AccordionProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onChange'> {
  /** The ids of the sections that are open. The page owns the list; the component reports changes to it. */
  openNodes?: string[];
  /** `multi` lets several sections stay open at once; the resting accordion keeps one. */
  multi?: boolean;
  disabled?: boolean;
  /** The heading level of every section header. Default 3: a section inside a page heading. */
  headingLevel?: AccordionHeadingLevel;
  children?: AccordionSection[];
  onOpenChange?: (openNodes: string[]) => void;
}

/* One section at a time unless the caller asks for `multi`: the single-open default. */
const DEFAULT_MULTI = false;
const DEFAULT_DISABLED = false;
const DEFAULT_HEADING_LEVEL: AccordionHeadingLevel = 3;
const NO_SECTIONS: AccordionSection[] = [];

/** One scale, read by the trigger and by the geometry play that measures it against the 44 px floor. */
const TRIGGER =
  'flex min-h-[var(--component-field-height)] w-full items-center justify-between gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-raised px-4 py-3 text-start text-text-heading shadow-sm ' +
  'transition-[background-color,box-shadow,transform,scale,translate] duration-[var(--duration-fast)] ease-[var(--easing-standard)] ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default cursor-pointer ' +
  'hover:bg-surface-hover data-[state=active]:bg-surface-pressed aria-disabled:hover:bg-surface-raised ' +
  'aria-disabled:cursor-not-allowed aria-disabled:[opacity:var(--opacity-disabled)]';

/** `openNodes` is the ids of the open sections -- the page's own list, so it can restore or deep-link any
 *  section rather than only the first. The list is the single piece of state (`openIds`); the prop seeds
 *  it SYNCHRONOUSLY, so the first commit is already the declared frame and the panel does not animate open
 *  on mount, and the effect re-applies it only when the page changes the list to something else.
 *
 *  When a trigger is activated the new list is reported through `onOpenChange`; a page that binds that
 *  report straight back to `openNodes` gets the same list it already renders, so no section nobody touched
 *  moves -- the compare is by content, not by array identity.
 *
 *  A collapsed panel is not unmounted and does not use `hidden`: the panel element has to exist in the
 *  `closed` state for the declared height transition to run on it, and the declared `body` part has to
 *  keep its box in every frame -- the header-to-body inset is measured in the collapsed frame. It
 *  leaves the tab order and the accessibility tree through `inert` instead.
 *
 * @param a - First list of section ids.
 * @param b - Second list of section ids.
 * @returns Whether both lists hold the same ids.
 */
const sameIds = (a: string[], b: string[]): boolean => a.length === b.length && a.every((id) => b.includes(id));

export const Accordion = forwardRef<HTMLElement, AccordionProps>(function Accordion(
  {
    openNodes,
    multi = DEFAULT_MULTI,
    disabled = DEFAULT_DISABLED,
    headingLevel = DEFAULT_HEADING_LEVEL,
    children,
    onOpenChange,
    className,
    ...rest
  },
  ref,
) {
  const base = useId();
  const [openIds, setOpenIds] = useState<string[]>(() => (openNodes ? [...openNodes] : []));
  const sections = children ?? NO_SECTIONS;
  const single = !multi;

  // A later `openNodes` change applies only when it names a list not already rendered.
  useEffect(() => {
    if (openNodes === undefined) return;
    setOpenIds((previous) => (sameIds(previous, openNodes) ? previous : [...openNodes]));
  }, [openNodes]);

  const isExpanded = (section: AccordionSection) => openIds.includes(section.id);

  const toggle = (section: AccordionSection) => {
    const wasOpen = openIds.includes(section.id);
    const others = openIds.filter((id) => id !== section.id);
    const nextIds = wasOpen ? others : single ? [section.id] : [...others, section.id];
    setOpenIds(nextIds);
    onOpenChange?.(nextIds);
  };

  return (
    <section
      {...rest}
      ref={ref}
      data-ui="accordion"
      data-part="root"
      data-state={disabled ? 'disabled' : undefined}
      className={[
        'block w-full',
        className,
      ].filter(Boolean).join(' ')}
    >
      {sections.map((section, index) => {
        const expanded = isExpanded(section);
        const blocked = disabled || section.disabled === true;
        const triggerId = `${base}-trigger-${index}`;
        const panelId = `${base}-panel-${index}`;
        const titleId = `${base}-title-${index}`;
        return (
          <Fragment key={section.id}>
            {/* Header is the section heading; button is the APG disclosure. */}
            <div
              data-part="header"
              role="heading"
              aria-level={headingLevel}
              data-state={blocked ? 'disabled' : expanded ? 'open' : 'closed'}
              aria-disabled={blocked || undefined}
              style={{ '--i': Math.min(index, 8) } as CSSProperties}
              className="relative group block ds-row-enter [animation-duration:var(--duration-entrance)]"
            >
              <span
                aria-hidden="true"
                data-decoration="hairline"
                className="pointer-events-none absolute inset-x-0 top-0 h-0.5 ds-accordion-sheen group-hover:[animation-play-state:paused] group-active:[animation-play-state:paused] group-data-[state=open]:[animation-play-state:paused]"
                style={{ backgroundImage: 'linear-gradient(90deg, transparent, var(--accent-default), transparent)' }}
              />
              {/* bare yields DOM: the row is the control, with no variant frame. */}
              <Button
                id={triggerId}
                bare
                data-part="trigger"
                aria-expanded={expanded}
                aria-controls={panelId}
                aria-labelledby={titleId}
                aria-disabled={blocked || undefined}
                className={`${TRIGGER} motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:active:-translate-y-0.5 motion-safe:active:shadow-md `}
                onActivate={() => {
                  /* Blocked trigger reports nothing: activating it does not toggle. */
                  if (!blocked) toggle(section);
                }}
              >
                {/* text: single -- ellipsised; full text in name and body. */}
                <span id={titleId} title={section.title} className="min-w-0 flex-1 truncate text-body font-medium">
                  {section.title}
                </span>
                {/* icon is the svg (24px in 16px was D1); RTL only turns it. */}
                <ChevronDown
                  data-icon
                  data-part="icon"
                  aria-hidden="true"
                  focusable="false"
                  className={
                    'size-[var(--icon-size-sm)] shrink-0 text-text-muted motion-safe:transition-transform motion-safe:duration-[var(--duration-slow)] ' +
                    'motion-safe:ease-[var(--easing-standard)] ' +
                    (expanded ? 'rotate-180' : 'rotate-0')
                  }
                />
              </Button>
            </div>
            <div
              id={panelId}
              data-part="panel"
              data-state={expanded ? 'open' : 'closed'}
              role="region"
              aria-labelledby={triggerId}
              inert={!expanded}
              className="grid motion-safe:transition-[grid-template-rows] motion-safe:duration-[var(--duration-slow)] motion-safe:ease-[var(--easing-standard)]"
              style={{ gridTemplateRows: expanded ? '1fr' : '0fr' }}
            >
              <div className="min-h-0 overflow-hidden">
                <div data-part="body" className={`px-4 py-3 text-body text-text-body ${expanded ? 'ds-list-enter [animation-duration:var(--duration-aggressive)] [animation-delay:var(--stagger-step)] [animation-timing-function:var(--easing-standard)]' : ''}`}>
                  {/* Full title reachable by same tap; hidden from assistive tech. */}
                  <p aria-hidden="true" className="mb-2 hidden font-medium text-text-heading max-sm:block">
                    {section.title}
                  </p>
                  <div className="[&>*:first-child]:mt-0 [&>*:last-child]:mb-0">{section.content}</div>
                </div>
              </div>
            </div>
          </Fragment>
        );
      })}
    </section>
  );
});
