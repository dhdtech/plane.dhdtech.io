/** The React binding for a headless core, shared by every component that uses `createStore()`. */
import { useEffect, useReducer, useRef } from 'react';
import { createStore, type Core, type Emit, type Env, type Store } from './core';

/**
 * Parse a stored JSON payload.
 *
 * @param raw - The raw JSON string or null.
 * @returns The parsed value, or undefined when absent or corrupt.
 */
const parse = (raw: string | null): unknown => {
  if (raw === null) return undefined;
  try { return JSON.parse(raw); } catch { return undefined; } // corrupt -> undefined
};
/**
 * Read one persisted key, JSON-decoded. Storage blocked or corrupt reads as "nothing stored".
 *
 * @param key - The storage key.
 * @returns The stored value, or undefined.
 */
export const readKey = (key: string): unknown => {
  try { return parse(localStorage.getItem(key)); } catch { return undefined; }
};
/**
 * Write one persisted key as JSON.
 *
 * @param key - The storage key.
 * @param value - The value to store.
 */
export const writeKey = (key: string, value: unknown): void => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* no storage */ }
};
/**
 * Remove one persisted key.
 *
 * @param key - The storage key.
 */
export const clearKey = (key: string): void => {
  try { localStorage.removeItem(key); } catch { /* storage blocked */ }
};

/**
 * Every key this instance declares, read before the first render, so a restored set is in the FIRST
 * state the component renders. Undefined when nothing was stored: the kit skips restore() entirely on
 * an absent payload, and handing it an empty object instead lets a core that always overwrites a key
 * (agent-trace's expanded set) wipe the default the init() just computed.
 *
 * @param core - The headless core.
 * @param props - The current props.
 * @returns The persisted keys map, or undefined when nothing was stored.
 */
export function loadStored<P, S, A>(core: Core<P, S, A>, props: P): Record<string, unknown> | undefined {
  const out: Record<string, unknown> = {};
  let any = false;
  for (const key of core.persistKeys(props)) {
    const v = readKey(key);
    if (v !== undefined) { out[key] = v; any = true; }
  }
  return any ? out : undefined;
}

/**
 * Bind a core to React. The store is created once, per instance; props are pushed into it after every
 * render (the kit notifies nobody when a set of props leaves states and attrs identical, so this cannot
 * loop), and a reducer bump re-renders on every state change the core makes.
 *
 * @param core - The headless core to bind.
 * @param props - The current props.
 * @param env - The environment context.
 * @param onEmit - Optional handler for emitted events.
 * @returns The bound store.
 */
export function useCore<P extends object, S, A>(
  core: Core<P, S, A>, props: P, env: Env, onEmit?: (e: Emit) => void,
): Store<P, S, A> {
  const emitRef = useRef(onEmit);
  emitRef.current = onEmit;
  const ref = useRef<Store<P, S, A> | null>(null);
  if (ref.current === null) ref.current = createStore(core, props, env, loadStored(core, props));
  const store = ref.current;
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => store.subscribe(bump), [store]);
  useEffect(() => store.onEmit((e) => emitRef.current?.(e)), [store]);
  useEffect(() => { store.setProps(props); });
  return store;
}
