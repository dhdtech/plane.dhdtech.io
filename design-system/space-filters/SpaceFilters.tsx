/** SpaceFilters: public board view header, filters, applied chips and link-state sync. */
import { forwardRef, useEffect, useMemo, useState, type HTMLAttributes } from 'react';
import { Button, type ButtonProps } from '../button/Button';
import type { Option } from '../types';
import { useTranslator } from '../messages';

type SpaceLayout = 'board' | 'list';

export interface SpaceFilterState {
  layout: SpaceLayout;
  state: string | null;
  priority: string | null;
  labels: Array<string>;
}

export interface SpaceFiltersProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  layout?: SpaceLayout;
  state?: string | null;
  priority?: string | null;
  labels?: Array<string>;
  stateOptions?: Array<Option>;
  priorityOptions?: Array<Option>;
  labelOptions?: Array<Option>;
  viewTitle?: string | null;
  linkState?: string | null;
  label?: string | null;
  onLayoutChange?: (value: SpaceLayout) => void;
  onStateChange?: (value: string) => void;
  onPriorityChange?: (value: string) => void;
  onLabelToggle?: (value: string) => void;
  onFilterClear?: (value: string) => void;
  onClearAll?: () => void;
  onLinkChange?: (payload: SpaceFilterState) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-3 text-text-body';
const VIEW_HEADER = 'flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between';
const VIEW_TITLE = 'min-w-0 break-words text-heading font-semibold text-text-heading';
const GROUP = 'flex min-w-0 flex-wrap items-center gap-2';
const GROUP_LABEL = 'text-caption font-medium text-text-muted';
const OPTION =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-border-default bg-surface-raised px-3 text-caption text-text-body ' +
  'aria-pressed:border-border-selected aria-pressed:bg-surface-selected ' + FOCUS;
const APPLIED = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const CHIP =
  'inline-flex min-h-[var(--component-badge-size)] min-w-0 items-center gap-1 rounded-full border-[length:var(--border-width-hairline)] ' +
  'border-border-default bg-surface-sunken ps-2 text-caption text-text-body';
const CHIP_REMOVE =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-caption text-text-muted ' + FOCUS;
const STATUS = 'text-caption text-text-muted';

const PART = (part: string) => ({ 'data-part': part }) as ButtonProps;

/** Normalize a runtime layout token, falling back to the public board. */
function safeLayout(value: unknown, fallback: SpaceLayout = 'board'): SpaceLayout {
  return value === 'list' || value === 'board' ? value : fallback;
}

/** Reject control characters and empty values from untrusted link state. */
function cleanToken(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 120 || /[\u0000-\u001f]/.test(trimmed)) return null;
  return trimmed;
}

