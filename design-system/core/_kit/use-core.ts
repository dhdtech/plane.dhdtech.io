/**
 * React binding over a headless core (`core/_kit/core.ts`).
 *
 * The core owns every rule; this file owns only the wiring: one store per instance, the
 * persisted draft, and every emit routed to the prop of the same name. Attributes are
 * recomputed from this render's props, never read off the store, so a prop change reaches
 * the screen in the same pass. The store is created once and never re-created on a record
 * change, preserving the contract's per-record in-progress draft.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useSyncExternalStore } from 'react';
import { createStore, type Core, type Emit, type Env, type PartAttrs, type Store } from './core';
import { useTranslator } from '../../messages';

export type EmitSink = (emit: Emit) => void;

/**
 * Read persisted draft state; a blocked store is not an error.
 *
 * @param core - The component core.
 * @param props - Current component props.
 * @returns Stored values, or undefined when none are readable.
 */
function readStored<P, S, A>(core: Core<P, S, A>, props: P): Record<string, unknown> | undefined {
  if (!core.persist) return undefined;
  try {
    const out: Record<string, unknown> = {};
    for (const key of core.persistKeys(props)) {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) out[key] = JSON.parse(raw) as unknown;
    }
    return Object.keys(out).length > 0 ? out : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Persist draft state; a null value retires the key.
 *
 * @param core - The component core.
 * @param props - Current component props.
 * @param state - Current component state.
 * @returns Nothing.
 */
function writeStored<P, S, A>(core: Core<P, S, A>, props: P, state: S): void {
  if (!core.persist) return;
  try {
    const saved = core.persist.save(state, props);
    for (const [key, value] of Object.entries(saved)) {
      if (value === null || value === undefined) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    /* a blocked store is not an error */
  }
}

/**
 * A declared breakpoint, read as a media query. The phone and wide frames of a component are different
 * TREES, not one tree with half of it hidden: a hidden copy is a second set of controls in the DOM that
 * a keyboard or a screen reader can still reach, and the contract counts controls.
 *
 * @param query - The CSS media query string.
 * @returns Whether the media query currently matches.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback((onChange: () => void) => {
    const list = window.matchMedia(query);
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }, [query]);
  const read = useCallback(() => window.matchMedia(query).matches, [query]);
  return useSyncExternalStore(subscribe, read, () => false);
}

/**
 * A declared breakpoint token's resolved value (`breakpoint.md` -> `--breakpoint-md`), as the stylesheet
 * states it, so a JS media query and the `md:` utilities fold on ONE value. The token wins; the literal
 * is only the fallback for a document that has not resolved it yet.
 *
 * @param token - The breakpoint token name.
 * @param fallback - Value returned when the token is not resolved.
 * @returns The breakpoint value in pixels or the fallback.
 */
export function breakpointValue(token: 'sm' | 'md' | 'lg' | 'xl' | '2xl', fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(`--breakpoint-${token}`).trim() || fallback;
}

export interface Binding<P, S, A> {
  state: S;
  props: P;
  attrs: PartAttrs;
  states: readonly string[];
  env: Env;
  dispatch: (action: A) => void;
  press: (key: string) => boolean;
}

/**
 * Bind a headless component core to React state, refs and effects.
 *
 * @param core - The component core definition.
 * @param props - Current component props.
 * @param onEmit - Callback for emitted events.
 * @returns The rendered state, attrs and dispatchers.
 */
export function useCore<P, S, A>(core: Core<P, S, A>, props: P, onEmit: EmitSink): Binding<P, S, A> {
  const baseId = useId();
  const t = useTranslator(core.id);
  const env = useMemo<Env>(() => ({ baseId, t }), [baseId, t]);

  const storeRef = useRef<Store<P, S, A> | null>(null);
  if (storeRef.current === null) storeRef.current = createStore(core, props, env, readStored(core, props));
  const store = storeRef.current;

  const state = useSyncExternalStore(store.subscribe, store.get, store.get);

  const sink = useRef(onEmit);
  sink.current = onEmit;
  useEffect(() => store.onEmit((emit) => sink.current(emit)), [store]);
  // After the pass, so next event dispatch reduces against this render's props.
  useEffect(() => {
    store.setProps(props);
  });
  useEffect(() => {
    writeStored(core, props, state);
  }, [core, props, state]);

  const dispatch = useCallback((action: A) => store.dispatch(action), [store]);
  const press = useCallback((key: string) => store.key(key), [store]);

  return { state, props, attrs: core.attrs(state, props, env), states: core.states(state, props), env, dispatch, press };
}
