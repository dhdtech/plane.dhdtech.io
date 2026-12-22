/** Pages list and page editor shell: search/filter/order, editor header, toolbars, pane, versions, export and status badges. */
import { forwardRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { EmptyState } from '../empty-state/EmptyState';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { InputSearch } from '../input-search/InputSearch';
import { InputText } from '../input-text/InputText';
import { Skeleton } from '../skeleton/Skeleton';
import { translatorFor } from '../messages';

export type PageFilterTab = 'all' | 'favorites' | 'locked';
export type PageOrder = 'updated' | 'created' | 'title';
export type PageAccess = 'private' | 'workspace' | 'public';
export type PageExportFormat = 'pdf' | 'markdown' | 'csv';
export type PageExportStatus = 'idle' | 'generating' | 'error' | 'success';

export interface PageSummary {
  id: string;
  title: string;
  updatedAt?: string;
  locked?: boolean;
  favorite?: boolean;
  logo?: string | null;
}

export interface PageDocument {
  id: string;
  title: string;
  logo?: string | null;
  access?: PageAccess;
  locked?: boolean;
  favorite?: boolean;
  updatedAt?: string;
}

export interface PageOutlineItem {
  id: string;
  label: string;
  level?: number;
}

export interface PageAsset {
  id: string;
  name: string;
  url?: string;
}

export interface PageVersion {
  id: string;
  label: string;
  createdAt?: string;
  current?: boolean;
}

export interface PagesShellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onSelect'> {
  view?: 'list' | 'editor';
  pages?: Array<PageSummary>;
  search?: string;
  onSearchChange?: (value: string) => void;
  filterTab?: PageFilterTab;
  onFilterTabChange?: (tab: PageFilterTab) => void;
  order?: PageOrder;
  onOrderChange?: (order: PageOrder) => void;
  onSelectPage?: (id: string) => void;
  onCreatePage?: () => void;
  activePage?: PageDocument | null;
  onTitleChange?: (title: string) => void;
  onToggleFavorite?: (id: string) => void;
  onCopyLink?: (id: string) => void;
  editor?: ReactNode;
  toolbar?: ReactNode;
  toolbarSticky?: boolean;
  fullWidth?: boolean;
  outline?: Array<PageOutlineItem>;
  info?: ReactNode;
  assets?: Array<PageAsset>;
  versions?: Array<PageVersion>;
  selectedVersionId?: string | null;
  onVersionSelect?: (id: string) => void;
  onRestoreVersion?: (id: string) => void;
  contentLimit?: number | null;
  contentLength?: number;
  aiMenu?: ReactNode;
  exportStatus?: PageExportStatus;
  onExport?: (format: PageExportFormat) => void;
  onRetryExport?: () => void;
  offline?: boolean;
  syncing?: boolean;
  saveError?: boolean;
  onRetrySave?: () => void;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
}

