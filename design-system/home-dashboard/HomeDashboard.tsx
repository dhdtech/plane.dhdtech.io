/** Workspace home dashboard: greeting, widgets, activity filter, quick links, widget management and persisted order. */
import { forwardRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Button } from '../button/Button';
import { EmptyState } from '../empty-state/EmptyState';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { InputText } from '../input-text/InputText';
import { translatorFor } from '../messages';

export type DashboardActivityKind = 'issue' | 'page' | 'project';
export type DashboardActivityFilter = 'all' | 'issues' | 'pages' | 'projects';
export type DashboardWidgetKind = 'activity' | 'quick-links' | 'stickies' | 'custom';

export interface DashboardWidget {
  id: string;
  title: string;
  kind: DashboardWidgetKind;
  visible?: boolean;
}

export interface DashboardActivity {
  id: string;
  kind: DashboardActivityKind;
  title: string;
  timestamp?: string;
}

export interface DashboardQuickLink {
  id: string;
  label: string;
  url: string;
}

export interface DashboardQuickLinkDraft {
  label: string;
  url: string;
}

export interface HomeDashboardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'id' | 'onSelect'> {
  id: string;
  userName?: string;
  greeting?: string;
  empty?: boolean;
  widgets?: Array<DashboardWidget>;
  widgetOrder?: Array<string>;
  onWidgetOrderChange?: (order: Array<string>) => void;
  onToggleWidget?: (id: string, visible: boolean) => void;
  onMoveWidget?: (id: string, direction: 'up' | 'down') => void;
  activity?: Array<DashboardActivity>;
  activityFilter?: DashboardActivityFilter;
  onActivityFilterChange?: (filter: DashboardActivityFilter) => void;
  quickLinks?: Array<DashboardQuickLink>;
  onAddQuickLink?: (draft: DashboardQuickLinkDraft) => void;
  onDeleteQuickLink?: (id: string) => void;
  onMoveQuickLink?: (id: string, direction: 'up' | 'down') => void;
  stickiesWidget?: ReactNode;
  manageOpen?: boolean;
  onManageOpenChange?: (open: boolean) => void;
  onCreateProject?: () => void;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
}

