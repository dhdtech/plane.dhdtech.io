/** Tenant switcher core: a menu variant that adds acting scope and risk state. */
import { CONTRACT_VERSION, step, storageKey, type Attrs, type Core, type Env, type PartAttrs } from '../_kit/core';
import type { TenantScope } from '../../types';

const MESSAGES = { staging: 'STAGING', sandbox: 'SANDBOX', training: 'TRAINING' } as const;

export interface TSProps {
  /** The instance key of the persisted last scope (`ui:tenant:last:<instance id>`). */
  id: string;
  /** The acting scope: one value the app shell holds, changed only by this component's `onScopeChange`. */
  scope: TenantScope;
  /** The granted set. A scope absent from it is never listed, even when the stored key names it. */
  scopes: readonly TenantScope[];
  label?: string | null;
  marker?: boolean;
  /** Controlled: the page may open or close the panel. */
  open?: boolean;
}
export interface TSState {
  open: boolean;
  /** The index of the scope the keyboard is on, -1 for none. */
  active: number;
  /** The acting scope's id. */
  scopeId: string;
}
export type TSAction =
  | { type: 'open' } | { type: 'close' } | { type: 'toggle' } | { type: 'move'; by: 1 | -1 }
  | { type: 'first' } | { type: 'last' } | { type: 'hover'; index: number } | { type: 'choose'; index?: number }
  /** The shell handed down a new acting scope: it wins, because the shell is the one value's owner. */
  | { type: 'scope'; id: string };

/**
 * Return the granted scopes list.
 *
 * @param p - Tenant switcher props.
 * @returns Granted scopes.
 */
const scopesOf = (p: TSProps): readonly TenantScope[] => p.scopes ?? [];
/**
 * Report whether more than one scope is available to choose from.
 *
 * @param p - Tenant switcher props.
 * @returns True when switchable.
 */
export const switchable = (p: TSProps): boolean => scopesOf(p).length > 1;
/**
 * Report whether a scope is present and not disabled.
 *
 * @param scope - Scope to check.
 * @returns True when enabled.
 */
const enabled = (scope: TenantScope | undefined): boolean => Boolean(scope) && scope!.disabled !== true;
/**
 * Find the index of a scope by id.
 *
 * @param p - Tenant switcher props.
 * @param id - Scope id.
 * @returns Index, or -1 when absent.
 */
export const indexOfScope = (p: TSProps, id: string): number => scopesOf(p).findIndex((s) => s.id === id);
/**
 * Compute the environment marker word for the current scope.
 *
 * @param p - Tenant switcher props.
 * @param env - Component environment.
 * @returns Marker word, or null in production.
 */
export const markerWord = (p: TSProps, env: Env): string | null => {
  if (p.marker === false || p.scope.environment === 'production') return null;
  return env.t(p.scope.environment);
};
/**
 * Find the index of the first enabled scope.
 *
 * @param p - Tenant switcher props.
 * @returns Index, or -1 when none.
 */
const firstEnabled = (p: TSProps): number => scopesOf(p).findIndex(enabled);
/**
 * Find the index of the last enabled scope.
 *
 * @param p - Tenant switcher props.
 * @returns Index, or -1 when none.
 */
function lastEnabled(p: TSProps): number {
  const list = scopesOf(p);
  for (let i = list.length - 1; i >= 0; i--) if (enabled(list[i])) return i;
  return -1;
}
/**
 * Step keyboard focus to the next enabled scope, skipping disabled ones.
 *
 * @param list - Granted scopes.
 * @param from - Starting index.
 * @param by - Direction step.
 * @returns Next enabled index.
 */
export function stepIndex(list: readonly TenantScope[], from: number, by: 1 | -1): number {
  const n = list.length;
  if (n === 0) return -1;
  for (let i = 1; i <= n; i++) {
    const k = (((from + by * i) % n) + n) % n;
    if (enabled(list[k])) return k;
  }
  return from;
}

/**
 * Close the panel and emit the open-change event when it was open.
 *
 * @param s - Tenant switcher state.
 * @param p - Tenant switcher props.
 * @returns Next state.
 */
function close(s: TSState, p: TSProps) {
  return s.open ? step({ ...s, open: false, active: -1 }, { name: 'onOpenChange', payload: false }) : step(s);
}

