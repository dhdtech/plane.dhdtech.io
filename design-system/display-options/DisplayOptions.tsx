/**
 * DisplayOptions — layout display-configuration form for Plane view surfaces (FILT-05).
 * Covers visible properties, group-by, kanban-only sub-group, order-by list, show-empty-groups,
 * show-sub-issues and extra toggles, plus a tooltip-bearing layout selector and a mobile layout selector.
 * Sub-group-by is available only on kanban and disables and resets with an explanation on every other layout.
 */
import { forwardRef, useEffect, useRef, useState, type HTMLAttributes } from 'react';
import { useTranslator } from '../messages';

/** One orderable or groupable field option. */
export interface DisplayOrderOption {
  id: string;
  label: string;
}

/** One extra boolean display toggle supplied by the host. */
export interface DisplayToggle {
  id: string;
  label: string;
  value: boolean;
}

/** One visible property checkbox row. */
export interface DisplayProperty {
  id: string;
  label: string;
  visible: boolean;
  disabled?: boolean;
}

export interface DisplayOptionsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'title'> {
  layout?: 'kanban' | 'list' | 'spreadsheet' | 'calendar' | 'gantt';
  properties?: Array<DisplayProperty>;
  groupOptions?: Array<DisplayOrderOption>;
  subGroupOptions?: Array<DisplayOrderOption>;
  groupBy?: string;
  subGroupBy?: string;
  orderFields?: Array<DisplayOrderOption>;
  orderBy?: Array<string>;
  showEmptyGroups?: boolean;
  showSubIssues?: boolean;
  extras?: Array<DisplayToggle>;
  title?: string | null;
  label?: string | null;
  disabled?: boolean;
  onLayoutChange?: (layout: string) => void;
  onGroupByChange?: (groupBy: string) => void;
  onSubGroupByChange?: (subGroupBy: string) => void;
  onVisibilityChange?: (visibleIds: Array<string>) => void;
  onOrderByChange?: (orderBy: Array<string>) => void;
  onShowEmptyGroupsChange?: (show: boolean) => void;
  onShowSubIssuesChange?: (show: boolean) => void;
  onExtrasChange?: (enabledIds: Array<string>) => void;
}

const LAYOUTS = ['kanban', 'list', 'spreadsheet', 'calendar', 'gantt'] as const;

const LAYOUT_LABEL: Record<string, string> = {
  kanban: 'layoutKanban',
  list: 'layoutList',
  spreadsheet: 'layoutSpreadsheet',
  calendar: 'layoutCalendar',
  gantt: 'layoutGantt',
};

const LAYOUT_HINT: Record<string, string> = {
  kanban: 'layoutHintKanban',
  list: 'layoutHintList',
  spreadsheet: 'layoutHintSpreadsheet',
  calendar: 'layoutHintCalendar',
  gantt: 'layoutHintGantt',
};

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-2 text-text-body focus-visible:outline-none';
const HEADER = 'flex w-full min-w-0 items-center gap-2';
const CONTENT = 'flex w-full min-w-0 flex-col gap-3';
const GROUP = 'flex w-full min-w-0 flex-col gap-1';
const FIELD_LABEL = 'text-sm font-medium text-text-heading';
const CONTROL =
  'inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-md ' +
  'border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-3 text-sm text-text-body ' +
  'hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] ' +
  'focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] motion-safe:transition-colors motion-safe:duration-fast';
const SELECT =
  'min-h-[44px] w-full min-w-[44px] rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-default px-2 text-sm text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const SWITCH =
  'inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-between gap-2 rounded-md ' +
  'border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-3 text-sm text-text-body ' +
  'hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] ' +
  'focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default ' +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] motion-safe:transition-colors motion-safe:duration-fast';
const LIST = 'flex w-full min-w-0 flex-col gap-1';
const ITEM = 'flex w-full min-w-0 items-center';
const HELPER = 'w-full text-sm text-text-muted';
const STATUS = 'text-sm text-text-muted';

