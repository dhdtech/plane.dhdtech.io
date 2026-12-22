/** Preferences panel with timezone, locale, start-of-week and loading/saving/error states. */
import { forwardRef, useEffect, useId, useState, type HTMLAttributes } from 'react';
import { useTranslator } from '../messages';

export interface PreferencesValue {
  timezone: string;
  locale: string;
  startOfWeek: number;
}

export interface PreferencesPanelProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  timezone?: string | null;
  locale?: string | null;
  startOfWeek?: number;
  timezones?: Array<string> | null;
  locales?: Array<string> | null;
  scope?: 'workspace' | 'user';
  loading?: boolean;
  saving?: boolean;
  saved?: boolean;
  error?: string | null;
  label?: string | null;
  onChange?: (value: PreferencesValue) => void;
  onSave?: (value: PreferencesValue) => void;
  onRetry?: () => void;
}

const DEFAULT_ZONES = ['UTC', 'America/Sao_Paulo', 'America/New_York', 'Europe/London', 'Europe/Lisbon', 'Asia/Tokyo'];
const DEFAULT_LOCALES = ['en-US', 'pt-BR'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4 text-text-body';
const TITLE = 'm-0 text-caption font-medium text-text-heading';
const FIELD = 'flex w-full min-w-0 flex-col gap-1';
const LABEL = 'w-full max-w-full text-caption font-medium text-text-body';
const SELECT =
  'block w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 py-2 min-h-[var(--component-field-height)] text-body text-text-body outline-none disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const ACTIONS = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const BUTTON =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-transparent bg-surface-brand px-3 text-caption font-medium text-text-on-brand ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const SECONDARY = BUTTON.replace('border-transparent bg-surface-brand text-text-on-brand', 'border-border-default bg-surface-raised text-text-body');
const STATUS = 'm-0 text-caption text-success';
const ERROR = 'm-0 text-caption text-error';

export const PreferencesPanel = forwardRef<HTMLDivElement, PreferencesPanelProps>(function PreferencesPanel(
  {
    timezone: timezoneProp = 'UTC',
    locale: localeProp = 'en-US',
    startOfWeek: startProp = 0,
    timezones = null,
    locales = null,
    scope = 'user',
    loading = false,
    saving = false,
    saved = false,
    error = null,
    label = null,
    onChange,
    onSave,
    onRetry,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('preferences-panel');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [timezone, setTimezone] = useState(timezoneProp ?? 'UTC');
  const [locale, setLocale] = useState(localeProp ?? 'en-US');
  const [week, setWeek] = useState(startProp);
  const zoneList = timezones ?? DEFAULT_ZONES;
  const localeList = locales ?? DEFAULT_LOCALES;
  const busy = loading || saving;
  const bad = Boolean(error);
  const states = [loading ? 'loading' : '', saving ? 'saving' : '', bad ? 'error' : ''].filter(Boolean).join(' ');
  const titleId = `${uid}-title`;
  const errorId = `${uid}-error`;

  useEffect(() => { if (timezoneProp !== null) setTimezone(timezoneProp ?? 'UTC'); }, [timezoneProp]);
  useEffect(() => { if (localeProp !== null) setLocale(localeProp ?? 'en-US'); }, [localeProp]);
  useEffect(() => { setWeek(startProp); }, [startProp]);

  const current = (): PreferencesValue => ({ timezone, locale, startOfWeek: week });
  const emit = (next: PreferencesValue) => onChange?.(next);
  const save = () => { if (!busy) onSave?.(current()); };
  const retry = () => { if (!busy) (onRetry ?? onSave)?.(current()); };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="preferences-panel"
      data-part="root"
      data-state={states || undefined}
      data-scope={scope}
      role="group"
      aria-labelledby={titleId}
      aria-busy={busy ? 'true' : undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <h2 id={titleId} data-part="title" className={TITLE}>{label ?? t('title')}</h2>

      <div className={FIELD}>
        <label htmlFor={`${uid}-timezone`} data-part="timezone-label" className={LABEL}>{t('timezoneLabel')}</label>
        <select
          id={`${uid}-timezone`}
          data-part="timezone"
          className={SELECT}
          value={timezone}
          disabled={busy}
          aria-describedby={bad ? errorId : undefined}
          onChange={(event) => { const next = { timezone: event.target.value, locale, startOfWeek: week }; setTimezone(event.target.value); emit(next); }}
        >
          {zoneList.map((zone) => <option key={zone} value={zone}>{zone}</option>)}
        </select>
      </div>

      <div className={FIELD}>
        <label htmlFor={`${uid}-locale`} data-part="locale-label" className={LABEL}>{t('localeLabel')}</label>
        <select
          id={`${uid}-locale`}
          data-part="locale"
          className={SELECT}
          value={locale}
          disabled={busy}
          onChange={(event) => { const next = { timezone, locale: event.target.value, startOfWeek: week }; setLocale(event.target.value); emit(next); }}
        >
          {localeList.map((code) => <option key={code} value={code}>{code}</option>)}
        </select>
      </div>

      <div className={FIELD}>
        <label htmlFor={`${uid}-week`} data-part="week-label" className={LABEL}>{t('weekLabel')}</label>
        <select
          id={`${uid}-week`}
          data-part="week-control"
          className={SELECT}
          value={week}
          disabled={busy}
          onChange={(event) => { const nextWeek = Number(event.target.value); const next = { timezone, locale, startOfWeek: nextWeek }; setWeek(nextWeek); emit(next); }}
        >
          {WEEKDAYS.map((day, index) => <option key={day} value={index}>{t(dayKey(index))}</option>)}
        </select>
      </div>

      <div className={ACTIONS}>
        <button type="button" data-part="save" className={BUTTON} disabled={busy} onClick={save}>
          {saving ? t('saving') : t('save')}
        </button>
        <button type="button" data-part="retry" className={SECONDARY} hidden={!bad} disabled={busy} onClick={retry}>
          {t('retry')}
        </button>
      </div>

      <span data-part="status" role="status" aria-live="polite" className={STATUS}>
        {loading ? t('loading') : saving ? t('saving') : saved ? t('saved') : ''}
      </span>
      <p id={errorId} data-part="error" role={bad ? 'alert' : undefined} hidden={!bad} className={ERROR}>{error ?? ''}</p>
    </div>
  );
});

function dayKey(index: number): string {
  return ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][index] ?? 'sunday';
}
