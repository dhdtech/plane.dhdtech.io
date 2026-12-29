/** Project settings shell: categories, feature flags, label/state/estimate editors and automation forms. */
import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { GripVertical } from 'lucide-react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { ColorPicker } from '../color-picker/ColorPicker';
import { Dialog } from '../dialog/Dialog';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { InputSelect } from '../input-select/InputSelect';
import { InputText } from '../input-text/InputText';
import { InputTextarea } from '../input-textarea/InputTextarea';
import { PaginatedTable, type PaginatedTableHandle } from '../paginated-table/PaginatedTable';
import { translatorFor } from '../messages';
import type { Column, Option, PageResult, RowAction } from '../types';

export interface ProjectSettingsCategory {
  id: string;
  label: string;
}

export interface ProjectGeneral {
  name: string;
  identifier: string;
  description?: string;
}

export interface ProjectFeature {
  id: string;
  label: string;
  flag: string;
  enabled: boolean;
  locked?: boolean;
}

export interface ProjectLabel {
  id: string;
  name: string;
  color?: string;
}

export interface ProjectState {
  id: string;
  name: string;
  group?: string;
  color?: string;
  sequence?: number;
  default?: boolean;
}

export interface ProjectEstimatePointItem {
  id: string;
  key?: number;
  value: string;
  description?: string | null;
}

export interface ProjectEstimate {
  id: string;
  name: string;
  type?: string;
  value?: string;
  points?: Array<ProjectEstimatePointItem>;
  isActive?: boolean;
}

export interface ProjectAutomationRule {
  id: string;
  type: 'auto-archive' | 'auto-close' | 'custom';
  title?: string;
  enabled: boolean;
  stateId?: string | null;
  month?: number | null;
  day?: number | null;
}

export interface StateDraft {
  name: string;
  color: string;
  group?: string;
}

export interface ProjectSettingsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onChange'> {
  projectName?: string;
  activeCategory?: string;
  categories?: Array<ProjectSettingsCategory>;
  onCategoryChange?: (id: string) => void;
  locale?: string;
  general?: ProjectGeneral;
  onSaveGeneral?: (general: ProjectGeneral) => void;
  features?: Array<ProjectFeature>;
  onToggleFeature?: (id: string, enabled: boolean) => void;
  labels?: Array<ProjectLabel>;
  onCreateLabel?: (name: string) => void;
  onUpdateLabel?: (id: string, changes: { name?: string; color?: string }) => void;
  onDeleteLabel?: (id: string) => void;
  states?: Array<ProjectState>;
  onCreateState?: (payload: StateDraft) => void;
  onUpdateState?: (id: string, changes: Partial<StateDraft>) => void;
  onDeleteState?: (id: string) => void;
  onReorderStates?: (orderedIds: Array<string>) => void;
  alwaysShowStatuses?: boolean;
  onAlwaysShowStatusesChange?: (next: boolean) => void;
  estimates?: Array<ProjectEstimate>;
  estimatesError?: string | null;
  onRetryEstimates?: () => void;
  onCreateEstimate?: (name: string, type: string) => void;
  onUpdateEstimate?: (id: string, changes: { name?: string; type?: string }) => void;
  onDeleteEstimate?: (id: string) => void;
  onAddEstimatePoint?: (estimateId: string, value: string) => void;
  onUpdateEstimatePoint?: (estimateId: string, pointId: string, changes: { value?: string; key?: number }) => void;
  onDeleteEstimatePoint?: (estimateId: string, pointId: string) => void;
  onSelectEstimate?: (id: string) => void;
  automationRules?: Array<ProjectAutomationRule>;
  onToggleAutomation?: (id: string, enabled: boolean) => void;
  onSaveAutomation?: (rule: ProjectAutomationRule) => void;
  onDeleteAutomation?: (id: string) => void;
  integrations?: ReactNode;
  deactivated?: boolean;
  onDeactivate?: () => void | Promise<void>;
  onReactivate?: () => void | Promise<void>;
  deactivating?: boolean;
  actionError?: string | null;
  readOnly?: boolean;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
}

