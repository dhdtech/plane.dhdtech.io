/**
 * Additional Breadcrumb frames: phone vertical alignment, long-path overflow and width-driven collapse.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { motionSettled } from '../core/_kit/visual';
import { Breadcrumb } from './Breadcrumb';
import { PATH } from './Breadcrumb.fixtures';
import type { BreadcrumbItem } from '../types';

type Ctx = { canvasElement: HTMLElement };

const SHORT: BreadcrumbItem[] = [
  { label: 'Dashboard', href: '/', icon: 'house' },
  { label: 'Tenants', href: '/tenants' },
  { label: 'Acme', href: '/tenants/t1/nodes' },
  { label: 'Nodes', href: '/tenants/t1/nodes' },
  { label: 'Runs' },
];

const LONG: BreadcrumbItem[] = [
  { label: 'Dashboard', href: '/', icon: 'house' },
  { label: 'Tenants', href: '/tenants' },
  { label: 'Acme Corporation', href: '/tenants/t1/nodes' },
  { label: 'Nodes', href: '/tenants/t1/nodes' },
  { label: 'node-1', href: '/tenants/t1/nodes/n1/setup' },
  { label: 'Unmatched entries carried forward from the previous period' },
];

const meta = {
  title: 'Navigation/Breadcrumb',
  parameters: { layout: 'padded' },
};
export default meta;

/** Phone width: every crumb label, separator and the overflow control are centred in the same 44px row. */
export const MobileAlignment = {
  args: {},
  globals: { viewport: { value: 'phone390', isRotated: false } },
  render: () => <Breadcrumb items={SHORT} />,
  play: async ({ canvasElement }: Ctx) => {
    if (!window.matchMedia('(width < 640px)').matches) return;
    await motionSettled({ canvasElement });
    const root = canvasElement.querySelector('[data-ui="breadcrumb"]') as HTMLElement;
    const parts = (name: string) =>
      Array.from(canvasElement.querySelectorAll<HTMLElement>(`[data-ui="breadcrumb"] [data-part="${name}"]`));
    const labels = parts('label').filter((el) => el.closest('[hidden]') === null);
    const visibleSeparators = parts('separator').filter((el) => el.closest('[hidden]') === null);
    const items = parts('item');
    const overflow = canvasElement.querySelector<HTMLElement>('[data-part="overflow"]') as HTMLElement;
    const overflowVisible = overflow.closest('[hidden]') === null;
    const center = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2;
    };
    const reference = center(labels[0]!);
    for (const el of [...labels, ...visibleSeparators, ...(overflowVisible ? [overflow] : [])]) {
      await expect(
        Math.abs(center(el) - reference),
        'every crumb label, separator and the overflow control share one vertical centre',
      ).toBeLessThanOrEqual(1);
    }
    for (const el of [...visibleSeparators, ...items, ...(overflowVisible ? [overflow] : [])]) {
      const { height } = el.getBoundingClientRect();
      await expect(height, 'the target is 44px high').toBeGreaterThanOrEqual(43.5);
      await expect(height, 'the target is 44px high').toBeLessThanOrEqual(44.5);
    }
    await expect(root.scrollWidth, 'the frame never scrolls horizontally').toBeLessThanOrEqual(root.clientWidth + 1);
  },
};

/** A long path on a phone: the current crumb truncates, and the control opens every level in real order. */
export const LongPath = {
  args: {},
  globals: { viewport: { value: 'phone390', isRotated: false } },
  render: () => <Breadcrumb items={LONG} />,
  play: async ({ canvasElement }: Ctx) => {
    if (!window.matchMedia('(width < 640px)').matches) return;
    await motionSettled({ canvasElement });
    const root = canvasElement.querySelector('[data-ui="breadcrumb"]') as HTMLElement;
    const overflow = canvasElement.querySelector<HTMLElement>('[data-part="overflow"]') as HTMLElement;
    const labels = () =>
      Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-ui="breadcrumb"] ol [data-part="item"] [data-part="label"]')).map(
        (node) => node.textContent,
      );

    await expect(overflow.closest('[hidden]'), 'the overflow control is shown for a long path').toBeNull();
    const current = canvasElement.querySelector<HTMLElement>('[data-ui="breadcrumb"] [aria-current="page"]') as HTMLElement;
    await expect(current, 'the last crumb is the current page').not.toBeNull();
    const currentLabel = current.querySelector<HTMLElement>('[data-part="label"]') as HTMLElement;
    const currentStyle = getComputedStyle(currentLabel);
    await expect(currentStyle.whiteSpace, 'the current crumb never wraps').toBe('nowrap');
    await expect(currentStyle.textOverflow, 'the current crumb truncates with an ellipsis').toBe('ellipsis');
    await expect(currentLabel.scrollWidth, 'the long current label actually truncates').toBeGreaterThan(currentLabel.clientWidth);
    await expect(
      current.getBoundingClientRect().right,
      'the current crumb stays inside the frame',
    ).toBeLessThanOrEqual(root.getBoundingClientRect().right + 1);
    await expect(root.scrollWidth, 'the collapsed path never scrolls horizontally').toBeLessThanOrEqual(root.clientWidth + 1);

    await userEvent.click(overflow);
    await expect(
      labels(),
      'opening the control lists every level in its real order',
    ).toEqual([
      'Dashboard',
      'Tenants',
      'Acme Corporation',
      'Nodes',
      'node-1',
      'Unmatched entries carried forward from the previous period',
    ]);
    await expect(canvasElement.querySelectorAll('[aria-current="page"]').length, 'one current crumb remains').toBe(1);
    await expect(root.scrollWidth, 'the opened path never scrolls horizontally').toBeLessThanOrEqual(root.clientWidth + 1);
  },
};

