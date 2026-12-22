/**
 * §PLANE-CHART-2 — analytics page shell: wrapper title, section headings and actions, analytics tab
 * configuration wrappers, tab-level loading, route tab identifier and a responsive shell. Composes the
 * library's TabSelector and Button without editing them.
 */
import { forwardRef, useId, useState, type HTMLAttributes, type ReactNode } from 'react';
import { translatorFor } from '../messages';
import { TabSelector } from '../tab-selector/TabSelector';
import { Button } from '../button/Button';
import type { TabItem } from '../types';

/** One analytics tab configuration. `value` is the route tab identifier. */
export interface AnalyticsTab {
  value: string;
  label: string;
  content?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
}

/** One analytics section wrapper: title, optional description, actions and content. */
export interface AnalyticsSection {
  id: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  content?: ReactNode;
  loading?: boolean;
}

export interface AnalyticsShellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: string;
  subtitle?: string;
  headerActions?: ReactNode;
  tabs?: Array<AnalyticsTab>;
  sections?: Array<AnalyticsSection>;
  /** The active tab's route identifier. */
  tab?: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  onTabChange?: (value: string) => void;
}

const ROOT = 'flex w-full min-w-0 flex-col gap-[var(--space-4)] text-text-body';
const HEADER = 'flex w-full flex-wrap items-start justify-between gap-3';
const HEADING = 'min-w-0 flex-1';
const TITLE = 'break-words text-heading font-semibold text-text-heading';
const DESCRIPTION = 'whitespace-normal break-words text-body text-text-muted';
const ACTIONS = 'flex shrink-0 flex-wrap items-center gap-2';
const TABS = 'w-full min-w-0';
const CONTENT = 'flex w-full min-w-0 flex-col gap-[var(--space-4)]';
const SECTION = 'flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3';
const SECTION_HEAD = 'flex w-full flex-wrap items-start justify-between gap-2';
const SECTION_TITLE = 'min-w-0 break-words text-subheading font-semibold text-text-heading';
const SECTION_BODY = 'whitespace-normal break-words text-body text-text-body';
const SKELETON = 'flex min-h-11 w-full items-center justify-center gap-2 text-caption text-text-muted';
const SPINNER = 'size-[var(--icon-size-md)] shrink-0 rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent ds-spin';
const ERROR = 'flex w-full flex-col items-start gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3';
const ERROR_TEXT = 'whitespace-normal break-words text-body text-error [overflow-wrap:anywhere]';

export const AnalyticsShell = forwardRef<HTMLDivElement, AnalyticsShellProps>(function AnalyticsShell(
  {
    title, subtitle, headerActions, tabs, sections, tab, loading = false, error, onRetry, onTabChange,
    className, ...rest
  },
  ref,
) {
  const t = translatorFor('analytics-shell');
  const [internalTab, setInternalTab] = useState('');
  const tabItems = tabs ?? [];
  const activeTab = tab ?? (internalTab || tabItems[0]?.value || '');
  const active = tabItems.find((item) => item.value === activeTab) ?? tabItems[0] ?? null;
  const sectionList = sections ?? [];
  const busy = loading || Boolean(active?.loading);
  const states = [loading ? 'loading' : null, error ? 'error' : null].filter(Boolean).join(' ');
  const titleId = useId();
  const sectionId = (id: string) => `${titleId}-section-${id}`;

  const change = (value: string) => {
    setInternalTab(value);
    onTabChange?.(value);
  };

  const items: Array<TabItem> = tabItems.map((item) => ({
    value: item.value,
    label: item.label,
    content: null,
    disabled: item.disabled,
  }));

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="analytics-shell"
      data-part="root"
      data-state={states || undefined}
      aria-busy={loading || undefined}
      role="region"
      aria-label={title}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <div className={HEADING}>
          <h2 data-part="title" className={TITLE}>
            {title}
          </h2>
          <p data-part="description" hidden={!subtitle} className={DESCRIPTION}>
            {subtitle}
          </p>
        </div>
        <div data-part="actions" hidden={!headerActions} className={ACTIONS}>
          {headerActions}
        </div>
      </header>

      <div data-part="tabs" hidden={!tabItems.length} className={TABS}>
        {tabItems.length ? (
          <TabSelector
            items={items}
            value={activeTab}
            onChange={change}
            label={t('tabsLabel')}
            variant="underline"
          />
        ) : null}
      </div>

      <div data-part="skeleton" hidden={!loading} role="status" className={SKELETON}>
        <span aria-hidden="true" className={SPINNER} />
        <span>{t('loading')}</span>
      </div>

      <div data-part="error" hidden={!error} role={error ? 'alert' : undefined} className={ERROR}>
        <p className={ERROR_TEXT}>{error ?? t('error')}</p>
        {onRetry ? (
          <Button variant="outline" size="sm" onActivate={onRetry}>
            {t('retry')}
          </Button>
        ) : null}
      </div>

      <div data-part="content" hidden={Boolean(error)} className={CONTENT}>
        {active && !error ? (
          active.loading ? (
            <div role="status" className={SKELETON}>
              <span aria-hidden="true" className={SPINNER} />
              <span>{t('tabLoading')}</span>
            </div>
          ) : (
            <div className={SECTION_BODY} aria-busy={busy || undefined}>
              {active.content}
            </div>
          )
        ) : null}
        {sectionList.map((section, index) => (
          <section
            key={section.id}
            id={sectionId(section.id)}
            data-part="section"
            aria-labelledby={`${sectionId(section.id)}-title`}
            className={SECTION}
          >
            <div className={SECTION_HEAD}>
              <h3 id={`${sectionId(section.id)}-title`} data-part="section-title" className={SECTION_TITLE}>
                {section.title}
              </h3>
              <div data-part="section-actions" hidden={!section.actions} className={ACTIONS}>
                {section.actions}
              </div>
            </div>
            {section.description ? <p className={SECTION_BODY}>{section.description}</p> : null}
            {section.loading ? (
              <div role="status" className={SKELETON}>
                <span aria-hidden="true" className={SPINNER} />
                <span>{t('sectionLoading')}</span>
              </div>
            ) : (
              <div className={SECTION_BODY} data-section-index={index}>
                {section.content}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
});
