/**
 * Story data for SetupChecklist -- the model fills it. The generated stories
 * read these exports and nothing else.
 */
import type { ChecklistItem } from '../types';

/** What the component asked the page to do. The plays read these back. */
export const completions: ChecklistItem[] = [];
export const deepLinks: string[] = [];
export const resets = { count: 0 };
export const retries = { count: 0 };
/**
 * Reset recorded actions and counters.
 *
 * @returns Nothing.
 */
export const reset = () => {
  completions.length = 0;
  deepLinks.length = 0;
  resets.count = 0;
  retries.count = 0;
};

/** Four steps of an organisation setup: the first is verified, so the resting frame has a done row. */
export const ITEMS: ChecklistItem[] = [
  {
    id: 'org', label: 'Create the organisation', description: 'Name it and pick its region.',
    status: 'succeeded', href: '/settings/organisation', required: true, verifiedAt: '2026-03-02T09:14:00Z',
  },
  {
    id: 'domain', label: 'Verify the email domain', description: 'Add the DNS record we hand you.',
    status: 'pending', href: '/settings/domains', required: true, verifiedAt: null,
  },
  {
    id: 'sso', label: 'Connect your identity provider', description: 'Optional: members keep their existing sign-in.',
    status: 'pending', href: '/settings/sso', required: false, verifiedAt: null,
  },
  {
    id: 'billing', label: 'Add a payment method', description: null,
    status: 'pending', href: '/settings/billing', required: true, verifiedAt: null,
  },
];

/**
 * Copy the items and apply a status to the supplied ids.
 *
 * @param status - Status to apply to matching items.
 * @param ids - Item ids that receive the status.
 * @returns Items with the status applied to matching ids.
 */
const withStatus = (status: ChecklistItem['status'], ids: string[]): ChecklistItem[] =>
  ITEMS.map((item) => (ids.includes(item.id) ? { ...item, status, verifiedAt: status === 'succeeded' ? '2026-03-02T09:14:00Z' : item.verifiedAt } : item));

const base = {
  id: 'setup-resting',
  items: ITEMS,
  storageVersion: 1,
  title: 'Finish setting up Acme Industries',
  onComplete: (item: ChecklistItem) => {
    completions.push(item);
  },
  onDeepLink: (href: string) => {
    deepLinks.push(href);
  },
  onReset: () => {
    resets.count += 1;
  },
  onRetry: () => {
    retries.count += 1;
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  // Distinct ids: completions persist under ui:setup-checklist:completed:<id>.
  pending: { ...base, id: 'setup-pending', items: withStatus('pending', ['org']) },
  running: { ...base, id: 'setup-running', items: withStatus('running', ['domain']) },
  succeeded: { ...base, id: 'setup-succeeded', items: withStatus('succeeded', ['org', 'domain', 'sso', 'billing']) },
  failed: { ...base, id: 'setup-failed', items: withStatus('failed', ['domain']) },
  skipped: { ...base, id: 'setup-skipped', items: withStatus('skipped', ['sso']) },
  checked: { ...base, id: 'setup-checked' },
  disabled: { ...base, id: 'setup-disabled', status: ['disabled'] },
  loading: { ...base, id: 'setup-loading', status: ['loading'] },
  empty: { ...base, id: 'setup-empty', items: [] },
  error: { ...base, id: 'setup-error', status: ['error'] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  items: { ...base, id: 'setup-one', items: ITEMS.slice(0, 1) },
  'long-text': {
    ...base,
    id: 'setup-long',
    items: ITEMS.map((item) => ({ ...item, label: `${item.label} — and a considerably longer tail that has to give way` })),
  },
  emoji: { ...base, id: 'setup-emoji', items: ITEMS.map((item) => ({ ...item, label: `✅ ${item.label}` })) },
  diacritics: { ...base, id: 'setup-diacritics', items: ITEMS.map((item) => ({ ...item, label: `Ação — ${item.label}` })) },
  rtl: { ...base, id: 'setup-rtl', items: ITEMS.map((item) => ({ ...item, label: `إعداد — ${item.label}` })) },
  title: { ...base, id: 'setup-title', title: 'Finish setting up Acme Industries — the European region and its billing entity' },
};
