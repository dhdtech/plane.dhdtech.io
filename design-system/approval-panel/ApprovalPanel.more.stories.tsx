/**
 * The frames the generated stories do not carry: a committed `returned` decision,
 * an empty verdict set, and the panel-scoped commit chord.
 * Same title as the generated file, no `autodocs` tag.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { ownPart } from '../core/_kit/visual';
import { translatorFor } from '../messages';
import { ApprovalPanel } from './ApprovalPanel';
import { RETURNED, SUBJECT, VERDICTS } from './ApprovalPanel.fixtures';

const meta = {
  title: 'Records & Process/ApprovalPanel',
  component: ApprovalPanel,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ApprovalPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The panel's own copy, so a word is asserted through the catalogue the component actually renders through. */
const t = translatorFor('approval-panel');
const SCENE = { subject: SUBJECT, verdicts: VERDICTS };
/**
 * Reads an element's trimmed text content.
 *
 * @param el - Element to read, or null.
 * @returns Trimmed text content, or an empty string.
 */
const text = (el: Element | null): string => (el?.textContent ?? '').trim();

/** A committed `returned` decision: its own word and glyph, and the state on the root. */
export const ReturnedCommitted: Story = {
  args: { ...SCENE, decision: RETURNED },
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-ui="approval-panel"][data-part="root"]') as HTMLElement;
    await expect(root.dataset.state, 'the returned state rides on the root').toContain('returned');
    // ownPart scopes the badge lookup; the composed primitive renders its own badge.
    const badge = ownPart(canvasElement, 'badge', 'approval-panel');
    await expect(text(badge), 'the badge says the returned word, never pending or approved').toBe(t('returned'));
    await expect(badge?.querySelector('svg'), 'the returned mark is a glyph, not the colour alone').not.toBeNull();
  },
};

/** An empty verdict set: the caption names the dead-end instead of a labelled group with nothing in it. */
export const EmptyVerdicts: Story = {
  args: { subject: SUBJECT, verdicts: [] },
  play: async ({ canvasElement }) => {
    const note = ownPart(canvasElement, 'empty', 'approval-panel');
    await expect(note, 'the empty verdict set is explained').not.toBeNull();
    await expect(text(note), 'the caption says why nothing can be decided').toBe(t('verdictsEmpty'));
    await expect(ownPart(canvasElement, 'verdict-choice', 'approval-panel'), 'no empty radiogroup is left behind').toBeNull();
  },
};

const committed = fn();

/** The commit chord is the PANEL's: Mod+Enter fires from a verdict radio, not only from the field. */
export const ModEnterCommits: Story = {
  args: { ...SCENE, onDecision: committed },
  play: async ({ canvasElement }) => {
    const radio = canvasElement.querySelector('[data-part="verdict-choice"] [data-part="control"]') as HTMLInputElement;
    // The first verdict has no requiresRationale, so it commits with the field empty.
    await userEvent.click(radio);
    radio.focus();
    await userEvent.keyboard('{Meta>}{Enter}{/Meta}');
    await expect(committed, 'the panel-scoped chord commits the decision').toHaveBeenCalled();
  },
};