const EN: Record<string, string> = {
  title: 'Project settings',
  general: 'General',
  features: 'Features',
  labels: 'Labels',
  states: 'States',
  estimates: 'Estimates',
  automation: 'Automation',
  integrations: 'Integrations',
  noIntegrations: 'No integrations available.',
  name: 'Project name',
  identifier: 'Identifier',
  description: 'Description',
  save: 'Save changes',
  saveShort: 'Save',
  loading: 'Loading project settings',
  error: 'Could not load project settings.',
  readOnly: 'Your role gives you read-only access to these settings.',
  featureFlag: 'Feature flag: {flag}',
  enableFeature: 'Enable {label}',
  disableFeature: 'Disable {label}',
  addLabel: 'Add label',
  labelName: 'Label name',
  delete: 'Delete',
  edit: 'Edit',
  addState: 'Add state',
  stateName: 'State name',
  color: 'Color',
  group: 'Group',
  dragToReorder: 'Drag to reorder',
  alwaysShowStatuses: 'Always show statuses even if empty',
  addEstimate: 'Add estimate',
  estimateName: 'Estimate name',
  estimateType: 'Type',
  points: 'Points',
  noPoints: 'No estimate points yet.',
  pointValue: 'Point value',
  key: 'Key',
  addPoint: 'Add point',
  deletePoint: 'Delete point',
  active: 'Active',
  useEstimate: 'Use for project',
  autoArchive: 'Auto-archive',
  autoClose: 'Auto-close',
  customRule: 'Custom rule',
  enableRule: 'Enable {title}',
  disableRule: 'Disable {title}',
  state: 'Target state',
  schedule: 'Schedule',
  scheduleMonths: 'Every {months} months',
  scheduleUnset: 'Off',
  chooseSchedule: 'Choose schedule',
  saveRule: 'Save rule',
  month: 'Month',
  day: 'Day',
  apply: 'Apply',
  cancel: 'Cancel',
  monthTitle: 'Schedule month',
  on: 'On',
  off: 'Off',
  categoriesLabel: 'Settings categories',
  noFeatures: 'No features',
  noFeaturesHint: 'Project features appear here.',
  featuresIntro: 'Project features',
  featuresIntroHint: 'Enable or disable project modules. Feature availability is fixed for the workspace.',
  noLabels: 'No labels yet',
  noLabelsHint: 'Create a label with a name and color.',
  noStates: 'No states yet',
  noStatesHint: 'Create a workflow state to organize work items.',
  noEstimates: 'No estimates yet',
  noEstimatesHint: 'Create an estimate and add its points.',
  estimatePoints: 'Estimate points',
  estimate: 'Estimate',
  retry: 'Retry',
  automationIntro: 'Automation rules',
  automationIntroHint: 'Auto-archive and auto-close are configured per project.',
  noAutomation: 'No automation rules',
  noAutomationHint: 'Auto-archive and auto-close rules appear here.',
  nameRequired: 'Enter a name.',
  editFeature: 'Edit feature',
  editLabel: 'Edit label',
  editState: 'Edit state',
  editEstimate: 'Edit estimate',
  editAutomation: 'Edit automation rule',
  deleteLabel: 'Delete label',
  deleteState: 'Delete state',
  deleteEstimate: 'Delete estimate',
  deleteAutomation: 'Delete automation rule',
  deleteConfirm: 'Delete “{label}”? This cannot be undone.',
  deleteAutomationConfirm: 'Delete the “{label}” rule? This disables the automation.',
  projectDeactivated: 'Project is deactivated',
  projectDeactivatedHint: 'This project is deactivated. Reactivate it to edit settings and work items.',
  deactivateProject: 'Deactivate project',
  reactivateProject: 'Reactivate project',
  deactivateTitle: 'Deactivate project',
  deactivateConfirm: 'Deactivate this project? It will be hidden from the default projects list and cannot be edited until reactivated.',
  reactivateTitle: 'Reactivate project',
  reactivateConfirm: 'Reactivate this project? It will reappear in the default projects list and can be edited again.',
  confirmDeactivate: 'Deactivate',
  confirmReactivate: 'Reactivate',
  confirmDelete: 'Delete',
};

const STATE_PALETTE = [
  '#64748b',
  '#2563eb',
  '#0891b2',
  '#16a34a',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#db2777',
];

