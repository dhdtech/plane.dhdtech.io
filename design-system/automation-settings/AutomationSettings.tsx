/** Automation and workflow settings: rule cards, enable/disable switches, month/day modal, state options and save states. */
import { forwardRef, useState, type HTMLAttributes } from 'react';
import { Button } from '../button/Button';
import { Dialog } from '../dialog/Dialog';
import { EmptyState } from '../empty-state/EmptyState';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { InputSelect } from '../input-select/InputSelect';
import { translatorFor } from '../messages';
import type { Option } from '../types';

export type AutomationRuleType = 'auto-archive' | 'auto-close' | 'workflow';

export interface AutomationRule {
  id: string;
  type: AutomationRuleType;
  title?: string;
  enabled: boolean;
  stateId?: string | null;
  month?: number | null;
  day?: number | null;
  workflow?: string | null;
  description?: string | null;
}

export interface AutomationStateOption {
  id: string;
  label: string;
}

export interface AutomationWorkflowOption {
  id: string;
  label: string;
}

export interface AutomationSettingsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onChange'> {
  rules?: Array<AutomationRule>;
  states?: Array<AutomationStateOption>;
  workflows?: Array<AutomationWorkflowOption>;
  locale?: string;
  saving?: boolean;
  ruleError?: string | null;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
  onToggleRule?: (id: string, enabled: boolean) => void;
  onSaveRule?: (rule: AutomationRule) => void;
  onStateChange?: (ruleId: string, stateId: string) => void;
  onWorkflowChange?: (ruleId: string, workflowId: string) => void;
  onCreateRule?: (type: AutomationRuleType) => void;
}

