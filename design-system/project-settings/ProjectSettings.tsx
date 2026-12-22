/** Project settings shell: categories, feature flags, label/state/estimate editors and automation forms. */
import { forwardRef, useState, type HTMLAttributes } from 'react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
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
}

export interface ProjectEstimate {
  id: string;
  name: string;
  value?: string;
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
  onCreateState?: (name: string) => void;
  onDeleteState?: (id: string) => void;
  estimates?: Array<ProjectEstimate>;
  onCreateEstimate?: (name: string) => void;
  onDeleteEstimate?: (id: string) => void;
  automationRules?: Array<ProjectAutomationRule>;
  onToggleAutomation?: (id: string, enabled: boolean) => void;
  onSaveAutomation?: (rule: ProjectAutomationRule) => void;
  onDeleteAutomation?: (id: string) => void;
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
  addState: 'Add state',
  stateName: 'State name',
  addEstimate: 'Add estimate',
  estimateName: 'Estimate name',
  autoArchive: 'Auto-archive',
  autoClose: 'Auto-close',
  customRule: 'Custom rule',
  enableRule: 'Enable {title}',
  disableRule: 'Disable {title}',
  state: 'Target state',
  schedule: 'Schedule',
  scheduleValue: '{month} {day}',
  scheduleUnset: 'No schedule',
  chooseSchedule: 'Choose schedule',
  saveRule: 'Save rule',
  month: 'Month',
  day: 'Day',
  apply: 'Apply',
  cancel: 'Cancel',
  monthTitle: 'Schedule month and day',
  on: 'On',
  off: 'Off',
  categoriesLabel: 'Settings categories',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-col gap-1';
const TITLE = 'm-0 text-heading font-semibold text-text-heading';
const LAYOUT = 'flex w-full min-w-0 flex-col gap-4 md:flex-row';
const NAV = 'flex w-full min-w-0 flex-wrap gap-1 md:w-48 md:flex-col';
const CATEGORY = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center rounded-md px-3 text-start text-body text-text-body hover:bg-surface-hover aria-[current=true]:bg-surface-selected ${FOCUS}`;
const CONTENT = 'flex min-w-0 flex-1 flex-col gap-4';
const SECTION = 'flex w-full min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const LIST = 'm-0 flex w-full list-none flex-col gap-2 p-0';
const ROW = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-2';
const TEXT = 'min-w-0 flex-1 text-body text-text-body break-words';
const MUTED = 'text-caption text-text-muted';
const FIELD_ROW = 'flex w-full min-w-0 flex-wrap items-end gap-2';
const FLAG = 'rounded-sm bg-surface-hover px-2 py-1 font-mono text-caption text-text-muted';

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
    onDeleteState,
    estimates = [],
    onCreateEstimate,
    onDeleteEstimate,
    automationRules = [],
    onToggleAutomation,
    onSaveAutomation,
    onDeleteAutomation,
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
  const [estimateName, setEstimateName] = useState('');
  const [rules, setRules] = useState<Array<ProjectAutomationRule>>(automationRules);
  const [modalRuleId, setModalRuleId] = useState<string | null>(null);
  const [monthDraft, setMonthDraft] = useState('1');
  const [dayDraft, setDayDraft] = useState('1');

  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const monthFmt = new Intl.DateTimeFormat(locale, { month: 'long' });
  const numFmt = new Intl.NumberFormat(locale);
  const monthOptions: Array<Option> = months.map((m) => ({ value: String(m), label: `${numFmt.format(m)} ${monthFmt.format(new Date(2026, m - 1, 1))}` }));
  const dayOptions: Array<Option> = days.map((d) => ({ value: String(d), label: numFmt.format(d) }));
  const stateOptions: Array<Option> = states.map((s) => ({ value: s.id, label: s.name }));
  const typeLabel = (type: ProjectAutomationRule['type']) => t(type === 'auto-archive' ? 'autoArchive' : type === 'auto-close' ? 'autoClose' : 'customRule');
  const titleOf = (rule: ProjectAutomationRule) => rule.title ?? typeLabel(rule.type);

  const choose = (id: string) => {
    setCategory(id);
    onCategoryChange?.(id);
  };

  const openSchedule = (rule: ProjectAutomationRule) => {
    setModalRuleId(rule.id);
    setMonthDraft(String(rule.month ?? 1));
    setDayDraft(String(rule.day ?? 1));
  };

  const applySchedule = () => {
    if (!modalRuleId) return;
    setRules((prev) => prev.map((r) => (r.id === modalRuleId ? { ...r, month: Number(monthDraft), day: Number(dayDraft) } : r)));
    setModalRuleId(null);
  };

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

        <div className="flex min-w-0 flex-1 flex-col gap-4">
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
                  <Button
                    role="switch"
                    aria-checked={feature.enabled}
                    aria-label={feature.enabled ? t('disableFeature', { label: feature.label }) : t('enableFeature', { label: feature.label })}
                    data-part="feature-toggle"
                    disabled={blocked || feature.locked}
                    onClick={() => onToggleFeature?.(feature.id, !feature.enabled)}
                  >
                    {feature.enabled ? t('on') : t('off')}
                  </Button>
                </li>
              ))}
            </ul>
          </section>

          <section data-part="section" data-section="labels" hidden={category !== 'labels'} className={SECTION} aria-label={t('labels')}>
            <div className={FIELD_ROW}>
              <InputText label={t('labelName')} value={labelName} disabled={blocked} onChange={setLabelName} />
              <Button data-part="add-label" disabled={blocked} onClick={() => onCreateLabel?.(labelName)}>{t('addLabel')}</Button>
            </div>
            <ul data-part="label-list" className={LIST}>
              {labels.map((label) => (
                <li key={label.id} data-part="label-row" className={ROW}>
                  <span className={TEXT}>{label.name}</span>
                  <Badge tone="neutral" label={label.color ?? 'neutral'} />
                  <Button variant="ghost" data-part="delete-label" disabled={blocked} onClick={() => onDeleteLabel?.(label.id)}>{t('delete')}</Button>
                </li>
              ))}
            </ul>
          </section>

          <section data-part="section" data-section="states" hidden={category !== 'states'} className={SECTION} aria-label={t('states')}>
            <div className={FIELD_ROW}>
              <InputText label={t('stateName')} value={stateName} disabled={blocked} onChange={setStateName} />
              <Button data-part="add-state" disabled={blocked} onClick={() => onCreateState?.(stateName)}>{t('addState')}</Button>
            </div>
            <ul data-part="state-list" className={LIST}>
              {states.map((state) => (
                <li key={state.id} data-part="state" className={ROW}>
                  <span className={TEXT}>{state.name}{state.group ? ` · ${state.group}` : ''}</span>
                  <Button variant="ghost" data-part="delete-state" disabled={blocked} onClick={() => onDeleteState?.(state.id)}>{t('delete')}</Button>
                </li>
              ))}
            </ul>
          </section>

          <section data-part="section" data-section="estimates" hidden={category !== 'estimates'} className={SECTION} aria-label={t('estimates')}>
            <div className={FIELD_ROW}>
              <InputText label={t('estimateName')} value={estimateName} disabled={blocked} onChange={setEstimateName} />
              <Button data-part="add-estimate" disabled={blocked} onClick={() => onCreateEstimate?.(estimateName)}>{t('addEstimate')}</Button>
            </div>
            <ul data-part="estimate-list" className={LIST}>
              {estimates.map((estimate) => (
                <li key={estimate.id} data-part="estimate" className={ROW}>
                  <span className={TEXT}>{estimate.name}{estimate.value ? ` · ${estimate.value}` : ''}</span>
                  <Button variant="ghost" data-part="delete-estimate" disabled={blocked} onClick={() => onDeleteEstimate?.(estimate.id)}>{t('delete')}</Button>
                </li>
              ))}
            </ul>
          </section>

          <section data-part="section" data-section="automation" hidden={category !== 'automation'} className={SECTION} aria-label={t('automation')}>
            <ul data-part="automation-list" className={LIST}>
              {rules.map((rule) => (
                <li key={rule.id} data-part="automation-rule" className={ROW}>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <strong className="text-body text-text-heading">{titleOf(rule)}</strong>
                    <InputSelect
                      label={t('state')}
                      options={stateOptions}
                      value={rule.stateId ?? ''}
                      disabled={blocked}
                      onChange={(v) => setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, stateId: String(v) } : r)))}
                    />
                    <span data-part="month-summary" className={MUTED}>
                      {rule.month && rule.day
                        ? t('scheduleValue', { month: monthFmt.format(new Date(2026, rule.month - 1, 1)), day: numFmt.format(rule.day) })
                        : t('scheduleUnset')}
                    </span>
                  </div>
                  <Button data-part="month-select" disabled={blocked} onClick={() => openSchedule(rule)}>{t('chooseSchedule')}</Button>
                  <Button
                    role="switch"
                    aria-checked={rule.enabled}
                    aria-label={rule.enabled ? t('disableRule', { title: titleOf(rule) }) : t('enableRule', { title: titleOf(rule) })}
                    data-part="automation-toggle"
                    disabled={blocked}
                    onClick={() => onToggleAutomation?.(rule.id, !rule.enabled)}
                  >
                    {rule.enabled ? t('on') : t('off')}
                  </Button>
                  <Button data-part="save-auto" disabled={blocked} onClick={() => onSaveAutomation?.(rule)}>{t('saveRule')}</Button>
                  <Button variant="ghost" data-part="delete-auto" disabled={blocked} onClick={() => onDeleteAutomation?.(rule.id)}>{t('delete')}</Button>
                </li>
              ))}
            </ul>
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
            <InputSelect label={t('day')} options={dayOptions} value={dayDraft} onChange={(v) => setDayDraft(String(v))} />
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
