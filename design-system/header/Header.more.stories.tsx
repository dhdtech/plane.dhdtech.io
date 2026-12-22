/**
 * Header extra stories: unread badge and caller links across widths.
 */
import { expect } from 'storybook/test';
import { Header, type HeaderProps } from './Header';
import { stateArgs, unreadArgs, navArgs } from './Header.fixtures';

/** The phone frames the sweep reads this story at -- `sm` and below, plus the 150% root-font frame. */
const TOUCH = [
  { width: 320, height: 568, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { width: 375, height: 568, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { width: 390, height: 568, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { width: 320, height: 568, isMobile: true, hasTouch: true, deviceScaleFactor: 2, rootFontSize: '150%' },
];

const meta = {
  title: 'Navigation/Header',
  component: Header,
  tags: ['!autodocs'],
  parameters: { layout: 'padded', ds: { id: 'header', touch: TOUCH, stress: {} } },
};
export default meta;

/** The badge is a real node carrying the count the caller reports -- never a node wired to a literal 0. */
export const UnreadBadge = {
  args: { ...stateArgs.default, ...unreadArgs.unread },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const badge = canvasElement.querySelector('[data-part="badge"]') as HTMLElement;
    await expect(badge, 'the badge is a real node in the frame').not.toBeNull();
    await expect(badge.hidden, 'a reported count is shown').toBe(false);
    await expect(badge.textContent, 'the badge carries the count the caller reports').toBe(
      String(unreadArgs.unread.unreadCount),
    );
    const trigger = badge.closest('[data-part="trigger"]') as HTMLElement;
    await expect(
      trigger.getAttribute('aria-label')?.includes(String(unreadArgs.unread.unreadCount)),
      'the count rides in the control accessible name',
    ).toBe(true);
  },
};

/** The caller's links render in the composed bar at every width: the phone frame collapses them into
 *  the bar's own sheet, never into a `display: none` group with nothing to house them. */
export const NavItems = {
  args: { ...stateArgs.default, ...navArgs.nav },
  render: (args: HeaderProps) => (
    <Header {...args}>
      <a data-part="item" href="/" className="px-2 text-caption">
        Home
      </a>
      <a data-part="item" href="/reports" className="px-2 text-caption">
        Reports
      </a>
    </Header>
  ),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const doc = canvasElement.ownerDocument;
    const bar = canvasElement.querySelector('[data-ui="menu-bar"]') as HTMLElement;
    await expect(bar, 'the header composes the §41 bar').not.toBeNull();
    await expect(canvasElement.querySelectorAll('nav').length, 'one navigation landmark, not two').toBe(1);

    // Wide draws caller items in the row; narrow collapses them into its trigger.
    const overflow = bar.querySelector('[data-part="overflow"]');
    const rows = bar.querySelectorAll('[data-bar-item]').length;
    if (overflow) await expect(rows, 'the collapsed bar holds its rows until it opens').toBe(0);
    else await expect(rows, "the wide bar draws the caller's items").toBe(navArgs.nav.items.length);

    // Caller links stay drawn and hit-testable; no phone width hides the nav.
    const items = Array.from(canvasElement.querySelectorAll('[data-part="item"]')) as HTMLElement[];
    await expect(items.length, 'the frame carries the caller links').toBeGreaterThanOrEqual(2);
    for (const item of items) {
      await expect(doc.defaultView!.getComputedStyle(item).display, 'a nav link is drawn').not.toBe('none');
      await expect(item.getBoundingClientRect().width, 'a nav link keeps an extent').toBeGreaterThan(0);
    }
  },
};
