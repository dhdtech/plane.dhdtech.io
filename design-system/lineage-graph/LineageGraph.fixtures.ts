/**
 * Story data for LineageGraph: one component with two modes, lineage trace and process run, sharing
 * one set of events because both modes report through the same props.
 */
import { createElement } from 'react';
import { Bell, Circle, Columns3, CreditCard, Database, Gauge, ShieldCheck, Shuffle, Table2 } from 'lucide-react';
import type { GraphEdge, LineageNode, SelectionRow } from '../core/lineage-graph/core';
import type { ProcessNode } from '../core/lineage-graph/process';

/* --- events --- */

/** Every event either mode records, so a play asserts what a node, its disclosure, its link and its
 *  retry actually emit. `navigate` is the lineage mode's link, `retry` counts either mode's retry. */
export const calls: { select: (string | null)[]; toggle: { id: string; expanded: boolean }[]; navigate: string[]; retry: number } =
  { select: [], toggle: [], navigate: [], retry: 0 };
/**
 * Clear every recorded call.
 *
 * @returns Nothing.
 */
export const resetCalls = (): void => { calls.select = []; calls.toggle = []; calls.navigate = []; calls.retry = 0; };
/**
 * Record a node selection.
 *
 * @param id - The selected node id or null.
 * @returns Nothing.
 */
export const onSelect = (id: string | null): void => { calls.select.push(id); };
/**
 * Record a disclosure toggle.
 *
 * @param payload - The toggled id and expanded state.
 * @returns Nothing.
 */
export const onToggle = (payload: { id: string; expanded: boolean }): void => { calls.toggle.push(payload); };
/**
 * Record a navigation request.
 *
 * @param href - The destination href.
 * @returns Nothing.
 */
export const onNavigate = (href: string): void => { calls.navigate.push(href); };
/**
 * Record a retry request.
 *
 * @returns Nothing.
 */
export const onRetry = (): void => { calls.retry += 1; };

/* --- mode="lineage" --- */

/** Every node and every edge names a key of this map; the component owns no vocabulary of its own. */
const TYPES = {
  source: { label: 'Source', glyph: createElement(Database, { 'aria-hidden': true }) },
  transform: { label: 'Transform', glyph: createElement(Shuffle, { 'aria-hidden': true }) },
  table: { label: 'Table', glyph: createElement(Table2, { 'aria-hidden': true }) },
  column: { label: 'Column', glyph: createElement(Columns3, { 'aria-hidden': true }) },
  metric: { label: 'Metric', glyph: createElement(Gauge, { 'aria-hidden': true }) },
  feeds: { label: 'Feeds' },
  derives: { label: 'Derives' },
  joins: { label: 'Joined by' },
};

/** The host's own rows: the panel prints these words and owns no field name of its own. */
const SELECTION: SelectionRow[] = [
  { label: 'Steward', value: 'the commerce team' },
  { label: 'Refresh', value: 'nightly at 02:00' },
];

const NODES: LineageNode[] = [
  { id: 'raw_events', label: 'raw_events', type: 'source', detail: 'owned by the data platform', href: null, hasChildren: false },
  { id: 'stg_orders', label: 'stg_orders', type: 'transform', detail: null, href: null, hasChildren: true },
  { id: 'region', label: 'region', type: 'column', detail: null, href: null, hasChildren: false },
  { id: 'orders', label: 'orders', type: 'table', detail: 'owned by the commerce team', href: '/records/orders', hasChildren: true },
];

const EDGES: GraphEdge[] = [
  { id: 'e1', from: 'raw_events', to: 'stg_orders', type: 'feeds' },
  { id: 'e2', from: 'stg_orders', to: 'orders', type: 'derives' },
  { id: 'e3', from: 'region', to: 'orders', type: 'joins' },
];

const BASE = {
  mode: 'lineage' as const,
  nodes: NODES, edges: EDGES, types: TYPES, rootId: 'orders' as string | null, traversal: 'in' as const,
  selection: SELECTION, onSelect, onToggle, onNavigate, onRetry,
  // Every story inherits null legend except default, which supplies the key's order.
  legend: null as Array<{ type?: string | null; label: string }> | null,
};

/** The page's own key: the host's WORD and ORDER for the rows, and nothing else. Each row is addressed by
 *  the `type` it decodes, and the graph stamps the colour token and the count from its own mapping -- so
 *  no colour is written here. The order is deliberately not the graph's own (which is Transform, Table,
 *  Column), to show the override. */
