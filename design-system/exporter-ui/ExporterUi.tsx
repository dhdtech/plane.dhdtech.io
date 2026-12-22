/** Exporter UI, integrations, webhooks and API tokens with secret masking, one-time reveal and copy pattern. */
import { forwardRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { Dialog } from '../dialog/Dialog';
import { EmptyState } from '../empty-state/EmptyState';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { InputSearch } from '../input-search/InputSearch';
import { InputText } from '../input-text/InputText';
import { translatorFor } from '../messages';

export type ExportPanel = 'export' | 'integrations' | 'webhooks' | 'tokens';

export interface ExportColumn {
  id: string;
  label: string;
  selected?: boolean;
}

export interface ExportRecord {
  id: string;
  name: string;
  createdAt?: string;
  status?: string;
}

export interface IntegrationCardItem {
  id: string;
  name: string;
  description?: string;
  connected?: boolean;
}

export interface IntegrationTarget {
  id: string;
  name: string;
  integrationId?: string;
  kind?: 'repository' | 'channel';
}

export interface WebhookEventOption {
  id: string;
  label: string;
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  events: Array<string>;
  secret?: string | null;
}

export interface ApiToken {
  id: string;
  name: string;
  createdAt?: string;
  lastUsedAt?: string | null;
  scopes?: Array<string>;
}

export interface GeneratedToken {
  name: string;
  secret: string;
}

export interface ExporterUiProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onSelect'> {
  activePanel?: ExportPanel;
  onPanelChange?: (panel: ExportPanel) => void;
  columns?: Array<ExportColumn>;
  onColumnToggle?: (id: string, selected: boolean) => void;
  formats?: Array<string>;
  format?: string;
  onFormatChange?: (format: string) => void;
  onExport?: () => void;
  exporting?: boolean;
  exportError?: string | null;
  onRetryExport?: () => void;
  previousExports?: Array<ExportRecord>;
  onRequestPreviousExports?: () => void;
  guide?: ReactNode;
  guideSteps?: Array<string>;
  integrations?: Array<IntegrationCardItem>;
  onIntegrationSearch?: (query: string) => void;
  targets?: Array<IntegrationTarget>;
  onToggleIntegration?: (id: string, connected: boolean) => void;
  onConnectTarget?: (integrationId: string, targetId: string) => void;
  webhookEvents?: Array<WebhookEventOption>;
  webhooks?: Array<WebhookEndpoint>;
  onCreateWebhook?: (url: string, events: Array<string>) => void;
  onRequestDeleteWebhook?: (id: string) => void;
  onDeleteWebhook?: (id: string) => void;
  onRevealSecret?: (id: string) => void;
  onCopySecret?: (secret: string) => void;
  tokens?: Array<ApiToken>;
  onCreateToken?: (name: string) => void;
  onCopyToken?: (secret: string) => void;
  generatedToken?: GeneratedToken | null;
  onDismissGeneratedToken?: () => void;
  onRequestDeleteToken?: (id: string) => void;
  onDeleteToken?: (id: string) => void;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
}

