/** Story data for TabSelector, filled by the model and read by generated stories. */
import { createElement } from 'react';

/**
 * Build one tab item with trigger label and panel content.
 *
 * @param value - Tab value.
 * @param label - Trigger label text.
 * @param content - Panel text content.
 * @param disabled - Whether the tab is disabled.
 * @returns The tab item with trigger label and panel content.
 */
const tab = (value: string, label: string, content: string, disabled?: boolean) => ({
  value,
  label,
  content: createElement('p', null, content),
  ...(disabled ? { disabled } : {}),
});

export const ITEMS = [
  tab('overview', 'Overview', 'Work items in Cycle 12 — Sprint 4, grouped by state and priority.'),
  tab('items', 'Work items', 'Open work items assigned to the current cycle, with state, priority and labels.'),
  tab('cycles', 'Cycles', 'Active and upcoming cycles for the Website Redesign project.'),
  tab('modules', 'Modules', 'Work grouped by module: Payments, Onboarding and Billing.'),
];

const DISABLED_ITEMS = [ITEMS[0], ITEMS[1], tab('archived', 'Archived items', 'Work items archived before the cycle was completed.', true), ITEMS[3]];

/** Tabs carrying pending-item indicators: one warning count, one error count and two clean tabs. */
export const INDICATOR_ITEMS = [
  {
    ...ITEMS[0],
    label: 'Environment',
    indicator: {
      tone: 'warning',
      count: 2,
      tooltip: '2 environment variables have no stored value: API_KEY, DB_URL',
    },
  },
  {
    ...ITEMS[1],
    label: 'MCP',
    indicator: {
      tone: 'error',
      count: 1,
      tooltip: 'datadog-prod: missing env DEMO_ACCESS_TOKEN, DEMO_SITE (4 nodes)',
    },
  },
  { ...ITEMS[2], label: 'Skills' },
  ITEMS[3],
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  // `label` names what the tabs switch between on the tablist.
  default: { items: ITEMS, variant: 'underline', label: 'Section' },
  // `value` is the declared prop and it decides which trigger is selected.
  selected: { value: 'cycles' },
  // The disabled state is declared per item; no separate prop carries it.
  disabled: { items: DISABLED_ITEMS },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  empty: { items: [] },
  one: { items: [ITEMS[0]] },
  many: { items: [...ITEMS, ...ITEMS.map((item) => ({ ...item, value: `${item.value}-again` })), ...ITEMS.slice(0, 2).map((item) => ({ ...item, value: `${item.value}-twice` }))] },
  'long-text': { items: [ITEMS[0], tab('long', 'Exceptions raised by the matching rules for the quarter', 'Long labels decide the fit: a strip wraps whole tabs or scrolls horizontally.'), ITEMS[3]] },
  emoji: { items: [{ ...ITEMS[1], label: '✅ Matching rules' }, ITEMS[2], ITEMS[3]] },
  diacritics: { items: [{ ...ITEMS[0], label: 'Escopo da conciliação' }, { ...ITEMS[1], label: 'Regras de correspondência' }, ITEMS[3]] },
  rtl: { items: [{ ...ITEMS[0], label: 'النطاق' }, { ...ITEMS[1], label: 'قواعد المطابقة' }, ITEMS[3]] },
};