const EMPTY_AUTOMATION_RULES: Array<ProjectAutomationRule> = [];
const STATE_GROUPS: Array<Option> = [
  { value: 'backlog', label: 'Backlog' },
  { value: 'unstarted', label: 'Todo' },
  { value: 'started', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];
const ESTIMATE_TYPES: Array<Option> = [
  { value: 'categories', label: 'Categories' },
  { value: 'points', label: 'Points' },
];

const SETTINGS_PAGE_SIZE_OPTIONS = [5, 10];
const TABLE_PROPS = {
  tableAction: 'local' as const,
  rowKey: 'id',
  pageSizeOptions: SETTINGS_PAGE_SIZE_OPTIONS,
  toolbar: false,
  columnsMenu: false,
};

const EDIT_DELETE_ACTIONS: Array<RowAction> = [
  { id: 'edit', label: 'Edit' },
  { id: 'delete', label: 'Delete' },
];
const FEATURE_ROW_ACTIONS: Array<RowAction> = [
  { id: 'edit', label: 'Edit' },
];
const ESTIMATE_ROW_ACTIONS: Array<RowAction> = [
  { id: 'edit', label: 'Edit' },
  { id: 'activate', label: 'Use for project' },
  { id: 'delete', label: 'Delete' },
];
const STATE_ROW_ACTIONS: Array<RowAction> = [
  { id: 'edit', label: 'Edit' },
  { id: 'move-up', label: 'Move up' },
  { id: 'move-down', label: 'Move down' },
  { id: 'delete', label: 'Delete' },
];

const FEATURE_COLUMNS: Array<Column> = [
  { key: 'label', header: 'Feature', text: 'wrap', narrow: 'title' },
  { key: 'flag', header: 'Feature flag', narrow: 'inline' },
  { key: 'enabled', header: 'Enabled', align: 'center', narrow: 'inline' },
];
const LABEL_COLUMNS: Array<Column> = [
  { key: 'name', header: 'Name', text: 'wrap', narrow: 'title' },
  { key: 'color', header: 'Color', narrow: 'value' },
];
const STATE_COLUMNS: Array<Column> = [
  { key: 'order', header: 'Order', width: 84, narrow: 'inline' },
  { key: 'name', header: 'Name', text: 'wrap', narrow: 'title' },
  { key: 'group', header: 'Group', narrow: 'inline' },
  { key: 'color', header: 'Color', narrow: 'inline' },
];
const ESTIMATE_COLUMNS: Array<Column> = [
  { key: 'name', header: 'Estimate', text: 'wrap', narrow: 'title' },
  { key: 'type', header: 'Type', narrow: 'inline' },
  { key: 'active', header: 'Active', narrow: 'inline' },
  { key: 'points', header: 'Points', text: 'wrap', narrow: 'value' },
];
const AUTOMATION_COLUMNS: Array<Column> = [
  { key: 'title', header: 'Rule', text: 'wrap', narrow: 'title' },
  { key: 'schedule', header: 'Schedule', narrow: 'inline' },
  { key: 'enabled', header: 'Enabled', align: 'center', narrow: 'inline' },
];

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-col gap-1';
const TITLE = 'm-0 text-heading font-semibold text-text-heading';
const LAYOUT = 'flex w-full min-w-0 flex-col gap-4 md:flex-row';
const NAV = 'flex min-w-0 flex-wrap gap-1 md:w-48 md:shrink-0 md:flex-col';
const CATEGORY = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center rounded-md px-3 text-start text-body text-text-body hover:bg-surface-hover aria-[current=true]:bg-surface-selected ${FOCUS}`;
const CONTENT = 'flex min-w-0 flex-1 flex-col gap-4';
const SECTION = 'flex w-full min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const SECTION_FORM = 'flex w-full min-w-0 flex-wrap items-end gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-3';
const MUTED = 'text-caption text-text-muted';
const FIELD_ROW = 'flex w-full min-w-0 flex-wrap items-end gap-2';
const FLAG = 'rounded-sm bg-surface-hover px-2 py-1 font-mono text-caption text-text-muted';
const SWITCH_CONTROL = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-1 disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ${FOCUS}`;
const SWITCH_TRACK = 'relative inline-flex h-[var(--size-6)] w-[var(--size-10)] shrink-0 items-center rounded-full border-[length:var(--border-width-hairline)] motion-safe:transition-colors motion-safe:duration-fast motion-safe:ease-standard';
const SWITCH_KNOB = 'absolute top-1/2 size-[var(--icon-size-sm)] -translate-y-1/2 rounded-full shadow-sm motion-safe:transition-[left,scale] motion-safe:duration-[var(--duration-aggressive)] motion-safe:ease-[var(--easing-standard)]';
const SWATCH = 'inline-block size-[var(--size-4)] shrink-0 rounded-full border-[length:var(--border-width-hairline)] border-border-default';

type EditKind = 'feature' | 'label' | 'state' | 'estimate' | 'automation';
interface EditTarget {
  kind: EditKind;
  id: string;
}
interface DeleteTarget {
  kind: EditKind;
  id: string;
  label: string;
}

/**
 * Local-mode table rows: the data source reads the latest rows from a ref, and a row change reloads once.
 *
 * @param rows - Current row set for the table.
 * @returns The table ref and a stable local data source.
 */
function useLocalTableRows(rows: Array<Record<string, unknown>>) {
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const tableRef = useRef<PaginatedTableHandle | null>(null);
  const dataSource = useCallback(async (): Promise<PageResult> => ({
    count: rowsRef.current.length,
    next: null,
    previous: null,
    results: rowsRef.current,
  }), []);
  const signature = JSON.stringify(rows);
  const lastSignature = useRef(signature);
  useEffect(() => {
    if (lastSignature.current === signature) return;
    lastSignature.current = signature;
    tableRef.current?.reload();
  }, [signature]);
  return { tableRef, dataSource };
}

/**
 * Project settings shell with category navigation and editable settings sections.
 */
export const ProjectSettings = forwardRef<HTMLDivElement, ProjectSettingsProps>(function ProjectSettings(
  {
    projectName = '',
    activeCategory = 'general',
    categories,
    onCategoryChange,
    locale,
    general,
    onSaveGeneral,
    features = [],
    onToggleFeature,
    labels = [],
    onCreateLabel,
    onUpdateLabel,
    onDeleteLabel,
    states = [],
    onCreateState,
    onUpdateState,
    onDeleteState,
    onReorderStates,
    alwaysShowStatuses = false,
    onAlwaysShowStatusesChange,
    estimates = [],
    estimatesError = null,
    onRetryEstimates,
    onCreateEstimate,
    onUpdateEstimate,
    onDeleteEstimate,
    onAddEstimatePoint,
    onUpdateEstimatePoint,
    onDeleteEstimatePoint,
    onSelectEstimate,
    automationRules = EMPTY_AUTOMATION_RULES,
    onToggleAutomation,
    onSaveAutomation,
    onDeleteAutomation,
    integrations,
    deactivated = false,
    onDeactivate,
    onReactivate,
    deactivating = false,
    actionError = null,
    readOnly = false,
    loading = false,
    error = false,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('project-settings');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const blocked = readOnly || disabled;
  const statesAttr = [readOnly && 'read-only', loading && 'loading', error && 'error', disabled && 'disabled'].filter(Boolean).join(' ');
  const defaultCategories: Array<ProjectSettingsCategory> = [
    { id: 'general', label: t('general') },
    { id: 'features', label: t('features') },
    { id: 'labels', label: t('labels') },
    { id: 'states', label: t('states') },
    { id: 'estimates', label: t('estimates') },
    { id: 'automation', label: t('automation') },
  ];
  const navItems = categories ?? defaultCategories;
  const [category, setCategory] = useState(activeCategory);
  const [draft, setDraft] = useState<ProjectGeneral>(general ?? { name: projectName, identifier: '', description: '' });
  const [labelName, setLabelName] = useState('');
  const [stateName, setStateName] = useState('');
  const [stateColor, setStateColor] = useState(STATE_PALETTE[0]);
  const [stateGroup, setStateGroup] = useState('backlog');
  const [estimateName, setEstimateName] = useState('');
  const [estimateType, setEstimateType] = useState('categories');
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(STATE_PALETTE[0]);
  const [editGroup, setEditGroup] = useState('backlog');
  const [editType, setEditType] = useState('categories');
  const [editMonth, setEditMonth] = useState('1');
  const [editEnabled, setEditEnabled] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [editingPoint, setEditingPoint] = useState<{ estimateId: string; pointId: string } | null>(null);
  const [editPointValue, setEditPointValue] = useState('');
  const [editPointKey, setEditPointKey] = useState('0');
  const [pointDraft, setPointDraft] = useState('');
  const [dragStateId, setDragStateId] = useState<string | null>(null);
  const [dragOverStateId, setDragOverStateId] = useState<string | null>(null);
  const [rules, setRules] = useState<Array<ProjectAutomationRule>>(automationRules);
  const [confirmLifecycle, setConfirmLifecycle] = useState<'deactivate' | 'reactivate' | null>(null);

  useEffect(() => {
    setRules(automationRules);
  }, [automationRules]);

  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const monthFmt = new Intl.DateTimeFormat(locale, { month: 'long' });
  const numFmt = new Intl.NumberFormat(locale);
  const monthOptions: Array<Option> = months.map((m) => ({ value: String(m), label: `${numFmt.format(m)} ${monthFmt.format(new Date(2026, m - 1, 1))}` }));
  const stateGroupLabel = (group?: string) => STATE_GROUPS.find((g) => g.value === group)?.label ?? group ?? '';
  const typeLabel = (type: ProjectAutomationRule['type']) => t(type === 'auto-archive' ? 'autoArchive' : type === 'auto-close' ? 'autoClose' : 'customRule');
  const titleOf = (rule: ProjectAutomationRule) => rule.title ?? typeLabel(rule.type);

  const featureRows = features.map((feature) => ({
    id: feature.id,
    label: feature.label,
    flag: feature.flag,
    enabled: Boolean(feature.enabled),
    locked: Boolean(feature.locked),
  }));
  const labelRows = labels.map((label) => ({
    id: label.id,
    name: label.name,
    color: label.color || STATE_PALETTE[0],
  }));
  const stateRows = states.map((state, index) => ({
    id: state.id,
    order: String(index + 1),
    name: state.name,
    group: state.group || 'backlog',
    color: state.color || STATE_PALETTE[0],
    sequence: state.sequence ?? index,
    default: Boolean(state.default),
  }));
  const estimateRows = estimates.map((estimate) => {
    const estimatePoints = Array.isArray(estimate.points) ? estimate.points.filter(Boolean) : [];
    const sortedPoints = [...estimatePoints].sort((a, b) => (a.key ?? 0) - (b.key ?? 0));
    return {
      id: estimate.id,
      name: estimate.name || 'Estimate',
      type: estimate.type || 'categories',
      active: estimate.isActive ? 'Active' : 'Inactive',
      points: sortedPoints.length
        ? sortedPoints.map((point) => point.value).filter(Boolean).join(', ')
        : estimate.value || t('noPoints'),
    };
  });
  const automationRows = rules.map((rule) => ({
    id: rule.id,
    title: titleOf(rule),
    schedule: rule.enabled ? t('scheduleMonths', { months: rule.month ?? 1 }) : t('scheduleUnset'),
    enabled: Boolean(rule.enabled),
  }));

  const featuresTable = useLocalTableRows(featureRows);
  const labelsTable = useLocalTableRows(labelRows);
  const statesTable = useLocalTableRows(stateRows);
  const estimatesTable = useLocalTableRows(estimateRows);
  const automationTable = useLocalTableRows(automationRows);

  const editingFeature = editTarget?.kind === 'feature' ? features.find((entry) => entry.id === editTarget.id) ?? null : null;
  const editingEstimate = editTarget?.kind === 'estimate' ? estimates.find((entry) => entry.id === editTarget.id) ?? null : null;
  const editingPoints =
    editingEstimate && Array.isArray(editingEstimate.points)
      ? [...editingEstimate.points].filter(Boolean).sort((a, b) => (a.key ?? 0) - (b.key ?? 0))
      : [];
  const editingRule = editTarget?.kind === 'automation' ? rules.find((entry) => entry.id === editTarget.id) ?? null : null;

  const choose = (id: string) => {
    setCategory(id);
    onCategoryChange?.(id);
  };

  const saveRule = (rule: ProjectAutomationRule) => {
    setRules((prev) => prev.map((r) => (r.id === rule.id ? rule : r)));
    onSaveAutomation?.(rule);
  };

  const stateDrop = (event: ReactDragEvent<HTMLElement>, targetId: string) => {
    event.preventDefault();
    const sourceId = dragStateId ?? '';
    setDragStateId(null);
    setDragOverStateId(null);
    if (!sourceId || sourceId === targetId) return;
    const ids = states.map((s) => s.id);
    const from = ids.indexOf(sourceId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1);
    ids.splice(to, 0, sourceId);
    onReorderStates?.(ids);
  };

  const stateDropProps = (targetId: string) => ({
    onDragOver: (event: ReactDragEvent<HTMLElement>) => {
      if (!dragStateId) return;
      event.preventDefault();
      if (dragStateId !== targetId) setDragOverStateId(targetId);
    },
    onDrop: (event: ReactDragEvent<HTMLElement>) => stateDrop(event, targetId),
  });

  const moveStateBy = (stateId: string, delta: number) => {
    const ids = states.map((state) => state.id);
    const at = ids.indexOf(stateId);
    const to = at + delta;
    if (at < 0 || to < 0 || to >= ids.length) return;
    ids.splice(at, 1);
    ids.splice(to, 0, stateId);
    onReorderStates?.(ids);
  };

  const openEdit = (kind: EditKind, id: string) => {
    setEditError(null);
    setEditingPoint(null);
    setPointDraft('');
    if (kind === 'feature') {
      const feature = features.find((entry) => entry.id === id);
      if (!feature) return;
      setEditName(feature.label);
      setEditEnabled(Boolean(feature.enabled));
    } else if (kind === 'label') {
      const label = labels.find((entry) => entry.id === id);
      if (!label) return;
      setEditName(label.name);
      setEditColor(label.color || STATE_PALETTE[0]);
    } else if (kind === 'state') {
      const state = states.find((entry) => entry.id === id);
      if (!state) return;
      setEditName(state.name);
      setEditColor(state.color || STATE_PALETTE[0]);
      setEditGroup(state.group || 'backlog');
    } else if (kind === 'estimate') {
      const estimate = estimates.find((entry) => entry.id === id);
      if (!estimate) return;
      setEditName(estimate.name || 'Estimate');
      setEditType(estimate.type || 'categories');
    } else {
      const rule = rules.find((entry) => entry.id === id);
      if (!rule) return;
      setEditMonth(String(rule.month ?? 1));
      setEditEnabled(Boolean(rule.enabled));
    }
    setEditTarget({ kind, id });
  };

  const closeEdit = () => {
    setEditTarget(null);
    setEditError(null);
    setEditingPoint(null);
    setPointDraft('');
  };

  const submitEdit = () => {
    if (!editTarget) return;
    const { kind, id } = editTarget;
    if (kind === 'feature') {
      const feature = features.find((entry) => entry.id === id);
      if (!feature) {
        closeEdit();
        return;
      }
      if (editEnabled !== Boolean(feature.enabled)) onToggleFeature?.(id, editEnabled);
      closeEdit();
      return;
    }
    if (kind === 'label') {
      const name = editName.trim();
      if (!name) {
        setEditError(t('nameRequired'));
        return;
      }
      onUpdateLabel?.(id, { name, color: editColor });
      closeEdit();
      return;
    }
    if (kind === 'state') {
      const name = editName.trim();
      if (!name) {
        setEditError(t('nameRequired'));
        return;
      }
      onUpdateState?.(id, { name, color: editColor, group: editGroup });
      closeEdit();
      return;
    }
    if (kind === 'estimate') {
      const name = editName.trim();
      if (!name) {
        setEditError(t('nameRequired'));
        return;
      }
      onUpdateEstimate?.(id, { name, type: editType });
      closeEdit();
      return;
    }
    if (editingRule) {
      const month = Math.min(12, Math.max(1, Number(editMonth) || 1));
      saveRule({ ...editingRule, month, enabled: editEnabled });
      closeEdit();
    }
  };

  const requestDelete = (kind: EditKind, id: string, label: string) => {
    setDeleteTarget({ kind, id, label });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const { kind, id } = deleteTarget;
    setDeleteTarget(null);
    if (kind === 'label') onDeleteLabel?.(id);
    else if (kind === 'state') onDeleteState?.(id);
    else if (kind === 'estimate') onDeleteEstimate?.(id);
    else if (kind === 'automation') onDeleteAutomation?.(id);
  };

  const startPointEdit = (estimateId: string, point: ProjectEstimatePointItem) => {
    setEditingPoint({ estimateId, pointId: point.id });
    setEditPointValue(point.value);
    setEditPointKey(String(point.key ?? 0));
  };

  const submitPointEdit = (estimateId: string, pointId: string) => {
    const parsedKey = Number(editPointKey);
    onUpdateEstimatePoint?.(estimateId, pointId, {
      value: editPointValue,
      ...(Number.isFinite(parsedKey) ? { key: Math.max(0, Math.floor(parsedKey)) } : {}),
    });
    setEditingPoint(null);
  };

  const switchControl = (
    checked: boolean,
    label: string,
    part: string,
    onToggle: () => void,
    switchDisabled: boolean,
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-part={part}
      disabled={switchDisabled}
      onClick={onToggle}
      className={SWITCH_CONTROL}
    >
      <span
        aria-hidden="true"
        className={`${SWITCH_TRACK} ${checked ? 'border-transparent bg-surface-brand' : 'border-border-control bg-surface-sunken'}`}
      >
        <span
          className={`${SWITCH_KNOB} ${checked ? 'start-[calc(100%-var(--icon-size-sm))] bg-surface-raised' : 'start-[var(--border-width-thin)] bg-text-body'}`}
        />
      </span>
      <span className="whitespace-nowrap text-caption text-text-muted">{checked ? t('on') : t('off')}</span>
    </button>
  );

  const tableEmpty = (title: string, description: string) => ({ emptyTitle: title, emptyDescription: description });

  const editTitle =
    editTarget?.kind === 'feature'
      ? t('editFeature')
      : editTarget?.kind === 'label'
      ? t('editLabel')
      : editTarget?.kind === 'state'
        ? t('editState')
        : editTarget?.kind === 'estimate'
          ? t('editEstimate')
          : editTarget?.kind === 'automation'
            ? t('editAutomation')
            : '';

  const deleteTitle =
    deleteTarget?.kind === 'label'
      ? t('deleteLabel')
      : deleteTarget?.kind === 'state'
        ? t('deleteState')
        : deleteTarget?.kind === 'estimate'
          ? t('deleteEstimate')
          : deleteTarget?.kind === 'automation'
            ? t('deleteAutomation')
            : '';

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="project-settings"
      data-part="root"
      data-state={statesAttr || undefined}
      role="region"
      aria-label={t('title')}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <h2 data-part="title" className={TITLE}>{t('title')}</h2>
        {projectName ? <span className={MUTED}>{projectName}</span> : null}
      </header>

      {loading ? <span className="sr-only" role="status">{t('loading')}</span> : null}
      {error ? <InlineAlert tone="error" title={t('error')} /> : null}
      {readOnly ? <InlineAlert tone="info" title={t('readOnly')} /> : null}

      <div data-part="content" className={LAYOUT}>
        <nav data-part="nav" aria-label={t('categoriesLabel')} className={NAV}>
          {navItems.map((cat) => (
            <button
              key={cat.id}
              type="button"
              data-part="category"
              aria-current={cat.id === category ? 'true' : undefined}
              className={CATEGORY}
              onClick={() => choose(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </nav>

        <div className={CONTENT}>
          {actionError ? <InlineAlert tone="error" title={actionError} /> : null}

          <section data-part="section" data-section="general" hidden={category !== 'general'} className={SECTION} aria-label={t('general')}>
            {deactivated ? (
              <InlineAlert tone="warning" title={t('projectDeactivated')} description={t('projectDeactivatedHint')} />
            ) : null}
            <div data-part="form" className="flex w-full min-w-0 flex-col gap-3">
              <InputText label={t('name')} value={draft.name} disabled={blocked || deactivated} onChange={(v) => setDraft({ ...draft, name: v })} />
              <InputText label={t('identifier')} value={draft.identifier} disabled={blocked || deactivated} onChange={(v) => setDraft({ ...draft, identifier: v })} />
              <InputTextarea label={t('description')} value={draft.description ?? ''} disabled={blocked || deactivated} onChange={(v) => setDraft({ ...draft, description: v })} />
              <div className={FIELD_ROW}>
                <Button data-part="save-general" disabled={blocked || deactivated} onClick={() => onSaveGeneral?.(draft)}>
                  {t('save')}
                </Button>
              </div>
            </div>
            <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <strong className="text-body text-text-heading">
                  {deactivated ? t('reactivateProject') : t('deactivateProject')}
                </strong>
                <span className={MUTED}>
                  {deactivated ? t('projectDeactivatedHint') : t('deactivateConfirm')}
                </span>
              </div>
              {deactivated ? (
                <Button
                  data-part="reactivate-project"
                  disabled={blocked || deactivating}
                  loading={deactivating}
                  onClick={() => setConfirmLifecycle('reactivate')}
                >
                  {t('reactivateProject')}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  data-part="deactivate-project"
                  disabled={blocked || deactivating}
                  loading={deactivating}
                  onClick={() => setConfirmLifecycle('deactivate')}
                >
                  {t('deactivateProject')}
                </Button>
              )}
            </div>
          </section>

          <section data-part="section" data-section="features" hidden={category !== 'features'} className={SECTION} aria-label={t('features')}>
            <div className={SECTION_FORM}>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <strong className="text-body text-text-heading">{t('featuresIntro')}</strong>
                <span className={MUTED}>{t('featuresIntroHint')}</span>
              </div>
            </div>
            <PaginatedTable
              {...TABLE_PROPS}
              ref={featuresTable.tableRef}
              id="project-settings-features"
              columns={FEATURE_COLUMNS}
              dataSource={featuresTable.dataSource}
              rowActions={FEATURE_ROW_ACTIONS}
              onRowAction={(event) => {
                if (event.action === 'edit') openEdit('feature', event.rowId);
              }}
              {...tableEmpty(t('noFeatures'), t('noFeaturesHint'))}
              renderCell={(column, row) => {
                if (column.key === 'flag') {
                  return <code data-part="feature-flag" className={FLAG}>{t('featureFlag', { flag: String(row.flag ?? '') })}</code>;
                }
                if (column.key === 'enabled') {
                  return <span className="text-caption text-text-body">{row.enabled ? t('on') : t('off')}</span>;
                }
                return null;
              }}
            />
          </section>

          <section data-part="section" data-section="labels" hidden={category !== 'labels'} className={SECTION} aria-label={t('labels')}>
            <div className={SECTION_FORM}>
              <div className="min-w-[180px] flex-1">
                <InputText label={t('labelName')} value={labelName} disabled={blocked} onChange={setLabelName} />
              </div>
              <Button
                data-part="add-label"
                disabled={blocked}
                onClick={() => {
                  onCreateLabel?.(labelName);
                  setLabelName('');
                }}
              >
                {t('addLabel')}
              </Button>
            </div>
            <PaginatedTable
              {...TABLE_PROPS}
              ref={labelsTable.tableRef}
              id="project-settings-labels"
              columns={LABEL_COLUMNS}
              dataSource={labelsTable.dataSource}
              rowActions={EDIT_DELETE_ACTIONS}
              onRowAction={(event) => {
                if (event.action === 'delete') {
                  const label = labels.find((entry) => entry.id === event.rowId);
                  if (label) requestDelete('label', label.id, label.name);
                  return;
                }
                if (event.action === 'edit') openEdit('label', event.rowId);
              }}
              {...tableEmpty(t('noLabels'), t('noLabelsHint'))}
              renderCell={(column, row) => {
                if (column.key !== 'color') return null;
                const label = labels.find((entry) => entry.id === row.id);
                if (!label) return null;
                return (
                  <span className="inline-flex items-center gap-2">
                    <span aria-hidden="true" data-part="label-color" style={{ background: label.color || STATE_PALETTE[0] }} className={SWATCH} />
                    <span className="font-mono text-caption text-text-muted">{label.color || STATE_PALETTE[0]}</span>
                  </span>
                );
              }}
            />
          </section>

          <section data-part="section" data-section="states" hidden={category !== 'states'} className={SECTION} aria-label={t('states')}>
            <div className={SECTION_FORM}>
              <div className="min-w-[160px] flex-1">
                <InputText label={t('stateName')} value={stateName} disabled={blocked} onChange={setStateName} />
              </div>
              <div className="min-w-[140px] flex-1">
                <InputSelect label={t('group')} options={STATE_GROUPS} value={stateGroup} disabled={blocked} onChange={(v) => setStateGroup(String(v))} />
              </div>
              <div className="min-w-[180px] flex-1">
                <ColorPicker label={t('color')} value={stateColor} presets={STATE_PALETTE} disabled={blocked} onChange={setStateColor} />
              </div>
              <Button
                data-part="add-state"
                disabled={blocked}
                onClick={() => {
                  onCreateState?.({ name: stateName, color: stateColor, group: stateGroup });
                  setStateName('');
                }}
              >
                {t('addState')}
              </Button>
            </div>
            <label className="flex w-fit items-center gap-2 text-body text-text-body">
              <input
                type="checkbox"
                data-part="always-show-statuses"
                checked={Boolean(alwaysShowStatuses)}
                disabled={blocked}
                onChange={(event) => onAlwaysShowStatusesChange?.(event.target.checked)}
              />
              <span>{t('alwaysShowStatuses')}</span>
            </label>
            <PaginatedTable
              {...TABLE_PROPS}
              ref={statesTable.tableRef}
              id="project-settings-states"
              columns={STATE_COLUMNS}
              dataSource={statesTable.dataSource}
              rowActions={STATE_ROW_ACTIONS}
              onRowAction={(event) => {
                if (event.action === 'delete') {
                  const state = states.find((entry) => entry.id === event.rowId);
                  if (state) requestDelete('state', state.id, state.name);
                  return;
                }
                if (event.action === 'move-up') {
                  moveStateBy(event.rowId, -1);
                  return;
                }
                if (event.action === 'move-down') {
                  moveStateBy(event.rowId, 1);
                  return;
                }
                if (event.action === 'edit') openEdit('state', event.rowId);
              }}
              {...tableEmpty(t('noStates'), t('noStatesHint'))}
              renderCell={(column, row) => {
                const state = states.find((entry) => entry.id === row.id);
                if (!state) return null;
                if (column.key === 'order') {
                  return (
                    <span {...stateDropProps(state.id)} className={`inline-flex items-center gap-1 rounded-sm ${dragOverStateId === state.id ? 'bg-surface-selected' : ''}`}>
                      <button
                        type="button"
                        data-part="state-drag-handle"
                        draggable={!blocked}
                        aria-label={`${t('dragToReorder')}: ${state.name}`}
                        title={t('dragToReorder')}
                        disabled={blocked}
                        onDragStart={(event) => {
                          setDragStateId(state.id);
                          try {
                            event.dataTransfer?.setData('text/plain', state.id);
                            if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
                          } catch {
                            /* jsdom */
                          }
                        }}
                        onDragEnd={() => {
                          setDragStateId(null);
                          setDragOverStateId(null);
                        }}
                        className={`inline-flex min-h-[var(--component-field-height)] cursor-grab items-center justify-center px-1 text-text-muted ${FOCUS}`}
                      >
                        <GripVertical className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                      </button>
                    </span>
                  );
                }
                if (column.key === 'name') {
                  return (
                    <span {...stateDropProps(state.id)} className={`flex min-w-0 items-center break-words rounded-sm ${dragOverStateId === state.id ? 'bg-surface-selected' : ''}`}>
                      {state.name}
                      {state.default ? <span className={MUTED}> · Default</span> : null}
                    </span>
                  );
                }
                if (column.key === 'group') {
                  return <span>{stateGroupLabel(state.group)}</span>;
                }
                if (column.key === 'color') {
                  return (
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden="true" style={{ background: state.color || STATE_PALETTE[0] }} className={SWATCH} />
                      <span className="font-mono text-caption text-text-muted">{state.color || STATE_PALETTE[0]}</span>
                    </span>
                  );
                }
                return null;
              }}
            />
          </section>

          <section data-part="section" data-section="estimates" hidden={category !== 'estimates'} className={SECTION} aria-label={t('estimates')}>
            {estimatesError ? (
              <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
                <div className="min-w-0 flex-1"><InlineAlert tone="error" title={estimatesError} /></div>
                {onRetryEstimates ? (
                  <Button variant="secondary" data-part="retry-estimates" onClick={onRetryEstimates}>{t('retry')}</Button>
                ) : null}
              </div>
            ) : null}
            <div className={SECTION_FORM}>
              <div className="min-w-[180px] flex-1">
                <InputText label={t('estimateName')} value={estimateName} disabled={blocked} onChange={setEstimateName} />
              </div>
              <div className="min-w-[150px] flex-1">
                <InputSelect label={t('estimateType')} options={ESTIMATE_TYPES} value={estimateType} disabled={blocked} onChange={(v) => setEstimateType(String(v))} />
              </div>
              <Button
                data-part="add-estimate"
                disabled={blocked}
                onClick={() => {
                  onCreateEstimate?.(estimateName, estimateType);
                  setEstimateName('');
                }}
              >
                {t('addEstimate')}
              </Button>
            </div>
            <PaginatedTable
              {...TABLE_PROPS}
              ref={estimatesTable.tableRef}
              id="project-settings-estimates"
              columns={ESTIMATE_COLUMNS}
              dataSource={estimatesTable.dataSource}
              rowActions={ESTIMATE_ROW_ACTIONS}
              onRowAction={(event) => {
                if (event.action === 'delete') {
                  const estimate = estimates.find((entry) => entry.id === event.rowId);
                  if (estimate) requestDelete('estimate', estimate.id, estimate.name || 'Estimate');
                  return;
                }
                if (event.action === 'activate') {
                  const estimate = estimates.find((entry) => entry.id === event.rowId);
                  if (estimate && !estimate.isActive) onSelectEstimate?.(estimate.id);
                  return;
                }
                if (event.action === 'edit') openEdit('estimate', event.rowId);
              }}
              {...tableEmpty(t('noEstimates'), t('noEstimatesHint'))}
              renderCell={(column, row) => {
                if (column.key !== 'active') return null;
                const estimate = estimates.find((entry) => entry.id === row.id);
                if (!estimate) return null;
                return estimate.isActive ? <Badge tone="brand" label={t('active')} /> : <span className={MUTED}>Inactive</span>;
              }}
            />
          </section>

          <section data-part="section" data-section="automation" hidden={category !== 'automation'} className={SECTION} aria-label={t('automation')}>
            <div className={SECTION_FORM}>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <strong className="text-body text-text-heading">{t('automationIntro')}</strong>
                <span className={MUTED}>{t('automationIntroHint')}</span>
              </div>
            </div>
            <PaginatedTable
              {...TABLE_PROPS}
              ref={automationTable.tableRef}
              id="project-settings-automation"
              columns={AUTOMATION_COLUMNS}
              dataSource={automationTable.dataSource}
              rowActions={EDIT_DELETE_ACTIONS}
              onRowAction={(event) => {
                if (event.action === 'delete') {
                  const rule = rules.find((entry) => entry.id === event.rowId);
                  if (rule) requestDelete('automation', rule.id, titleOf(rule));
                  return;
                }
                if (event.action === 'edit') openEdit('automation', event.rowId);
              }}
              {...tableEmpty(t('noAutomation'), t('noAutomationHint'))}
              renderCell={(column, row) => {
                if (column.key !== 'enabled') return null;
                const rule = rules.find((entry) => entry.id === row.id);
                if (!rule) return null;
                return <span className="text-caption text-text-body">{rule.enabled ? t('on') : t('off')}</span>;
              }}
            />
          </section>

          <section data-part="section" data-section="integrations" hidden={category !== 'integrations'} className="flex w-full min-w-0 flex-col gap-3" aria-label={t('integrations')}>
            {integrations ?? <span className={MUTED}>{t('noIntegrations')}</span>}
          </section>
        </div>
      </div>

      <Dialog
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) closeEdit();
        }}
        title={editTitle}
        content={
          <div className="flex w-full min-w-0 flex-col gap-3">
            {editError ? <InlineAlert tone="error" title={editError} /> : null}
            {actionError ? <InlineAlert tone="error" title={actionError} /> : null}
            {editTarget?.kind === 'feature' && editingFeature ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-body text-text-heading">{editingFeature.label}</strong>
                  <code data-part="feature-flag" className={FLAG}>{t('featureFlag', { flag: editingFeature.flag })}</code>
                </div>
                {switchControl(
                  editEnabled,
                  editingFeature.label,
                  'feature-toggle',
                  () => setEditEnabled((value) => !value),
                  blocked || Boolean(editingFeature.locked),
                )}
              </>
            ) : null}
            {editTarget?.kind === 'label' ? (
              <>
                <InputText label={t('labelName')} value={editName} disabled={blocked} onChange={setEditName} />
                <ColorPicker label={t('color')} value={editColor} presets={STATE_PALETTE} disabled={blocked} onChange={setEditColor} />
              </>
            ) : null}
            {editTarget?.kind === 'state' ? (
              <>
                <InputText label={t('stateName')} value={editName} disabled={blocked} onChange={setEditName} />
                <InputSelect label={t('group')} options={STATE_GROUPS} value={editGroup} disabled={blocked} onChange={(v) => setEditGroup(String(v))} />
                <ColorPicker label={t('color')} value={editColor} presets={STATE_PALETTE} disabled={blocked} onChange={setEditColor} />
              </>
            ) : null}
            {editTarget?.kind === 'estimate' ? (
              <>
                <InputText label={t('estimateName')} value={editName} disabled={blocked} onChange={setEditName} />
                <InputSelect label={t('estimateType')} options={ESTIMATE_TYPES} value={editType} disabled={blocked} onChange={(v) => setEditType(String(v))} />
                <div className="flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-2">
                  <strong className="text-body text-text-heading">{t('estimatePoints')}</strong>
                  <ul className="m-0 flex w-full list-none flex-col gap-2 p-0">
                    {editingPoints.length ? (
                      editingPoints.map((point) => (
                        <li
                          key={point.id}
                          data-part="estimate-point"
                          className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-2"
                        >
                          {editingPoint?.estimateId === editingEstimate?.id && editingPoint.pointId === point.id ? (
                            <div className={FIELD_ROW}>
                              <div className="min-w-[120px] flex-1">
                                <InputText label={t('pointValue')} value={editPointValue} disabled={blocked} onChange={setEditPointValue} />
                              </div>
                              <div className="min-w-[90px]">
                                <InputText label={t('key')} value={editPointKey} disabled={blocked} inputMode="numeric" onChange={setEditPointKey} />
                              </div>
                              <Button data-part="save-estimate-point" disabled={blocked} onClick={() => submitPointEdit(editingEstimate.id, point.id)}>{t('saveShort')}</Button>
                              <Button variant="ghost" data-part="cancel-estimate-point" onClick={() => setEditingPoint(null)}>{t('cancel')}</Button>
                            </div>
                          ) : (
                            <>
                              <span className="min-w-0 flex-1 text-body text-text-body">
                                <span className="font-mono text-caption text-text-muted">{point.key ?? ''}</span> · {point.value}
                              </span>
                              <div className="row" style={{ gap: 6 }}>
                                {onUpdateEstimatePoint ? (
                                  <Button variant="ghost" data-part="edit-estimate-point" disabled={blocked} onClick={() => startPointEdit(editingEstimate.id, point)}>{t('edit')}</Button>
                                ) : null}
                                {onDeleteEstimatePoint ? (
                                  <Button variant="ghost" data-part="delete-estimate-point" disabled={blocked} onClick={() => onDeleteEstimatePoint(editingEstimate.id, point.id)}>{t('delete')}</Button>
                                ) : null}
                              </div>
                            </>
                          )}
                        </li>
                      ))
                    ) : (
                      <li className={MUTED}>{t('noPoints')}</li>
                    )}
                  </ul>
                  {editingEstimate ? (
                    <div className={FIELD_ROW}>
                      <div className="min-w-[140px] flex-1">
                        <InputText
                          label={t('pointValue')}
                          value={pointDraft}
                          disabled={blocked}
                          onChange={setPointDraft}
                        />
                      </div>
                      <Button
                        data-part="add-estimate-point"
                        disabled={blocked}
                        onClick={() => {
                          onAddEstimatePoint?.(editingEstimate.id, pointDraft);
                          setPointDraft('');
                        }}
                      >
                        {t('addPoint')}
                      </Button>
                    </div>
                  ) : null}
                </div>
              </>
            ) : null}
            {editTarget?.kind === 'automation' && editingRule ? (
              <>
                <InputSelect label={t('month')} options={monthOptions} value={editMonth} disabled={blocked} onChange={(v) => setEditMonth(String(v))} />
                {switchControl(
                  editEnabled,
                  titleOf(editingRule),
                  'automation-toggle',
                  () => setEditEnabled((value) => !value),
                  blocked,
                )}
              </>
            ) : null}
          </div>
        }
        footer={
          <div className={FIELD_ROW}>
            <Button variant="secondary" data-part="edit-cancel" disabled={blocked} onClick={closeEdit}>{t('cancel')}</Button>
            <Button data-part="edit-save" disabled={blocked} onClick={submitEdit}>{t('saveShort')}</Button>
          </div>
        }
      />

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        variant="confirm"
        tone="danger"
        title={deleteTitle}
        content={
          <p className="m-0 text-body text-text-body">
            {deleteTarget?.kind === 'automation'
              ? t('deleteAutomationConfirm', { label: deleteTarget?.label ?? '' })
              : t('deleteConfirm', { label: deleteTarget?.label ?? '' })}
          </p>
        }
        footer={
          <div className={FIELD_ROW}>
            <Button variant="secondary" data-part="delete-cancel" onClick={() => setDeleteTarget(null)}>{t('cancel')}</Button>
            <Button data-part="delete-confirm" onClick={confirmDelete}>{t('confirmDelete')}</Button>
          </div>
        }
      />

      <Dialog
        open={confirmLifecycle !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmLifecycle(null);
        }}
        variant="confirm"
        tone={confirmLifecycle === 'deactivate' ? 'danger' : 'default'}
        title={confirmLifecycle === 'deactivate' ? t('deactivateTitle') : t('reactivateTitle')}
        content={
          <p className="m-0 text-body text-text-body">
            {confirmLifecycle === 'deactivate' ? t('deactivateConfirm') : t('reactivateConfirm')}
          </p>
        }
        footer={
          <div className={FIELD_ROW}>
            <Button variant="secondary" data-part="lifecycle-cancel" disabled={deactivating} onClick={() => setConfirmLifecycle(null)}>{t('cancel')}</Button>
            <Button
              data-part="lifecycle-confirm"
              disabled={deactivating}
              loading={deactivating}
              onClick={() => {
                const action = confirmLifecycle;
                setConfirmLifecycle(null);
                if (action === 'deactivate') void onDeactivate?.();
                else if (action === 'reactivate') void onReactivate?.();
              }}
            >
              {confirmLifecycle === 'deactivate' ? t('confirmDeactivate') : t('confirmReactivate')}
            </Button>
          </div>
        }
      />
    </div>
  );
});
