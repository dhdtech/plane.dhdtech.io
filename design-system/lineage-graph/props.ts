/** Public surface of the one graph component, shared by lineage and process modes. */
import type { HTMLAttributes, ReactNode } from 'react';
import type { GraphEdge, LineageNode, SelectionRow, Traversal } from '../core/lineage-graph/core';
import type { Orientation, ProcessNode } from '../core/lineage-graph/process';
import type { LegendItem } from '../types';

export type { GraphEdge, LineageNode, Orientation, ProcessNode, SelectionRow, Traversal };

/** The host's vocabulary for a node, a step, an edge or a move: a word and, optionally, a glyph. The
 *  component owns none -- an absent key prints the raw key and draws no glyph. */
export interface GraphType { label: string; glyph?: ReactNode }

/** One row of the graph's key. It is the library's legend row ADDRESSED BY the node type it decodes, and
 *  it is a word and an order and nothing else in `lineage` mode: the graph stamps the colour token and
 *  the drawn count from its own type → series mapping, so a row can never point at a colour no card
 *  wears. In `process` mode the run's own colour channel is the step's state, so the host's rows are
 *  drawn as given and the graph keys nothing by type. The host's `color` and `value` are read for
 *  nothing in `lineage` mode; the fields stay optional so a `LegendItem` a host already holds fits. */
export interface LineageLegendItem extends Omit<LegendItem, 'color' | 'value'> {
  color?: string | null;
  value?: number | null;
  /** One key of the `types` map: the drawn node type this row decodes. Absent, the row is matched by its
   *  own label against the drawn types' words. A row that names neither is dropped. */
  type?: string | null;
}

/** What both modes take, word for word: the id, the vocabulary, the host-owned state and the events. */
interface GraphCommonProps extends Omit<HTMLAttributes<HTMLElement>, 'id' | 'onSelect' | 'onToggle'> {
  id: string;
  /** Every node's, step's, edge's and move's `type` is a key of this map. */
  types: Record<string, GraphType>;
  /** Host-owned selection. Absent, the graph holds its own. */
  selectedId?: string | null;
  /** Host-owned expansion. Absent, each mode seeds the set itself: the lineage root alone, and every
   *  process sub-process open. */
  expandedIds?: Array<string> | null;
  /** The rows the selection panel renders for the current selection. The host supplies label and value. */
  selection?: Array<SelectionRow> | null;
  /** Optional, and the page's: the rows the key draws. See `LineageLegendItem`. */
  legend?: Array<LineageLegendItem>;
  onSelect?: (id: string | null) => void;
  onToggle?: (payload: { id: string; expanded: boolean }) => void;
  onRetry?: () => void;
  /** The lineage mode's trailing link. The process mode reports no href, so it never fires one. */
  onNavigate?: (href: string) => void;
}

/** The shared surface, and the edges: ONE prop for both modes. `edges` wins over the retired
 *  `transitions`, because `edges` is the general name for the concept and `GraphEdge` carries both
 *  modes' fields -- `id` (lineage's own edge id, else `from>to`) and `label` (process's own word for the
 *  move; the lineage mode prints its type's word when the edge carries none). */
type GraphEdgeProps = { edges: Array<GraphEdge> };

/** `mode="lineage"`: a trace walked from a root, over a host-supplied type map. */
export interface LineageModeProps extends GraphCommonProps, GraphEdgeProps {
  mode?: 'lineage';
  nodes: Array<LineageNode>;
  /** The node the trace starts from: its immediate neighbourhood renders and no ancestor auto-opens. */
  rootId?: string | null;
  /** The axis the walk follows. The host page owns whatever control changes it; the toolbar is a readout. */
  traversal?: Traversal;
}

/** `mode="process"`: a definition and the run through it, a layered graph with a state per step. */
export interface ProcessModeProps extends GraphCommonProps, GraphEdgeProps {
  mode: 'process';
  nodes: Array<ProcessNode>;
  /** The step the run is at. Absent, the first step the data reports running is the current one. */
  currentNodeId?: string | null;
  orientation?: Orientation;
  showRunPath?: boolean;
}

/** The union the component takes. `mode` is the discriminant, and it defaults to `lineage`. */
export type LineageGraphProps = LineageModeProps | ProcessModeProps;
