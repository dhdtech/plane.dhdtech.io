/**
 * Extra AvatarGroup stories for the `max` cap and the open roster the `+N` reveals.
 */
import { expect, userEvent } from 'storybook/test';
import { AvatarGroup } from './AvatarGroup';
import { TEAM, onOverflowClick } from './AvatarGroup.fixtures';

const meta = {
  title: 'Data Display/AvatarGroup',
  component: AvatarGroup,
  tags: ['!autodocs'],
  parameters: { layout: 'centered' },
};
export default meta;

/**
 * Find the overflow badge button in the canvas.
 *
 * @param canvasElement - Story canvas element.
 * @returns The badge button.
 */
const badgeOf = (canvasElement: HTMLElement) => canvasElement.querySelector('button[data-part="badge"]') as HTMLButtonElement;

/** `max` overrides every breakpoint cap: three of seven render, and the `+N` accounts for the other four. */
export const Max = {
  args: { avatars: TEAM, max: 3, 'aria-label': 'Project team', onOverflowClick },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    onOverflowClick.mockClear();
    const badge = badgeOf(canvasElement);
    await expect(canvasElement.querySelectorAll('[data-part="item"]').length, 'max caps the stack below the breakpoint cap').toBe(3);
    await expect(badge.textContent, 'the +N accounts for the avatars max hides').toBe('+4');
    await expect(badge.getAttribute('data-count'), 'the bare count rides beside the visible label').toBe('4');
    await expect(badge.getAttribute('aria-label'), 'the accessible name contains the visible +4 (WCAG 2.5.3)').toBe('+4');
    await userEvent.click(badge);
    await expect(onOverflowClick, 'activating the +N emits onOverflowClick').toHaveBeenCalledTimes(1);
  },
};

/** The whole roster the `+N` reveals -- the frame the generated stories never open. */
export const Open = {
  args: { avatars: TEAM, 'aria-label': 'Project team' },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const roster = canvasElement.querySelector('ul') as HTMLUListElement;
    await userEvent.click(badgeOf(canvasElement));
    await expect(roster.hidden, 'activating the +N opens the roster').toBe(false);
    await expect(roster.getAttribute('data-state'), 'the open roster says so on its own state hook').toBe('open');
    await expect(canvasElement.querySelectorAll('[data-part="member"]').length, 'the open roster carries the whole group').toBe(7);
  },
};
