/**
 * Headless core kit: plain TypeScript with no framework, styling, or DOM.
 * A core is a pure reducer; bindings wrap createStore and never re-implement logic.
 */

export const CONTRACT_VERSION = 29;   // matches contract.json; guarded by tests

export type Translate = (key: string, vars?: Readonly<Record<string, string | number>>) => string;
// Booleans work for HTML boolean attributes; React removes empty-string attributes.
export type Attrs = Readonly<Record<string, string | boolean | undefined>>;
export type PartAttrs = Readonly<Record<string, Attrs>>;

export interface Emit { readonly name: string; readonly payload?: unknown }
export interface Step<S> { readonly state: S; readonly emit: readonly Emit[] }
/** What only the binding knows: a stable id prefix for this instance and the translator. */
export interface Env { readonly baseId: string; readonly t: Translate }

export interface Persist<P, S> {
  /** key -> JSON-safe value, for every key persistKeys(props) returns. */
  save(state: S, props: P): Readonly<Record<string, unknown>>;
  /** Validate what was read back (anything may be in storage) and merge it; invalid values are ignored. */
  restore(state: S, props: P, stored: Readonly<Record<string, unknown>>): S;
}

export interface Core<P, S, A> {
  readonly id: string;
  readonly contractVersion: number;
  /** Equals contract.json messages[id], key for key. */
  readonly messages: Readonly<Record<string, string>>;
  init(props: P): S;
  reduce(state: S, action: A, props: P): Step<S>;
  /** The contract states this state is in; never a name the contract does not declare. */
  states(state: S, props: P): readonly string[];
  /** Keyed by the contract's key names ('ArrowDown', 'Mod+Enter', '+'); Tab is native and never mapped. */
  readonly keyboard: Readonly<Record<string, (state: S, props: P) => A | null>>;
  /** a11y + data-state attributes per contract part name. */
  attrs(state: S, props: P, env: Env): PartAttrs;
  /** One key per contract `keys` template, filled from props, in contract order. */
  persistKeys(props: P): readonly string[];
  readonly persist?: Persist<P, S>;
}

/**
 * Creates a state step with the given emissions.
 * @param state - the next state.
 * @param emit - events emitted by the step.
 * @returns the state and emitted events.
 */
export const step = <S>(state: S, ...emit: Emit[]): Step<S> => ({ state, emit });

/**
 * Runs a sequence of actions through a core and collects emitted events.
 * @param core - the headless core.
 * @param props - the core props.
 * @param actions - the actions to reduce in order.
 * @param from - optional starting state.
 * @returns the final state and all emitted events.
 */
export function run<P, S, A>(core: Core<P, S, A>, props: P, actions: readonly A[], from?: S): { state: S; emitted: Emit[] } {
  let state = from ?? core.init(props);
  const emitted: Emit[] = [];
  for (const a of actions) {
    const r = core.reduce(state, a, props);
    state = r.state;
    emitted.push(...r.emit);
  }
  return { state, emitted };
}

/**
 * Handles a keyboard key through the core keyboard map.
 * @param core - the headless core.
 * @param props - the core props.
 * @param key - the keyboard key name.
 * @param from - the starting state.
 * @returns the resulting state and emitted events.
 */
export function press<P, S, A>(core: Core<P, S, A>, props: P, key: string, from: S): { state: S; emitted: Emit[] } {
  const handler = core.keyboard[key];
  const action = handler ? handler(from, props) : null;
  return action === null ? { state: from, emitted: [] } : run(core, props, [action], from);
}

export interface Store<P, S, A> {
  get(): S;
  props(): P;
  attrs(): PartAttrs;
  states(): readonly string[];
  dispatch(action: A): void;
  key(name: string): boolean;          // true when handled; binding prevents default
  setProps(next: P): void;
  subscribe(fn: () => void): () => void;
  onEmit(fn: (e: Emit) => void): () => void;
}

/**
 * Creates a live store around a headless core, with restored state and subscriptions.
 * @param core - the headless core.
 * @param initialProps - the initial props.
 * @param env - the binding environment with id prefix and translator.
 * @param stored - optional persisted values read from storage.
 * @returns the store instance.
 */
