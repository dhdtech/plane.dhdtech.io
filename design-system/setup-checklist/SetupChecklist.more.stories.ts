/** Extra SetupChecklist stories for no-title and no-onDeepLink arg shapes. */
// Null title and missing onDeepLink arg shapes not emitted from the contract.
import { expect } from 'storybook/test';
import { SetupChecklist } from './SetupChecklist';
import { ITEMS, stateArgs } from './SetupChecklist.fixtures';
import { translatorFor } from '../messages';

const t = translatorFor('setup-checklist');

const meta = {
  title: 'Console/SetupChecklist',
  component: SetupChecklist,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/** No title: the region takes its name from the catalogue instead of an empty `aria-labelledby` span. */
export const Untitled = {
  args: { ...stateArgs.default, id: 'setup-untitled', title: null },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const root = canvasElement.querySelector('[data-ui="setup-checklist"]') as HTMLElement;
    await expect(root.getAttribute('aria-labelledby'), 'no title means nothing to point at').toBeNull();
    await expect(root.getAttribute('aria-label'), 'the region still carries a name').toBe(t('untitled'));
  },
};

/** No `onDeepLink`: the click is left alone, with nothing in the component preventing the default. */
export const WithoutDeepLink = {
  args: {
    ...stateArgs.default,
    id: 'setup-nolink',
    onDeepLink: undefined,
    // Fragment destination keeps a real href the play can read.
    items: ITEMS.map((item) => ({ ...item, href: item.href ? `#${item.href.split('/').pop()}` : item.href })),
  },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const link = canvasElement.querySelector('[data-part="link"]') as HTMLAnchorElement;
    // Drop href: anchor navigation is fatal in vitest; test the component's decision.
    link.removeAttribute('href');
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    await expect(event.defaultPrevented, 'a link with no wired handler is left to navigate').toBe(false);
  },
};