const EN: Record<string, string> = {
  title: 'Exports and integrations',
  panelsLabel: 'Exporter panels',
  export: 'Export',
  integrations: 'Integrations',
  webhooks: 'Webhooks',
  tokens: 'API tokens',
  columns: 'Columns',
  format: 'Format',
  exportSubmit: 'Export',
  exporting: 'Generating export…',
  exportError: 'Export failed. Your selection is preserved.',
  retry: 'Retry',
  previousExports: 'Previous exports',
  previousExportsTitle: 'Previous exports',
  previousExport: '{name} · {status}',
  guide: 'Guide',
  guideEmpty: 'Choose columns and a format, then export.',
  close: 'Close',
  searchIntegrations: 'Search repositories and channels',
  repository: 'Repositories',
  channel: 'Channels',
  connect: 'Connect',
  disconnect: 'Disconnect',
  connected: 'Connected',
  notConnected: 'Not connected',
  connectTarget: 'Connect {name}',
  noResults: 'No repositories or channels match your search.',
  noIntegrations: 'No integrations available',
  eventTypes: 'Event types',
  webhookUrl: 'Webhook URL',
  createWebhook: 'Create webhook',
  webhookEvents: 'Subscribed events: {events}',
  secret: 'Signing secret',
  revealSecret: 'Reveal secret',
  hideSecret: 'Hide secret',
  copySecret: 'Copy secret',
  delete: 'Delete',
  deleteWebhookTitle: 'Delete webhook',
  deleteWebhookBody: 'This webhook will stop receiving events.',
  deleteTokenTitle: 'Delete API token',
  deleteTokenBody: 'Applications using this token will lose access.',
  cancel: 'Cancel',
  confirmDelete: 'Delete',
  tokenName: 'Token name',
  createToken: 'Create token',
  generatedSecret: 'New token: {name}',
  generatedSecretHint: 'Copy this secret now. It is shown only once.',
  copyToken: 'Copy token',
  dismissToken: 'Dismiss',
  noTokens: 'No API tokens yet',
  noWebhooks: 'No webhooks configured',
  noExports: 'No previous exports',
  copied: 'Secret copied to clipboard.',
  loading: 'Loading exports',
  error: 'Could not load export settings.',
  masked: '••••••••',
  tokensLabel: 'API tokens',
  integrationsLabel: 'Integrations',
  webhooksLabel: 'Webhooks',
  targetKindRepository: 'Repository',
  targetKindChannel: 'Channel',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-col gap-2';
const TITLE = 'm-0 text-heading font-semibold text-text-heading';
const TABS = 'flex w-full min-w-0 flex-wrap gap-1';
const TAB = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center rounded-md px-2 text-body text-text-body hover:bg-surface-hover aria-pressed:bg-surface-selected ${FOCUS}`;
const CONTENT = 'flex w-full min-w-0 flex-col gap-4';
const SECTION = 'flex w-full min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const ROW = 'flex min-h-[var(--component-field-height)] w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-2';
const LIST = 'm-0 flex w-full list-none flex-col gap-2 p-0';
const FIELD_ROW = 'flex w-full min-w-0 flex-wrap items-end gap-2';
const TEXT = 'min-w-0 flex-1 text-body text-text-body break-words';
const MUTED = 'text-caption text-text-muted';
const CHIPS = 'flex w-full min-w-0 flex-wrap gap-2';
const CHIP = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body aria-pressed:bg-surface-selected ${FOCUS}`;
const CODE = 'rounded-sm bg-surface-hover px-2 py-1 font-mono text-caption text-text-body';
const CARD = 'flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-3';
const ERROR_BOX = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-card p-3';

/**
 * Check a link target against safe protocols.
 * @param href - Candidate URL.
 * @returns The URL when safe, otherwise null.
 */
function safeHref(href: string): string | null {
  if (/^(https?:\/\/|mailto:|tel:)/i.test(href)) return href;
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  return null;
}

/**
 * Exporter UI with export columns, integrations search, webhook events/secrets and API token lifecycle.
 */
export const ExporterUi = forwardRef<HTMLDivElement, ExporterUiProps>(function ExporterUi(
  {
    activePanel = 'export',
    onPanelChange,
    columns = [],
    onColumnToggle,
    formats = ['csv', 'json'],
    format: initialFormat = 'csv',
    onFormatChange,
    onExport,
    exporting = false,
    exportError = null,
    onRetryExport,
    previousExports = [],
    onRequestPreviousExports,
    guide,
    guideSteps = [],
    integrations = [],
    onIntegrationSearch,
    targets = [],
    onToggleIntegration,
    onConnectTarget,
    webhookEvents = [],
    webhooks = [],
    onCreateWebhook,
    onRequestDeleteWebhook,
    onDeleteWebhook,
    onRevealSecret,
    onCopySecret,
    tokens = [],
    onCreateToken,
    onCopyToken,
    generatedToken = null,
    onDismissGeneratedToken,
    onRequestDeleteToken,
    onDeleteToken,
    loading = false,
    error = false,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('exporter-ui');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const states = [loading && 'loading', error && 'error', disabled && 'disabled'].filter(Boolean).join(' ');
  const [panel, setPanel] = useState<ExportPanel>(activePanel);
  const [columnsState, setColumnsState] = useState<Array<ExportColumn>>(columns);
  const [format, setFormat] = useState(initialFormat);
  const [previousOpen, setPreviousOpen] = useState(false);
  const [integrationQuery, setIntegrationQuery] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<Array<string>>([]);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhooksState, setWebhooksState] = useState<Array<WebhookEndpoint>>(webhooks);
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [tokensState, setTokensState] = useState<Array<ApiToken>>(tokens);
  const [tokenName, setTokenName] = useState('');
  const [copied, setCopied] = useState(false);
  const [pendingDeleteWebhookId, setPendingDeleteWebhookId] = useState<string | null>(null);
  const [pendingDeleteTokenId, setPendingDeleteTokenId] = useState<string | null>(null);

  const choosePanel = (next: ExportPanel) => {
    setPanel(next);
    onPanelChange?.(next);
  };

  const toggleColumn = (column: ExportColumn) => {
    if (disabled) return;
    const nextSelected = !column.selected;
    setColumnsState((prev) => prev.map((c) => (c.id === column.id ? { ...c, selected: nextSelected } : c)));
    onColumnToggle?.(column.id, nextSelected);
  };

  const chooseFormat = (next: string) => {
    if (disabled) return;
    setFormat(next);
    onFormatChange?.(next);
  };

  const searchIntegrations = (value: string) => {
    setIntegrationQuery(value);
    onIntegrationSearch?.(value);
  };

  const toggleEvent = (id: string) => {
    setSelectedEvents((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const copyValue = (value: string, callback?: (secret: string) => void) => {
    callback?.(value);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(value).catch(() => undefined);
      }
    } catch {
      // clipboard unavailable
    }
    setCopied(true);
  };

  const filteredTargets = targets.filter((target) => {
    if (!integrationQuery.trim()) return true;
    const q = integrationQuery.trim().toLowerCase();
    return target.name.toLowerCase().includes(q) || (target.kind ?? '').toLowerCase().includes(q);
  });

  const confirmDeleteWebhook = () => {
    if (!pendingDeleteWebhookId) return;
    const id = pendingDeleteWebhookId;
    setWebhooksState((prev) => prev.filter((w) => w.id !== id));
    onDeleteWebhook?.(id);
    setPendingDeleteWebhookId(null);
  };

  const confirmDeleteToken = () => {
    if (!pendingDeleteTokenId) return;
    const id = pendingDeleteTokenId;
    setTokensState((prev) => prev.filter((tok) => tok.id !== id));
    onDeleteToken?.(id);
    setPendingDeleteTokenId(null);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="exporter-ui"
      data-part="root"
      data-state={states || undefined}
      role="region"
      aria-label={t('title')}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <h2 data-part="title" className={TITLE}>{t('title')}</h2>
        <div data-part="panel-tabs" role="group" aria-label={t('panelsLabel')} className={TABS}>
          {(['export', 'integrations', 'webhooks', 'tokens'] as const).map((option) => (
            <button
              key={option}
              type="button"
              data-part="panel-tab"
              aria-pressed={panel === option}
              className={TAB}
              onClick={() => choosePanel(option)}
            >
              {t(option)}
            </button>
          ))}
        </div>
      </header>

      {loading ? <span className="sr-only" role="status">{t('loading')}</span> : null}
      {error ? <InlineAlert tone="error" title={t('error')} /> : null}
      <span data-part="copy-status" role="status" aria-live="polite" className="sr-only">{copied ? t('copied') : ''}</span>

      <div data-part="content" className={CONTENT}>
        <section data-part="section" data-panel="export" hidden={panel !== 'export'} className={SECTION} aria-label={t('export')}>
          <div className={CHIPS} role="group" aria-label={t('columns')}>
            {columnsState.map((column) => (
              <button
                key={column.id}
                type="button"
                data-part="column-toggle"
                aria-pressed={Boolean(column.selected)}
                disabled={disabled}
                className={CHIP}
                onClick={() => toggleColumn(column)}
              >
                {column.label}
              </button>
            ))}
          </div>
          <div className={CHIPS} role="group" aria-label={t('format')}>
            {formats.map((option) => (
              <button
                key={option}
                type="button"
                data-part="format-option"
                aria-pressed={format === option}
                disabled={disabled}
                className={CHIP}
                onClick={() => chooseFormat(option)}
              >
                {option.toUpperCase()}
              </button>
            ))}
          </div>
          <div className={FIELD_ROW}>
            <Button data-part="export-submit" loading={exporting} disabled={disabled || exporting} onClick={() => onExport?.()}>
              {exporting ? t('exporting') : t('exportSubmit')}
            </Button>
            <Button variant="secondary" data-part="previous-exports" disabled={disabled} onClick={() => { setPreviousOpen(true); onRequestPreviousExports?.(); }}>
              {t('previousExports')}
            </Button>
          </div>
          <div data-part="export-error" hidden={!exportError} role="alert" className={ERROR_BOX}>
            <span className="text-body text-error">{exportError ?? t('exportError')}</span>
            <Button data-part="export-retry" disabled={disabled} onClick={() => onRetryExport?.()}>
              {t('retry')}
            </Button>
          </div>
          <div data-part="guide" className="flex w-full min-w-0 flex-col gap-2 text-body text-text-body">
            <strong className="text-body font-semibold text-text-heading">{t('guide')}</strong>
            {guide ?? (
              guideSteps.length > 0 ? (
                <ol className="m-0 flex w-full list-decimal flex-col gap-1 ps-4">
                  {guideSteps.map((step) => <li key={step}>{step}</li>)}
                </ol>
              ) : (
                <span className={MUTED}>{t('guideEmpty')}</span>
              )
            )}
          </div>
          {previousExports.length === 0 ? <span className={MUTED}>{t('noExports')}</span> : null}
        </section>

        <section data-part="section" data-panel="integrations" hidden={panel !== 'integrations'} className={SECTION} aria-label={t('integrations')}>
          <InputSearch label={t('searchIntegrations')} value={integrationQuery} disabled={disabled} onSearch={searchIntegrations} />
          {integrations.length === 0 ? (
            <EmptyState title={t('noIntegrations')} />
          ) : (
            <div data-part="integration-list" className={LIST}>
              {integrations.map((integration) => (
                <article key={integration.id} data-part="integration-card" className={CARD}>
                  <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
                    <strong className="text-body font-semibold text-text-heading">{integration.name}</strong>
                    <Badge tone={integration.connected ? 'success' : 'neutral'} label={integration.connected ? t('connected') : t('notConnected')} />
                    <Button
                      variant="secondary"
                      data-part="integration-toggle"
                      aria-pressed={Boolean(integration.connected)}
                      disabled={disabled}
                      onClick={() => onToggleIntegration?.(integration.id, !integration.connected)}
                    >
                      {integration.connected ? t('disconnect') : t('connect')}
                    </Button>
                  </div>
                  {integration.description ? <p className="m-0 text-body text-text-muted">{integration.description}</p> : null}
                </article>
              ))}
            </div>
          )}
          {filteredTargets.length === 0 && targets.length > 0 ? (
            <p data-part="no-results" role="status" className="m-0 text-body text-text-muted">{t('noResults')}</p>
          ) : (
            <ul data-part="target-list" className={LIST}>
              {filteredTargets.map((target) => (
                <li key={target.id} data-part="target" className={ROW}>
                  <span className={TEXT}>
                    {target.name} <span className={MUTED}>{target.kind === 'channel' ? t('targetKindChannel') : target.kind === 'repository' ? t('targetKindRepository') : ''}</span>
                  </span>
                  <Button
                    variant="secondary"
                    data-part="target-connect"
                    aria-label={t('connectTarget', { name: target.name })}
                    disabled={disabled}
                    onClick={() => onConnectTarget?.(target.integrationId ?? integrations[0]?.id ?? '', target.id)}
                  >
                    {t('connect')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section data-part="section" data-panel="webhooks" hidden={panel !== 'webhooks'} className={SECTION} aria-label={t('webhooks')}>
          <InputText label={t('webhookUrl')} value={webhookUrl} disabled={disabled} onChange={setWebhookUrl} />
          <div className={CHIPS} role="group" aria-label={t('eventTypes')}>
            {webhookEvents.map((event) => (
              <button
                key={event.id}
                type="button"
                data-part="event-option"
                aria-pressed={selectedEvents.includes(event.id)}
                disabled={disabled}
                className={CHIP}
                onClick={() => toggleEvent(event.id)}
              >
                {event.label}
              </button>
            ))}
          </div>
          <div className={FIELD_ROW}>
            <Button data-part="create-webhook" disabled={disabled} onClick={() => onCreateWebhook?.(webhookUrl, selectedEvents)}>
              {t('createWebhook')}
            </Button>
          </div>
          {webhooksState.length === 0 ? <span className={MUTED}>{t('noWebhooks')}</span> : null}
          <ul data-part="webhook-list" className={LIST}>
            {webhooksState.map((hook) => {
              const safe = safeHref(hook.url);
              const revealed = revealedId === hook.id;
              return (
                <li key={hook.id} data-part="webhook" className={CARD}>
                  <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
                    {safe ? <a href={safe} rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-body text-text-link underline">{hook.url}</a> : <span className={TEXT}>{hook.url}</span>}
                    <Button variant="danger" data-part="webhook-delete" disabled={disabled} onClick={() => { setPendingDeleteWebhookId(hook.id); onRequestDeleteWebhook?.(hook.id); }}>
                      {t('delete')}
                    </Button>
                  </div>
                  <span className={MUTED}>{t('webhookEvents', { events: hook.events.join(', ') })}</span>
                  {hook.secret ? (
                    <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
                      <span className={MUTED}>{t('secret')}</span>
                      <code data-part="secret-mask" className={CODE}>{revealed ? hook.secret : t('masked')}</code>
                      <Button
                        variant="secondary"
                        data-part="reveal-secret"
                        aria-pressed={revealed}
                        disabled={disabled}
                        onClick={() => {
                          setRevealedId(revealed ? null : hook.id);
                          onRevealSecret?.(hook.id);
                        }}
                      >
                        {revealed ? t('hideSecret') : t('revealSecret')}
                      </Button>
                      <Button
                        variant="secondary"
                        data-part="copy-secret"
                        disabled={disabled}
                        onClick={() => copyValue(hook.secret ?? '', onCopySecret)}
                      >
                        {t('copySecret')}
                      </Button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>

        <section data-part="section" data-panel="tokens" hidden={panel !== 'tokens'} className={SECTION} aria-label={t('tokens')}>
          <div className={FIELD_ROW}>
            <InputText label={t('tokenName')} value={tokenName} disabled={disabled} onChange={setTokenName} />
            <Button data-part="create-token" disabled={disabled} onClick={() => onCreateToken?.(tokenName)}>
              {t('createToken')}
            </Button>
          </div>
          {generatedToken ? (
            <div data-part="generated-secret" className={CARD} role="status">
              <strong className="text-body font-semibold text-text-heading">{t('generatedSecret', { name: generatedToken.name })}</strong>
              <span className={MUTED}>{t('generatedSecretHint')}</span>
              <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
                <code data-part="generated-secret-value" className={CODE}>{generatedToken.secret}</code>
                <Button
                  variant="secondary"
                  data-part="copy-token"
                  disabled={disabled}
                  onClick={() => copyValue(generatedToken.secret, onCopyToken)}
                >
                  {t('copyToken')}
                </Button>
                <Button variant="ghost" data-part="dismiss-token" disabled={disabled} onClick={() => onDismissGeneratedToken?.()}>
                  {t('dismissToken')}
                </Button>
              </div>
            </div>
          ) : null}
          {tokensState.length === 0 ? (
            <EmptyState title={t('noTokens')} />
          ) : (
            <ul data-part="token-list" aria-label={t('tokensLabel')} className={LIST}>
              {tokensState.map((token) => (
                <li key={token.id} data-part="token" className={ROW}>
                  <span className={TEXT}>{token.name}{token.createdAt ? <span className={MUTED}> · {token.createdAt}</span> : null}</span>
                  <Button
                    variant="danger"
                    data-part="token-delete"
                    disabled={disabled}
                    onClick={() => {
                      setPendingDeleteTokenId(token.id);
                      onRequestDeleteToken?.(token.id);
                    }}
                  >
                    {t('delete')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Dialog
        open={previousOpen}
        onOpenChange={setPreviousOpen}
        title={t('previousExportsTitle')}
        content={
          <ul data-part="previous-export-list" className={LIST}>
            {previousExports.map((record) => (
              <li key={record.id} data-part="previous-export" className={ROW}>
                <span className={TEXT}>{record.name}</span>
                <span className={MUTED}>{record.status ?? ''}</span>
                {record.createdAt ? <span className={MUTED}>{record.createdAt}</span> : null}
              </li>
            ))}
          </ul>
        }
        footer={<Button variant="secondary" onClick={() => setPreviousOpen(false)}>{t('close')}</Button>}
      />

      <Dialog
        open={pendingDeleteWebhookId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteWebhookId(null);
        }}
        title={t('deleteWebhookTitle')}
        tone="danger"
        content={<p className="m-0 text-body text-text-body">{t('deleteWebhookBody')}</p>}
        footer={
          <div className={FIELD_ROW}>
            <Button variant="secondary" onClick={() => setPendingDeleteWebhookId(null)}>{t('cancel')}</Button>
            <Button variant="danger" onClick={confirmDeleteWebhook}>{t('confirmDelete')}</Button>
          </div>
        }
      />

      <Dialog
        open={pendingDeleteTokenId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteTokenId(null);
        }}
        title={t('deleteTokenTitle')}
        tone="danger"
        content={<p className="m-0 text-body text-text-body">{t('deleteTokenBody')}</p>}
        footer={
          <div className={FIELD_ROW}>
            <Button variant="secondary" onClick={() => setPendingDeleteTokenId(null)}>{t('cancel')}</Button>
            <Button variant="danger" onClick={confirmDeleteToken}>{t('confirmDelete')}</Button>
          </div>
        }
      />
    </div>
  );
});
