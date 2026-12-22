/** The library's shared types. Named exactly as contract.json names them. */
import type { ReactNode } from 'react';

/** An ISO 3166-1 alpha-2 code: the six the library supports, in both `Country` and `PhoneCountry`. */
export type CountryCode = 'BR' | 'US' | 'CA' | 'FR' | 'ES' | 'AU';
/** A renderable child or named slot; the component places it and never inspects it. */
export type Slot = ReactNode;
/** A reference to an element the component anchors to. */
export type ElementRef = HTMLElement | null;

/** The semantic tone an option may carry: the meaning of the choice, never its only signal -- the option's
 *  own label says what it is, and the tone reinforces it. `neutral` is the absence of a meaning; a select or
 *  a segmented control that carries none renders exactly as it did before the field existed. */
export type OptionTone = 'neutral' | 'success' | 'warning' | 'error' | 'info' | 'critical';

/** disabled defaults false. The single option shape shared by select, radio group and segmented control. */
export interface Option {
  value: string;
  label: string;
  disabled?: boolean;
  icon?: string | null;
  tone?: OptionTone | null;
}

/** Pending-items indicator carried by a tab: `count` renders in a Badge on the trigger, `tone` colours
 *  it warning or error, and `tooltip` explains the problem succinctly on hover, focus or tap. */
export interface TabIndicator {
  tone: 'warning' | 'error';
  count: number;
  tooltip: string;
}

/** All three are required. label renders in the tab's trigger and content in its panel; the component never renders the item object itself, which is what crashes a React tree with 'Objects are not valid as a React child'. value is unique within items and is what value and onChange carry. disabled is optional and defaults false; a disabled tab renders but cannot be selected. indicator is optional and defaults null; when present with a positive count, the trigger, narrow-select and narrow-option render a DS Badge with the count and a DS Tooltip with the explanation, while a zero or negative count omits it. */
export interface TabItem {
  value: string;
  label: string;
  content: ReactNode;
  disabled?: boolean;
  indicator?: TabIndicator | null;
}

/** disabled and separator default false. id is required where the item must be addressable -- the bar's open state names one. Only a LEAF navigates: a leaf carrying an href renders as a link, and an item with a submenu opens it and never navigates, so it carries no href. submenu nests ARBITRARILY deep: the type recurses and the one-level prose cap is gone. checked defaults false and drives the item's selected state (a menuitemradio row or a checkmark row). */
export interface MenuItem {
  id: string;
  label: string;
  icon?: string | null;
  href?: string | null;
  shortcut?: string | null;
  disabled: boolean;
  separator: boolean;
  submenu: Array<MenuItem>;
  checked?: boolean;
}

/** id and label are required. id is unique across the WHOLE tree -- it keys the open set, the persisted payload and every aria-controls. children empty means a leaf; a leaf with an href is a link and carries aria-current=page when it is the current route. A node with children NEVER navigates, so it carries no href -- a parent that needs a page gets an 'Overview' leaf as its first child, and a parent with an href is an authoring error. disabled defaults false. The menu's items are DATA, not composition: a composed child cannot carry the id that persistence and aria-controls require. */
export interface NavNode {
  id: string;
  label: string;
  icon?: string | null;
  href?: string | null;
  disabled?: boolean;
  children: Array<NavNode>;
}

/** Per-column truncation: desktop preferred max/min widths in CSS px (`'none'` keeps natural content width) and mobile max characters before ellipsis (`'none'` wraps instead). Omitted or null leaves the design-system default. */
export interface ColumnTruncate {
  desktop?: number | 'none' | null;
  min?: number | null;
  mobile?: number | 'none' | null;
}

