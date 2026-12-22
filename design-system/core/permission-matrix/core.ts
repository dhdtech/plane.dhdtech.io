/**
 * permission-matrix core (§59): one role's access across many resources, held as a
 * dirty diff until Save. Select-all resolves through mixed; an inherited grant is
 * never flattened into an explicit one. Rows are permissions, columns are resources.
 * One frame at every width -- a narrow screen scrolls.
 */
import { CONTRACT_VERSION, hostStates, step, type Attrs, type Core, type Env, type Host, type PartAttrs } from '../_kit/core';

export interface Grant { resourceId: string; permission: string; state: 'granted' | 'denied' | 'inherited'; inheritedFrom: string | null }
export interface RecordRef { id: string; label: string }
export interface Option { value: string; label: string; disabled?: boolean }
/** Explicit edits keyed `resource\0permission`; true = granted. An entry exists only while it differs from the server. */
export type Draft = Readonly<Record<string, boolean>>;
export interface DiffLine { resourceId: string; permission: string; state: 'granted' | 'denied'; kind: 'added' | 'removed' | 'changed' }

export interface PMProps extends Host {
  id: string;
  role: RecordRef;
  resources: readonly RecordRef[];
  permissions: readonly Option[];
  grants: readonly Grant[];
}
export interface PMState {
  draft: Draft;
  committed: Draft;                // saved values until the page sends new grants
  focus: { row: number; col: number };
  saving: boolean;
  conflicts: readonly string[];    // draft keys whose server value moved underneath
  kept: readonly string[];         // conflicts the reader resolved as "Yours"
}
export type PMAction =
  | { type: 'move'; by: { row: number; col: number } }
  | { type: 'toggle'; resourceId: string; permission: string }
  | { type: 'resolve'; key: string; pick: 'server' | 'yours' }
  | { type: 'grantsChanged'; previous: readonly Grant[] }
  | { type: 'save' } | { type: 'saved' } | { type: 'saveFailed' } | { type: 'discard' };

const MESSAGES = {"inheritedFrom": "from {source}", "save": "Save", "discard": "Discard", "noChanges": "No changes", "changeOne": "{count} change", "changeMany": "{count} changes", "server": "Server", "yours": "Yours", "keepServer": "Keep server", "keepMine": "Keep mine", "conflict": "This grant changed in another session — choose which value stands", "allowed": "Allowed", "denied": "Denied", "empty": "No permissions", "error": "Could not load permissions."} as const;
const STATES = ['loading', 'empty', 'error', 'checked', 'mixed', 'dirty', 'saving', 'committed', 'conflicted', 'added', 'removed', 'changed', 'unchanged', 'read-only', 'disabled', 'selected'] as const;

/**
 * Build the key for one cell.
 * @param r - Resource id.
 * @param perm - Permission value.
 * @returns The cell key.
 */
export const keyOf = (r: string, perm: string): string => `${r}\u0000${perm}`;
/**
 * Find the server grant for one cell.
 * @param g - Server grants.
 * @param r - Resource id.
 * @param perm - Permission value.
 * @returns The matching server grant, or undefined.
 */
const server = (g: readonly Grant[], r: string, perm: string) => g.find((x) => x.resourceId === r && x.permission === perm);
/**
 * Report whether a grant is inherited.
 * @param x - Grant to inspect.
 * @returns True when a grant is inherited.
 */
const inherited = (x: Grant | undefined) => !!x && (x.state === 'inherited' || x.inheritedFrom !== null);
/**
 * Report whether a grant is explicitly allowed.
 * @param x - Grant to inspect.
 * @returns True when a grant is explicitly allowed.
 */
const allowed = (x: Grant | undefined) => x?.state === 'granted';

/**
 * Compute one cell's checked, unchecked or inherited state.
 * @param g - Server grants.
 * @param d - Current draft.
 * @param r - Resource id.
 * @param perm - Permission value.
 * @returns The cell state.
 */