/** A wide frame with more than four levels: every crumb renders in full, with no collapse and no ellipsis. */
export const WidePath = {
  args: {},
  render: () => <Breadcrumb items={PATH} />,
  play: async ({ canvasElement }: Ctx) => {
    if (!window.matchMedia('(width >= 1024px)').matches) return;
    await motionSettled({ canvasElement });
    const root = canvasElement.querySelector('[data-ui="breadcrumb"]') as HTMLElement;
    const overflow = canvasElement.querySelector<HTMLElement>('[data-part="overflow"]') as HTMLElement;
    const labels = () =>
      Array.from(canvasElement.querySelectorAll<HTMLElement>('ol [data-part="item"] [data-part="label"]'));

    await expect(overflow.closest('[hidden]'), 'a frame wide enough hides the overflow control').not.toBeNull();
    await expect(
      labels().map((node) => node.textContent),
      'a frame wide enough shows every level of the path',
    ).toEqual(PATH.map((item) => item.label));
    for (const label of labels()) {
      await expect(
        label.scrollWidth,
        `"${label.textContent}" is not truncated when the frame holds it`,
      ).toBeLessThanOrEqual(label.clientWidth + 1);
    }
    await expect(root.scrollWidth, 'the full path never scrolls horizontally').toBeLessThanOrEqual(root.clientWidth + 1);
  },
};

/** A narrow frame with more than four levels: the path collapses and the control opens every level in order. */
export const NarrowPath = {
  args: {},
  render: () => (
    <div style={{ width: 'min(340px, 100%)' }}>
      <Breadcrumb items={PATH} />
    </div>
  ),
  play: async ({ canvasElement }: Ctx) => {
    await motionSettled({ canvasElement });
    const root = canvasElement.querySelector('[data-ui="breadcrumb"]') as HTMLElement;
    const overflow = canvasElement.querySelector<HTMLElement>('[data-part="overflow"]') as HTMLElement;
    const labels = () =>
      Array.from(canvasElement.querySelectorAll<HTMLElement>('ol [data-part="item"] [data-part="label"]'));

    await expect(overflow.closest('[hidden]'), 'a narrow frame shows the overflow control').toBeNull();
    await expect(labels().length, 'a narrow frame drops the middle levels').toBeLessThan(PATH.length);
    await expect(root.scrollWidth, 'the collapsed path never scrolls horizontally').toBeLessThanOrEqual(root.clientWidth + 1);

    await userEvent.click(overflow);
    await expect(
      labels().map((node) => node.textContent),
      'opening the control lists every level in its real order',
    ).toEqual(PATH.map((item) => item.label));
    await expect(root.scrollWidth, 'the opened path never scrolls horizontally').toBeLessThanOrEqual(root.clientWidth + 1);
  },
};

/** The collapse decision re-evaluates when the frame itself is resized. */
export const ResizePath = {
  args: {},
  render: () => (
    <div style={{ width: '100%' }}>
      <Breadcrumb items={PATH} />
    </div>
  ),
  play: async ({ canvasElement }: Ctx) => {
    if (!window.matchMedia('(width >= 768px)').matches) return;
    await motionSettled({ canvasElement });
    const root = canvasElement.querySelector('[data-ui="breadcrumb"]') as HTMLElement;
    const wrapper = root.parentElement as HTMLElement;
    const overflow = canvasElement.querySelector<HTMLElement>('[data-part="overflow"]') as HTMLElement;

    await expect(overflow.closest('[hidden]'), 'the wide frame holds the full path').not.toBeNull();
    try {
      wrapper.style.width = '340px';
      await waitFor(() => expect(overflow.closest('[hidden]'), 'narrowing the frame collapses the path').toBeNull());
      wrapper.style.width = '';
      await waitFor(() => expect(overflow.closest('[hidden]'), 'widening it back shows the full path again').not.toBeNull());
    } finally {
      wrapper.style.width = '';
    }
  },
};
