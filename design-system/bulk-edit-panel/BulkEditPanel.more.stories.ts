/**
 * Every attribute type the panel declares, rendered by the library's own control.
 * The generated frames carry text, money, select and boolean; the rest live here.
 */
import { expect } from 'storybook/test';
import { BulkEditPanel } from './BulkEditPanel';
import { SELECTION, ATTRIBUTES, applyAll } from './BulkEditPanel.fixtures';
import type { RecordAttribute } from '../types';

const meta = {
  title: 'Data Grids/BulkEditPanel',
  component: BulkEditPanel,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

const EVERY_TYPE: RecordAttribute[] = [
  { key: 'owner', label: 'Owner', type: 'text', current: 'Ada Lovelace' },
  { key: 'amount', label: 'Amount', type: 'money', current: 1200 },
  { key: 'quantity', label: 'Quantity', type: 'number', current: 42 },
  { key: 'status', label: 'Status', type: 'select', current: 'open', options: [
    { value: 'open', label: 'Open' }, { value: 'paid', label: 'Paid' },
  ] },
  { key: 'due', label: 'Due', type: 'date', current: '2026-03-14' },
  { key: 'scheduled', label: 'Scheduled', type: 'datetime', current: '2026-03-14T09:30' },
  { key: 'archived', label: 'Archived', type: 'boolean', current: false },
];

/** The `data-ui` of the primitive that draws an attribute's control -- never a bare HTML element.
 *
 * @param canvasElement - Root element holding the rendered fields.
 * @param key - Attribute field key to query.
 * @returns The control's `data-ui` value, or undefined when absent.
 */
const uiOf = (canvasElement: HTMLElement, key: string): string | undefined =>
  canvasElement.querySelector(`[data-field="${key}"] [data-ui]:not([data-ui="label"])`)?.getAttribute('data-ui') ?? undefined;

export const EveryAttributeType = {
  args: { id: 'bep-every-type', selection: SELECTION, attributes: EVERY_TYPE, apply: applyAll, currency: 'USD', force_locale: 'en-US' },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const expected: Array<[string, string]> = [
      ['owner', 'input-text'],
      ['amount', 'input-money'],
      ['quantity', 'input-number'],
      ['status', 'input-select'],
      ['due', 'input-date'],
      ['scheduled', 'input-datetime'],
      ['archived', 'input-checkbox'],
    ];
    for (const [key, ui] of expected) {
      await expect(uiOf(canvasElement, key), `${key} is drawn by the library's own ${ui}`).toBe(ui);
    }

    // The select is the primitive's button and listbox, never a native `<select>`.
    await expect(canvasElement.querySelectorAll('select').length, 'no attribute renders a native select').toBe(0);
    const status = canvasElement.querySelector('[data-field="status"] [data-part="control"]') as HTMLElement;
    await expect(status.tagName.toLowerCase(), 'the select control is the primitive\'s button').toBe('button');

    // Money is money: the field shows a formatted value, not the raw number.
    const amount = canvasElement.querySelector('[data-field="amount"] [data-part="control"]') as HTMLInputElement;
    await expect(amount.value, 'the money field formats the value it is handed').not.toBe('1200');
    await expect(amount.value, 'and it carries the thousands group').toContain(',');
  },
};

/** `attributeKey` narrows the panel to one attribute: every other field is absent from the DOM, not hidden. */
export const SingleAttribute = {
  args: { id: 'bep-one-attribute', selection: SELECTION, attributes: ATTRIBUTES, attributeKey: 'owner', apply: applyAll, onDismiss: () => {} },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    await expect(canvasElement.querySelectorAll('[data-part="field"]').length, 'only the named attribute renders a field').toBe(1);
    await expect(canvasElement.querySelector('[data-field="owner"]'), 'and it is the named one').not.toBeNull();
    await expect(canvasElement.querySelector('[data-field="amount"]'), 'every other field is absent from the DOM').toBeNull();
  },
};

/** `onDismiss` unset: the close control is absent from the DOM rather than present and inert. */
export const NoDismiss = {
  args: { id: 'bep-no-dismiss', selection: SELECTION, attributes: ATTRIBUTES, apply: applyAll },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const labels = Array.from(canvasElement.querySelectorAll('[data-part="footer"] [data-part="control"]')).map((b) => (b.textContent ?? '').trim());
    await expect(labels, 'no close control is offered when onDismiss is unset').not.toContain('Dismiss');
  },
};
