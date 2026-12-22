/**
 * Extra InputCheckbox stories: success, checked or mixed combined with disabled and error.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { InputCheckbox, type InputCheckboxProps } from './InputCheckbox';
import { LONG, stateArgs } from './InputCheckbox.fixtures';

const meta = {
  title: 'Selection/InputCheckbox',
  component: InputCheckbox,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof InputCheckbox>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * One frame's args: the resting args with the named combination on top.
 *
 * @param key - Fixture key to merge over the default args.
 * @returns The combined props.
 */
const combo = (key: string): InputCheckboxProps => ({ ...stateArgs.default, ...stateArgs[key] }) as InputCheckboxProps;
/**
 * Find one part by its data-part name.
 *
 * @param root - Root node to search.
 * @param name - data-part value to match.
 * @returns The matching element, or null.
 */
const part = (root: ParentNode, name: string) => root.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Resolve a CSS token through a probe the way the browser computes it.
 *
 * @param doc - Document used to create the probe.
 * @param name - Custom property name.
 * @returns The resolved colour value.
 */
const token = (doc: Document, name: string): string => {
  const probe = doc.createElement('span');
  probe.style.color = `var(${name})`;
  doc.body.append(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  return resolved;
};

export const Success: Story = {
  args: combo('success'),
  play: async ({ canvasElement }) => {
    const status = part(canvasElement, 'status')!;
    const control = part(canvasElement, 'control') as HTMLInputElement;
    await expect(status.hidden, 'the success line is shown').toBe(false);
    await expect(status.textContent, 'the success line is the declared copy').toBe(stateArgs.success!.success);
    await expect(status.getAttribute('role'), 'the success line announces itself').toBe('status');
    await expect(status.getAttribute('aria-live'), 'the announcement is polite').toBe('polite');
    await expect(control.getAttribute('aria-describedby'), 'the line is associated with the control').toContain(status.id);
  },
};

export const CheckedDisabled: Story = {
  args: combo('checkedDisabled'),
  play: async ({ canvasElement }) => {
    const control = part(canvasElement, 'control') as HTMLInputElement;
    const row = control.parentElement as HTMLElement;
    await expect(control.checked, 'the frame is checked').toBe(true);
    await expect(control.disabled, 'the frame is disabled').toBe(true);
    const choice = part(canvasElement, 'choice')!;
    await expect(getComputedStyle(choice).color, 'the label dims with the box').toBe(token(canvasElement.ownerDocument, '--color-text-muted'));
  },
};

export const CheckedError: Story = {
  args: combo('checkedError'),
  play: async ({ canvasElement }) => {
    const control = part(canvasElement, 'control') as HTMLInputElement;
    const box = control.nextElementSibling as HTMLElement;
    await expect(control.checked, 'the frame is checked').toBe(true);
    await expect(control.getAttribute('aria-invalid'), 'the frame is invalid').toBe('true');
    await expect(getComputedStyle(box).borderTopColor, 'the checked error box keeps its error ring, not a transparent border').toBe(token(canvasElement.ownerDocument, '--color-error'));
  },
};

export const MixedDisabled: Story = {
  args: combo('mixedDisabled'),
  play: async ({ canvasElement }) => {
    const control = part(canvasElement, 'control') as HTMLInputElement;
    await expect(control.indeterminate, 'the frame is indeterminate').toBe(true);
    await expect(control.disabled, 'the frame is disabled').toBe(true);
  },
};

export const LongLabel: Story = {
  args: { label: LONG, helper: LONG },
  play: async ({ canvasElement }) => {
    const choice = part(canvasElement, 'choice')!;
    const doc = canvasElement.ownerDocument;
    await expect(choice.textContent, 'the whole label is rendered').toBe(LONG);
    await expect(choice.scrollWidth - choice.clientWidth, 'the long choice wraps instead of being clipped').toBeLessThanOrEqual(1);
    await expect(choice.getBoundingClientRect().width, 'the choice stays inside the room it is given').toBeLessThanOrEqual(choice.parentElement!.getBoundingClientRect().width + 1);
    await expect(doc.documentElement.scrollWidth - doc.documentElement.clientWidth, 'the frame never scrolls sideways').toBeLessThanOrEqual(1);
  },
};