/** key and header are required. sortable, filterable and hiddenByDefault default false; filterType defaults 'text'; align defaults 'left', and numeric, money and percentage columns default 'right'. text defaults 'single' (one line, ellipsis, the full value on tap or focus); money, moneyRange, number, numberRange, percentage, percentageRange, date, dateRange, datetime and datetimeRange columns default 'whole'; the header and body cells of a column read the same text. narrow defaults 'value'. truncate configures desktop width limits and mobile character truncation. */
export interface Column {
  key: string;
  header: string;
  sortable?: boolean;
  filterable?: boolean;
  filterType?: 'text' | 'money' | 'moneyRange' | 'percentage' | 'percentageRange' | 'number' | 'numberRange' | 'date' | 'dateRange' | 'datetime' | 'datetimeRange' | 'select' | 'multiSelect';
  /** The choices a `select` or `multiSelect` filter offers. A `multiSelect` commits them as one `in`. */
  options?: Array<string>;
  width?: number | string | null;
  align?: 'left' | 'right' | 'center';
  formatter?: (rawValue: unknown) => string | null;
  aggregate?: ColumnAggregate | null;
  hiddenByDefault?: boolean;
  text?: 'whole' | 'single' | 'wrap' | `clamp:${number}`;
  narrow?: 'title' | 'value' | 'inline' | 'hidden';
  truncate?: ColumnTruncate | null;
}

/** precision is meaningful for avg, and optionally for sum. formatter is optional: the value renders through it, else the column's formatter for sum, avg, min, max and median, else a locale number; count and countDistinct render as a locale integer; null renders an em dash. */
export interface ColumnAggregate {
  op: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'countDistinct' | 'median' | 'stddev';
  precision?: number | null;
  label?: string | null;
  formatter?: (value: number | null, column: Column) => string | null;
}

/** Single-column sort; the query's sort is null when there is no sort. */
export interface SortSpec {
  field: string;
  dir: 'asc' | 'desc';
}

/** A field carries at most one active filter at a time; between takes [min, max], in takes an array, isNull and isNotNull take no value. */
export interface FilterSpec {
  field: string;
  op: 'eq' | 'ne' | 'contains' | 'startsWith' | 'endsWith' | 'gt' | 'gte' | 'lt' | 'lte' | 'between' | 'in' | 'isNull' | 'isNotNull';
  value: unknown;
}

/** The request shape a dataSource receives. The totals band is the table's own, so no aggregation travels here. */
export interface Query {
  page: number;
  pageSize: number;
  sort?: SortSpec | null;
  filters: Array<FilterSpec>;
}

/** Django REST Framework's paginated envelope, and nothing else. count is the rows matching the filters BEFORE pagination; next and previous are the page links. */
export interface PageResult {
  count: number;
  next: string | null;
  previous: string | null;
  results: Array<object>;
}

/** The last item carries aria-current=page and needs no href. */
export interface BreadcrumbItem {
  label: string;
  href?: string | null;
  icon?: string | null;
}

/** color is a token name, never a literal; value is the optional count the legend renders after the label. */
export interface LegendItem {
  label: string;
  color: string;
  value?: number | null;
}

/** Severity word an item may carry; optional and additive, and never its only signal -- the word renders beside its dot. */
export type NotificationSeverity = 'Low' | 'Medium' | 'High' | 'Critical';

/** read defaults false; an unread item renders the badge indicator. severity is optional and renders a colour dot plus its word when present. */
export interface Notification {
  id: string;
  icon?: string | null;
  category: 'info' | 'success' | 'warning' | 'error';
  title: string;
  description?: string | null;
  timestamp: string;
  read?: boolean;
  severity?: NotificationSeverity;
}

/** optional defaults false. */
export interface Step {
  label: string;
  status: 'current' | 'complete' | 'error' | 'disabled';
  optional?: boolean;
}

/** disabled defaults false. */
export interface Item {
  id: string;
  title: string;
  subtitle?: string | null;
  avatar?: string | null;
  disabled?: boolean;
}

/** name supplies the initials fallback and the accessible label; status drives the badge part. */
export interface Avatar {
  src?: string | null;
  name: string;
  status?: string | null;
}

/** The person credited with or routed the item; avatar is a URL or null. */
export interface Actor {
  id: string;
  name: string;
  avatar?: string | null;
}

/** The decision a verdict-bearing inbox action produces; rationale is mandatory. As a choice in a verdicts list it carries id, label and requiresRationale (defaults false). As a recorded decision it carries actor, at (ISO 8601) and delegateeId (null unless delegated). As an approver's verdict it carries state, blocking (defaults false) and dueAt (ISO 8601 or null). Every one of these fields is optional. */
export interface Verdict {
  outcome: 'approved' | 'rejected' | 'returned' | 'escalated';
  reasonCode?: string | null;
  rationale?: string;
  id?: string;
  label?: string;
  requiresRationale?: boolean;
  actor?: Actor | null;
  at?: string | null;
  delegateeId?: string | null;
  state?: 'pending' | 'approved' | 'rejected' | 'escalated' | 'on-hold';
  blocking?: boolean;
  dueAt?: string | null;
}

