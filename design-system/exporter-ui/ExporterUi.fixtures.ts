/** Story data for ExporterUi. */
const noop = () => undefined;

const base = {
  activePanel: 'export',
  columns: [
    { id: 'title', label: 'Title', selected: true },
    { id: 'status', label: 'Status', selected: true },
    { id: 'assignee', label: 'Assignee', selected: false },
  ],
  formats: ['csv', 'json'],
  format: 'csv',
  exporting: false,
  exportError: null,
  previousExports: [
    { id: 'ex1', name: 'Q1 issues', createdAt: '2026-03-01T10:00:00Z', status: 'ready' },
  ],
  guideSteps: ['Choose columns', 'Pick a format', 'Start export'],
  integrations: [
    { id: 'github', name: 'GitHub', description: 'Link pull requests and commits.', connected: true },
    { id: 'slack', name: 'Slack', description: 'Post issue updates to channels.', connected: false },
  ],
  targets: [
    { id: 'repo-1', name: 'acme/northwind-app', integrationId: 'github', kind: 'repository' },
    { id: 'chan-1', name: '#eng-updates', integrationId: 'slack', kind: 'channel' },
  ],
  webhookEvents: [
    { id: 'issue.created', label: 'Issue created' },
    { id: 'issue.updated', label: 'Issue updated' },
  ],
  webhooks: [
    { id: 'wh1', url: 'https://hooks.example.com/acme', events: ['issue.created'], secret: 'whsec_story_secret' },
  ],
  tokens: [
    { id: 'tok1', name: 'CI token', createdAt: '2026-03-01T10:00:00Z', lastUsedAt: null, scopes: ['read'] },
  ],
  generatedToken: { name: 'CI token', secret: 'tok_story_secret' },
  loading: false,
  error: false,
  disabled: false,
  onPanelChange: noop,
  onColumnToggle: noop,
  onFormatChange: noop,
  onExport: noop,
  onRetryExport: noop,
  onRequestPreviousExports: noop,
  onIntegrationSearch: noop,
  onToggleIntegration: noop,
  onConnectTarget: noop,
  onCreateWebhook: noop,
  onRequestDeleteWebhook: noop,
  onDeleteWebhook: noop,
  onRevealSecret: noop,
  onCopySecret: noop,
  onCreateToken: noop,
  onCopyToken: noop,
  onDismissGeneratedToken: noop,
  onRequestDeleteToken: noop,
  onDeleteToken: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