export function cellOf(g: readonly Grant[], d: Draft, r: string, perm: string): 'checked' | 'unchecked' | 'inherited' {
  const s = server(g, r, perm);
  if (inherited(s)) return 'inherited';
  const k = keyOf(r, perm);
  return (k in d ? d[k] : allowed(s)) ? 'checked' : 'unchecked';
}
/**
 * A row's own state across its explicit cells: `mixed` is what puts the state on the frame.
 * @param g - Server grants.
 * @param d - Current draft.
 * @param cells - Cell pairs in the row.
 * @returns The row state.
 */
export function groupState(g: readonly Grant[], d: Draft, cells: readonly (readonly [string, string])[]): 'checked' | 'mixed' | 'unchecked' {
  const v = cells.map(([r, perm]) => cellOf(g, d, r, perm)).filter((x) => x !== 'inherited');
  const on = v.filter((x) => x === 'checked').length;
  return v.length && on === v.length ? 'checked' : on ? 'mixed' : 'unchecked';
}
/**
 * Only real changes, against the server value; `kept` marks a conflict re-applied over a moved value.
 * @param g - Server grants.
 * @param d - Current draft.
 * @param kept - Conflict keys resolved as yours.
 * @returns The diff lines.
 */
export const diffOf = (g: readonly Grant[], d: Draft, kept: readonly string[] = []): DiffLine[] => Object.entries(d).flatMap(([key, to]) => {
  const [resourceId, permission] = key.split('\u0000') as [string, string];
  const s = server(g, resourceId, permission);
  if (inherited(s) || allowed(s) === to) return [];
  const kind: DiffLine['kind'] = kept.includes(key) ? 'changed' : to ? 'added' : 'removed';
  return [{ resourceId, permission, state: to ? 'granted' : 'denied', kind }];
});

/**
 * Report whether the matrix is locked by its host state.
 * @param p - Matrix props.
 * @returns True when the matrix is locked by its host state.
 */
const locked = (p: PMProps) => hostStates(p, ['read-only', 'disabled', 'loading']).length > 0;
/**
 * Merge committed and draft values into the visible view.
 * @param s - Matrix state.
 * @returns The committed and draft values merged into the visible view.
 */
const view = (s: PMState) => ({ ...s.committed, ...s.draft });
/**
 * Resolve the permission and resource at one focus position.
 * @param p - Matrix props.
 * @param f - Focus row and column.
 * @returns The permission and resource at the focus position.
 */
const at = (p: PMProps, f: { row: number; col: number }) => ({ perm: p.permissions[f.row]?.value, res: p.resources[f.col]?.id });

/**
 * A cell the reader can actually operate: the roving focus never parks on one that
 * cannot take it. An inherited cell is focusable-but-not-operable, so landing on it
 * would leave the grid with no operable tab stop at all.
 * @param p - Matrix props.
 * @param s - Matrix state.
 * @param row - Permission row index.
 * @param col - Resource column index.
 * @returns Whether the cell is operable.
 */
export function operable(p: PMProps, s: PMState, row: number, col: number): boolean {
  const perm = p.permissions[row]?.value;
  const res = p.resources[col]?.id;
  if (!perm || !res || locked(p) || s.saving) return false;
  return cellOf(p.grants, view(s), res, perm) !== 'inherited';
}
/**
 * The cell the grid opens on -- the first operable one; the origin only when every cell is locked.
 * @param p - Matrix props.
 * @param s - Matrix state.
 * @returns The initial focus position.
 */
function firstOperable(p: PMProps, s: PMState): { row: number; col: number } {
  for (let row = 0; row < p.permissions.length; row += 1) {
    for (let col = 0; col < p.resources.length; col += 1) if (operable(p, s, row, col)) return { row, col };
  }
  return { row: 0, col: 0 };
}

/**
 * Per-cell attrs: the control's checked / mixed / inherited state, never a colour.
 * @param s - Matrix state.
 * @param p - Matrix props.
 * @param env - Translation and id environment.
 * @param resourceId - Resource id.
 * @param permission - Permission value.
 * @returns The cell attributes.
 */
