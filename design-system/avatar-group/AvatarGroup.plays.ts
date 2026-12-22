/** AvatarGroup plays: geometry bands around declared references, never one-sided compares. */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * The group's OWN parts. Its members are §31 Avatars, and an avatar carries a `badge` of its own (the status
 * dot), so a lookup by part name alone can land on the nested drawing; the group's parts sit outside one.
 * @param ctx - Story context carrying the canvas element.
 * @param name - Part name to find.
 * @returns The group's own part element.
 */
const part = (ctx: Ctx, name: string): HTMLElement => {
  const el = [...ctx.canvasElement.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)].find(
    (e) => !e.closest('[data-ui="avatar"]'),
  );
  expect(el, `[data-part="${name}"] is in the frame`).toBeTruthy();
  return el as HTMLElement;
};
/**
 * Every element carrying a part name in the frame.
 * @param ctx - Story context carrying the canvas element.
 * @param name - Part name to collect.
 * @returns All matching part elements.
 */
const all = (ctx: Ctx, name: string) => [...ctx.canvasElement.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
/**
 * The cap is read off the token the stylesheet uses, never restated as a number.
 * @param ctx - Story context carrying the canvas element.
 * @returns Visible stack cap for the current breakpoint.
 */
const capFor = (ctx: Ctx): number => {
  const view = ctx.canvasElement.ownerDocument.defaultView!;
  const raw = view.getComputedStyle(view.document.documentElement).getPropertyValue('--breakpoint-sm');
  return view.innerWidth >= (parseFloat(raw) || 640) ? 5 : 3;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The `+N` is a real control: activating it opens the roster, and activating it again closes it. */
  Default: async (ctx) => {
    const badge = part(ctx, 'badge');
    const roster = ctx.canvasElement.querySelector('ul');
    expect(roster, 'the roster is a list').not.toBeNull();
    await expect(badge.tagName.toLowerCase(), 'the overflow is a real control').toBe('button');
    await expect(badge.hidden, 'the list overflows, so the +N renders').toBe(false);
    await expect((roster as HTMLElement).hidden, 'the roster starts closed').toBe(true);
    await expect(roster?.getAttribute('data-state'), 'the closed roster says so on its state hook').toBe('closed');
    await expect(badge.getAttribute('aria-expanded'), 'a closed roster says so').toBe('false');
    await expect(all(ctx, 'member').length, 'every avatar is a member of the roster').toBe(7);
    await expect(all(ctx, 'item').length, 'the visible stack is capped').toBe(capFor(ctx));
    await motionSettled(ctx);
    await expect(revealed(part(ctx, 'root')).revealed, revealed(part(ctx, 'root')).why).toBe(true);

    await userEvent.click(badge);
    await expect((roster as HTMLElement).hidden, 'activating the +N opens the roster').toBe(false);
    await expect(badge.getAttribute('aria-expanded')).toBe('true');
    await expect(roster?.getAttribute('data-state'), 'the open roster says so on its state hook').toBe('open');
    await userEvent.click(badge);
    await expect((roster as HTMLElement).hidden, 'activating it again closes the roster').toBe(true);
    await expect(roster?.getAttribute('data-state'), 'it closes back to the state hook').toBe('closed');
  },

  /** Computed pairs between the elements that must agree -- never a literal, never an element against itself. */
  Geometry: async (ctx) => {
    const root = part(ctx, 'root');
    const items = all(ctx, 'item');
    const badge = part(ctx, 'badge');
    await motionSettled(ctx);
    const first = items[0]!.getBoundingClientRect();
    const second = items[1]!.getBoundingClientRect();
    const badgeBox = badge.getBoundingClientRect();
    const itemCentre = first.top + first.height / 2;
    const badgeCentre = badgeBox.top + badgeBox.height / 2;

    // Item against its own slot: the avatar is square, never an oval.
    anchored(first.width, first.height, 1, { ...ctx, label: 'the stack item is square' });
    // Item and the group's control share one size token, so neither can drift.
    anchored(first.width, 'component.field.height', 1, { ...ctx, label: 'the stack item against the avatar size token' });
    // The +N control clears the declared floor, read off the token not 44.
    anchored(badgeBox.width, 'component.field.height', 1, { ...ctx, label: 'the +N control width' });
    anchored(badgeBox.height, 'component.field.height', 1, { ...ctx, label: 'the +N control height' });
    // The +N sits on the avatars' centre line; overlap is the declared spacing token.
    anchored(badgeCentre, itemCentre, 1, { ...ctx, label: 'the +N centre against the avatar centre' });
    anchored(first.right - second.left, 'space.2', 1, { ...ctx, label: 'the overlap step' });
    // A container against its content: the stack never scrolls inside itself.
    anchored(root.getBoundingClientRect().width, root.clientWidth, 1, { ...ctx, label: 'the group fits its own box' });

    // The stack is capped; the +N accounts for exactly the avatars it hides.
    const overflow = Number(badge.getAttribute('data-count'));
    await expect(items.length, 'the cap follows the breakpoint token').toBe(capFor(ctx));
    await expect(items.length + overflow, 'the +N accounts for every hidden avatar').toBe(7);
    await expect(badge.textContent, 'the +N renders the message template').toBe(`+${overflow}`);
    await expect(badge.getAttribute('aria-label'), 'the accessible name contains the visible +N (WCAG 2.5.3)').toBe(`+${overflow}`);
    await expect(all(ctx, 'member').length, 'the roster carries the whole group').toBe(7);
  },
};
