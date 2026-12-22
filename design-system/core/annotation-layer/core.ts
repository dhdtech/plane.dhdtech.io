/**
 * Headless core for the annotation layer: selection, draft, resolve state and ARIA attrs.
 */
import { CONTRACT_VERSION, step, storageKey, type Attrs, type Core, type Env } from '../_kit/core';

const MESSAGES = { readOnly: 'Read-only', commit: 'Save', discard: 'Discard', count: '{count} annotations', create: 'Add annotation', showResolved: 'Show resolved', close: 'Close' } as const;

export interface AnnotationAnchor { page: number; rect: { x: number; y: number; width: number; height: number }; quote: string | null; prefix: string | null; suffix: string | null }
export interface Annotation { id: string; anchor: AnnotationAnchor; author: string; body: string; createdAt: string; state: 'open' | 'resolved'; unread: boolean; replies: readonly unknown[] }
/** `pages`: the text of each rendered page of the composed pdf-preview, from the binding; null until the document renders. */
export interface ALProps { id: string; src: string; annotations: readonly Annotation[]; selectedId: string | null; readOnly: boolean; showResolved: boolean; pages: readonly string[] | null }
/** `selected` is the annotation the inspector is open on; `focus` the marker holding keyboard focus; `read` the ids opened this session. */
export interface ALState { selected: string | null; focus: string | null; draft: AnnotationAnchor | null; showResolved: boolean; read: string[] }
export type ALAction =
  | { type: 'focus'; id: string } | { type: 'select'; id: string } | { type: 'close' } | { type: 'step'; by: 1 | -1 }
  | { type: 'startDraft'; anchor: AnnotationAnchor } | { type: 'commitDraft' } | { type: 'discard' }
  | { type: 'reply'; body: string } | { type: 'resolve'; id: string } | { type: 'toggleResolved' };

/**
 * Build the storage key for the showResolved preference.
 *
 * @param p - The component props.
 * @returns The storage key for this document.
 */
const key = (p: ALProps) => storageKey('ui:annotation:showResolved:<view id>', p.id);
/**
 * Page, then top, then left — document order.
 *
 * @param a - First anchor.
 * @param b - Second anchor.
 * @returns Negative, zero or positive as a sorts before or after b.
 */
export const anchorOrder = (a: AnnotationAnchor, b: AnnotationAnchor): number => a.page - b.page || a.rect.y - b.rect.y || a.rect.x - b.rect.x;
/**
 * Whether an annotation's page is past the document or its quote is missing.
 *
 * @param a - The annotation.
 * @param pages - Rendered page texts, or null.
 * @returns True when the annotation can no longer be anchored.
 */
export function isStale(a: Annotation, pages: readonly string[] | null): boolean {
  if (pages === null) return false;
  const text = pages[a.anchor.page - 1];
  return text === undefined || (a.anchor.quote !== null && !text.includes(a.anchor.quote));
}
/**
 * What the pane lays over the document: nothing before it renders; resolved only when shown.
 *
 * @param s - Current state.
 * @param p - Current props.
 * @returns The annotations to display in document order.
 */
export const visible = (s: ALState, p: ALProps): Annotation[] =>
  p.pages === null ? [] : p.annotations.filter((a) => s.showResolved || a.state !== 'resolved').sort((x, y) => anchorOrder(x.anchor, y.anchor));
/**
 * Look up an annotation by id.
 *
 * @param p - Current props.
 * @param id - Annotation id, or null.
 * @returns The annotation, or null.
 */
const find = (p: ALProps, id: string | null) => p.annotations.find((a) => a.id === id) ?? null;
/**
 * Whether an annotation is unread in the current state.
 *
 * @param s - Current state.
 * @param a - The annotation.
 * @returns True when it is unread and not opened this session.
 */
const unread = (s: ALState, a: Annotation) => a.unread && !s.read.includes(a.id);
/**
 * Select an annotation, reusing the read list when the id was seen.
 *
 * @param s - Current state.
 * @param id - Annotation id to open.
 * @returns The next state and emit step.
 */
function open(s: ALState, id: string) {
  return step({ ...s, selected: id, focus: id, read: s.read.includes(id) ? s.read : [...s.read, id] }, { name: 'onSelect', payload: id });
}

/**
 * Build the ARIA and state attributes for one annotation marker.
 *
 * @param s - Current state.
 * @param p - Current props.
 * @param id - Marker annotation id.
 * @returns The marker attribute map.
 */
