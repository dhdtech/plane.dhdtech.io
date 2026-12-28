/** Project settings shell: categories, feature flags, label/state/estimate editors and automation forms. */
import {
  forwardRef,
  useEffect,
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
import { translatorFor } from '../messages';
import type { Option } from '../types';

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
  onDeleteLabel?: (id: string) => void;
  states?: Array<ProjectState>;
  onCreateState?: (payload: StateDraft) => void;
  onUpdateState?: (id: string, changes: Partial<StateDraft>) => void;
  onDeleteState?: (id: string) => void;
  onReorderStates?: (orderedIds: Array<string>) => void;
  alwaysShowStatuses?: boolean;
  onAlwaysShowStatusesChange?: (next: boolean) => void;
  estimates?: Array<ProjectEstimate>;
  onCreateEstimate?: (name: string, type: string) => void;
  onDeleteEstimate?: (id: string) => void;
  onAddEstimatePoint?: (estimateId: string, value: string) => void;
  onDeleteEstimatePoint?: (estimateId: string, pointId: string) => void;
  onSelectEstimate?: (id: string) => void;
  automationRules?: Array<ProjectAutomationRule>;
  onToggleAutomation?: (id: string, enabled: boolean) => void;
  onSaveAutomation?: (rule: ProjectAutomationRule) => void;
  onDeleteAutomation?: (id: string) => void;
  integrations?: ReactNode;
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
  typeCategories: 'Categories',
  typePoints: 'Points',
  points: 'Points',
  noPoints: 'No estimate points yet.',
  pointValue: 'Point value',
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
  scheduleValue: '{month} {day}',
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
  stateGroups: 'backlog:Backlog,unstarted:Todo,started:In progress,completed:Completed,cancelled:Cancelled',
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
const LIST = 'm-0 flex w-full list-none flex-col gap-2 p-0';
const ROW = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-2';
const TEXT = 'min-w-0 flex-1 text-body text-text-body break-words';
const MUTED = 'text-caption text-text-muted';
const FIELD_ROW = 'flex w-full min-w-0 flex-wrap items-end gap-2';
const FLAG = 'rounded-sm bg-surface-hover px-2 py-1 font-mono text-caption text-text-muted';
const SWITCH_CONTROL = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-1 disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ${FOCUS}`;
const SWITCH_TRACK = 'relative inline-flex h-[var(--size-6)] w-[var(--size-10)] shrink-0 items-center rounded-full border-[length:var(--border-width-hairline)] motion-safe:transition-colors motion-safe:duration-fast motion-safe:ease-standard';
const SWITCH_KNOB = 'absolute top-1/2 size-[var(--icon-size-sm)] -translate-y-1/2 rounded-full shadow-sm motion-safe:transition-[left,scale] motion-safe:duration-[var(--duration-aggressive)] motion-safe:ease-[var(--easing-standard)]';
const SWATCH = 'inline-block size-[var(--size-4)] shrink-0 rounded-full border-[length:var(--border-width-hairline)] border-border-default';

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
    onDeleteLabel,
    states = [],
    onCreateState,
    onUpdateState,
    onDeleteState,
    onReorderStates,
    alwaysShowStatuses = false,
    onAlwaysShowStatusesChange,
    estimates = [],
    onCreateEstimate,
    onDeleteEstimate,
    onAddEstimatePoint,
    onDeleteEstimatePoint,
    onSelectEstimate,
    automationRules = EMPTY_AUTOMATION_RULES,
    onToggleAutomation,
    onSaveAutomation,
    onDeleteAutomation,
    integrations,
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
  const [editingStateId, setEditingStateId] = useState<string | null>(null);
  const [editStateName, setEditStateName] = useState('');
  const [editStateColor, setEditStateColor] = useState(STATE_PALETTE[0]);
  const [editStateGroup, setEditStateGroup] = useState('backlog');
  const [dragStateId, setDragStateId] = useState<string | null>(null);
  const [dragOverStateId, setDragOverStateId] = useState<string | null>(null);
  const [estimateName, setEstimateName] = useState('');
  const [estimateType, setEstimateType] = useState('categories');
  const [pointDrafts, setPointDrafts] = useState<Record<string, string>>({});
  const [rules, setRules] = useState<Array<ProjectAutomationRule>>(automationRules);
  const [modalRuleId, setModalRuleId] = useState<string | null>(null);
  const [monthDraft, setMonthDraft] = useState('1');

  useEffect(() => {
    setRules(automationRules);
  }, [automationRules]);

  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const monthFmt = new Intl.DateTimeFormat(locale, { month: 'long' });
  const numFmt = new Intl.NumberFormat(locale);
  const monthOptions: Array<Option> = months.map((m) => ({ value: String(m), label: `${numFmt.format(m)} ${monthFmt.format(new Date(2026, m - 1, 1))}` }));
  const stateOptions: Array<Option> = states.map((s) => ({ value: s.id, label: s.name }));
  const cancelledStateOptions: Array<Option> = states.filter((s) => s.group === 'cancelled').map((s) => ({ value: s.id, label: s.name }));
  const closeStateOptions = cancelledStateOptions.length ? cancelledStateOptions : stateOptions;
  const stateGroupLabel = (group?: string) => STATE_GROUPS.find((g) => g.value === group)?.label ?? group ?? '';
  const typeLabel = (type: ProjectAutomationRule['type']) => t(type === 'auto-archive' ? 'autoArchive' : type === 'auto-close' ? 'autoClose' : 'customRule');
  const titleOf = (rule: ProjectAutomationRule) => rule.title ?? typeLabel(rule.type);

  const choose = (id: string) => {
    setCategory(id);
    onCategoryChange?.(id);
  };

  const openSchedule = (rule: ProjectAutomationRule) => {
    setModalRuleId(rule.id);
    setMonthDraft(String(rule.month ?? 1));
  };

  const saveRule = (rule: ProjectAutomationRule) => {
    setRules((prev) => prev.map((r) => (r.id === rule.id ? rule : r)));
    onSaveAutomation?.(rule);
  };

  const applySchedule = () => {
    if (!modalRuleId) return;
    const next = { ...(rules.find((r) => r.id === modalRuleId) ?? {}), month: Number(monthDraft) } as ProjectAutomationRule;
    if (!next.id) return;
    setModalRuleId(null);
    saveRule(next);
  };

  const updateRuleState = (rule: ProjectAutomationRule, stateId: string) => {
    saveRule({ ...rule, stateId });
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

  const startStateEdit = (state: ProjectState) => {
    setEditingStateId(state.id);
    setEditStateName(state.name);
    setEditStateColor(state.color || STATE_PALETTE[0]);
    setEditStateGroup(state.group || 'backlog');
  };

  const submitStateEdit = (stateId: string) => {
    onUpdateState?.(stateId, { name: editStateName, color: editStateColor, group: editStateGroup });
    setEditingStateId(null);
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
            <div data-part="form" className="flex w-full min-w-0 flex-col gap-3">
              <InputText label={t('name')} value={draft.name} disabled={blocked} onChange={(v) => setDraft({ ...draft, name: v })} />
              <InputText label={t('identifier')} value={draft.identifier} disabled={blocked} onChange={(v) => setDraft({ ...draft, identifier: v })} />
              <InputTextarea label={t('description')} value={draft.description ?? ''} disabled={blocked} onChange={(v) => setDraft({ ...draft, description: v })} />
              <div className={FIELD_ROW}>
                <Button data-part="save-general" disabled={blocked} onClick={() => onSaveGeneral?.(draft)}>
                  {t('save')}
                </Button>
              </div>
            </div>
          </section>

          <section data-part="section" data-section="features" hidden={category !== 'features'} className={SECTION} aria-label={t('features')}>
            <ul data-part="feature-list" className={LIST}>
              {features.map((feature) => (
                <li key={feature.id} data-part="feature" className={ROW}>
                  <span className={TEXT}>{feature.label}</span>
                  <code data-part="feature-flag" className={FLAG}>{t('featureFlag', { flag: feature.flag })}</code>
                  {switchControl(
                    feature.enabled,
                    feature.enabled ? t('disableFeature', { label: feature.label }) : t('enableFeature', { label: feature.label }),
                    'feature-toggle',
                    () => onToggleFeature?.(feature.id, !feature.enabled),
                    blocked || Boolean(feature.locked),
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section data-part="section" data-section="labels" hidden={category !== 'labels'} className={SECTION} aria-label={t('labels')}>
            <div className={FIELD_ROW}>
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
            <ul data-part="label-list" className={LIST}>
              {labels.map((label) => (
                <li key={label.id} data-part="label-row" className={ROW}>
                  <span aria-hidden="true" data-part="label-color" style={{ background: label.color || STATE_PALETTE[0] }} className={SWATCH} />
                  <span className={TEXT}>{label.name}</span>
                  <Button variant="ghost" data-part="delete-label" disabled={blocked} onClick={() => onDeleteLabel?.(label.id)}>{t('delete')}</Button>
                </li>
              ))}
            </ul>
          </section>

          <section data-part="section" data-section="states" hidden={category !== 'states'} className={SECTION} aria-label={t('states')}>
            <div className={FIELD_ROW}>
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
            <ul data-part="state-list" className={LIST}>
              {states.map((state) => {
                const editing = editingStateId === state.id;
                const isOver = dragOverStateId === state.id;
                return (
                  <li
                    key={state.id}
                    data-part="state"
                    draggable={!blocked && !editing}
                    onDragStart={(event) => {
                      setDragStateId(state.id);
                      try {
                        event.dataTransfer?.setData('text/plain', state.id);
                        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
                      } catch {
                        /* jsdom */
                      }
                    }}
                    onDragOver={(event) => {
                      if (!dragStateId) return;
                      event.preventDefault();
                      if (dragStateId !== state.id) setDragOverStateId(state.id);
                    }}
                    onDrop={(event) => stateDrop(event, state.id)}
                    onDragEnd={() => {
                      setDragStateId(null);
                      setDragOverStateId(null);
                    }}
                    className={`${ROW} ${isOver ? 'border-focus-ring bg-surface-selected' : ''}`}
                  >
                    {editing ? (
                      <div className={FIELD_ROW}>
                        <div className="min-w-[160px] flex-1">
                          <InputText label={t('stateName')} value={editStateName} disabled={blocked} onChange={setEditStateName} />
                        </div>
                        <div className="min-w-[140px] flex-1">
                          <InputSelect label={t('group')} options={STATE_GROUPS} value={editStateGroup} disabled={blocked} onChange={(v) => setEditStateGroup(String(v))} />
                        </div>
                        <div className="min-w-[180px] flex-1">
                          <ColorPicker label={t('color')} value={editStateColor} presets={STATE_PALETTE} disabled={blocked} onChange={setEditStateColor} />
                        </div>
                        <Button data-part="save-state" disabled={blocked} onClick={() => submitStateEdit(state.id)}>{t('save')}</Button>
                        <Button variant="ghost" data-part="cancel-state" onClick={() => setEditingStateId(null)}>{t('cancel')}</Button>
                      </div>
                    ) : (
                      <>
                        <span aria-hidden="true" title={t('dragToReorder')} className="inline-flex shrink-0 cursor-grab text-text-muted">
                          <GripVertical className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                        </span>
                        <span aria-hidden="true" style={{ background: state.color || STATE_PALETTE[0] }} className={SWATCH} />
                        <span className={TEXT}>
                          {state.name}
                          {state.group ? <span className={MUTED}> · {stateGroupLabel(state.group)}</span> : null}
                          {state.default ? <span className={MUTED}> · Default</span> : null}
                        </span>
                        <Button variant="ghost" data-part="edit-state" disabled={blocked} onClick={() => startStateEdit(state)}>{t('edit')}</Button>
                        <Button variant="ghost" data-part="delete-state" disabled={blocked} onClick={() => onDeleteState?.(state.id)}>{t('delete')}</Button>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section data-part="section" data-section="estimates" hidden={category !== 'estimates'} className={SECTION} aria-label={t('estimates')}>
            <div className={FIELD_ROW}>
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
            <ul data-part="estimate-list" className={LIST}>
              {estimates.map((estimate) => {
                const points = [...(estimate.points ?? [])].sort((a, b) => (a.key ?? 0) - (b.key ?? 0));
                const draftValue = pointDrafts[estimate.id] ?? '';
                return (
                  <li key={estimate.id} data-part="estimate" className={ROW}>
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-body text-text-heading">{estimate.name}</strong>
                        {estimate.type ? <span className={MUTED}>{estimate.type}</span> : null}
                        {estimate.isActive ? <Badge tone="brand" label={t('active')} /> : null}
                        {points.length ? (
                          <span className="flex flex-wrap items-center gap-1">
                            {points.map((point) => (
                              <span key={point.id} data-part="estimate-point" className="inline-flex items-center gap-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default px-2 py-1 text-caption text-text-body">
                                <span className="tabular-nums">{point.key ?? ''}</span>
                                <span>{point.value}</span>
                                {onDeleteEstimatePoint ? (
                                  <button
                                    type="button"
                                    data-part="delete-estimate-point"
                                    aria-label={`${t('deletePoint')} ${point.value}`}
                                    disabled={blocked}
                                    onClick={() => onDeleteEstimatePoint(estimate.id, point.id)}
                                    className={`inline-flex size-[var(--size-6)] items-center justify-center rounded-full text-text-muted hover:bg-surface-hover ${FOCUS}`}
                                  >
                                    ×
                                  </button>
                                ) : null}
                              </span>
                            ))}
                          </span>
                        ) : estimate.value ? (
                          <span className={MUTED}>{estimate.value}</span>
                        ) : (
                          <span className={MUTED}>{t('noPoints')}</span>
                        )}
                      </div>
                      <div className={FIELD_ROW}>
                        <div className="min-w-[140px] flex-1">
                          <InputText
                            label={t('pointValue')}
                            value={draftValue}
                            disabled={blocked}
                            onChange={(v) => setPointDrafts((prev) => ({ ...prev, [estimate.id]: v }))}
                          />
                        </div>
                        <Button
                          data-part="add-estimate-point"
                          disabled={blocked}
                          onClick={() => {
                            onAddEstimatePoint?.(estimate.id, draftValue);
                            setPointDrafts((prev) => ({ ...prev, [estimate.id]: '' }));
                          }}
                        >
                          {t('addPoint')}
                        </Button>
                      </div>
                    </div>
                    {onSelectEstimate ? (
                      <Button
                        variant="secondary"
                        data-part="select-estimate"
                        disabled={blocked || Boolean(estimate.isActive)}
                        onClick={() => onSelectEstimate(estimate.id)}
                      >
                        {estimate.isActive ? t('active') : t('useEstimate')}
                      </Button>
                    ) : null}
                    <Button variant="ghost" data-part="delete-estimate" disabled={blocked} onClick={() => onDeleteEstimate?.(estimate.id)}>{t('delete')}</Button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section data-part="section" data-section="automation" hidden={category !== 'automation'} className={SECTION} aria-label={t('automation')}>
            <ul data-part="automation-list" className={LIST}>
              {rules.map((rule) => (
                <li key={rule.id} data-part="automation-rule" className={ROW}>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <strong className="text-body text-text-heading">{titleOf(rule)}</strong>
                    {rule.type === 'auto-close' ? (
                      <InputSelect
                        label={t('state')}
                        options={closeStateOptions}
                        value={rule.stateId ?? ''}
                        disabled={blocked || !rule.enabled}
                        onChange={(v) => updateRuleState(rule, String(v))}
                      />
                    ) : null}
                    <span data-part="month-summary" className={MUTED}>
                      {rule.enabled
                        ? t('scheduleMonths', { months: rule.month ?? 1 })
                        : t('scheduleUnset')}
                    </span>
                  </div>
                  <Button data-part="month-select" disabled={blocked || !rule.enabled} onClick={() => openSchedule(rule)}>{t('chooseSchedule')}</Button>
                  {switchControl(
                    rule.enabled,
                    rule.enabled ? t('disableRule', { title: titleOf(rule) }) : t('enableRule', { title: titleOf(rule) }),
                    'automation-toggle',
                    () => onToggleAutomation?.(rule.id, !rule.enabled),
                    blocked,
                  )}
                  <Button data-part="save-auto" disabled={blocked} onClick={() => onSaveAutomation?.(rule)}>{t('saveRule')}</Button>
                  <Button variant="ghost" data-part="delete-auto" disabled={blocked} onClick={() => onDeleteAutomation?.(rule.id)}>{t('delete')}</Button>
                </li>
              ))}
            </ul>
          </section>

          <section data-part="section" data-section="integrations" hidden={category !== 'integrations'} className={SECTION} aria-label={t('integrations')}>
            {integrations ?? <span className={MUTED}>{t('noIntegrations')}</span>}
          </section>
        </div>
      </div>

      <Dialog
        open={modalRuleId !== null}
        onOpenChange={(open) => {
          if (!open) setModalRuleId(null);
        }}
        title={t('monthTitle')}
        content={
          <div className="flex w-full min-w-0 flex-col gap-3">
            <InputSelect label={t('month')} options={monthOptions} value={monthDraft} onChange={(v) => setMonthDraft(String(v))} />
          </div>
        }
        footer={
          <div className={FIELD_ROW}>
            <Button variant="secondary" data-part="month-cancel" onClick={() => setModalRuleId(null)}>{t('cancel')}</Button>
            <Button data-part="month-apply" onClick={applySchedule}>{t('apply')}</Button>
          </div>
        }
      />
    </div>
  );
});