export function cellAttrs(s: PMState, p: PMProps, env: Env, resourceId: string, permission: string): Attrs {
  const c = cellOf(p.grants, view(s), resourceId, permission);
  const k = keyOf(resourceId, permission);
  const g = server(p.grants, resourceId, permission);
  // An inherited grant keeps its inherited value.
  const on = c === 'checked' || (c === 'inherited' && g?.state !== 'denied');
  return {
    role: 'gridcell',
    'aria-checked': on ? 'true' : 'false',
    'aria-readonly': c === 'inherited' || locked(p) ? 'true' : undefined,
    'data-inherited': c === 'inherited' ? '' : undefined,
    'data-indicator': c === 'inherited' && g?.inheritedFrom ? env.t('inheritedFrom', { source: g.inheritedFrom }) : undefined,
    'data-state-word': env.t(on ? 'allowed' : 'denied'),
  };
}
/**
 * Text content per part (attrs carries attributes only).
 * @param _s - Matrix state.
 * @param p - Matrix props.
 * @param _env - Translation environment.
 * @returns Part text content.
 */
export function texts(_s: PMState, p: PMProps, _env: Env): Readonly<Record<string, string>> {
  return { header: p.role.label };
}
/** The two choices a conflicted cell stacks: the server value, then the draft. Each word says what the
 *  button KEEPS, so the reader can tell the two apart without a legend.
 * @param env - Translation environment.
 * @returns The server and yours labels.
 */
export const conflictLabels = (env: Env): readonly [string, string] => [env.t('keepServer'), env.t('keepMine')];

/**
 * Toggle one cell in the draft.
 * @param s - Matrix state.
 * @param p - Matrix props.
 * @param resourceId - Resource id.
 * @param permission - Permission value.
 * @returns The next state step after toggling the cell.
 */
function toggle(s: PMState, p: PMProps, resourceId: string, permission: string) {
  if (locked(p) || s.saving) return step(s);
  const c = cellOf(p.grants, view(s), resourceId, permission);
  if (c === 'inherited') return step(s);
  const to = c !== 'checked';
  const k = keyOf(resourceId, permission);
  const draft: Record<string, boolean> = { ...s.draft };
  if (allowed(server(p.grants, resourceId, permission)) === to) delete draft[k]; else draft[k] = to;
  const committed = { ...s.committed }; delete committed[k];
  return step({ ...s, draft, committed }, { name: 'onToggle', payload: { resourceId, permission, state: to ? 'granted' : 'denied' } });
}