/** Parse shareable link state; unknown or invalid values are ignored. */
function parseLinkState(raw: string | null | undefined): Partial<SpaceFilterState> {
  const parsed: Partial<SpaceFilterState> = {};
  if (!raw || typeof raw !== 'string') return parsed;
  let params: URLSearchParams;
  try {
    if (/^https?:\/\//i.test(raw)) params = new URL(raw).searchParams;
    else params = new URLSearchParams(raw.startsWith('?') ? raw.slice(1) : raw);
  } catch {
    return parsed;
  }
  const layout = params.get('layout') ?? params.get('view');
  if (layout === 'board' || layout === 'list') parsed.layout = layout;
  const state = cleanToken(params.get('state'));
  if (state) parsed.state = state;
  const priority = cleanToken(params.get('priority'));
  if (priority) parsed.priority = priority;
  const labelsRaw = params.get('labels');
  if (labelsRaw) {
    const values = labelsRaw
      .split(',')
      .map((part) => cleanToken(part))
      .filter((part): part is string => Boolean(part));
    if (values.length > 0) parsed.labels = [...new Set(values)];
  }
  return parsed;
}

/** Resolve props plus link state, validating filter values against the offered options. */
function resolveFilters(
  layout: SpaceLayout,
  state: string | null,
  priority: string | null,
  labels: Array<string>,
  stateOptions: Array<Option>,
  priorityOptions: Array<Option>,
  labelOptions: Array<Option>,
  linkState: string | null,
): SpaceFilterState {
  const fromLink = parseLinkState(linkState);
  const validState = (value: string | null): string | null => {
    if (!value) return null;
    return stateOptions.length === 0 || stateOptions.some((option) => option.value === value) ? value : null;
  };
  const validPriority = (value: string | null): string | null => {
    if (!value) return null;
    return priorityOptions.length === 0 || priorityOptions.some((option) => option.value === value) ? value : null;
  };
  const validLabels = (values: Array<string>): Array<string> =>
    values.filter((value) => labelOptions.length === 0 || labelOptions.some((option) => option.value === value));
  return {
    layout: fromLink.layout ?? safeLayout(layout),
    state: fromLink.state !== undefined ? validState(fromLink.state) : validState(state),
    priority: fromLink.priority !== undefined ? validPriority(fromLink.priority) : validPriority(priority),
    labels: fromLink.labels !== undefined ? validLabels(fromLink.labels) : validLabels(labels),
  };
}

export const SpaceFilters = forwardRef<HTMLDivElement, SpaceFiltersProps>(function SpaceFilters(
  {
    layout = 'board',
    state = null,
    priority = null,
    labels = [],
    stateOptions = [],
    priorityOptions = [],
    labelOptions = [],
    viewTitle = null,
    linkState = null,
    label = null,
    onLayoutChange,
    onStateChange,
    onPriorityChange,
    onLabelToggle,
    onFilterClear,
    onClearAll,
    onLinkChange,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('space-filters');
  const [picked, setPicked] = useState<SpaceFilterState>(() =>
    resolveFilters(layout, state, priority, labels, stateOptions, priorityOptions, labelOptions, linkState),
  );
  const propsKey = JSON.stringify([
    layout,
    state,
    priority,
    labels,
    linkState,
    stateOptions.map((option) => option.value),
    priorityOptions.map((option) => option.value),
    labelOptions.map((option) => option.value),
  ]);

  useEffect(() => {
    setPicked(resolveFilters(layout, state, priority, labels, stateOptions, priorityOptions, labelOptions, linkState));
    // The serialized key is the stable identity of the prop set.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propsKey]);

  const layoutOptions = useMemo(
    () => [
      { value: 'board' as const, label: t('layoutBoard') },
      { value: 'list' as const, label: t('layoutList') },
    ],
    [t],
  );

  const applied = useMemo(() => {
    const chips: Array<{ key: string; type: 'state' | 'priority' | 'label'; value: string; label: string }> = [];
    if (picked.state) {
      const option = stateOptions.find((entry) => entry.value === picked.state);
      chips.push({
        key: `state:${picked.state}`,
        type: 'state',
        value: picked.state,
        label: `${t('statePrefix')}: ${option?.label ?? picked.state}`,
      });
    }
    if (picked.priority) {
      const option = priorityOptions.find((entry) => entry.value === picked.priority);
      chips.push({
        key: `priority:${picked.priority}`,
        type: 'priority',
        value: picked.priority,
        label: `${t('priorityPrefix')}: ${option?.label ?? picked.priority}`,
      });
    }
    for (const value of picked.labels) {
      const option = labelOptions.find((entry) => entry.value === value);
      chips.push({
        key: `label:${value}`,
        type: 'label',
        value,
        label: `${t('labelPrefix')}: ${option?.label ?? value}`,
      });
    }
    return chips;
  }, [picked, stateOptions, priorityOptions, labelOptions, t]);

  const chooseLayout = (value: SpaceLayout) => {
    const next = { ...picked, layout: value };
    setPicked(next);
    onLayoutChange?.(value);
    onLinkChange?.(next);
  };

  const chooseState = (value: string) => {
    const next = { ...picked, state: value };
    setPicked(next);
    onStateChange?.(value);
    onLinkChange?.(next);
  };

  const choosePriority = (value: string) => {
    const next = { ...picked, priority: value };
    setPicked(next);
    onPriorityChange?.(value);
    onLinkChange?.(next);
  };

  const toggleLabel = (value: string) => {
    const nextLabels = picked.labels.includes(value)
      ? picked.labels.filter((entry) => entry !== value)
      : [...picked.labels, value];
    const next = { ...picked, labels: nextLabels };
    setPicked(next);
    onLabelToggle?.(value);
    onLinkChange?.(next);
  };

  const clearFilter = (type: 'state' | 'priority' | 'label', value: string) => {
    const next: SpaceFilterState =
      type === 'state'
        ? { ...picked, state: null }
        : type === 'priority'
          ? { ...picked, priority: null }
          : { ...picked, labels: picked.labels.filter((entry) => entry !== value) };
    setPicked(next);
    onFilterClear?.(`${type}:${value}`);
    onLinkChange?.(next);
  };

  const clearAll = () => {
    const next: SpaceFilterState = { ...picked, state: null, priority: null, labels: [] };
    setPicked(next);
    onClearAll?.();
    onLinkChange?.(next);
  };

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={label ?? t('label')}
      data-ui="space-filters"
      data-part="root"
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="view-header" className={VIEW_HEADER}>
        <h2 data-part="view-title" className={VIEW_TITLE}>
          {viewTitle ?? t('viewTitle')}
        </h2>
        <div
          data-part="layout-selector"
          role="group"
          aria-label={t('layoutLabel')}
          className={GROUP}
        >
          {layoutOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              data-part="layout-option"
              aria-pressed={picked.layout === option.value}
              className={OPTION}
              onClick={() => chooseLayout(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div
        data-part="state-options"
        role="group"
        aria-label={t('stateFilterLabel')}
        className={GROUP}
      >
        <span className={GROUP_LABEL}>{t('stateFilterLabel')}</span>
        {stateOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            data-part="state-option"
            aria-pressed={picked.state === option.value}
            className={OPTION}
            onClick={() => chooseState(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div
        data-part="priority-options"
        role="group"
        aria-label={t('priorityFilterLabel')}
        className={GROUP}
      >
        <span className={GROUP_LABEL}>{t('priorityFilterLabel')}</span>
        {priorityOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            data-part="priority-option"
            aria-pressed={picked.priority === option.value}
            className={OPTION}
            onClick={() => choosePriority(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div
        data-part="label-options"
        role="group"
        aria-label={t('labelFilterLabel')}
        className={GROUP}
      >
        <span className={GROUP_LABEL}>{t('labelFilterLabel')}</span>
        {labelOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            data-part="label-option"
            aria-pressed={picked.labels.includes(option.value)}
            className={OPTION}
            onClick={() => toggleLabel(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div data-part="applied" className={APPLIED}>
        {applied.map((chip) => (
          <span key={chip.key} data-part="filter-chip" className={CHIP}>
            <span>{chip.label}</span>
            <button
              type="button"
              data-part="chip-remove"
              aria-label={t('removeFilter', { label: chip.label })}
              className={CHIP_REMOVE}
              onClick={() => clearFilter(chip.type, chip.value)}
            >
              <span aria-hidden="true">×</span>
            </button>
          </span>
        ))}
        <Button
          {...PART('clear-filters')}
          variant="ghost"
          hidden={applied.length === 0}
          onActivate={clearAll}
        >
          {t('clearFilters')}
        </Button>
      </div>

      <p data-part="status" role="status" aria-live="polite" className={STATUS}>
        {applied.length > 0 ? t('filtersApplied', { count: applied.length }) : t('noFilters')}
      </p>
    </div>
  );
});
