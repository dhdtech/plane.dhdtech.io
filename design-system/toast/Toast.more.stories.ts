/**
 * Toast frames the generated stories cannot carry: the generated set renders
 * only two tones, so one story per remaining tone lets the leading edges be
 * compared. Same title as the generated file, no autodocs tag.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { createElement, Fragment } from 'react';
import { expect, waitFor } from 'storybook/test';
import { Toast } from './Toast';
import { ERROR_MESSAGE, MESSAGE } from './Toast.fixtures';

const meta = {
  title: 'Feedback & States/Toast',
  component: Toast,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The confirmation tone: a check, and the green leading edge. */
export const Success: Story = {
  args: { variant: 'success', position: 'bottom-right', autoDismiss: false, children: MESSAGE },
};

/** The failure tone: a cross, and the red leading edge. */
export const Error: Story = {
  args: { variant: 'error', position: 'bottom-right', autoDismiss: false, children: ERROR_MESSAGE },
};

/** The caution tone: a triangle, and the amber leading edge. */
export const Warning: Story = {
  args: {
    variant: 'warning',
    position: 'bottom-right',
    autoDismiss: false,
    children: 'The FX rate on file is older than the policy allows.',
  },
};

/** The neutral tone: an alert circle, and the brand leading edge. */
export const Info: Story = {
  args: {
    variant: 'info',
    position: 'bottom-right',
    autoDismiss: false,
    children: 'Scheduled maintenance starts at 19:00 and takes about ten minutes.',
  },
};

/** The top severity: a deeper red than `error`, and the octagon mark. */
export const Critical: Story = {
  args: {
    variant: 'critical',
    position: 'bottom-right',
    autoDismiss: false,
    children: 'The ledger is out of balance and the period cannot be closed until it is corrected.',
  },
};

/** The neutral tone: no severity to carry, so the plain divider edge and the circle badge's own mark. */
export const Neutral: Story = {
  args: {
    variant: 'neutral',
    position: 'bottom-right',
    autoDismiss: false,
    children: 'Your changes are saved locally and will sync when the connection returns.',
  },
};

/** Two live toasts at one corner: they stack one below the other rather than painting on the same inset. */
export const Stacked: Story = {
  render: () =>
    createElement(
      Fragment,
      null,
      createElement(Toast, { variant: 'info', position: 'top-right', autoDismiss: false }, 'First message.'),
      createElement(Toast, { variant: 'info', position: 'top-right', autoDismiss: false }, 'Second message.'),
    ),
  play: async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const tops = () =>
      Array.from(doc.querySelectorAll('[data-part="root"]')).map(
        (root) => (root as HTMLElement).getBoundingClientRect().top,
      );
    await waitFor(() => {
      const measured = tops();
      expect(measured.length).toBe(2);
      expect(Math.abs(measured[0] - measured[1]), 'the two toasts sit at different offsets').toBeGreaterThan(1);
    });
  },
};