/** One allowed move between two process steps, addressed by node id. from and to must both name a node; an edge whose endpoint is absent is dropped, never rendered as a dangling node. allowed defaults true; a transition with allowed=false renders disabled with blockedReason in its accessible description. requiresRationale defaults false. */
export interface Transition {
  from: string;
  to: string;
  label?: string | null;
  allowed?: boolean;
  blockedReason?: string | null;
  requiresRationale?: boolean;
}

/** The commitment a record carries; atRiskAt and breachedAt are null when the policy names neither. startedAt is the axis origin in elapsed mode, metAt is set when the commitment is met before dueAt and held is true while the clock is paused. */
export interface SlaSpec {
  dueAt: string;
  atRiskAt?: string | null;
  breachedAt?: string | null;
  policy: string;
  startedAt: string;
  metAt?: string | null;
  held: boolean;
}

/** stale defaults false; state is the record's current lifecycle state and is null when it cannot be resolved, which is when a verdict action opens the record instead of firing. */
export interface RecordRef {
  id: string;
  kind: 'record' | 'document' | 'report' | 'number';
  label: string;
  href?: string | null;
  actor?: Actor | null;
  deadline?: SlaSpec | null;
  state?: string | null;
  stale?: boolean;
}

/** current is the value the selected records share; when they disagree it is the string 'mixed' and the field renders the mixed state. options is present only for the select type. visible defaults true; a false attribute is absent from the DOM. */
export interface RecordAttribute {
  key: string;
  label: string;
  type: 'text' | 'number' | 'money' | 'date' | 'datetime' | 'select' | 'boolean';
  options?: Array<Option> | null;
  current: unknown;
  visible?: boolean;
}

/** id, author and body are required. createdAt is an ISO 8601 string. parentId is null for a root entry and names the entry it answers otherwise. This is the entry shape an annotation thread carries; the component that renders it is §47. authorId is the Actor id that owns the entry and decides edit/delete; editedAt is an ISO 8601 string or null, and when set the entry renders the edited badge. */
export interface CommentEntry {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  mentions: Array<string>;
  parentId?: string | null;
  authorId?: string | null;
  editedAt?: string | null;
}

/** version is what the stale check compares against the record's current version; label names the side in the toolbar and in the accessible name. */
export interface DiffSide {
  label: string;
  version: string;
  content: string;
}

/** an added change has no before and a removed change has no after; decision defaults 'pending' and is meaningful only when the view allows a decision; wordSpans lists the changed token ranges for the delta part. */
export interface DiffChange {
  id: string;
  kind: 'added' | 'removed' | 'changed' | 'unchanged';
  before?: DiffSide | null;
  after?: DiffSide | null;
  path: string;
  decision?: 'pending' | 'accepted' | 'rejected';
  wordSpans?: Array<{ from: number, to: number }> | null;
}

/** state is the lifecycle state the column stands for; wipLimit null means no limit; collapsed defaults false; count is the filtered count the API returned for the column. */
export interface BoardColumn {
  id: string;
  label: string;
  state?: string;
  wipLimit?: number | null;
  collapsed?: boolean;
  count: number;
}

/** order is the card's position within its lane and column; laneId is null when the board carries no lanes; overdue and blocked each render a glyph as well as a token. */
export interface BoardCard {
  id: string;
  label: string;
  columnId: string;
  laneId?: string | null;
  order: number;
  actor?: Actor | null;
  overdue: boolean;
  blocked: boolean;
}

/** One unit of long-running work. status drives the run's frame: queued, running, failed, succeeded, partial. progress is 0-1 or null when indeterminate. cancelable and retryable gate the toolbar actions; a partial run retries only its failed steps. queuePosition is the run's place in a waiting queue, or null when it is not queued; it is data the monitor renders verbatim and never derives from the array order. */
export interface JobRun {
  id: string;
  label: string;
  status: 'queued' | 'running' | 'failed' | 'succeeded' | 'partial';
  startedAt: string | number;
  finishedAt?: string | number | null;
  progress?: number | null;
  steps: Array<JobStep>;
  cancelable: boolean;
  retryable: boolean;
  queuePosition?: number | null;
}

