/**
 * Mobile story frames for the PermissionMatrix component.
 */
import { useState } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import { PermissionMatrix } from './PermissionMatrix';
import { GRANTS, GRANTS_MOVED, PERMISSIONS, RESOURCES, ROLE, onSave, stateArgs } from './PermissionMatrix.fixtures';
import type { Grant } from '../core/permission-matrix/core';

const meta = {
  title: 'Data Grids/PermissionMatrix',
  component: PermissionMatrix,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/**
 * Assert the phone frame's grouping, touch targets and no horizontal scroll.
 *
 * @param props - Story canvas context.
 * @returns Promise that resolves when assertions finish.
 */
const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const root = canvasElement.querySelector('[data-ui="permission-matrix"]') as HTMLElement;
  expect(root.getAttribute('role'), 'the phone frame is a named group of resource cards').toBe('group');
  expect(root.querySelector('[data-scroll-container]'), 'no horizontal scroll container on phone').toBeNull();
  expect(root.querySelectorAll('[data-part="cell"]').length, 'every resource x permission pair renders').toBe(RESOURCES.length * PERMISSIONS.length);

  const boxes = Array.from(root.querySelectorAll<HTMLElement>('[data-part="cell"] [data-ui="input-checkbox"] > div'));
  for (const box of boxes) {
    const rect = box.getBoundingClientRect();
    expect(rect.width, 'checkbox target clears 44px wide').toBeGreaterThanOrEqual(44 - 1);
    expect(rect.height, 'checkbox target clears 44px tall').toBeGreaterThanOrEqual(44 - 1);
  }
  const inherited = root.querySelector('[data-cell="invoices|update"] input') as HTMLInputElement;
  expect(inherited.disabled, 'an inherited grant stays read-only on phone').toBe(true);
  expect(root.querySelector('[data-cell="invoices|update"] [data-part="indicator"]')?.textContent, 'the inherited source is visible').toContain('Records group');

  const footerControls = Array.from(root.querySelectorAll<HTMLElement>('[data-part="footer"] [data-part="control"]'));
  for (const control of footerControls) {
    const rect = control.getBoundingClientRect();
    expect(rect.width, 'footer control clears 44px wide').toBeGreaterThanOrEqual(44 - 1);
    expect(rect.height, 'footer control clears 44px tall').toBeGreaterThanOrEqual(44 - 1);
  }
  expect(root.scrollWidth, 'the matrix does not scroll sideways').toBeLessThanOrEqual(root.clientWidth + 1);
  expect(doc.documentElement.scrollWidth, 'the document does not scroll sideways').toBeLessThanOrEqual(view.innerWidth + 1);
};

/**
 * Mount a PermissionMatrix whose first toggle resolves a live conflict.
 *
 * @returns The conflicted live frame.
 */
function LiveConflict() {
  const [grants, setGrants] = useState<readonly Grant[]>(GRANTS);
  return (
    <PermissionMatrix
      id="pm-phone-conflict"
      role={ROLE}
      resources={RESOURCES}
      permissions={PERMISSIONS}
      grants={grants}
      onSave={onSave}
      onToggle={() => setGrants(GRANTS_MOVED)}
    />
  );
}

/**
 * Assert the conflict choices are reachable and sized on a phone.
 *
 * @param props - Story canvas context.
 * @returns Promise that resolves when assertions finish.
 */
const playConflict = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const input = canvasElement.querySelector('[data-cell="invoices|create"] input') as HTMLInputElement;
  await userEvent.click(input);
  await waitFor(() => expect(canvasElement.querySelectorAll('[data-part="conflict-label"]').length, 'both choices render').toBe(2));
  const root = canvasElement.querySelector('[data-ui="permission-matrix"]') as HTMLElement;
  expect(root.getAttribute('data-state') ?? '', 'the conflict state is carried').toContain('conflicted');
  for (const button of Array.from(root.querySelectorAll<HTMLElement>('[data-part="conflict-label"]')).map((el) => el.closest('button')!)) {
    expect(button.getBoundingClientRect().height, 'a conflict choice clears 44px tall').toBeGreaterThanOrEqual(44 - 1);
    expect(button.getBoundingClientRect().width, 'a conflict choice clears 44px wide').toBeGreaterThanOrEqual(44 - 1);
  }
  expect(root.scrollWidth, 'the conflicted card does not scroll sideways').toBeLessThanOrEqual(root.clientWidth + 1);
  expect(doc.documentElement.scrollWidth, 'the document does not scroll sideways').toBeLessThanOrEqual(view.innerWidth + 1);
};

export const Phone320 = {
  globals: { viewport: { value: 'phone320', isRotated: false } },
  args: { ...stateArgs.default },
  play,
};

export const Phone390 = {
  globals: { viewport: { value: 'phone390', isRotated: false } },
  args: { ...stateArgs.default },
  play,
};

export const Phone320Conflict = {
  globals: { viewport: { value: 'phone320', isRotated: false } },
  render: () => <LiveConflict />,
  play: playConflict,
};
