/** Profile page and settings modal shell with header, navigation, stats, activity and distribution sections. */
import { forwardRef, useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Button } from '../button/Button';
import { EmptyState } from '../empty-state/EmptyState';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { translatorFor } from '../messages';

export interface ProfileSection {
  id: string;
  label: string;
}

export interface ProfileIdentity {
  name: string;
  email: string;
  avatarUrl?: string | null;
  title?: string | null;
  timezone?: string | null;
  joinedAt?: string | null;
}

export interface ProfileStat {
  id: string;
  label: string;
  value: string | number;
  trend?: string | null;
}

export interface ProfileActivity {
  id: string;
  title: string;
  timestamp?: string;
  project?: string;
  icon?: ReactNode;
}

export interface DistributionSlice {
  label: string;
  count: number;
  tone?: string | null;
}

export interface ProfileNotificationOption {
  id: string;
  label: string;
  enabled: boolean;
}

export interface ProfilePagesProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  mode?: 'page' | 'modal';
  profile?: ProfileIdentity;
  activeSection?: string;
  sections?: Array<ProfileSection>;
  onSectionChange?: (id: string) => void;
  stats?: Array<ProfileStat>;
  activity?: Array<ProfileActivity>;
  empty?: boolean;
  onDownloadActivity?: () => void;
  workload?: Array<DistributionSlice>;
  stateDistribution?: Array<DistributionSlice>;
  priorityDistribution?: Array<DistributionSlice>;
  notificationPreferences?: Array<ProfileNotificationOption>;
  onToggleNotification?: (id: string, enabled: boolean) => void;
  notificationForm?: ReactNode;
  securityForm?: ReactNode;
  apiTokenForm?: ReactNode;
  onClose?: () => void;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
}