const EN: Record<string, string> = {
  title: 'Pages',
  listTitle: 'Pages',
  searchPages: 'Search pages',
  all: 'All',
  favorites: 'Favorites',
  locked: 'Locked',
  updated: 'Last updated',
  created: 'Created',
  orderTitle: 'Title',
  filterLabel: 'Filter pages',
  orderLabel: 'Order pages',
  createPage: 'New page',
  noPagesTitle: 'No pages yet',
  noPagesBody: 'Create your first page to share notes and specs with your team.',
  noResults: 'No pages match the current search or filter.',
  clearSearch: 'Clear search',
  accessPrivate: 'Private',
  accessWorkspace: 'Workspace',
  accessPublic: 'Public',
  lockedPage: 'Locked',
  favorite: 'Favorite',
  copyLink: 'Copy link',
  pageTitle: 'Page title',
  pageLogo: 'Page logo',
  toolbar: 'Editor toolbar',
  outline: 'Outline',
  info: 'Info',
  assets: 'Assets',
  versions: 'Versions',
  outlineEmpty: 'No headings yet',
  infoEmpty: 'No page details',
  assetsEmpty: 'No assets',
  versionsEmpty: 'No versions',
  currentVersion: 'Current',
  restoreVersion: 'Restore version',
  restoreHint: 'Select a version to restore.',
  limitTitle: 'Content limit reached',
  limitBody: 'This page reached its content limit of {limit} characters.',
  exportTitle: 'Export page',
  exportStart: 'Start export',
  exportGenerating: 'Generating export',
  exportSuccess: 'Export ready.',
  exportError: 'Export failed. Unsaved changes are preserved.',
  retry: 'Retry',
  cancel: 'Close',
  offline: 'Offline',
  syncing: 'Syncing',
  saveError: 'Could not save the page. Your edits are preserved.',
  openExport: 'Export',
  loading: 'Loading pages',
  error: 'Could not load the pages.',
  editorPlaceholder: 'Your collaborative editor renders here.',
  paneTabsLabel: 'Page pane',
  fullWidth: 'Full width editor',
  editorLabel: 'Page editor',
  logoUnavailable: 'Page logo unavailable',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2';
const LIST_PANEL = 'flex w-full min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const TOOLBAR = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const SEARCH_ROW = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const CHIPS = 'flex w-full min-w-0 flex-wrap gap-1';
const CHIP = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center rounded-md px-2 text-caption text-text-body hover:bg-surface-hover aria-pressed:bg-surface-selected ${FOCUS}`;
const LIST = 'm-0 flex w-full list-none flex-col gap-2 p-0';
const ITEM = `flex min-h-[var(--component-field-height)] w-full min-w-0 items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-start text-body text-text-body hover:bg-surface-hover ${FOCUS}`;
const EDITOR_LAYOUT = 'flex w-full min-w-0 flex-col gap-4 lg:flex-row';
const EDITOR_MAIN = 'flex min-w-0 flex-1 flex-col gap-3';
const EDITOR_HEADER = 'flex w-full min-w-0 flex-wrap items-center gap-3';
const EDITOR_BODY = 'flex w-full min-w-0 flex-1 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const STICKY_TOOLBAR = 'sticky top-0 z-[var(--layer-sticky)]';
const PANE = 'flex w-full min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4 lg:w-72';
const PANE_SECTION = 'flex w-full min-w-0 flex-col gap-2';
const ROW = 'flex min-h-[var(--component-field-height)] w-full min-w-0 items-center justify-between gap-2';
const TEXT = 'min-w-0 flex-1 text-body text-text-body break-words';
const MUTED = 'text-caption text-text-muted';
const MODAL = 'fixed inset-0 z-[var(--layer-dialog)] flex items-center justify-center bg-scrim p-4';
const MODAL_CARD = 'flex w-full max-w-md flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-[var(--color-surface-overlay)] p-4 text-text-body shadow-lg';
const BADGES = 'flex w-full min-w-0 items-center gap-2';
const ERROR_BANNER = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-card border-s-[length:var(--component-alert-edge-width)] p-3';

/**
 * Check a link target against the safe protocols.
 * @param href - Candidate target.
 * @returns The target when safe, otherwise null.
 */
function safeHref(href: string): string | null {
  if (/^(https?:\/\/|mailto:|tel:)/i.test(href)) return href;
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  return null;
}

/**
 * Pages shell with list and editor views, export modal, versions and connectivity badges.
 */
export const PagesShell = forwardRef<HTMLDivElement, PagesShellProps>(function PagesShell(
  {
    view = 'list',
    pages = [],
    search: initialSearch = '',
    onSearchChange,
    filterTab: initialFilterTab = 'all',
    onFilterTabChange,
    order: initialOrder = 'updated',
    onOrderChange,
    onSelectPage,
    onCreatePage,
    activePage = null,
    onTitleChange,
    onToggleFavorite,
    onCopyLink,
    editor,
    toolbar,
    toolbarSticky = false,
    fullWidth = false,
    outline = [],
    info,
    assets = [],
    versions = [],
    selectedVersionId = null,
    onVersionSelect,
    onRestoreVersion,
    contentLimit = null,
    contentLength = 0,
    aiMenu,
    exportStatus = 'idle',
    onExport,
    onRetryExport,
    offline = false,
    syncing = false,
    saveError = false,
    onRetrySave,
    loading = false,
    error = false,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('pages-shell');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const states = [
    loading && 'loading',
    error && 'error',
    disabled && 'disabled',
    offline && 'offline',
    syncing && 'syncing',
  ].filter(Boolean).join(' ');
  const [query, setQuery] = useState(initialSearch);
  const [filterTab, setFilterTab] = useState<PageFilterTab>(initialFilterTab);
  const [order, setOrder] = useState<PageOrder>(initialOrder);
  const [favorite, setFavorite] = useState(Boolean(activePage?.favorite));
  const [selectedVersion, setSelectedVersion] = useState<string | null>(selectedVersionId);
  const [paneTab, setPaneTab] = useState<'outline' | 'info' | 'assets' | 'versions'>('outline');
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<PageExportFormat>('pdf');
  const blocked = disabled || loading;

  const filtered = pages
    .filter((page) => {
      if (query && !page.title.toLowerCase().includes(query.toLowerCase())) return false;
      if (filterTab === 'favorites' && !page.favorite) return false;
      if (filterTab === 'locked' && !page.locked) return false;
      return true;
    })
    .slice()
    .sort((a, b) => {
      if (order === 'title') return a.title.localeCompare(b.title);
      const at = a.updatedAt ?? '';
      const bt = b.updatedAt ?? '';
      return order === 'created' ? at.localeCompare(bt) : bt.localeCompare(at);
    });

  const accessLabel = (access?: PageAccess) =>
    access === 'public' ? t('accessPublic') : access === 'workspace' ? t('accessWorkspace') : t('accessPrivate');

  const changeQuery = (value: string) => {
    setQuery(value);
    onSearchChange?.(value);
  };

  const changeFilter = (tab: PageFilterTab) => {
    setFilterTab(tab);
    onFilterTabChange?.(tab);
  };

  const changeOrder = (next: PageOrder) => {
    setOrder(next);
    onOrderChange?.(next);
  };

  const selectVersion = (id: string) => {
    setSelectedVersion(id);
    onVersionSelect?.(id);
  };

  const versionIsCurrent = versions.find((v) => v.id === selectedVersion)?.current === true;
  const limitReached = contentLimit !== null && contentLimit > 0 && contentLength >= contentLimit;

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="pages-shell"
      data-part="root"
      data-state={states || undefined}
      data-view={view}
      role="region"
      aria-label={t('title')}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="status-badges" className={BADGES}>
        <span data-part="offline" role="status" aria-live="polite" hidden={!offline}>
          <Badge tone="warning" label={t('offline')} />
        </span>
        <span data-part="syncing" role="status" aria-live="polite" hidden={!syncing}>
          <Badge tone="info" label={t('syncing')} />
        </span>
      </div>

      {loading ? (
        <div data-part="route-loading">
          <Skeleton variant="table" />
          <span className="sr-only" role="status">{t('loading')}</span>
        </div>
      ) : null}
      {error ? <InlineAlert tone="error" title={t('error')} /> : null}

      <div data-part="pages-list" hidden={view !== 'list'} className={LIST_PANEL}>
        <header data-part="header" className={HEADER}>
          <h2 data-part="list-title" className="m-0 text-heading font-semibold text-text-heading">{t('listTitle')}</h2>
          <Button data-part="create-page" disabled={blocked} onClick={() => onCreatePage?.()}>
            {t('createPage')}
          </Button>
        </header>

        <div className={SEARCH_ROW}>
          <InputSearch
            label={t('searchPages')}
            value={query}
            disabled={blocked}
            onSearch={changeQuery}
          />
        </div>

        <div data-part="filter-tabs" role="group" aria-label={t('filterLabel')} className={CHIPS}>
          {(['all', 'favorites', 'locked'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              data-part="filter-tab"
              aria-pressed={filterTab === tab}
              className={CHIP}
              onClick={() => changeFilter(tab)}
            >
              {t(tab)}
            </button>
          ))}
        </div>

        <div data-part="order-tabs" role="group" aria-label={t('orderLabel')} className={CHIPS}>
          {(['updated', 'created', 'title'] as const).map((option) => (
            <button
              key={option}
              type="button"
              data-part="order-option"
              aria-pressed={order === option}
              className={CHIP}
              onClick={() => changeOrder(option)}
            >
              {option === 'updated' ? t('updated') : option === 'created' ? t('created') : t('orderTitle')}
            </button>
          ))}
        </div>

        {pages.length === 0 ? (
          <EmptyState
            title={t('noPagesTitle')}
            description={t('noPagesBody')}
            action={onCreatePage}
            actionLabel={onCreatePage ? t('createPage') : null}
          />
        ) : filtered.length === 0 ? (
          <div data-part="no-results" role="status" className="flex w-full min-w-0 flex-col items-start gap-2">
            <p className="m-0 text-body text-text-muted">{t('noResults')}</p>
            <Button variant="secondary" data-part="clear-search" onClick={() => changeQuery('')}>
              {t('clearSearch')}
            </Button>
          </div>
        ) : (
          <ul data-part="page-list" className={LIST}>
            {filtered.map((page) => (
              <li key={page.id}>
                <button
                  type="button"
                  data-part="page-item"
                  className={ITEM}
                  onClick={() => onSelectPage?.(page.id)}
                >
                  <span className={TEXT}>{page.title}</span>
                  {page.locked ? <span className={MUTED}>{t('locked')}</span> : null}
                  {page.favorite ? <span className={MUTED}>{t('favorite')}</span> : null}
                  {page.updatedAt ? <span className={MUTED}>{page.updatedAt}</span> : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div data-part="editor" hidden={view !== 'editor'} className={fullWidth ? 'flex w-full min-w-0 flex-col gap-3' : EDITOR_LAYOUT}>
        <div className={fullWidth ? 'flex w-full min-w-0 flex-col gap-3' : EDITOR_MAIN}>
          <header data-part="editor-header" className={EDITOR_HEADER}>
            <span data-part="page-logo" aria-label={t('pageLogo')} className="inline-flex size-[var(--component-field-height)] shrink-0 items-center justify-center rounded-md bg-surface-hover text-body font-semibold text-text-heading">
              {(activePage?.title ?? 'P').slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <InputText
                label={t('pageTitle')}
                value={activePage?.title ?? ''}
                disabled={blocked}
                onChange={(value) => onTitleChange?.(value)}
              />
            </div>
            <span data-part="access" className="inline-flex items-center gap-1">
              <Badge tone="info" label={accessLabel(activePage?.access)} />
            </span>
            {activePage?.locked ? (
              <span data-part="page-locked" className={MUTED}>{t('lockedPage')}</span>
            ) : null}
            <Button
              variant="secondary"
              data-part="favorite"
              aria-pressed={favorite}
              aria-label={t('favorite')}
              disabled={blocked}
              onClick={() => {
                setFavorite((v) => !v);
                if (activePage) onToggleFavorite?.(activePage.id);
              }}
            >
              {t('favorite')}
            </Button>
            <Button
              variant="secondary"
              data-part="copy-link"
              disabled={blocked}
              onClick={() => {
                if (activePage) onCopyLink?.(activePage.id);
              }}
            >
              {t('copyLink')}
            </Button>
            <Button variant="secondary" data-part="export-open" disabled={blocked} onClick={() => setExportOpen(true)}>
              {t('openExport')}
            </Button>
            {aiMenu ? <div data-part="ai-menu" className="inline-flex min-w-0 items-center gap-1">{aiMenu}</div> : null}
          </header>

          <div data-part="toolbar" aria-label={t('toolbar')} className={[TOOLBAR, toolbarSticky ? STICKY_TOOLBAR : ''].filter(Boolean).join(' ')}>
            {toolbar}
          </div>

          <div data-part="limit-banner" hidden={!limitReached}>
            <InlineAlert tone="warning" title={t('limitTitle')} description={t('limitBody', { limit: contentLimit ?? 0 })} />
          </div>

          <div data-part="save-error" hidden={!saveError} role="alert" className={ERROR_BANNER}>
            <span className="text-body text-text-body">{t('saveError')}</span>
            <Button data-part="save-retry" disabled={disabled} onClick={() => onRetrySave?.()}>
              {t('retry')}
            </Button>
          </div>

          <div data-part="editor-body" className={EDITOR_BODY} aria-label={t('editorLabel')}>
            {editor ?? <p className="m-0 text-body text-text-muted">{t('editorPlaceholder')}</p>}
          </div>
        </div>

        <aside data-part="pane" aria-label={t('paneTabsLabel')} className={PANE}>
          <div className={CHIPS} role="group" aria-label={t('paneTabsLabel')}>
            {(['outline', 'info', 'assets', 'versions'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                data-part="pane-tab"
                aria-pressed={paneTab === tab}
                className={CHIP}
                onClick={() => setPaneTab(tab)}
              >
                {t(tab)}
              </button>
            ))}
          </div>

          <div data-part="outline-section" hidden={paneTab !== 'outline'} className={PANE_SECTION}>
            <ul data-part="outline-list" className={LIST}>
              {outline.map((item) => (
                <li key={item.id} data-part="outline-item" style={{ paddingInlineStart: `${(item.level ?? 1) * 8}px` }} className={TEXT}>
                  {item.label}
                </li>
              ))}
            </ul>
            {outline.length === 0 ? <p className="m-0 text-caption text-text-muted">{t('outlineEmpty')}</p> : null}
          </div>

          <div data-part="info-section" hidden={paneTab !== 'info'} className={PANE_SECTION}>
            <div data-part="info-body" className="flex min-w-0 flex-col gap-1 text-body text-text-body">
              {info ?? <span className={MUTED}>{t('infoEmpty')}</span>}
            </div>
          </div>

          <div data-part="assets-section" hidden={paneTab !== 'assets'} className={PANE_SECTION}>
            <ul data-part="asset-list" className={LIST}>
              {assets.map((asset) => {
                const href = asset.url ? safeHref(asset.url) : null;
                return (
                  <li key={asset.id} data-part="asset-item" className={ROW}>
                    {href ? (
                      <a href={href} rel="noopener noreferrer" className="min-w-0 flex-1 text-body text-text-link underline">{asset.name}</a>
                    ) : (
                      <span className={TEXT}>{asset.name}</span>
                    )}
                  </li>
                );
              })}
            </ul>
            {assets.length === 0 ? <p className="m-0 text-caption text-text-muted">{t('assetsEmpty')}</p> : null}
          </div>

          <div data-part="versions-section" hidden={paneTab !== 'versions'} className={PANE_SECTION}>
            <ul data-part="version-list" className={LIST}>
              {versions.map((version) => {
                const chosen = selectedVersion === version.id;
                return (
                  <li key={version.id} data-part="version-item" className={ROW}>
                    <Button
                      variant={chosen ? 'primary' : 'secondary'}
                      data-part="version"
                      aria-pressed={chosen}
                      disabled={blocked}
                      onClick={() => selectVersion(version.id)}
                    >
                      {version.label}
                    </Button>
                    {version.current ? <span className={MUTED}>{t('currentVersion')}</span> : null}
                    {version.createdAt ? <span className={MUTED}>{version.createdAt}</span> : null}
                  </li>
                );
              })}
            </ul>
            {versions.length === 0 ? <p className="m-0 text-caption text-text-muted">{t('versionsEmpty')}</p> : null}
            <Button
              data-part="restore"
              disabled={blocked || !selectedVersion || versionIsCurrent}
              title={!selectedVersion ? t('restoreHint') : undefined}
              onClick={() => {
                if (selectedVersion) onRestoreVersion?.(selectedVersion);
              }}
            >
              {t('restoreVersion')}
            </Button>
          </div>
        </aside>
      </div>

      <div data-part="export-modal" hidden={!exportOpen} role="dialog" aria-modal="true" aria-label={t('exportTitle')} className={MODAL}>
        <div className={MODAL_CARD}>
          <h2 className="m-0 text-heading font-semibold text-text-heading">{t('exportTitle')}</h2>
          <div className={CHIPS} role="group">
            {(['pdf', 'markdown', 'csv'] as const).map((format) => (
              <button
                key={format}
                type="button"
                data-part="export-format"
                aria-pressed={exportFormat === format}
                className={CHIP}
                onClick={() => setExportFormat(format)}
              >
                {format.toUpperCase()}
              </button>
            ))}
          </div>
          {exportStatus === 'generating' ? <p role="status" className="m-0 text-body text-text-body">{t('exportGenerating')}</p> : null}
          {exportStatus === 'success' ? <p role="status" className="m-0 text-body text-text-body">{t('exportSuccess')}</p> : null}
          <div role="alert" hidden={exportStatus !== 'error'} className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
            <span className="text-body text-error">{t('exportError')}</span>
            <Button data-part="export-retry" disabled={disabled} onClick={() => onRetryExport?.()}>
              {t('retry')}
            </Button>
          </div>
          <div className={TOOLBAR}>
            <Button variant="secondary" data-part="export-close" onClick={() => setExportOpen(false)}>
              {t('cancel')}
            </Button>
            <Button
              data-part="export-start"
              loading={exportStatus === 'generating'}
              disabled={disabled || exportStatus === 'generating'}
              onClick={() => onExport?.(exportFormat)}
            >
              {t('exportStart')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
});