/** One step of a JobRun, addressed by id so retry can name a set of failed steps. error is present only when status is failed; a partial run is one with at least one failed and at least one succeeded step. */
export interface JobStep {
  id: string;
  index: number;
  name: string;
  status: 'queued' | 'running' | 'failed' | 'succeeded';
  error?: string | null;
  retryable: boolean;
}

/** id, label and state are required; the number of steps and the depth are both unbounded. parentId is null for a root step and names the step it hangs under otherwise, and children carries the same shape. lastOutputAt is what staleAfterMs is measured against. startedAt, endedAt and lastOutputAt are ISO 8601 strings. output is the streamed text. */
export interface AgentStep {
  id: string;
  parentId?: string | null;
  label: string;
  state: 'queued' | 'running' | 'succeeded' | 'failed' | 'disabled';
  startedAt?: string | null;
  endedAt?: string | null;
  lastOutputAt?: string | null;
  toolCall?: ToolCall | null;
  output: string;
  children: Array<AgentStep>;
}

/** name is required. result is null while the call is in flight and durationMs is null until it returns. The trace renders the call from this shape and never issues one. */
export interface ToolCall {
  name: string;
  args: Record<string, unknown>;
  result?: string | null;
  durationMs?: number | null;
}

/** The live state of a copilot exchange. awaitingReply true means an answer is arriving and the tail row is partial; lastError is the last failed turn's message, offered for retry. */
export interface ThreadState {
  threadId: string;
  messageCount: number;
  awaitingReply: boolean;
  lastError?: string | null;
}

/** amount is in currency; baseAmount is in the ledger's baseCurrency. baseAmount is the server's value where one exists, not a client recomputation. rate is null when no rate is on file and is never fabricated. */
export interface CurrencyAmount {
  amount: number;
  currency: string;
  baseAmount: number;
  baseCurrency: string;
  rate?: FxRate | null;
}

/** key is unique within the pivot and names the dimension in the query; field is the record field it is grouped by. The first entry in dimensions is the row axis and the second the column axis. */
export interface PivotDimension {
  key: string;
  label: string;
  field: string;
}

/** key is unique within the pivot and keys the cell value in the response; field and op form the aggregation the API computes. precision is meaningful for avg and optionally for sum. */
export interface PivotMeasure {
  key: string;
  label: string;
  field: string;
  op: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'countDistinct' | 'median' | 'stddev';
  precision?: number | null;
}

/** id, lat and lng are required and are typed values, never pre-formatted. layer names a MapLayer id and decides which facet shows the marker; recordId is what the inspector links out to; state is a domain word the page supplies and renders as a badge, never as the marker's colour alone. stateShape is DERIVED by the core from `state` and its own MapPoint.state mapping is the page's domain word only -- Active is a filled stud, Pending a hollow ring, Draft a divided disc, and an unset state draws none, so the record's state never rides on colour alone. The shape is emitted on the `marker-state` part as `data-shape`. */
export interface MapPoint {
  id: string;
  lat: number;
  lng: number;
  label: string;
  layer?: string | null;
  recordId?: string | null;
  state?: string | null;
  stateShape?: string | null;
}

/** id and label are required; count is the page's total for the layer and renders on the facet. The layer's membership is decided API-side -- the component never filters points into it. glyph names the layer's own icon and is optional; the marker disc's leading slot draws up to two layer glyphs with a `+n` stud beyond two, and the facet never relies on the glyph alone. */
export interface MapLayer {
  id: string;
  label: string;
  count?: number | null;
  glyph?: string | null;
}

/** All three are required. The built-in provider is named by its id string alone: 'openfreemap' is MapLibre GL JS over OpenFreeMap vector tiles -- free, no API key -- with styleUrl read from ONE module constant (https://tiles.openfreemap.org/styles/liberty), never hardcoded in the component, and attribution '© OpenFreeMap © OpenMapTiles © OpenStreetMap contributors'. A custom provider passes this record; its attribution renders exactly like the built-in's. */
export interface MapProvider {
  id: string;
  styleUrl: string;
  attribution: string;
}