export function createStore<P, S, A>(core: Core<P, S, A>, initialProps: P, env: Env, stored?: Readonly<Record<string, unknown>>): Store<P, S, A> {
  let props = initialProps;
  // restore() validates storage read under persistKeys into init() before first render.
  const first = core.init(props);
  let state = core.persist && stored ? core.persist.restore(first, props, stored) : first;
  const subs = new Set<() => void>();
  const emits = new Set<(e: Emit) => void>();
  // Notify only when states or attrs change; fresh props each render must not notify.
  const observed = (): string => JSON.stringify([core.states(state, props), core.attrs(state, props, env)]);
  let seen = observed();
  const apply = (r: Step<S>) => {
    const changed = r.state !== state;
    state = r.state;
    if (changed) { seen = observed(); subs.forEach((fn) => fn()); }
    r.emit.forEach((e) => emits.forEach((fn) => fn(e)));
  };
  return {
    get: () => state,
    props: () => props,
    attrs: () => core.attrs(state, props, env),
    states: () => core.states(state, props),
    dispatch: (a) => apply(core.reduce(state, a, props)),
    key: (name) => {
      const h = core.keyboard[name];
      const a = h ? h(state, props) : null;
      if (a === null) return false;
      apply(core.reduce(state, a, props));
      return true;
    },
    setProps: (next) => {
      props = next;
      const now = observed();
      if (now === seen) return;
      seen = now;
      subs.forEach((fn) => fn());
    },
    subscribe: (fn) => { subs.add(fn); return () => { subs.delete(fn); }; },
    onEmit: (fn) => { emits.add(fn); return () => { emits.delete(fn); }; },
  };
}

/** Contract states the core cannot derive from its props (loading, error, stale, filtered): the binding reports them. */
export interface Host { readonly status?: readonly string[] | undefined }
/**
 * Filters binding-reported states to those declared by the contract.
 * @param p - the host state carrier.
 * @param declared - the contract-declared states.
 * @returns the declared states currently active.
 */
export const hostStates = (p: Host, declared: readonly string[]): string[] => (p.status ?? []).filter((x) => declared.includes(x));

/** One request lifecycle for every core that owns a dataSource. The core emits '$fetch' with a sequence
 *  number; the binding calls dataSource(query, signal) and dispatches the result with the same seq.
 *  A response to an older request is ignored, so a slow page never overwrites a newer one. */
export interface Fetch<Q, R> { readonly seq: number; readonly query: Q | null; readonly result: R | null; readonly error: string | null; readonly loading: boolean }
/**
 * Creates the initial idle fetch state.
 * @returns the initial fetch state.
 */
export const fetchInit = <Q, R>(): Fetch<Q, R> => ({ seq: 0, query: null, result: null, error: null, loading: false });
/**
 * Starts a new fetch lifecycle with an incremented sequence number.
 * @param f - the current fetch state.
 * @param query - the query to fetch.
 * @returns the next fetch state and the fetch event.
 */
export function fetchStart<Q, R>(f: Fetch<Q, R>, query: Q): { fetch: Fetch<Q, R>; emit: Emit } {
  const seq = f.seq + 1;
  return { fetch: { ...f, seq, query, loading: true, error: null }, emit: { name: '$fetch', payload: { seq, query } } };
}
/**
 * Applies a completed fetch result when its sequence is still current.
 * @param f - the current fetch state.
 * @param seq - the request sequence number.
 * @param result - the fetched result.
 * @returns the updated fetch state.
 */
export const fetchDone = <Q, R>(f: Fetch<Q, R>, seq: number, result: R): Fetch<Q, R> =>
  seq !== f.seq ? f : { ...f, result, loading: false, error: null };
/**
 * Applies a failed fetch when its sequence is still current.
 * @param f - the current fetch state.
 * @param seq - the request sequence number.
 * @param error - the error message.
 * @returns the updated fetch state.
 */
export const fetchFail = <Q, R>(f: Fetch<Q, R>, seq: number, error: string): Fetch<Q, R> =>
  seq !== f.seq ? f : { ...f, loading: false, error };

/**
 * Fill a contract `keys` template ('ui:kanban:collapsed:<board id>') with its value.
 * @param template - the contract key template.
 * @param value - the value substituted into the template placeholder.
 * @returns the resolved storage key.
 */
export function storageKey(template: string, value: string | number | null | undefined): string {
  if (!/<[^>]+>/.test(template)) return template;
  if (value === null || value === undefined || value === '') throw new Error(`storage key ${template} needs a value`);
  return template.replace(/<[^>]+>/, String(value));
}
