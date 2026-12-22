/**
 * React bindings for the headless cores: store adapter, storage, dataSource runner,
 * key/emit plumbing and the shared width probe. No components or styling live here.
 */
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { createStore, type Core, type Emit, type PartAttrs, type Store } from './core';
import { useTranslator, type Translate } from '../../messages';

export type EmitHandler = (payload: unknown) => void;

/**
 * Read persisted values from localStorage for the given keys.
 *
 * @param keys - The storage keys to read.
 * @returns The parsed values keyed by storage key.
 */
export function readStored(keys: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of keys) {
    try {
      const raw = localStorage.getItem(k);
      if (raw !== null) out[k] = JSON.parse(raw) as unknown;
    } catch { /* absent or unparseable: the core decides what is legal */ }
  }
  return out;
}

/**
 * Write persisted values to localStorage for the given keys.
 *
 * @param keys - The storage keys to write.
 * @param values - The values to serialize by key.
 * @returns Nothing.
 */
export function writeStored(keys: readonly string[], values: Readonly<Record<string, unknown>>): void {
  for (const k of keys) {
    try {
      localStorage.setItem(k, JSON.stringify(values[k] ?? null));
    } catch { /* storage blocked: the frame still renders */ }
  }
}

export interface Binding<P, S, A> {
  store: Store<P, S, A>;
  state: S;
  attrs: PartAttrs;
  states: readonly string[];
  baseId: string;
  t: Translate;
}

/** One store per mounted instance, seeded from storage under the core's own keys. Props are pushed in after
 *  the render pass, never during it: a subscriber firing mid-render is React's "update while rendering".
 *
 * @param core - The headless core definition.
 * @param props - The component's current props.
 * @returns The store binding for this instance.
 */
export function useCore<P, S, A>(core: Core<P, S, A>, props: P): Binding<P, S, A> {
  const baseId = useId();
  const first = useRef(props);
  const t = useTranslator(core.id);
  const store = useMemo(() => {
    const stored = core.persist ? readStored(core.persistKeys(first.current)) : undefined;
    return createStore(core, first.current, { baseId, t }, stored);
  }, [core, baseId, t]);
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  useEffect(() => { store.setProps(props); });
  useEffect(() => {
    if (!core.persist) return;
    const keys = core.persistKeys(props);
    writeStored(keys, core.persist.save(state, props));
  }, [core, props, state]);
  return { store, state, attrs: store.attrs(), states: store.states(), baseId, t };
}

/** A core that owns a dataSource emits `$fetch {seq, query}`; the binding runs it and answers with the same
 *  seq, so a slow response to an older query is ignored rather than painted.
 *
 * @param store - The store whose `$fetch` emits are handled.
 * @param dataSource - The async data source, or null when none is supplied.
 * @param eager - Whether to dispatch an initial load when a data source exists.
 * @returns Nothing.
 */
export function useDataSource<P, S, A, Q, R>(
  store: Store<P, S, A>, dataSource: ((query: Q) => Promise<R>) | null | undefined, eager = true,
): void {
  const ref = useRef(dataSource);
  ref.current = dataSource;
  useEffect(() => {
    const off = store.onEmit((e: Emit) => {
      if (e.name !== '$fetch') return;
      const { seq, query } = e.payload as { seq: number; query: Q };
      const run = ref.current;
      if (!run) return;
      Promise.resolve().then(() => run(query))
        .then((result) => store.dispatch({ type: 'loaded', seq, result } as unknown as A))
        .catch((err: unknown) => store.dispatch({ type: 'failed', seq, error: err instanceof Error ? err.message : String(err) } as unknown as A));
    });
    if (eager && ref.current) store.dispatch({ type: 'load' } as unknown as A);
    return off;
  }, [store, eager]);
}

/** Page events only: the `$`-prefixed names are the binding's own wiring, never the page's.
 *
 * @param store - The store whose page emits are forwarded.
 * @param handlers - The emit handlers keyed by event name.
 * @returns Nothing.
 */
export function useEmits<P, S, A>(store: Store<P, S, A>, handlers: Readonly<Record<string, EmitHandler | undefined>>): void {
  const ref = useRef(handlers);
  ref.current = handlers;
  useEffect(() => store.onEmit((e: Emit) => {
    if (e.name.startsWith('$')) return;
    ref.current[e.name]?.(e.payload);
  }), [store]);
}

const KEY_NAMES: Readonly<Record<string, string>> = {
  ArrowDown: 'ArrowDown', ArrowUp: 'ArrowUp', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight',
  Home: 'Home', End: 'End', Enter: 'Enter', Escape: 'Escape', ' ': 'Space',
};

/**
 * Maps a DOM key to the contract's key name; undefined for unmapped keys.
 *
 * @param key - The DOM keyboard event key.
 * @returns The contract key name, or undefined.
 */
export const keyName = (key: string): string | undefined => KEY_NAMES[key];

/**
 * The resolved value of a scale token (`breakpoint.sm` -> `--breakpoint-sm`), in CSS px.
 *
 * @param el - The element whose computed style carries the token.
 * @param token - The dotted token name.
 * @param fallback - Value used when the token is missing or non-positive.
 * @returns The resolved CSS pixel value.
 */
export function tokenPx(el: Element | null, token: string | undefined, fallback: number): number {
  if (!el || !token) return fallback;
  const raw = getComputedStyle(el).getPropertyValue(`--${token.replace(/\./g, '-')}`).trim();
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** The instance's own width, measured -- never the window's: a table in a narrow column is a narrow table.
 *
 * @returns The element ref and the measured width.
 */
export function useWidth<T extends HTMLElement>(): { ref: RefObject<T | null>; width: number | undefined } {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState<number | undefined>(undefined);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setWidth(Math.round(el.getBoundingClientRect().width));
    read();
    if (typeof ResizeObserver !== 'function') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, width };
}

/** A value from the props a component holds at the time the emit fires, without rebinding the emitter.
 *
 * @param value - The latest value to hold in the ref.
 * @returns A ref whose current value tracks the argument.
 */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}
