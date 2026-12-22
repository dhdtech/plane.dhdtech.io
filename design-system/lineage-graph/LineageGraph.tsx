/** The one graph component; modes differ only in what `modes.tsx` answers. */
import { forwardRef } from 'react';
import { GraphFrame } from './GraphFrame';
import { LINEAGE_MODE, PROCESS_MODE } from './modes';
import type { LineageGraphProps } from './props';

export type {
  GraphEdge, GraphType, LineageGraphProps, LineageLegendItem, LineageModeProps,
  LineageNode, Orientation, ProcessModeProps, ProcessNode, SelectionRow, Traversal,
} from './props';

/** The library's ONE graph component, in two modes. `mode="lineage"` (the default) walks a trace from a
 *  root and colours its cards by node TYPE; `mode="process"` carries a run through a definition and
 *  colours its cards by the step's own STATE. One frame draws both. */
export const LineageGraph = forwardRef<HTMLElement, LineageGraphProps>(function LineageGraph(props, ref) {
  return <GraphFrame ref={ref} mode={props.mode === 'process' ? PROCESS_MODE : LINEAGE_MODE} graph={props} />;
});
