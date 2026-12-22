/** Mode contract for the lineage graph frame: semantics only, with all mechanics in the frame. */
// A mode answers what a node IS, what an edge MEANS, and what colour means.
import type { CSSProperties, ReactNode } from 'react';
import type { Env } from '../core/_kit/core';
import type { Attrs, Core } from '../core/_kit/core';
import type { GraphEdge, GraphType, LineageGraphProps } from './props';

/** The host's vocabulary: every node's, step's, edge's and move's type, and the word for it. */
export type Types = Record<string, GraphType>;

/** One node as the frame places it: its column, and its row within that column. */
export interface Placed { id: string; col: number; row: number }

/** What the frame's ONE card renders. The shell is the frame's; every field here is the mode's answer. */
export interface CardFacts {
  /** The core's own attributes for the `node` part: id, role, aria-current, aria-expanded, data-state. */
  attrs: Attrs;
  /** The core states the tab stop as the HTML attribute name; the frame takes the DOM property. */
  tabIndex: 0 | -1;
  label: string;
  /** The card's accessible name: the label, its type, and whatever else the mode says it is. */
  name: string;
  /** The leading glyph: the type's in `lineage`, the run state's in `process`. */
  glyph: ReactNode;
  /** The tone the glyph is drawn in -- the run state's own token in `process`, nothing in `lineage`. */
  glyphTone: string;
  /** The host's word for the node's type -- the badge, in both modes. */
  badge: string;
  /** A trailing marker beside the label: the root star in `lineage`, none in `process`. */
  marker: ReactNode;
  /** The mode's own word under the badge: the lineage detail, the process run state (or its folded
   *  count). `part` is the contract's own name for the slot, and `tone` paints it when the mode has one. */
  detail: { text: string; tone: string; part: 'quality-flag' | 'state' } | null;
  /** The disclosure, when the mode has one to offer: the chevron the lineage draws, or the folded count
   *  the process prints in its place. */
  disclosure: { open: boolean; label: string; controls: string | null; text: string | null } | null;
  /** The trailing link (`lineage`). */
  link: { href: string; label: string } | null;
  /** The folded sub-process's own lines (`process`). */
  after: string[];
  /** The node's own failure text (`process`). */
  error: string | null;
  /** The node's own retry (`process`). */
  retry: { label: string } | null;
  /** The card's border class: the mode's own reading of where the run, or the trace, is. */
  border: string;
}

/** Everything the frame asks a mode. Each method is a question the frame cannot answer on its own. */
export interface GraphMode<P extends object, S, A> {
  /** The core, exactly as the kit binds it. Both modes carry the component's own id and catalogue. */
  core: Core<P, S, A>;
  /** The core's props for this frame. `wide` is the width the frame has: `process` turns its own
   *  dependency-ordered column on the phone whatever `orientation` says, and states that in the props. */
  coreProps(props: LineageGraphProps, wide: boolean): P;
  /** Whether the pane fits its bounds to itself (`lineage`) or grows and scrolls (`process`, narrow). */
  fits(wide: boolean): boolean;
  /** The nodes to place and the edges to draw, from the mode's own core. */
  layout(p: P, s: S): { nodes: Placed[]; edges: GraphEdge[] };
  /** The mode's colour channel, answered once for the whole drawn set: the rows it makes, IN ORDER, and
   *  the row each drawn node falls into. This is the ONE place a node becomes a colour -- the frame paints
   *  a card with it and derives the key from it, so a swatch and a card cannot resolve different tokens. */
  accent(p: P, s: S, env: Env, drawn: Placed[], types: Types): {
    rows: Array<{ key: string; label: string; token: string }>;
    keyOf: (id: string) => string | null;
  };
  /** Everything the frame's one card draws beyond its shell. */
  card(p: P, s: S, env: Env, id: string, types: Types): CardFacts;
  /** The edge's own meaning: its stroke class, its weight, its marker and its word. */
  edge(p: P, e: GraphEdge, types: Types): { className?: string; stroke: CSSProperties; marker: 'failure' | null; label?: string };
  /** The header the mode wants above the toolbar, if any. */
  header?: (p: P, s: S) => ReactNode;
  /** What the mode adds to the toolbar, beside the frame's own Reset. `env` is the component's own
   *  translator, so the summary the process mode prints is the same catalogue the cards read. */
  toolbar?: (p: P, s: S, env: Env) => ReactNode;
  /** Extra attributes the mode sets on the root -- the process mode declares its resolved axis there. */
  rootAttrs(p: P): Attrs;
  /** The root's own accessible name. */
  rootLabel(p: P, fallback: string): string;
  /** The pane's accessible name. */
  paneLabel(p: P): string;
  /** The mode's own word for an empty graph -- one catalogue, two vocabularies. */
  emptyMessage: string;
  /** The node the run is at, where the mode marks one: `process` draws a marker on it, `lineage` never.
   *  Null means the mode has no run to mark, and the frame docks nothing. */
  marker?(p: P, s: S): string | null;
  /** Whether the mode declares an error region -- `lineage` fails to resolve a root; `process` fails per node. */
  error: boolean;
}
