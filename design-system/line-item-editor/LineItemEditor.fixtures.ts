/** Story data for LineItemEditor: line items, totals and state frames for the generated stories. */
import type { CurrencyAmount } from '../types';
import type { LineItem } from './LineItemEditor';

/** Every line set the editor published, and every total it submitted. */
export const changed: Array<Array<LineItem>> = [];
export const submitted: Array<CurrencyAmount> = [];
/**
 * Clear the recorded line changes and submissions.
 *
 * @returns Nothing.
 */
export const reset = () => {
  changed.length = 0;
  submitted.length = 0;
};

/**
 * Build a USD currency amount.
 *
 * @param amount - The amount in USD.
 * @returns The currency amount.
 */
const usd = (amount: number): CurrencyAmount => ({ amount, currency: 'USD', baseAmount: amount, baseCurrency: 'USD', rate: null });

/** Three lines, one of them priced per unit: the arithmetic has something to own. */
export const items: Array<LineItem> = [
  { id: 'l1', description: 'Frontend development — Cycle 12', quantity: 3, unitPrice: usd(450), amount: usd(1350) },
  { id: 'l2', description: 'Design review', quantity: 1, unitPrice: usd(120), amount: usd(120) },
  { id: 'l3', description: 'Prototype hardware', quantity: 10, unitPrice: usd(12.5), amount: usd(125) },
];

/** The document's own money, from its first line. */
export const subtotal = 1595;
export const taxRate = 0.2;

/**
 * Format a number as a USD currency string.
 *
 * @param value - The numeric value.
 * @returns The formatted currency string.
 */
const usd$ = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
/** The three numbers the footer must carry, formatted the way the editor formats them. */
export const money = { subtotal: usd$(subtotal), tax: usd$(subtotal * taxRate), total: usd$(subtotal + subtotal * taxRate) };

/**
 * Record a submission that never resolves, keeping the save in flight.
 *
 * @param total - The submitted total.
 * @returns A promise that never settles.
 */
const never = (total: CurrencyAmount) => {
  // The act is recorded and the answer never arrives: the save stays in flight.
  submitted.push(total);
  return new Promise<void>(() => {});
};
/**
 * Return a rejected submission promise.
 *
 * @returns A rejected promise.
 */
const refuses = () => Promise.reject(new Error('The document could not be saved.'));

const base = {
  id: 'lie-default',
  items,
  taxRate,
  mode: 'order' as const,
  locale: 'en-US',
  onLinesChange: (lines: Array<LineItem>) => changed.push(lines),
  onSubmit: (total: CurrencyAmount) => {
    submitted.push(total);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  // `draft` is the resting, unsaved document: the frame every other state departs from.
  draft: { ...base, id: 'lie-draft' },
  // The five the play drives from the resting args.
  dirty: { ...base, id: 'lie-dirty' },
  invalid: { ...base, id: 'lie-invalid' },
  saving: { ...base, id: 'lie-saving', onSubmit: never },
  // A save with nothing typed has no line to keep: still loading the document.
  loading: { ...base, id: 'lie-loading', onSubmit: never },
  committed: { ...base, id: 'lie-committed', onSubmit: (total: CurrencyAmount) => {
    submitted.push(total);
    return Promise.resolve();
  } },
  // error is the page's own failure, above the lines, while every typed value is kept.
  error: { ...base, id: 'lie-error', error: 'The document could not be saved.' },
  empty: { ...base, id: 'lie-empty', items: [] },
  'read-only': { ...base, id: 'lie-readonly', readOnly: true },
  disabled: { ...base, id: 'lie-disabled', disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  items: { ...base, id: 'lie-one-line', items: items.slice(0, 1) },
  'long-text': {
    ...base,
    id: 'lie-long',
    items: items.map((item) => ({ ...item, description: `${item.description} — and a considerably longer description that has to give way` })),
  },
  emoji: { ...base, id: 'lie-emoji', items: items.map((item) => ({ ...item, description: `✅ ${item.description}` })) },
  diacritics: { ...base, id: 'lie-diacritics', items: items.map((item) => ({ ...item, description: `Ação ${item.description}` })) },
  rtl: { ...base, id: 'lie-rtl', items: items.map((item) => ({ ...item, description: `${item.description} — اتجاه` })) },
  'huge-number': {
    ...base,
    id: 'lie-huge',
    items: items.map((item, index) => (index === 0 ? { ...item, quantity: 1000000, amount: usd(450000000) } : item)),
  },
};