export const core: Core<PMProps, PMState, PMAction> = {
  id: 'permission-matrix',
  contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: (p) => {
    const s: PMState = { draft: {}, committed: {}, focus: { row: 0, col: 0 }, saving: false, conflicts: [], kept: [] };
    return { ...s, focus: firstOperable(p, s) };
  },
  reduce(s, a, p) {
    switch (a.type) {
      case 'move': {
        if (!p.permissions.length || !p.resources.length) return step(s);
        const rows = p.permissions.length;
        const cols = p.resources.length;
        // Walk past inoperable cells so the roving tab stop lands on a usable one.
        for (let row = s.focus.row + a.by.row, col = s.focus.col + a.by.col;
          row >= 0 && row < rows && col >= 0 && col < cols;
          row += a.by.row, col += a.by.col) {
          if (operable(p, s, row, col)) return step({ ...s, focus: { row, col } });
        }
        return step(s);
      }
      case 'toggle': return toggle(s, p, a.resourceId, a.permission);
      case 'resolve': {
        if (!s.conflicts.includes(a.key)) return step(s);
        const conflicts = s.conflicts.filter((k) => k !== a.key);
        if (a.pick === 'yours') return step({ ...s, conflicts, kept: [...s.kept, a.key] });
        const draft: Record<string, boolean> = { ...s.draft }; delete draft[a.key];
        return step({ ...s, conflicts, draft });
      }
      case 'grantsChanged': {
        const moved = Object.keys(s.draft).filter((k) => {
          const [r, perm] = k.split('\u0000') as [string, string];
          return allowed(server(a.previous, r, perm)) !== allowed(server(p.grants, r, perm));
        });
        return moved.length ? step({ ...s, conflicts: [...new Set([...s.conflicts, ...moved])] }) : step(s);
      }
      case 'save': {
        const diff = diffOf(p.grants, s.draft, s.kept);
        if (!diff.length || s.saving || s.conflicts.length || locked(p)) return step(s);
        return step({ ...s, saving: true }, { name: 'onSave', payload: diff.map(({ resourceId, permission, state }) => ({ resourceId, permission, state })) });
      }
      case 'saved': return s.saving ? step({ ...s, saving: false, committed: { ...s.committed, ...s.draft }, draft: {}, kept: [] }) : step(s);
      case 'saveFailed': return s.saving ? step({ ...s, saving: false }) : step(s);
      case 'discard': return step({ ...s, draft: {}, conflicts: [], kept: [] }, { name: 'onDiscard' });
    }
  },
  states(s, p) {
    const out = hostStates(p, STATES);
    if (!p.resources.length || !p.permissions.length) out.push('empty');
    const v = view(s);
    const cells = p.resources.flatMap((r) => p.permissions.map((o) => [r.id, o.value] as const));
    if (cells.some(([r, perm]) => cellOf(p.grants, v, r, perm) === 'checked')) out.push('checked');
    if (p.permissions.some((o) => groupState(p.grants, v, p.resources.map((r) => [r.id, o.value] as const)) === 'mixed')) out.push('mixed');
    const d = diffOf(p.grants, s.draft, s.kept);
    if (d.length) out.push('dirty', ...d.map((x) => x.kind));
    else out.push('unchanged');
    if (s.saving) out.push('saving');
    if (Object.keys(s.committed).length) out.push('committed');
    if (s.conflicts.length) out.push('conflicted');
    // The roving focus always sits on one cell.
    if (cells.length) out.push('selected');
    return [...new Set(out)];
  },
  keyboard: {
    ArrowUp: () => ({ type: 'move', by: { row: -1, col: 0 } }),
    ArrowDown: () => ({ type: 'move', by: { row: 1, col: 0 } }),
    ArrowLeft: () => ({ type: 'move', by: { row: 0, col: -1 } }),
    ArrowRight: () => ({ type: 'move', by: { row: 0, col: 1 } }),
    Space: (s, p) => { const { perm, res } = at(p, s.focus); return perm && res ? { type: 'toggle', resourceId: res, permission: perm } : null; },
    Enter: (s, p) => {
      const { perm, res } = at(p, s.focus);
      if (!perm || !res) return null;
      const k = keyOf(res, perm);
      return s.conflicts.includes(k) ? { type: 'resolve', key: k, pick: 'yours' } : { type: 'toggle', resourceId: res, permission: perm };
    },
  },
  attrs(s, p, env) {
    const st = core.states(s, p);
    const flag = (on: boolean) => (on ? undefined : true);
    const { perm, res } = at(p, s.focus);
    return {
      root: { role: 'grid', 'aria-labelledby': `${env.baseId}-header`, 'data-state': st.join(' '), 'data-frame': 'grid', 'aria-readonly': locked(p) ? 'true' : undefined },
      header: { id: `${env.baseId}-header` },
      ...(perm && res ? { cell: cellAttrs(s, p, env, res, perm) } : {}),
      footer: { 'aria-busy': s.saving ? 'true' : undefined },
      empty: { hidden: flag(!st.includes('empty')), role: 'status' },
      error: { hidden: flag(!st.includes('error')), role: 'alert' },
      skeleton: { hidden: flag(!st.includes('loading')), 'aria-hidden': 'true' },
    } satisfies PartAttrs;
  },
  // Nothing is persisted between visits; the old view filter went with the chrome.
  persistKeys: () => [],
};