export function markerAttrs(s: ALState, p: ALProps, id: string): Attrs {
  const a = find(p, id);
  if (!a) return {};
  const state = [s.selected === id ? 'selected' : '', a.state === 'resolved' ? 'resolved' : '', unread(s, a) ? 'unread' : '', isStale(a, p.pages) ? 'stale' : '', p.readOnly ? 'read-only' : ''];
  return {
    'data-state': state.filter(Boolean).join(' ') || undefined,
    'aria-expanded': s.selected === id ? 'true' : 'false',
    'aria-controls': s.selected === id ? 'inspector' : undefined,
    draggable: p.readOnly ? undefined : 'true',
    'data-rect': `${a.anchor.rect.x},${a.anchor.rect.y},${a.anchor.rect.width},${a.anchor.rect.height}`,
  };
}

export const core: Core<ALProps, ALState, ALAction> = {
  id: 'annotation-layer', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: (p) => {
    const sel = find(p, p.selectedId)?.id ?? null;
    return { selected: sel, focus: sel, draft: null, showResolved: p.showResolved, read: sel ? [sel] : [] };
  },
  reduce(s, a, p) {
    switch (a.type) {
      case 'focus': return step(find(p, a.id) ? { ...s, focus: a.id } : s);
      case 'select': return find(p, a.id) ? open(s, a.id) : step(s);
      case 'close': return step({ ...s, selected: null, focus: s.selected ?? s.focus });
      case 'step': {
        const list = visible(s, p); const i = list.findIndex((x) => x.id === s.selected);
        const next = i < 0 ? undefined : list[i + a.by];
        return next ? open(s, next.id) : step(s);
      }
      case 'startDraft': return step(p.readOnly ? s : { ...s, draft: a.anchor });
      case 'commitDraft': return !s.draft || p.readOnly ? step(s) : step({ ...s, draft: null }, { name: 'onCreate', payload: s.draft });
      case 'discard': return step({ ...s, draft: null });
      case 'reply': {
        const body = a.body.trim();
        return !s.selected || !body || p.readOnly ? step(s) : step(s, { name: 'onReply', payload: { id: s.selected, body } });
      }
      case 'resolve': {
        const x = find(p, a.id);
        return !x || x.state === 'resolved' || p.readOnly ? step(s) : step(s, { name: 'onResolve', payload: x.id });
      }
      case 'toggleResolved': return step({ ...s, showResolved: !s.showResolved });
    }
  },
  states(s, p) {
    const out = new Set<string>();
    const shown = visible(s, p);
    if (s.selected) out.add('selected');
    if (s.draft) out.add('draft');
    if (p.readOnly) out.add('read-only');
    if (shown.some((a) => a.state === 'resolved')) out.add('resolved');
    if (shown.some((a) => unread(s, a))) out.add('unread');
    if (shown.some((a) => isStale(a, p.pages))) out.add('stale');
    return [...out];
  },
  keyboard: {
    Enter: (s) => (s.focus && s.selected !== s.focus ? { type: 'select', id: s.focus } : null),
    Space: (s) => (s.focus && s.selected !== s.focus ? { type: 'select', id: s.focus } : null),
    Escape: (s) => (s.draft ? { type: 'discard' } : s.selected ? { type: 'close' } : null),
    ArrowDown: (s) => (s.selected ? { type: 'step', by: 1 } : null),
    ArrowUp: (s) => (s.selected ? { type: 'step', by: -1 } : null),
  },
  attrs(s, p, env: Env) {
    const target = s.selected ?? s.focus;
    return {
      root: { 'data-state': core.states(s, p).join(' ') },
      pane: { role: 'region', 'aria-busy': p.pages === null ? 'true' : undefined, 'aria-readonly': p.readOnly ? 'true' : undefined },
      toolbar: { role: 'toolbar' },
      badge: { 'aria-label': env.t('count', { count: p.annotations.length }) },
      ...(target ? { marker: markerAttrs(s, p, target) } : {}),
      ...(s.selected ? { inspector: { role: 'dialog', 'aria-modal': 'false' }, close: { 'aria-label': env.t('close') } } : {}),
      ...(p.readOnly ? {} : { 'draft-control': { 'aria-label': env.t(s.draft ? 'commit' : 'create') } }),
    };
  },
  persistKeys: (p) => [key(p)],
  persist: {
    save: (s, p) => ({ [key(p)]: s.showResolved }),
    restore: (s, p, stored) => { const v = stored[key(p)]; return typeof v === 'boolean' ? { ...s, showResolved: v } : s; },
  },
};