/** page and rect are required, in the document's own coordinate space rather than the viewport's. quote, prefix and suffix are the re-anchoring evidence: on re-render the anchor is re-found by quote within prefix/suffix and rect is recomputed. An anchor that cannot be re-found is stale, never dropped. */
export interface AnnotationAnchor {
  page: number;
  rect: { x: number, y: number, width: number, height: number };
  quote?: string | null;
  prefix?: string | null;
  suffix?: string | null;
}

/** id, anchor, author and body are required. createdAt is an ISO 8601 string -- the type the API carries, never a pre-formatted display string. unread is per reader and is supplied by the page. replies are rendered by the composed §47 comment-thread. */
export interface Annotation {
  id: string;
  anchor: AnnotationAnchor;
  author: string;
  body: string;
  createdAt: string;
  state: 'open' | 'resolved';
  unread: boolean;
  replies: Array<CommentEntry>;
}

/** name, sizeBytes and mimeType are required. sheet names the tab, page or table when the format has more than one. url is the fetch target the page supplies; the component never persists the file and never parses it in the UI. */
export interface ImportSource {
  id: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  sheet?: string | null;
  url: string;
}

/** One field on either side of the mapping -- a column detected in the source file, or a field this system accepts. key and label are required. sample is a representative raw value shown to the reader, never a validated value. */
export interface ImportColumn {
  key: string;
  label: string;
  type: 'text' | 'number' | 'money' | 'date' | 'boolean';
  required: boolean;
  sample?: string | null;
}

/** source is a source column key and is required. target is a target field key, and null means the column is not imported. required is read from the target field. Two mappings naming the same target is the wizard's invalid state. */
export interface ImportMapping {
  source: string;
  target?: string | null;
  transform?: string | null;
  required: boolean;
}

/** id, label, unit, allocated and capacity are required. available false renders the row empty and reason carries why (leave, offline). allocated, capacity and every subtotal and total arrive computed from the API; the component never sums its own bars. */
export interface CapacityRow {
  id: string;
  label: string;
  role?: string | null;
  unit: 'hours' | 'percent' | 'fte';
  allocated: number;
  capacity: number;
  available: boolean;
  reason?: string | null;
  allocations: Array<AllocationBar>;
}

/** period is the period's own key in the axis scale -- a date for a day scale, an ISO week or a month key otherwise. state is computed against atRiskThreshold and is carried by a hatch or a crossing plus a word, never by colour alone. */
export interface AllocationBar {
  period: string;
  scheduled: number;
  capacity: number;
  commitment: 'proposed' | 'committed';
  state: 'ok' | 'at-risk' | 'breached';
}

/** id, name, load, capacity and unit are required. load and capacity are computed API-side over the queue's own filtered set, never counted by the component. available false is the absence case: the target renders disabled with absentUntil and the toolbar offers Reassign all over its rows. skills are the page's matching hints, rendered as labels and never used to filter in the UI. */
export interface DispatchTarget {
  id: string;
  name: string;
  load: number;
  capacity: number;
  unit: 'count' | 'hours';
  available: boolean;
  absentUntil?: string | null;
  skills: Array<string>;
}

/** id and name are required; environment drives the non-production marker, which renders as text plus a glyph and never as colour alone. riskState is the acting scope's own health and is distinct from any per-record state. disabled defaults false and renders that item's disabled state, so a scope the page may not switch to is declared rather than inferred. */
export interface TenantScope {
  id: string;
  name: string;
  environment: 'production' | 'staging' | 'sandbox' | 'training';
  icon?: string | null;
  region?: string | null;
  riskState: 'normal' | 'elevated' | 'degraded';
  disabled?: boolean;
}

/** The value together with the trace of its reveal: mask is the rendered stand-in, length its band, and at is an ISO timestamp. The onReveal payload carries value, revealed, justification, actor and at; the consumer appends it to the audit trail. justification and actor are null until a reveal is recorded. */
export interface MaskedValue {
  value?: string | null;
  mask: string;
  length: number;
  revealed: boolean;
  justification?: string | null;
  actor?: Actor | null;
  at?: string | null;
}