const EN: Record<string, string> = {
  greeting: 'Good to see you, {name}',
  greetingFallback: 'Welcome back',
  emptyTitle: 'No projects yet',
  emptyBody: 'Create your first project to start tracking work on your home dashboard.',
  createProject: 'Create project',
  customWidget: 'Widget',
  all: 'All',
  issues: 'Issues',
  pages: 'Pages',
  projects: 'Projects',
  activityEmpty: 'No recent activity',
  activityFilterLabel: 'Filter recent activity',
  quickLinksTitle: 'Quick links',
  quickLinkLabel: 'Link label',
  quickLinkUrl: 'Link URL',
  addLink: 'Add link',
  removeLink: 'Remove link',
  moveUp: 'Move up',
  moveDown: 'Move down',
  manageWidgets: 'Manage widgets',
  widgetVisible: 'Show {title}',
  stickiesTitle: 'Stickies',
  loading: 'Loading dashboard',
  error: 'Could not load the dashboard.',
  quickLinksLabel: 'Quick links',
  widgetsLabel: 'Dashboard widgets',
  reorderHint: 'Reorder widgets with the move buttons or drag and drop.',
  on: 'On',
  off: 'Off',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2';
const GREETING = 'm-0 text-heading font-semibold text-text-heading';
const CONTENT = 'flex w-full min-w-0 flex-col gap-4';
const GRID = 'grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3';
const CARD = 'flex min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const CARD_TITLE = 'm-0 text-body font-semibold text-text-heading';
const LIST = 'm-0 flex w-full list-none flex-col gap-2 p-0';
const ROW = 'flex min-h-[var(--component-field-height)] w-full min-w-0 items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2';
const TEXT = 'min-w-0 flex-1 text-body text-text-body break-words';
const MUTED = 'text-caption text-text-muted';
const FILTER_ROW = 'flex w-full min-w-0 flex-wrap gap-1';
const FILTER = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center rounded-md px-2 text-caption text-text-body hover:bg-surface-hover aria-pressed:bg-surface-selected ${FOCUS}`;
const FORM_ROW = 'flex w-full min-w-0 flex-wrap items-end gap-2';
const MANAGE = 'flex w-full min-w-0 flex-col gap-2 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const LINK = `inline-flex min-h-[var(--component-field-height)] items-center text-body text-text-link underline ${FOCUS}`;

/**
 * Validate a user-supplied link target against the safe protocol allowlist.
 * @param href - Candidate target.
 * @returns The target when safe, otherwise null.
 */
function safeHref(href: string): string | null {
  if (/^(https?:\/\/|mailto:|tel:)/i.test(href)) return href;
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  return null;
}

/**
 * Array move helper for keyboard reordering.
 * @param list - Original ids.
 * @param id - Id to move.
 * @param direction - Move direction.
 * @returns The reordered ids.
 */
function moveId(list: Array<string>, id: string, direction: 'up' | 'down'): Array<string> {
  const index = list.indexOf(id);
  if (index < 0) return list;
  const target = direction === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(index, 1);
  if (item !== undefined) next.splice(target, 0, item);
  return next;
}

/**
 * Home dashboard with widgets, activity filter, quick links and persisted widget order.
 */
export const HomeDashboard = forwardRef<HTMLDivElement, HomeDashboardProps>(function HomeDashboard(
  {
    id,
    userName = '',
    greeting,
    empty = false,
    widgets = [],
    widgetOrder,
    onWidgetOrderChange,
    onToggleWidget,
    onMoveWidget,
    activity = [],
    activityFilter: initialFilter = 'all',
    onActivityFilterChange,
    quickLinks = [],
    onAddQuickLink,
    onDeleteQuickLink,
    onMoveQuickLink,
    stickiesWidget,
    manageOpen: initialManageOpen = false,
    onManageOpenChange,
    onCreateProject,
    loading = false,
    error = false,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('home-dashboard');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const states = [empty && 'empty', loading && 'loading', error && 'error', disabled && 'disabled'].filter(Boolean).join(' ');
  const orderKey = `ui:dashboard:widgetOrder:${id}`;
  const [order, setOrder] = useState<Array<string>>(() => {
    if (widgetOrder && widgetOrder.length > 0) return widgetOrder;
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(orderKey);
        if (raw) {
          const parsed = JSON.parse(raw) as unknown;
          if (Array.isArray(parsed) && parsed.every((v) => typeof v === 'string')) return parsed as Array<string>;
        }
      }
    } catch {
      // storage unavailable
    }
    return widgets.map((w) => w.id);
  });
  const [filter, setFilter] = useState<DashboardActivityFilter>(initialFilter);
  const [manageOpen, setManageOpen] = useState(initialManageOpen);
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [dragging, setDragging] = useState<string | null>(null);

  const orderedIds = order.filter((wid) => widgets.some((w) => w.id === wid));
  for (const w of widgets) if (!orderedIds.includes(w.id)) orderedIds.push(w.id);
  const orderedWidgets = orderedIds
    .map((wid) => widgets.find((w) => w.id === wid))
    .filter((w): w is DashboardWidget => w !== undefined)
    .filter((w) => w.visible !== false);

  const persistOrder = (next: Array<string>) => {
    setOrder(next);
    onWidgetOrderChange?.(next);
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(orderKey, JSON.stringify(next));
    } catch {
      // ignore storage failures
    }
  };

  const moveWidget = (widgetId: string, direction: 'up' | 'down') => {
    persistOrder(moveId(orderedIds, widgetId, direction));
    onMoveWidget?.(widgetId, direction);
  };

  const filteredActivity =
    filter === 'all'
      ? activity
      : activity.filter((a) =>
          filter === 'issues' ? a.kind === 'issue' : filter === 'pages' ? a.kind === 'page' : a.kind === 'project',
        );

  const changeFilter = (next: DashboardActivityFilter) => {
    setFilter(next);
    onActivityFilterChange?.(next);
  };

  const toggleManage = () => {
    const next = !manageOpen;
    setManageOpen(next);
    onManageOpenChange?.(next);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="home-dashboard"
      data-part="root"
      data-state={states || undefined}
      role="region"
      aria-label={greeting ?? t('greeting', { name: userName || t('greetingFallback') })}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <h1 data-part="greeting" className={GREETING}>{greeting ?? t('greeting', { name: userName })}</h1>
        <Button variant="secondary" data-part="manage-toggle" aria-expanded={manageOpen} disabled={disabled} onClick={toggleManage}>
          {t('manageWidgets')}
        </Button>
      </header>

      {loading ? <span className="sr-only" role="status">{t('loading')}</span> : null}
      {error ? <InlineAlert tone="error" title={t('error')} /> : null}

      <div data-part="content" className={CONTENT}>
        <div data-part="empty-state" hidden={!empty}>
          <EmptyState
            title={t('emptyTitle')}
            description={t('emptyBody')}
            action={onCreateProject}
            actionLabel={onCreateProject ? t('createProject') : null}
          />
        </div>

        <div data-part="grid" hidden={empty} aria-label={t('widgetsLabel')} className={GRID}>
          {orderedWidgets.map((widget) => (
            <article key={widget.id} data-part="widget" data-widget={widget.id} className={CARD}>
              <h3 data-part="widget-title" className={CARD_TITLE}>{widget.title}</h3>
              <div data-part="widget-body" className="flex min-w-0 flex-col gap-2">
                {widget.kind === 'activity' ? (
                  <>
                    <div data-part="filter-row" role="group" aria-label={t('activityFilterLabel')} className={FILTER_ROW}>
                      {(['all', 'issues', 'pages', 'projects'] as const).map((option) => (
                        <button
                          key={option}
                          type="button"
                          data-part="activity-filter"
                          aria-pressed={filter === option}
                          className={FILTER}
                          onClick={() => changeFilter(option)}
                        >
                          {t(option)}
                        </button>
                      ))}
                    </div>
                    <ul data-part="activity-list" className={LIST}>
                      {filteredActivity.map((item) => (
                        <li key={item.id} data-part="activity-item" className={ROW}>
                          <span className={TEXT}>{item.title}</span>
                          {item.timestamp ? <span className={MUTED}>{item.timestamp}</span> : null}
                        </li>
                      ))}
                    </ul>
                    {filteredActivity.length === 0 ? <p data-part="activity-empty" className="m-0 text-body text-text-muted">{t('activityEmpty')}</p> : null}
                  </>
                ) : null}

                {widget.kind === 'quick-links' ? (
                  <>
                    <ul data-part="quick-link-list" aria-label={t('quickLinksLabel')} className={LIST}>
                      {quickLinks.map((link, index) => {
                        const href = safeHref(link.url);
                        return (
                          <li key={link.id} data-part="quick-link" className={ROW}>
                            {href ? (
                              <a href={href} rel="noopener noreferrer" className={LINK}>{link.label}</a>
                            ) : (
                              <span className={TEXT}>{link.label}</span>
                            )}
                            <Button
                              variant="ghost"
                              data-part="quick-link-up"
                              aria-label={`${t('moveUp')}: ${link.label}`}
                              disabled={disabled || index === 0}
                              onClick={() => onMoveQuickLink?.(link.id, 'up')}
                            >
                              ↑
                            </Button>
                            <Button
                              variant="ghost"
                              data-part="quick-link-down"
                              aria-label={`${t('moveDown')}: ${link.label}`}
                              disabled={disabled || index === quickLinks.length - 1}
                              onClick={() => onMoveQuickLink?.(link.id, 'down')}
                            >
                              ↓
                            </Button>
                            <Button
                              variant="ghost"
                              data-part="quick-link-delete"
                              aria-label={`${t('removeLink')}: ${link.label}`}
                              disabled={disabled}
                              onClick={() => onDeleteQuickLink?.(link.id)}
                            >
                              {t('removeLink')}
                            </Button>
                          </li>
                        );
                      })}
                    </ul>
                    <div className={FORM_ROW}>
                      <InputText label={t('quickLinkLabel')} value={linkLabel} disabled={disabled} onChange={setLinkLabel} />
                      <InputText label={t('quickLinkUrl')} value={linkUrl} disabled={disabled} onChange={setLinkUrl} />
                      <Button
                        data-part="quick-link-add"
                        disabled={disabled}
                        onClick={() => {
                          onAddQuickLink?.({ label: linkLabel, url: linkUrl });
                          setLinkLabel('');
                          setLinkUrl('');
                        }}
                      >
                        {t('addLink')}
                      </Button>
                    </div>
                  </>
                ) : null}

                {widget.kind === 'stickies' ? (
                  <div data-part="stickies-slot" className="flex min-w-0 flex-col gap-2">
                    {stickiesWidget ?? <span className="text-caption text-text-muted">{t('stickiesTitle')}</span>}
                  </div>
                ) : null}

                {widget.kind === 'custom' ? <div className="text-caption text-text-muted">{t('customWidget')}</div> : null}
              </div>
            </article>
          ))}
        </div>

        <section data-part="manage-panel" hidden={!manageOpen} aria-label={t('manageWidgets')} className={MANAGE}>
          <p className="m-0 text-caption text-text-muted">{t('reorderHint')}</p>
          <ul className={LIST}>
            {orderedIds.map((wid) => {
              const widget = widgets.find((w) => w.id === wid);
              if (!widget) return null;
              const visible = widget.visible !== false;
              return (
                <li
                  key={wid}
                  data-part="widget-order-row"
                  className={ROW}
                  draggable={!disabled}
                  onDragStart={() => setDragging(wid)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragging && dragging !== wid) {
                      const next = orderedIds.filter((x) => x !== dragging);
                      const at = next.indexOf(wid);
                      next.splice(at < 0 ? next.length : at, 0, dragging);
                      persistOrder(next);
                    }
                    setDragging(null);
                  }}
                >
                  <span className={TEXT}>{widget.title}</span>
                  <Button
                    role="switch"
                    aria-checked={visible}
                    aria-label={t('widgetVisible', { title: widget.title })}
                    data-part="widget-toggle"
                    disabled={disabled}
                    onClick={() => {
                      onToggleWidget?.(wid, !visible);
                      persistOrder(orderedIds);
                    }}
                  >
                    {visible ? t('on') : t('off')}
                  </Button>
                  <Button
                    variant="ghost"
                    data-part="widget-move-up"
                    aria-label={`${t('moveUp')}: ${widget.title}`}
                    disabled={disabled}
                    onClick={() => moveWidget(wid, 'up')}
                  >
                    ↑
                  </Button>
                  <Button
                    variant="ghost"
                    data-part="widget-move-down"
                    aria-label={`${t('moveDown')}: ${widget.title}`}
                    disabled={disabled}
                    onClick={() => moveWidget(wid, 'down')}
                  >
                    ↓
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
});