const EN: Record<string, string> = {
  title: 'Automation',
  autoArchive: 'Auto-archive',
  autoClose: 'Auto-close',
  workflow: 'Workflow rule',
  ruleState: 'Target state',
  workflowLabel: 'Workflow',
  schedule: 'Schedule',
  scheduleValue: '{month} {day}',
  scheduleUnset: 'No schedule',
  chooseSchedule: 'Choose month and day',
  enableRule: 'Enable {title}',
  disableRule: 'Disable {title}',
  saveRule: 'Save rule',
  validation: 'Choose a state and a valid month or day before enabling this rule.',
  errorMessage: 'Could not save the automation rule.',
  loading: 'Loading automation settings',
  error: 'Could not load automation settings.',
  saving: 'Saving rule',
  emptyTitle: 'No automation rules yet',
  emptyBody: 'Add an auto-archive or auto-close rule to keep your project tidy.',
  createRule: 'Create rule',
  month: 'Month',
  day: 'Day',
  monthTitle: 'Choose month and day',
  apply: 'Apply',
  cancel: 'Cancel',
  on: 'On',
  off: 'Off',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-col gap-1';
const TITLE = 'm-0 text-heading font-semibold text-text-heading';
const CONTENT = 'flex w-full min-w-0 flex-col gap-3';
const LIST = 'm-0 flex w-full list-none flex-col gap-3 p-0';
const CARD = 'flex w-full min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const CARD_HEAD = 'flex w-full min-w-0 flex-wrap items-start justify-between gap-2';
const CARD_TITLE = 'm-0 text-body font-semibold text-text-heading';
const DESC = 'm-0 text-body text-text-muted break-words';
const CONTROLS = 'flex w-full min-w-0 flex-wrap items-end gap-2';
const ROW = 'flex min-h-[var(--component-field-height)] w-full min-w-0 flex-wrap items-center gap-2';
const VALIDATION = 'm-0 text-body text-error';
const MUTED = 'text-caption text-text-muted';

/**
 * Check that a rule has a state and a valid schedule (month 1-12, day 1-31) or workflow.
 * @param rule - The rule draft.
 * @returns True when the rule may be enabled.
 */
function ruleValid(rule: AutomationRule): boolean {
  if (!rule.stateId) return false;
  if (rule.type === 'workflow') return Boolean(rule.workflow);
  const monthOk = typeof rule.month === 'number' && rule.month >= 1 && rule.month <= 12;
  const dayOk = typeof rule.day === 'number' && rule.day >= 1 && rule.day <= 31;
  return monthOk && dayOk;
}

/**
 * Automation settings with rule cards, enable validation, schedule modal and save states.
 */
export const AutomationSettings = forwardRef<HTMLDivElement, AutomationSettingsProps>(function AutomationSettings(
  {
    rules = [],
    states = [],
    workflows = [],
    locale,
    saving = false,
    ruleError = null,
    loading = false,
    error = false,
    disabled = false,
    onToggleRule,
    onSaveRule,
    onStateChange,
    onWorkflowChange,
    onCreateRule,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('automation-settings');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const statesAttr = [loading && 'loading', error && 'error', disabled && 'disabled', saving && 'saving'].filter(Boolean).join(' ');
  const [rulesState, setRulesState] = useState<Array<AutomationRule>>(rules);
  const [validation, setValidation] = useState<Record<string, string>>({});
  const [modalRuleId, setModalRuleId] = useState<string | null>(null);
  const [monthDraft, setMonthDraft] = useState('1');
  const [dayDraft, setDayDraft] = useState('1');
  const blocked = disabled || loading;

  const monthFmt = new Intl.DateTimeFormat(locale, { month: 'long' });
  const numFmt = new Intl.NumberFormat(locale);
  const monthOptions: Array<Option> = Array.from({ length: 12 }, (_, i) => i + 1).map((m) => ({
    value: String(m),
    label: `${numFmt.format(m)} ${monthFmt.format(new Date(2026, m - 1, 1))}`,
  }));
  const dayOptions: Array<Option> = Array.from({ length: 31 }, (_, i) => i + 1).map((d) => ({ value: String(d), label: numFmt.format(d) }));
  const stateOptions: Array<Option> = states.map((s) => ({ value: s.id, label: s.label }));
  const workflowOptions: Array<Option> = workflows.map((w) => ({ value: w.id, label: w.label }));

  const typeLabel = (type: AutomationRuleType) =>
    t(type === 'auto-archive' ? 'autoArchive' : type === 'auto-close' ? 'autoClose' : 'workflow');
  const titleOf = (rule: AutomationRule) => rule.title ?? typeLabel(rule.type);

  const updateRule = (id: string, patch: Partial<AutomationRule>) => {
    setRulesState((prev) => prev.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule)));
  };

  const toggleRule = (rule: AutomationRule) => {
    const next = !rule.enabled;
    if (next && !ruleValid(rule)) {
      setValidation((prev) => ({ ...prev, [rule.id]: t('validation') }));
      return;
    }
    setValidation((prev) => {
      const copy = { ...prev };
      delete copy[rule.id];
      return copy;
    });
    updateRule(rule.id, { enabled: next });
    onToggleRule?.(rule.id, next);
  };

  const openSchedule = (rule: AutomationRule) => {
    setModalRuleId(rule.id);
    setMonthDraft(String(rule.month ?? 1));
    setDayDraft(String(rule.day ?? 1));
  };

  const applySchedule = () => {
    if (!modalRuleId) return;
    const month = Number(monthDraft);
    const day = Number(dayDraft);
    updateRule(modalRuleId, { month, day });
    setValidation((prev) => {
      const copy = { ...prev };
      delete copy[modalRuleId];
      return copy;
    });
    setModalRuleId(null);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="automation-settings"
      data-part="root"
      data-state={statesAttr || undefined}
      role="region"
      aria-label={t('title')}
      aria-busy={loading || saving || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <h2 data-part="title" className={TITLE}>{t('title')}</h2>
      </header>

      {loading ? <span className="sr-only" role="status">{t('loading')}</span> : null}
      {saving ? <span className="sr-only" role="status">{t('saving')}</span> : null}
      {error ? <InlineAlert tone="error" title={t('error')} /> : null}
      {ruleError ? <InlineAlert tone="error" title={ruleError} /> : null}

      <div data-part="content" className={CONTENT}>
        {rulesState.length === 0 ? (
          <EmptyState
            title={t('emptyTitle')}
            description={t('emptyBody')}
            action={onCreateRule ? () => onCreateRule('auto-archive') : undefined}
            actionLabel={onCreateRule ? t('createRule') : null}
          />
        ) : null}

        <ul data-part="rule-list" className={LIST}>
          {rulesState.map((rule) => {
            const valid = ruleValid(rule);
            const scheduleText =
              rule.month && rule.day
                ? t('scheduleValue', {
                    month: monthFmt.format(new Date(2026, rule.month - 1, 1)),
                    day: numFmt.format(rule.day),
                  })
                : t('scheduleUnset');
            return (
              <li key={rule.id} data-part="rule-card" data-type={rule.type} className={CARD}>
                <div className={CARD_HEAD}>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <h3 data-part="rule-title" className={CARD_TITLE}>{titleOf(rule)}</h3>
                    {rule.description ? <p data-part="rule-description" className={DESC}>{rule.description}</p> : null}
                  </div>
                  <Button
                    role="switch"
                    aria-checked={rule.enabled}
                    aria-label={rule.enabled ? t('disableRule', { title: titleOf(rule) }) : t('enableRule', { title: titleOf(rule) })}
                    data-part="rule-toggle"
                    disabled={blocked}
                    onClick={() => toggleRule(rule)}
                  >
                    {rule.enabled ? t('on') : t('off')}
                  </Button>
                </div>

                <div className={CONTROLS}>
                  <InputSelect
                    label={t('ruleState')}
                    options={stateOptions}
                    value={rule.stateId ?? ''}
                    disabled={blocked}
                    onChange={(value) => {
                      const stateId = String(value);
                      updateRule(rule.id, { stateId });
                      onStateChange?.(rule.id, stateId);
                    }}
                  />
                  {rule.type === 'workflow' ? (
                    <InputSelect
                      label={t('workflowLabel')}
                      options={workflowOptions}
                      value={rule.workflow ?? ''}
                      disabled={blocked}
                      onChange={(value) => {
                        const workflow = String(value);
                        updateRule(rule.id, { workflow });
                        onWorkflowChange?.(rule.id, workflow);
                      }}
                    />
                  ) : (
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className={MUTED}>{t('schedule')}</span>
                      <div className={ROW}>
                        <span data-part="month-summary" className="text-body text-text-body">{scheduleText}</span>
                        <Button variant="secondary" data-part="month-select" disabled={blocked} onClick={() => openSchedule(rule)}>
                          {t('chooseSchedule')}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {validation[rule.id] ? (
                  <p data-part="validation" role="alert" className={VALIDATION}>{validation[rule.id]}</p>
                ) : null}

                <div className={ROW}>
                  <Button
                    data-part="save-rule"
                    loading={saving}
                    disabled={blocked || (rule.enabled && !valid)}
                    onClick={() => onSaveRule?.(rule)}
                  >
                    {t('saveRule')}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <Dialog
        open={modalRuleId !== null}
        onOpenChange={(open) => {
          if (!open) setModalRuleId(null);
        }}
        title={t('monthTitle')}
        content={
          <div className="flex w-full min-w-0 flex-col gap-3">
            <InputSelect label={t('month')} options={monthOptions} value={monthDraft} onChange={(value) => setMonthDraft(String(value))} />
            <InputSelect label={t('day')} options={dayOptions} value={dayDraft} onChange={(value) => setDayDraft(String(value))} />
          </div>
        }
        footer={
          <div className={ROW}>
            <Button variant="secondary" onClick={() => setModalRuleId(null)}>{t('cancel')}</Button>
            <Button onClick={applySchedule}>{t('apply')}</Button>
          </div>
        }
      />
    </div>
  );
});