/** from and to are currency codes. lockedAt is an ISO timestamp set when the owning record is posted; a non-null lockedAt makes the rate read-only and freezes the derived base amount with it. */
export interface FxRate {
  rate: number;
  from: string;
  to: string;
  source?: string | null;
  lockedAt?: string | null;
}

/** id is unique across the whole tree; children empty means a leaf. parentId is redundant with children and is stated for the API's convenience. headcount is present only for unit nodes. */
export interface OrgNode {
  id: string;
  name: string;
  title: string;
  /** One key of the chart's own `types` map: the chart owns no node vocabulary. */
  type: string;
  parentId?: string | null;
  avatar?: string | null;
  children: Array<OrgNode>;
  headcount?: number | null;
}

/** x and y key the cell to its column and row labels; value is the raw magnitude and formatted its presentation. bucket is the scale stop index that both colours the cell and selects its non-colour glyph. */
export interface HeatCell {
  x: string;
  y: string;
  value: number;
  formatted?: string | null;
  bucket: number;
}

/** One person-day. hours null means unrecorded, which is distinct from zero. status is the cell's own approval state and follows the grid's status when the grid freezes. */
export interface TimesheetCell {
  personId: string;
  date: string;
  hours?: number | null;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  note?: string | null;
}

/** required defaults false; verifiedAt is null until the item is verified, and a stored completion is only trusted while it holds. */
export interface ChecklistItem {
  id: string;
  label: string;
  description?: string | null;
  status: 'pending' | 'running' | 'succeeded' | 'failed' | 'skipped';
  href?: string | null;
  required?: boolean;
  verifiedAt?: string | null;
}

/** id is unique across the graph; hasChildren defaults false, and href is set only when the node resolves to a navigable object. */
export interface LineageNode {
  id?: string;
  label: string;
  kind: 'source' | 'transform' | 'table' | 'column' | 'metric';
  detail?: string | null;
  href?: string | null;
  hasChildren?: boolean;
}

/** from and to are LineageNode ids; the edge is rendered only while both ends are reachable in the expanded set. */
export interface LineageEdge {
  id: string;
  from: string;
  to: string;
  kind: 'feeds' | 'derives' | 'joins';
}

/** The request the runner executes; engine names the connected engine and the component never builds engine-specific SQL. */
export interface QueryRequest {
  statement: string;
  parameters: Array<object>;
  language: string;
  engine: string;
  maxRows: number;
}

/** columns is required even on failure so the result region holds its shape; error is null on success and carries the engine's message on failure. errorPosition is null unless the engine reports where the statement failed; the position part renders it. */
export interface QueryResult {
  columns: Array<Column>;
  rows: Array<Array<object>>;
  rowCount: number;
  truncated: boolean;
  durationMs: number;
  error?: string | null;
  errorPosition?: { line: number, column: number } | null;
}

/** id is unique across both lists: one item sits in available or in assigned, never both. label renders in the item part; description, when not null, is its secondary line. */
export interface TransferItem {
  id: string;
  label: string;
  description?: string | null;
}

/** Keys and English defaults are contract.messages; a locale block may override any subset. */
export type MessageCatalog = Record<string, Record<string, Record<string, string>>>;

/** One of two forms: { ids } for the chosen rows, or { all: true, query } for every row of the current query. */
export interface Selection {
  ids?: Array<string> | null;
  all: boolean;
  query?: Query | null;
}

/** label is page copy; icon names an icon the library declares, null for none. */
export interface RowAction {
  id: string;
  label: string;
  icon?: string | null;
}

/** One provider in a social-login-group. intent null inherits the group's intent. */
export interface SocialProvider {
  id: 'google' | 'microsoft' | 'apple' | 'github' | 'facebook' | 'linkedin';
  intent?: 'signIn' | 'signUp' | 'continue' | null;
}

/** id and label are required. dependsOn is optional and names the node ids this node waits on; each draws an incoming edge. An id absent from nodes is dropped, never rendered. */
export interface ProcessNode {
  id: string;
  label: string;
  state?: 'queued' | 'running' | 'succeeded' | 'failed' | null;
  dependsOn?: Array<string>;
  childCount?: number | null;
  error?: string | null;
}

/** The period a report covers; the page owns it and the component requests a new one when it changes. */
export interface Period {
  from: string;
  to: string;
  unit: 'day' | 'week' | 'month';
}