const EN: Record<string, string> = {
  title: 'Profile',
  profile: 'Profile',
  notifications: 'Notifications',
  security: 'Security',
  apiTokens: 'API tokens',
  overview: 'Overview',
  activity: 'Recent activity',
  activityEmpty: 'No activity yet',
  downloadActivity: 'Download activity',
  stats: 'Stats',
  workload: 'Workload',
  states: 'State distribution',
  priorities: 'Priority distribution',
  close: 'Close profile settings',
  loading: 'Loading profile',
  error: 'Could not load the profile.',
  joined: 'Joined {date}',
  sectionsLabel: 'Profile sections',
  notificationForm: 'Notification preferences',
  securityForm: 'Security settings',
  apiTokenForm: 'API tokens',
  toggleNotification: 'Toggle {label}',
  emptyTitle: 'Nothing here yet',
  emptyBody: 'Activity from your projects will appear here once you start working.',
  on: 'On',
  off: 'Off',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const SCRIM = 'fixed inset-0 z-[var(--layer-dialog)] bg-scrim opacity-[var(--opacity-scrim)]';
const LAYOUT = 'relative flex w-full min-w-0 flex-col gap-4 md:flex-row';
const HEADER = 'flex w-full min-w-0 flex-wrap items-center gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4 max-md:hidden';
const MOBILE_HEADER = 'flex w-full min-w-0 items-center justify-between gap-2 md:hidden';
const SIDEBAR = 'flex w-full min-w-0 flex-col gap-1 md:w-52';
const NAV = 'flex w-full min-w-0 flex-wrap gap-1 md:flex-col';
const NAV_ITEM = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center rounded-md px-3 text-start text-body text-text-body hover:bg-surface-hover aria-[current=true]:bg-surface-selected ${FOCUS}`;
const CONTENT = 'flex min-w-0 flex-1 flex-col gap-4';
const SECTION = 'flex w-full min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const NAME = 'm-0 text-heading font-semibold text-text-heading';
const MUTED = 'text-caption text-text-muted';
const STATS = 'grid w-full min-w-0 grid-cols-2 gap-3 md:grid-cols-4';
const STAT = 'flex min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-3';
const STAT_VALUE = 'text-heading font-semibold text-text-heading';
const LIST = 'm-0 flex w-full list-none flex-col gap-2 p-0';
const ROW = 'flex min-h-[var(--component-field-height)] w-full min-w-0 items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2';
const TEXT = 'min-w-0 flex-1 text-body text-text-body break-words';
const DIST_GROUP = 'flex w-full min-w-0 flex-col gap-2';
const DIST_ROW = 'flex min-h-[var(--component-field-height)] w-full min-w-0 flex-wrap items-center gap-2';
const DIST_LABEL = 'min-w-16 flex-1 text-caption text-text-body';
const DIST_BAR_WRAP = 'h-[var(--space-2)] min-w-24 flex-1 overflow-hidden rounded-full bg-surface-hover';
const DIST_BAR = 'h-full rounded-full bg-surface-selected';
const SLOT = 'flex w-full min-w-0 flex-col gap-2';
const SLOT_EMPTY = 'text-body text-text-muted';

/**
 * Profile page / settings modal shell with section navigation and profile widgets.
 */
export const ProfilePages = forwardRef<HTMLDivElement, ProfilePagesProps>(function ProfilePages(
  {
    mode = 'page',
    profile = { name: '', email: '' },
    activeSection = 'profile',
    sections,
    onSectionChange,
    stats = [],
    activity = [],
    empty = false,
    onDownloadActivity,
    workload = [],
    stateDistribution = [],
    priorityDistribution = [],
    notificationPreferences = [],
    onToggleNotification,
    notificationForm,
    securityForm,
    apiTokenForm,
    onClose,
    loading = false,
    error = false,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('profile-pages');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const states = [loading && 'loading', error && 'error', disabled && 'disabled', empty && 'empty'].filter(Boolean).join(' ');
  const defaultSections: Array<ProfileSection> = [
    { id: 'profile', label: t('profile') },
    { id: 'notifications', label: t('notifications') },
    { id: 'security', label: t('security') },
    { id: 'api-tokens', label: t('apiTokens') },
  ];
  const list = sections ?? defaultSections;
  const [section, setSection] = useState(activeSection);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const isModal = mode === 'modal';

  useEffect(() => {
    if (isModal) closeRef.current?.focus({ preventScroll: true });
  }, [isModal]);

  const choose = (id: string) => {
    setSection(id);
    onSectionChange?.(id);
  };

  const isEmptyActivity = empty || activity.length === 0;
  const joined = profile.joinedAt
    ? (() => {
        const ms = Date.parse(profile.joinedAt);
        if (!Number.isFinite(ms)) return profile.joinedAt;
        try {
          return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(ms);
        } catch {
          return profile.joinedAt;
        }
      })()
    : null;

  const renderDistribution = (id: string, label: string, data: Array<DistributionSlice>) => {
    const total = data.reduce((sum, slice) => sum + slice.count, 0);
    return (
      <section key={id} data-part="distribution-group" aria-label={label} className={DIST_GROUP}>
        <strong className="text-body font-semibold text-text-heading">{label}</strong>
        {data.map((slice) => {
          const pct = total > 0 ? Math.round((slice.count / total) * 100) : 0;
          return (
            <div key={slice.label} data-part="distribution-row" className={DIST_ROW}>
              <span className={DIST_LABEL}>{slice.label}</span>
              <span className={DIST_BAR_WRAP} aria-hidden="true">
                <span className={DIST_BAR} style={{ width: `${pct}%` }} />
              </span>
              <span className={MUTED}>{slice.count}</span>
            </div>
          );
        })}
      </section>
    );
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="profile-pages"
      data-part="root"
      data-state={states || undefined}
      data-mode={mode}
      role="region"
      aria-label={t('title')}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      aria-modal={isModal || undefined}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && isModal) onClose?.();
      }}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {isModal ? <div data-part="scrim" aria-hidden="true" className={SCRIM} /> : null}

      <header data-part="header" className={HEADER}>
        <Avatar src={profile.avatarUrl ?? null} name={profile.name} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className={NAME}>{profile.name}</h2>
          <span className={MUTED}>{profile.email}{profile.title ? ` · ${profile.title}` : ''}</span>
          {joined ? <span className={MUTED}>{t('joined', { date: joined })}</span> : null}
        </div>
        <Button ref={closeRef} variant="secondary" data-part="close" hidden={!isModal} disabled={disabled} onClick={() => onClose?.()}>
          {t('close')}
        </Button>
      </header>

      <header data-part="mobile-header" className={MOBILE_HEADER}>
        <Avatar src={profile.avatarUrl ?? null} name={profile.name} size="sm" />
        <span className="min-w-0 flex-1 truncate text-body font-semibold text-text-heading">{profile.name}</span>
        <Button variant="secondary" data-part="mobile-close" hidden={!isModal} disabled={disabled} onClick={() => onClose?.()}>
          {t('close')}
        </Button>
      </header>

      {loading ? <span className="sr-only" role="status">{t('loading')}</span> : null}
      {error ? <InlineAlert tone="error" title={t('error')} /> : null}

      <div data-part="content" className={LAYOUT}>
        <aside data-part="sidebar" className={SIDEBAR}>
          <nav data-part="nav" aria-label={t('sectionsLabel')} className={NAV}>
            {list.map((item) => (
              <button
                key={item.id}
                type="button"
                data-part="nav-item"
                aria-current={item.id === section ? 'true' : undefined}
                className={NAV_ITEM}
                onClick={() => choose(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <section data-part="section" data-section="profile" hidden={section !== 'profile'} className={SECTION} aria-label={t('overview')}>
            <div data-part="stats-grid" aria-label={t('stats')} className={STATS}>
              {stats.map((stat) => (
                <div key={stat.id} data-part="stat-card" className={STAT}>
                  <span data-part="stat-value" className={STAT_VALUE}>{typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value}</span>
                  <span className={MUTED}>{stat.label}{stat.trend ? ` · ${stat.trend}` : ''}</span>
                </div>
              ))}
            </div>

            <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
              <strong className="text-body font-semibold text-text-heading">{t('activity')}</strong>
              <Button data-part="download" disabled={disabled} onClick={() => onDownloadActivity?.()}>
                {t('downloadActivity')}
              </Button>
            </div>
            {isEmptyActivity ? (
              <EmptyState
                title={t('emptyTitle')}
                description={t('emptyBody')}
                action={onDownloadActivity}
                actionLabel={onDownloadActivity ? t('downloadActivity') : null}
              />
            ) : (
              <ul data-part="activity-list" className={LIST}>
                {activity.map((item) => (
                  <li key={item.id} data-part="activity-item" className={ROW}>
                    <span className={TEXT}>
                      {item.icon ? <span className="me-1 inline-flex items-center align-middle">{item.icon}</span> : null}
                      {item.title}{item.project ? ` · ${item.project}` : ''}
                    </span>
                    {item.timestamp ? <span className={MUTED}>{item.timestamp}</span> : null}
                  </li>
                ))}
              </ul>
            )}

            {renderDistribution('workload', t('workload'), workload)}
            {renderDistribution('states', t('states'), stateDistribution)}
            {renderDistribution('priorities', t('priorities'), priorityDistribution)}
          </section>

          <section data-part="section" data-section="notifications" hidden={section !== 'notifications'} className={SECTION} aria-label={t('notifications')}>
            <div data-part="notification-form" className={SLOT}>
              {notificationForm ?? (
                notificationPreferences.length > 0 ? (
                  <ul className={LIST}>
                    {notificationPreferences.map((pref) => (
                      <li key={pref.id} data-part="notification-option" className={ROW}>
                        <span className={TEXT}>{pref.label}</span>
                        <Button
                          role="switch"
                          aria-checked={pref.enabled}
                          aria-label={t('toggleNotification', { label: pref.label })}
                          data-part="notification-toggle"
                          disabled={disabled}
                          onClick={() => onToggleNotification?.(pref.id, !pref.enabled)}
                        >
                          {pref.enabled ? t('on') : t('off')}
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className={SLOT_EMPTY}>{t('notificationForm')}</span>
                )
              )}
            </div>
          </section>

          <section data-part="section" data-section="security" hidden={section !== 'security'} className={SECTION} aria-label={t('security')}>
            <div data-part="security-form" className={SLOT}>
              {securityForm ?? <span className={SLOT_EMPTY}>{t('securityForm')}</span>}
            </div>
          </section>

          <section data-part="section" data-section="api-tokens" hidden={section !== 'api-tokens'} className={SECTION} aria-label={t('apiTokens')}>
            <div data-part="api-token-form" className={SLOT}>
              {apiTokenForm ?? <span className={SLOT_EMPTY}>{t('apiTokenForm')}</span>}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
});