export const core: Core<TSProps, TSState, TSAction> = {
  id: 'tenant-switcher', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => {
    const open = Boolean(p.open) && switchable(p);
    // An already-open panel enters at the first item, like a trigger-opened one.
    return { open, active: open ? firstEnabled(p) : -1, scopeId: p.scope?.id ?? '' };
  },
  reduce(s, a, p) {
    switch (a.type) {
      case 'open': {
        if (!switchable(p) || s.open) return step(s);
        // focus.entry: the first item, whatever the acting scope is.
        return step({ ...s, open: true, active: firstEnabled(p) }, { name: 'onOpenChange', payload: true });
      }
      case 'close': return switchable(p) ? close(s, p) : step(s);
      case 'toggle': return core.reduce(s, s.open ? { type: 'close' } : { type: 'open' }, p);
      case 'move': return s.open ? step({ ...s, active: stepIndex(scopesOf(p), s.active, a.by) }) : core.reduce(s, { type: 'open' }, p);
      case 'first': return s.open ? step({ ...s, active: firstEnabled(p) }) : step(s);
      case 'last': return s.open ? step({ ...s, active: lastEnabled(p) }) : step(s);
      case 'hover': {
        const scope = scopesOf(p)[a.index];
        return s.open && enabled(scope) ? step({ ...s, active: a.index }) : step(s);
      }
      case 'scope':
        return indexOfScope(p, a.id) >= 0 && a.id !== s.scopeId ? step({ ...s, scopeId: a.id, active: -1 }) : step(s);
      case 'choose': {
        const index = a.index ?? s.active;
        const scope = scopesOf(p)[index];
        if (!s.open || !enabled(scope)) return step(s);
        const next = { ...s, scopeId: scope!.id, open: false, active: -1 };
        return scope!.id === s.scopeId
          ? step(next, { name: 'onOpenChange', payload: false })
          : step(next, { name: 'onScopeChange', payload: scope }, { name: 'onOpenChange', payload: false });
      }
    }
  },
  states: (s) => (s.open ? ['open'] : ['closed']),
  keyboard: {
    ArrowDown: (s) => (s.open ? { type: 'move', by: 1 } : { type: 'open' }),
    ArrowUp: (s) => (s.open ? { type: 'move', by: -1 } : null),
    Enter: (s) => (s.open ? { type: 'choose' } : { type: 'open' }),
    Space: (s) => (s.open ? { type: 'choose' } : { type: 'open' }),
    Home: (s) => (s.open ? { type: 'first' } : null),
    End: (s) => (s.open ? { type: 'last' } : null),
    Escape: (s) => (s.open ? { type: 'close' } : null),
  },
  attrs(s, p, env): PartAttrs {
    const panelId = `${env.baseId}-panel`;
    const triggerId = `${env.baseId}-trigger`;
    const word = markerWord(p, env);
    const list = scopesOf(p);
    const static_ = !switchable(p);
    return {
      root: { 'data-state': core.states(s, p).join(' ') },
      trigger: {
        id: triggerId, type: 'button', 'aria-label': p.label ?? p.scope?.name ?? '',
        'data-static': static_ ? '' : undefined,
        // Static chrome has no menu: no popup and nothing to expand.
        'aria-haspopup': static_ ? undefined : 'menu',
        'aria-expanded': static_ ? undefined : s.open ? 'true' : 'false',
        'aria-controls': static_ ? undefined : panelId,
      },
      panel: {
        id: panelId, role: static_ ? undefined : 'menu', hidden: s.open && !static_ ? undefined : true,
        'aria-labelledby': static_ ? undefined : triggerId,
        'aria-activedescendant': s.open && s.active >= 0 ? `${env.baseId}-item-${s.active}` : undefined,
      },
      // Marker is text plus glyph; production omits it, and that absence is the signal.
      state: { hidden: word === null, 'data-environment': word === null ? undefined : p.scope.environment },
      icon: { 'aria-hidden': 'true', focusable: 'false' },
      separator: { role: 'separator' },
      label: {},
    };
  },
  persistKeys: (p) => [storageKey('ui:tenant:last:<instance id>', p.id)],
  persist: {
    save: (s, p) => ({ [core.persistKeys(p)[0]!]: s.scopeId }),
    restore: (s, p, stored) => {
      const key = core.persistKeys(p)[0]!;
      const id = stored[key];
      // A stored scope the granted set does not contain is dropped, never guessed.
      return typeof id === 'string' && indexOfScope(p, id) >= 0 ? { ...s, scopeId: id, active: -1 } : s;
    },
  },
};

/**
 * Compute per-item attributes for a scope row.
 *
 * @param s - Tenant switcher state.
 * @param p - Tenant switcher props.
 * @param env - Component environment.
 * @param index - Scope row index.
 * @returns Item attributes.
 */
export function itemAttrs(s: TSState, p: TSProps, env: Env, index: number): Attrs {
  const scope = scopesOf(p)[index];
  if (!scope) return {};
  const on = scope.id === s.scopeId;
  const barred = scope.disabled === true;
  return {
    id: `${env.baseId}-item-${index}`,
    role: 'menuitemradio',
    'aria-checked': on ? 'true' : 'false',
    'aria-disabled': barred ? 'true' : undefined,
    // Risk is announced in the accessible name; never colour alone.
    'aria-label': `${scope.name}, ${scope.environment}, ${scope.riskState}`,
    'data-state': barred ? 'disabled' : on ? 'selected' : undefined,
    'data-active': s.active === index ? 'true' : undefined,
    // Barred rows omit data-risk; enabled rows carry it to avoid colour conflicts.
    'data-risk': barred ? undefined : scope.riskState,
  };
}