const LEGEND = [
  { type: 'column', label: 'Column' },
  { type: 'table', label: 'Table' },
  { type: 'transform', label: 'Transform' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  // The trace starts at orders; its neighbourhood renders and no ancestor auto-opens.
  default: { ...BASE, id: 'lg-default', legend: LEGEND },

  // expanded, collapsed and selected are gestures; the uncontrolled graph holds them.
  'expanded': { ...BASE, id: 'lg-expanded' },
  'collapsed': { ...BASE, id: 'lg-collapsed' },
  'selected': { ...BASE, id: 'lg-selected' },
  'current': { ...BASE, id: 'lg-current' },

  // The trace has an origin and no node arrived for it: skeletons at the node's width.
  'loading': { ...BASE, id: 'lg-loading', nodes: [], edges: [] },
  'empty': { ...BASE, id: 'lg-empty', nodes: [], edges: [], rootId: null },
  // Graph has nodes but not the requested origin: the initial fetch failed.
  'error': { ...BASE, id: 'lg-error', nodes: NODES.filter((n) => n.id !== 'orders') },
};

/* --- mode="process" --- */

/** Every step and every move names a key of this map; the component owns no vocabulary of its own. */
const PROCESS_TYPES = {
  task: { label: 'Task', glyph: createElement(Circle, { 'aria-hidden': true }) },
  approval: { label: 'Approval', glyph: createElement(ShieldCheck, { 'aria-hidden': true }) },
  notify: { label: 'Notification', glyph: createElement(Bell, { 'aria-hidden': true }) },
  subprocess: { label: 'Sub-process', glyph: createElement(CreditCard, { 'aria-hidden': true }) },
  pass: { label: 'On pass' },
};

/** The host's own rows: the panel prints these words and owns no field name of its own. */
const PROCESS_SELECTION: SelectionRow[] = [
  { label: 'Owner', value: 'the approvals team' },
  { label: 'Service level', value: '4 hours' },
];

/**
 * Build the process mode's default nodes with optional per-node overrides.
 *
 * @param over - Partial overrides keyed by node id.
 * @returns The process nodes.
 */
const PROCESS_NODES = (over: Record<string, Partial<ProcessNode>> = {}): ProcessNode[] => [
  { id: 'submit', label: 'Submit the request', type: 'task', state: 'succeeded', dependsOn: [], childCount: null, error: null, ...over.submit },
  { id: 'review', label: 'Review the request', type: 'task', state: 'succeeded', dependsOn: ['submit'], childCount: null, error: null, ...over.review },
  { id: 'approve', label: 'Approve the request', type: 'approval', state: 'running', dependsOn: ['review'], childCount: null, error: null, ...over.approve },
  { id: 'notify', label: 'Notify the requester', type: 'notify', state: 'queued', dependsOn: ['approve'], childCount: null, error: null, ...over.notify },
  { id: 'archive', label: 'Archive the record', type: 'task', state: 'queued', dependsOn: ['approve'], childCount: null, error: null, ...over.archive },
  { id: 'batch', label: 'Post the ledger batch', type: 'subprocess', state: 'queued', dependsOn: ['review'], childCount: 5, error: null, ...over.batch },
];

/** One move carries a word of its own (`on pass`); the rest take their type's, and both are the same
 *  `GraphEdge` the lineage mode walks -- `label` is the process mode's, `id` is the lineage mode's. */
const PROCESS_EDGES: GraphEdge[] = [
  { from: 'submit', to: 'review', type: null, label: null },
  { from: 'review', to: 'approve', type: 'pass', label: 'on pass' },
  { from: 'approve', to: 'notify', type: null, label: null },
  { from: 'approve', to: 'archive', type: null, label: null },
  { from: 'review', to: 'batch', type: null, label: null },
];

const PROCESS_BASE = {
  mode: 'process' as const,
  edges: PROCESS_EDGES, types: PROCESS_TYPES, selection: PROCESS_SELECTION, onSelect, onToggle, onRetry,
};

/**
 * The process mode's frames. They are NOT `stateArgs`: the generated story file emits the lineage mode's
 * stories, and these are drawn by `LineageGraph.more.stories.ts`, which is where a story the generator
 * cannot carry belongs. One key per frame the process mode draws, each the target of one play.
 */
export const processStateArgs: Record<string, Record<string, unknown>> = {
  default: {
    ...PROCESS_BASE, id: 'lg-process-default', currentNodeId: 'approve', nodes: PROCESS_NODES(),
    // The run's own legend rows in the host's order and words, never its colours.
    legend: [
      { type: 'running', label: 'Running' },
      { type: 'succeeded', label: 'Done' },
      { type: 'queued', label: 'Not started' },
    ],
  },

  // No node has started and no node is current: the marker docks at the summary.
  'queued': { ...PROCESS_BASE, id: 'lg-process-queued', currentNodeId: null, nodes: PROCESS_NODES({ submit: { state: 'queued' }, review: { state: 'queued' }, approve: { state: 'queued' }, batch: { state: 'queued' } }) },
  'running': { ...PROCESS_BASE, id: 'lg-process-running', nodes: PROCESS_NODES(), currentNodeId: 'approve' },
  'succeeded': { ...PROCESS_BASE, id: 'lg-process-succeeded', currentNodeId: null, nodes: PROCESS_NODES({ approve: { state: 'succeeded' }, notify: { state: 'succeeded' }, archive: { state: 'succeeded' }, batch: { state: 'succeeded' } }) },
  // The failure is a node state AND a run state; retry re-runs from that node forward.
  'failed': { ...PROCESS_BASE, id: 'lg-process-failed', currentNodeId: null, nodes: PROCESS_NODES({ approve: { state: 'failed', error: 'The approver is out of office' } }) },
  'current': { ...PROCESS_BASE, id: 'lg-process-current', nodes: PROCESS_NODES(), currentNodeId: 'approve' },
  // selected and collapsed are gestures: the play selects a node or disclosure.
  'selected': { ...PROCESS_BASE, id: 'lg-process-selected', nodes: PROCESS_NODES(), currentNodeId: 'approve' },
  // Controlled and folded: only the host's ids; a press is reported, never applied.
  'collapsed': { ...PROCESS_BASE, id: 'lg-process-collapsed', nodes: PROCESS_NODES(), currentNodeId: 'approve', expandedIds: [] },
  // The run knows its place; the definition has not arrived, so skeletons hold width.
  'loading': { ...PROCESS_BASE, id: 'lg-process-loading', nodes: [], edges: [], currentNodeId: 'approve' },
  'empty': { ...PROCESS_BASE, id: 'lg-process-empty', nodes: [], edges: [], currentNodeId: null },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
