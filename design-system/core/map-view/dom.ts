/**
 * The web side of §61 and the one place MapLibre GL JS is reached.
 * The core declares MapEngine and never imports the library; structural types only.
 */
import type { EngineSpec, MapEngine, Marker, Viewport } from './core';

/** The slice of a MapLibre GL map this adapter drives: MapLibre's own method names and shapes, so the
 *  same adapter serves a react-map-gl binding (`MapRef.getMap()`) and a bare `new maplibregl.Map()`. */
export interface MapHandle {
  jumpTo(options: { center: [number, number]; zoom: number }): void;
  getMaxZoom(): number;
  project(lngLat: [number, number]): { x: number; y: number };
  on(type: string, listener: (event: unknown) => void): void;
  off(type: string, listener: (event: unknown) => void): void;
}

/** §61: the MapLibre canvas initialises only when the pane enters the viewport. `hook` is told true when
 *  it does and false when it leaves. */
export type PaneWatch = (el: Element, hook: (visible: boolean) => void) => () => void;

/**
 * The real watch: an IntersectionObserver a screen ahead of the pane, so the canvas is painted by the
 * time it is read. Where the API is absent the pane is treated as always visible.
 *
 * @param el - Pane element to observe.
 * @param hook - Callback told true when visible and false when not.
 * @returns Cleanup function disconnecting the observer.
 */
export const watchPane: PaneWatch = (el, hook) => {
  if (typeof IntersectionObserver !== 'function') {
    hook(true);
    return () => {};
  }
  const observer = new IntersectionObserver(
    (entries) => hook(entries.some((entry) => entry.isIntersecting)),
    { rootMargin: '128px' },
  );
  observer.observe(el);
  return () => observer.disconnect();
};

/** What a binding needs beyond the core's own `MapEngine`: the live map, the markers it was last given,
 *  and the map's own `idle` (tiles painted) and `error` (tiles refused) signals. */
export interface EngineHandle extends MapEngine {
  /** Hand the adapter the live map, or null when the pane leaves the frame. */
  attach(map: MapHandle | null): void;
  map(): MapHandle | null;
  markers(): readonly Marker[];
  /** The tiles settled (`idle`) or the tiles failed (`error`). Detach by calling the returned function. */
  on(type: 'idle' | 'error', listener: () => void): () => void;
}

/**
 * The `MapEngine` the core declares, over a live MapLibre map.
 * `spec.kind === 'none'` is the provider-less frame: no canvas, so every method is inert.
 *
 * @param spec - Resolved engine spec.
 * @returns An EngineHandle wrapping the live map.
 */
export function createEngine(spec: EngineSpec): EngineHandle {
  const live = spec.kind === 'maplibre';
  let map: MapHandle | null = null;
  let placed: readonly Marker[] = [];
  const idle = new Set<() => void>();
  const error = new Set<() => void>();
  const forward = (into: Set<() => void>) => () => {
    for (const listener of into) listener();
  };
  return {
    attach(next) {
      if (!live) return;
      map = next;
      if (!next) return;
      // MapLibre events: idle means settled/painted, error a refused tile or style.
      next.on('idle', forward(idle));
      next.on('error', forward(error));
    },
    map: () => map,
    markers: () => placed,
    setView(view: Viewport) {
      map?.jumpTo({ center: [view.lng, view.lat], zoom: view.zoom });
    },
    setMarkers(next) {
      placed = next;
    },
    destroy() {
      map = null;
      placed = [];
      idle.clear();
      error.clear();
    },
    on(type, listener) {
      const into = type === 'error' ? error : idle;
      into.add(listener);
      return () => into.delete(listener);
    },
  };
}