export const DisplayOptions = forwardRef<HTMLDivElement, DisplayOptionsProps>(function DisplayOptions(
  {
    layout = 'kanban',
    properties,
    groupOptions,
    subGroupOptions,
    groupBy = 'none',
    subGroupBy = 'none',
    orderFields,
    orderBy,
    showEmptyGroups = true,
    showSubIssues = true,
    extras,
    title = null,
    label = null,
    disabled = false,
    onLayoutChange,
    onGroupByChange,
    onSubGroupByChange,
    onVisibilityChange,
    onOrderByChange,
    onShowEmptyGroupsChange,
    onShowSubIssuesChange,
    onExtrasChange,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('display-options');
  const safeProperties = Array.isArray(properties) ? properties : [];
  const safeGroupOptions = Array.isArray(groupOptions) ? groupOptions : [];
  const safeSubGroupOptions = Array.isArray(subGroupOptions) ? subGroupOptions : [];
  const safeOrderFields = Array.isArray(orderFields) ? orderFields : [];
  const safeExtras = Array.isArray(extras) ? extras : [];
  const safeOrderBy = Array.isArray(orderBy) ? orderBy : [];

  const [layoutOverride, setLayoutOverride] = useState<string | null>(null);
  const [groupOverride, setGroupOverride] = useState<string | null>(null);
  const [subGroupOverride, setSubGroupOverride] = useState<string | null>(null);
  const [orderOverride, setOrderOverride] = useState<Array<string> | null>(null);
  const [emptyOverride, setEmptyOverride] = useState<boolean | null>(null);
  const [subIssueOverride, setSubIssueOverride] = useState<boolean | null>(null);
  const [visibilityOverrides, setVisibilityOverrides] = useState<Record<string, boolean>>({});
  const [extraOverrides, setExtraOverrides] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState('');
  const layoutRef = useRef<HTMLSelectElement | null>(null);

  useEffect(() => {
    setLayoutOverride(null);
  }, [layout]);

  const currentLayout = layoutOverride ?? layout;
  const currentGroupBy = groupOverride ?? groupBy;
  const currentSubGroupBy = currentLayout === 'kanban' ? subGroupOverride ?? subGroupBy : 'none';
  const currentOrderBy = orderOverride ?? safeOrderBy;
  const currentShowEmpty = emptyOverride ?? showEmptyGroups;
  const currentShowSubIssues = subIssueOverride ?? showSubIssues;
  const isKanban = currentLayout === 'kanban';
  const resolvedTitle = title ?? t('title');
  const subGroupHelperId = 'display-options-sub-group-helper';
  const states = [disabled ? 'disabled' : ''].filter(Boolean);

  const isVisible = (property: DisplayProperty): boolean => visibilityOverrides[property.id] ?? property.visible;
  const extraValue = (extra: DisplayToggle): boolean => extraOverrides[extra.id] ?? extra.value;

  const changeLayout = (next: string) => {
    if (disabled) return;
    setLayoutOverride(next);
    if (next !== 'kanban' && currentSubGroupBy !== 'none') {
      setSubGroupOverride('none');
      onSubGroupByChange?.('none');
    }
    setStatus(t('layoutChanged', { layout: t(LAYOUT_LABEL[next] ?? 'layoutList') }));
    onLayoutChange?.(next);
  };

  const toggleProperty = (property: DisplayProperty) => {
    if (disabled || property.disabled) return;
    const nextValue = !isVisible(property);
    const nextOverrides = { ...visibilityOverrides, [property.id]: nextValue };
    setVisibilityOverrides(nextOverrides);
    const visibleIds = safeProperties
      .filter((entry) => nextOverrides[entry.id] ?? entry.visible)
      .map((entry) => entry.id);
    setStatus(t('visibilityChanged', { label: property.label }));
    onVisibilityChange?.(visibleIds);
  };

  const toggleOrder = (id: string) => {
    if (disabled) return;
    const next = currentOrderBy.includes(id) ? currentOrderBy.filter((entry) => entry !== id) : [...currentOrderBy, id];
    setOrderOverride(next);
    onOrderByChange?.(next);
  };

  const toggleExtra = (extra: DisplayToggle) => {
    if (disabled) return;
    const nextValue = !extraValue(extra);
    setExtraOverrides((prev) => ({ ...prev, [extra.id]: nextValue }));
    const enabled = safeExtras
      .filter((entry) => (entry.id === extra.id ? nextValue : extraValue(entry)))
      .map((entry) => entry.id);
    onExtrasChange?.(enabled);
  };

  const switchControl = (id: string, label: string, checked: boolean, onToggle: () => void, part: string) => (
    <button
      key={id}
      type="button"
      data-part={part}
      className={SWITCH}
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onToggle}
    >
      <span className="min-w-0 flex-1 truncate text-left">{label}</span>
      <span aria-hidden="true" className="shrink-0 text-sm text-text-muted">{checked ? t('on') : t('off')}</span>
    </button>
  );

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="display-options"
      data-part="root"
      data-state={states.length ? states.join(' ') : undefined}
      data-layout={currentLayout}
      role="region"
      aria-label={label ?? resolvedTitle}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="header" className={HEADER}>
        <span data-part="title" className="min-w-0 truncate text-sm font-medium text-text-heading">{resolvedTitle}</span>
      </div>

      <div data-part="content" className={CONTENT}>
        <div className={GROUP}>
          <span className={FIELD_LABEL}>{t('layout')}</span>
          <div data-part="layout-selector" role="group" aria-label={t('layout')} className="hidden w-full flex-wrap gap-1 sm:flex">
            {LAYOUTS.map((entry) => (
              <button
                key={entry}
                type="button"
                data-part="layout-option"
                className={CONTROL}
                role="radio"
                aria-checked={currentLayout === entry}
                aria-label={`${t(LAYOUT_LABEL[entry])}: ${t(LAYOUT_HINT[entry])}`}
                title={`${t(LAYOUT_LABEL[entry])}: ${t(LAYOUT_HINT[entry])}`}
                disabled={disabled}
                onClick={() => changeLayout(entry)}
              >
                {t(LAYOUT_LABEL[entry])}
              </button>
            ))}
          </div>
          <select
            ref={layoutRef}
            data-part="layout"
            className={`${SELECT} sm:hidden`}
            aria-label={t('mobileLayout')}
            value={currentLayout}
            disabled={disabled}
            onChange={(event) => changeLayout(event.target.value)}
          >
            {LAYOUTS.map((entry) => (
              <option key={entry} value={entry} title={t(LAYOUT_HINT[entry])}>
                {t(LAYOUT_LABEL[entry])}
              </option>
            ))}
          </select>
        </div>

        <div className={GROUP}>
          <span className={FIELD_LABEL}>{t('visibleProperties')}</span>
          {safeProperties.length === 0 ? (
            <span className="text-sm text-text-muted">{t('noProperties')}</span>
          ) : (
            <div className="flex w-full min-w-0 flex-wrap gap-1">
              {safeProperties.map((property) => (
                <button
                  key={property.id}
                  type="button"
                  data-part="property"
                  className={SWITCH}
                  role="switch"
                  aria-checked={isVisible(property)}
                  disabled={disabled || property.disabled === true}
                  onClick={() => toggleProperty(property)}
                >
                  <span className="min-w-0 truncate text-left">{property.label}</span>
                  <span aria-hidden="true" className="shrink-0 text-sm text-text-muted">
                    {isVisible(property) ? t('on') : t('off')}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className={GROUP}>
          <label className="flex w-full flex-col gap-1">
            <span className={FIELD_LABEL}>{t('groupBy')}</span>
            <select
              data-part="group-by"
              className={SELECT}
              value={currentGroupBy}
              disabled={disabled}
              onChange={(event) => {
                if (disabled) return;
                setGroupOverride(event.target.value);
                onGroupByChange?.(event.target.value);
              }}
            >
              {safeGroupOptions.length === 0 ? <option value="none">{t('groupByNone')}</option> : null}
              {safeGroupOptions.map((option) => (
                <option key={option.id} value={option.id} disabled={false}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className={GROUP}>
          <label className="flex w-full flex-col gap-1">
            <span className={FIELD_LABEL}>{t('subGroupBy')}</span>
            <select
              data-part="sub-group"
              className={SELECT}
              value={isKanban ? currentSubGroupBy : 'none'}
              disabled={disabled || !isKanban}
              aria-describedby={!isKanban ? subGroupHelperId : undefined}
              onChange={(event) => {
                if (disabled || !isKanban) return;
                setSubGroupOverride(event.target.value);
                onSubGroupByChange?.(event.target.value);
              }}
            >
              {safeSubGroupOptions.length === 0 ? <option value="none">{t('groupByNone')}</option> : null}
              {safeSubGroupOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <p data-part="helper" id={subGroupHelperId} className={HELPER} hidden={isKanban}>
            {isKanban ? '' : t('subGroupKanbanOnly')}
          </p>
        </div>

        <div className={GROUP}>
          <span className={FIELD_LABEL}>{t('orderBy')}</span>
          <ul data-part="list" className={LIST}>
            {safeOrderFields.map((field) => {
              const position = currentOrderBy.indexOf(field.id);
              const selected = position >= 0;
              return (
                <li key={field.id} data-part="item" className={ITEM}>
                  <button
                    type="button"
                    data-part="order-option"
                    className={CONTROL}
                    aria-pressed={selected}
                    disabled={disabled}
                    onClick={() => toggleOrder(field.id)}
                  >
                    {selected ? t('orderedBy', { label: field.label, position: position + 1 }) : field.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className={GROUP}>
          {switchControl(
            'show-empty-groups',
            t('showEmptyGroups'),
            currentShowEmpty,
            () => {
              if (disabled) return;
              setEmptyOverride(!currentShowEmpty);
              onShowEmptyGroupsChange?.(!currentShowEmpty);
            },
            'empty-groups',
          )}
          {switchControl(
            'show-sub-issues',
            t('showSubIssues'),
            currentShowSubIssues,
            () => {
              if (disabled) return;
              setSubIssueOverride(!currentShowSubIssues);
              onShowSubIssuesChange?.(!currentShowSubIssues);
            },
            'sub-issues',
          )}
          {safeExtras.map((extra) => switchControl(extra.id, extra.label, extraValue(extra), () => toggleExtra(extra), 'extra'))}
        </div>

        <span data-part="status" role="status" aria-live="polite" className={STATUS}>{status}</span>
      </div>
    </div>
  );
});
