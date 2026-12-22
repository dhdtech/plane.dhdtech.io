/** Story data for TenantSwitcher read by the generated stories. */
import type { TenantScope } from '../types';

/** The acting scope and the granted set. The last one is granted but barred: it is listed, never entered. */
export const SCOPES: TenantScope[] = [
  { id: 'acme-prod', name: 'Acme Industries', environment: 'production', riskState: 'normal' },
  { id: 'acme-staging', name: 'Acme Industries — Staging', environment: 'staging', riskState: 'normal' },
  { id: 'northwind', name: 'Northwind Traders', environment: 'sandbox', riskState: 'elevated' },
  { id: 'globex', name: 'Globex — Training', environment: 'training', riskState: 'degraded', disabled: true },
];

/** What the component asked the shell to do. The plays read these back. */
export const changes: TenantScope[] = [];
export const toggles: boolean[] = [];
/** Clear the recorded changes and toggles between plays.
 *
 * @returns Nothing.
 */
export const reset = () => {
  changes.length = 0;
  toggles.length = 0;
};

const base = {
  id: 'switcher',
  // The resting frame is non-production; missing marker is production's signal.
  scope: SCOPES[1],
  scopes: SCOPES,
  onScopeChange: (next: TenantScope) => {
    changes.push(next);
  },
  onOpenChange: (open: boolean) => {
    toggles.push(open);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  // Distinct ids: last scope persists under `ui:tenant:last:<id>` across stories.
  open: { ...base, id: 'switcher-open', open: true },
  closed: { ...base, id: 'switcher-closed', open: false },
  selected: { ...base, id: 'switcher-selected' },
  disabled: { ...base, id: 'switcher-disabled' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  // One scope is not a choice: the trigger is static and no panel opens.
  scopes: { ...base, id: 'switcher-one', scopes: SCOPES.slice(0, 1), scope: SCOPES[0] },
  'long-text': {
    ...base,
    id: 'switcher-long',
    scope: { ...SCOPES[1], name: 'Acme Industries — the Staging environment for the European region' },
    scopes: SCOPES.map((s) => ({ ...s, name: `${s.name} — the Staging environment for the European region` })),
  },
  emoji: { ...base, id: 'switcher-emoji', scope: { ...SCOPES[1], name: '✅ Acme Industries' } },
  diacritics: { ...base, id: 'switcher-diacritics', scope: { ...SCOPES[1], name: 'Ação e Comércio Ltda' } },
  rtl: { ...base, id: 'switcher-rtl', scope: { ...SCOPES[1], name: 'شركة أكمي' } },
  label: { ...base, id: 'switcher-label', label: 'Acting organisation' },
};
