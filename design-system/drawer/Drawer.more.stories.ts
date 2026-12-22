/** Drawer baselines: permanent region variant and the aria-labelledby name source. */
import { expect } from 'storybook/test';
import { createElement } from 'react';
import { Drawer } from './Drawer';
import { stateArgs, labelledbyArgs } from './Drawer.fixtures';

const meta = {
  title: 'Overlays/Drawer',
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/**
 * Find the drawer panel element in the story canvas.
 *
 * @param canvasElement - Story canvas root element.
 * @returns The panel element, or null when absent.
 */
const panelOf = (canvasElement: HTMLElement) => canvasElement.ownerDocument.querySelector('[data-part="panel"]') as HTMLElement | null;
/**
 * Find the drawer scrim element in the story canvas.
 *
 * @param canvasElement - Story canvas root element.
 * @returns The scrim element, or null when absent.
 */
const scrimOf = (canvasElement: HTMLElement) => canvasElement.ownerDocument.querySelector('[data-part="scrim"]') as HTMLElement | null;
/**
 * Report whether the page is scroll-locked by the drawer.
 *
 * @param canvasElement - Story canvas root element.
 * @returns Whether scroll is locked.
 */
const locked = (canvasElement: HTMLElement) => {
  const body = canvasElement.ownerDocument.body;
  return body.hasAttribute('data-scroll-locked') || getComputedStyle(body).overflow === 'hidden';
};

/** `permanent`: the panel is reserved beside the content -- a named region, no scrim, no scroll lock. */
export const Permanent = {
  args: { ...stateArgs['permanent'] },
  render: (args: Record<string, unknown>) => createElement(Drawer, args),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const panel = panelOf(canvasElement);
    await expect(panel, 'the permanent panel renders').not.toBeNull();
    await expect(panel!.getAttribute('role'), 'the permanent variant is a region, not a modal').toBe('region');
    await expect(panel!.getAttribute('aria-modal'), 'a region carries no aria-modal').toBeNull();
    await expect(scrimOf(canvasElement), 'a permanent drawer paints no scrim').toBeNull();
    await expect(locked(canvasElement), 'a permanent drawer does not lock the page').toBe(false);
  },
};

/** The caller's `aria-labelledby` reaches the panel -- not the role-less root -- and names it. */
export const NamedByLabelledby = {
  args: { ...stateArgs.default, ...labelledbyArgs },
  render: (args: Record<string, unknown>) => createElement(Drawer, args),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const doc = canvasElement.ownerDocument;
    const panel = panelOf(canvasElement);
    await expect(panel!.getAttribute('aria-labelledby'), 'the caller aria-labelledby lands on the panel').toBe('drawer-external-title');
    await expect(
      (doc.querySelector('[data-part="root"]') as HTMLElement | null)!.getAttribute('aria-labelledby'),
      'it is not swallowed onto the root',
    ).toBeNull();
    await expect(doc.getElementById('drawer-external-title')?.textContent, 'the node it points at carries the name').toContain(
      'named by the caller',
    );
  },
};
