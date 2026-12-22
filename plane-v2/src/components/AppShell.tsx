import { useEffect, useState, type ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ChevronDown,
  Command,
  CreditCard,
  FileText,
  FolderKanban,
  Home,
  Inbox,
  LayoutGrid,
  ListTodo,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  StickyNote,
  Sun,
  User,
  X,
} from 'lucide-react';
import { CommandPaletteScreen } from '@ds/command-palette-screen/CommandPaletteScreen';
import { useApp, type PreviewState } from '../app/context';
import { ChevronSelect, Dropdown, LogoLockup } from './ui';

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  count?: number;
  badge?: boolean;
}

const PRIMARY_NAV: NavItem[] = [
  { href: '/app/home', label: 'Home', icon: <Home size={16} aria-hidden="true" /> },
  { href: '/app/inbox', label: 'Inbox', icon: <Inbox size={16} aria-hidden="true" />, count: 2 },
  { href: '/app/notifications', label: 'Notifications', icon: <Bell size={16} aria-hidden="true" />, badge: true },
  { href: '/app/projects', label: 'Projects', icon: <FolderKanban size={16} aria-hidden="true" /> },
  { href: '/app/projects/website-redesign/work-items', label: 'Work items', icon: <ListTodo size={16} aria-hidden="true" /> },
  { href: '/app/cycles', label: 'Cycles', icon: <RefreshCw size={16} aria-hidden="true" /> },
  { href: '/app/modules', label: 'Modules', icon: <Boxes size={16} aria-hidden="true" /> },
  { href: '/app/pages', label: 'Pages', icon: <FileText size={16} aria-hidden="true" /> },
  { href: '/app/stickies', label: 'Stickies', icon: <StickyNote size={16} aria-hidden="true" /> },
  { href: '/app/analytics', label: 'Analytics', icon: <BarChart3 size={16} aria-hidden="true" /> },
];

const WORKSPACE_NAV: NavItem[] = [
  { href: '/app/settings/workspace', label: 'Workspace settings', icon: <Settings size={16} aria-hidden="true" /> },
  { href: '/app/profile', label: 'Profile', icon: <User size={16} aria-hidden="true" /> },
  { href: '/app/billing', label: 'Billing & plans', icon: <CreditCard size={16} aria-hidden="true" /> },
  { href: '/admin', label: 'Admin console', icon: <Shield size={16} aria-hidden="true" /> },
  { href: '/spaces/website-redesign', label: 'Public space', icon: <LayoutGrid size={16} aria-hidden="true" /> },
];

const TITLES: Array<[string, string]> = [
  ['/app/home', 'Home'],
  ['/app/inbox', 'Inbox'],
  ['/app/notifications', 'Notifications'],
  ['/app/projects/website-redesign/work-items', 'Work items'],
  ['/app/projects/website-redesign/issues/', 'Work item'],
  ['/app/projects', 'Projects'],
  ['/app/cycles', 'Cycles'],
  ['/app/modules', 'Modules'],
  ['/app/pages', 'Pages'],
  ['/app/stickies', 'Stickies'],
  ['/app/analytics', 'Analytics'],
  ['/app/settings/workspace', 'Workspace settings'],
  ['/app/settings/project', 'Project settings'],
  ['/app/profile', 'Profile'],
  ['/app/billing', 'Billing & plans'],
  ['/admin', 'Admin'],
  ['/spaces/', 'Public space'],
];

const TITLE_BY_HREF: Record<string, string> = {
  '/app/home': 'Home',
  '/app/inbox': 'Inbox',
  '/app/notifications': 'Notifications',
  '/app/projects': 'Projects',
  '/app/projects/website-redesign/work-items': 'Work items',
  '/app/cycles': 'Cycles',
  '/app/modules': 'Modules',
  '/app/pages': 'Pages',
  '/app/stickies': 'Stickies',
  '/app/analytics': 'Analytics',
  '/app/settings/workspace': 'Workspace settings',
  '/app/settings/project': 'Project settings',
  '/app/profile': 'Profile',
  '/app/billing': 'Billing & plans',
  '/admin': 'Admin console',
  '/spaces/website-redesign': 'Public space',
};

export function routeTitle(path: string): string {
  const hit = TITLES.find(([prefix]) => path.startsWith(prefix));
  if (hit) return hit[1];
  return 'Plane';
}

function readTheme(): 'light' | 'dark' {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

export function AppShell({ children }: { children: ReactNode }) {
  const { path, navigate, previewState, setPreviewState, requestCreate, paletteOpen, setPaletteOpen } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(readTheme);
  const [paletteQuery, setPaletteQuery] = useState('');

  useEffect(() => {
    setSidebarOpen(false);
  }, [path]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen(!paletteOpen);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paletteOpen, setPaletteOpen]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('ui:theme:mode', next);
    } catch {
      /* storage unavailable */
    }
  };

  const go = (href: string) => {
    setSidebarOpen(false);
    navigate(href);
  };

  const active = (href: string) => {
    if (href === '/app/projects/website-redesign/work-items') {
      return path.startsWith('/app/projects/website-redesign/');
    }
    if (href === '/app/projects') {
      return path === '/app/projects';
    }
    if (href === '/app/settings/workspace') return path.startsWith('/app/settings/workspace');
    if (href === '/app/settings/project') return path.startsWith('/app/settings/project');
    return path === href;
  };

  const navList = (items: NavItem[]) =>
    items.map((item) => (
      <button
        key={item.href}
        type="button"
        className="nav-item"
        data-active={active(item.href) ? 'true' : undefined}
        aria-current={active(item.href) ? 'page' : undefined}
        onClick={() => go(item.href)}
      >
        {item.icon}
        <span>{item.label}</span>
        {item.count ? <span className="nav-count">{item.count}</span> : null}
        {item.badge ? <span className="nav-badge" aria-label="Unread" /> : null}
      </button>
    ));

  const paletteCommands = [
    { id: 'new-issue', label: 'New work item', group: 'Create', shortcut: 'N', keywords: ['issue', 'task', 'create'], description: 'Create a work item in Website Redesign' },
    { id: '/app/home', label: 'Go to Home', group: 'Navigate', shortcut: 'G H', keywords: ['dashboard'] },
    { id: '/app/inbox', label: 'Go to Inbox', group: 'Navigate', shortcut: 'G I', keywords: ['requests'] },
    { id: '/app/notifications', label: 'Go to Notifications', group: 'Navigate', keywords: ['alerts'] },
    { id: '/app/projects', label: 'Go to Projects', group: 'Navigate', keywords: ['portfolio'] },
    { id: '/app/projects/website-redesign/work-items', label: 'Go to Work items', group: 'Navigate', keywords: ['issues', 'board'] },
    { id: '/app/cycles', label: 'Go to Cycles', group: 'Navigate', keywords: ['sprints'] },
    { id: '/app/modules', label: 'Go to Modules', group: 'Navigate' },
    { id: '/app/pages', label: 'Go to Pages', group: 'Navigate', keywords: ['docs', 'wiki'] },
    { id: '/app/stickies', label: 'Go to Stickies', group: 'Navigate', keywords: ['notes'] },
    { id: '/app/analytics', label: 'Go to Analytics', group: 'Navigate', keywords: ['charts', 'reports'] },
    { id: '/app/settings/workspace', label: 'Open workspace settings', group: 'Workspace', keywords: ['members', 'webhooks'] },
    { id: '/app/settings/project', label: 'Open project settings', group: 'Workspace', keywords: ['labels', 'states'] },
    { id: '/app/profile', label: 'Open profile', group: 'Account' },
    { id: '/app/billing', label: 'Open billing & plans', group: 'Account' },
    { id: '/admin', label: 'Open admin console', group: 'Workspace' },
    { id: '/spaces/website-redesign', label: 'Open public space', group: 'Workspace' },
    { id: 'toggle-theme', label: 'Toggle light / dark theme', group: 'Preferences', shortcut: 'T' },
    { id: 'sign-out', label: 'Sign out', group: 'Account' },
  ];

  const onSelectCommand = (id: string) => {
    setPaletteOpen(false);
    setPaletteQuery('');
    if (id === 'new-issue') {
      navigate('/app/projects/website-redesign/work-items');
      requestCreate();
      return;
    }
    if (id === 'toggle-theme') {
      toggleTheme();
      return;
    }
    if (id === 'sign-out') {
      navigate('/sign-in');
      return;
    }
    if (id.startsWith('/')) navigate(id);
  };

  return (
    <div className="app-frame" data-sidebar-open={sidebarOpen ? 'true' : undefined}>
      <div className="sidebar-scrim" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      <aside className="app-sidebar" aria-label="Primary navigation">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <LogoLockup href="#/app/home" />
          <button type="button" className="icon-btn mobile-only" onClick={() => setSidebarOpen(false)} aria-label="Close navigation">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <Dropdown
          width={236}
          trigger={() => (
            <button type="button" className="ws-switch" aria-label="Switch workspace">
              <span className="ws-avatar" aria-hidden="true">AS</span>
              <span className="ws-meta">
                <strong>Acme Studio</strong>
                <span>Free plan · 5 members</span>
              </span>
              <ChevronDown size={14} aria-hidden="true" style={{ marginLeft: 'auto', color: 'var(--color-text-muted)' }} />
            </button>
          )}
        >
          {(close) => (
            <>
              <button type="button" onClick={() => { close(); go('/app/home'); }}>
                <span className="ws-avatar" style={{ width: 22, height: 22, fontSize: 10 }} aria-hidden="true">AS</span>
                Acme Studio <span className="muted" style={{ marginLeft: 'auto' }}>current</span>
              </button>
              <button type="button" onClick={() => { close(); go('/app/home'); }}>
                <span className="ws-avatar" style={{ width: 22, height: 22, fontSize: 10, background: 'var(--color-surface-sunken)', color: 'var(--color-text-body)' }} aria-hidden="true">NL</span>
                Northwind Labs
              </button>
              <div className="sep" />
              <button type="button" onClick={() => { close(); go('/app/settings/workspace'); }}>
                <Settings size={14} aria-hidden="true" /> Workspace settings
              </button>
              <button type="button" onClick={() => { close(); go('/app/billing'); }}>
                <CreditCard size={14} aria-hidden="true" /> Billing &amp; plans
              </button>
              <button type="button" onClick={() => { close(); go('/sign-in'); }}>
                <Plus size={14} aria-hidden="true" /> Add a workspace
              </button>
            </>
          )}
        </Dropdown>

        <div className="nav-section">
          <span className="nav-label">Workspace</span>
          {navList(PRIMARY_NAV)}
        </div>

        <div className="nav-section">
          <span className="nav-label">Project · Website Redesign</span>
          {navList([
            { href: '/app/projects/website-redesign/work-items', label: 'Issues', icon: <ListTodo size={16} aria-hidden="true" /> },
            { href: '/app/settings/project', label: 'Project settings', icon: <Settings size={16} aria-hidden="true" /> },
          ])}
        </div>

        <div className="nav-section">
          <span className="nav-label">Manage</span>
          {navList(WORKSPACE_NAV)}
        </div>

        <div className="sidebar-spacer" />

        <div className="sidebar-foot">
          <Dropdown
            width={230}
            trigger={() => (
              <button type="button" className="user-chip" aria-label="Account menu">
                <span className="avatar-fallback" aria-hidden="true">AL</span>
                <span className="user-meta">
                  <strong>Ada Lovelace</strong>
                  <span>ada@acme.studio</span>
                </span>
                <ChevronDown size={14} aria-hidden="true" style={{ marginLeft: 'auto', color: 'var(--color-text-muted)' }} />
              </button>
            )}
          >
            {(close) => (
              <>
                <button type="button" onClick={() => { close(); go('/app/profile'); }}>
                  <User size={14} aria-hidden="true" /> Profile
                </button>
                <button type="button" onClick={() => { close(); go('/app/settings/workspace'); }}>
                  <Settings size={14} aria-hidden="true" /> Workspace settings
                </button>
                <button type="button" onClick={() => { close(); go('/app/billing'); }}>
                  <CreditCard size={14} aria-hidden="true" /> Billing
                </button>
                <button type="button" onClick={() => { close(); go('/admin'); }}>
                  <Shield size={14} aria-hidden="true" /> Admin console
                </button>
                <div className="sep" />
                <button type="button" onClick={() => { close(); navigate('/sign-in'); }}>
                  Sign out
                </button>
              </>
            )}
          </Dropdown>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <button type="button" className="icon-btn mobile-only" onClick={() => setSidebarOpen(true)} aria-label="Open navigation">
            <Menu size={16} aria-hidden="true" />
          </button>
          <div className="topbar-context">
            <span>Acme Studio</span>
            <span aria-hidden="true">/</span>
            <strong>{routeTitle(path)}</strong>
          </div>
          <button type="button" className="topbar-search" onClick={() => setPaletteOpen(true)} aria-label="Search or jump to…">
            <Search size={14} aria-hidden="true" />
            <span className="search-label">Search or jump to…</span>
            <kbd>
              <Command size={9} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-1px' }} />K
            </kbd>
          </button>
          <div className="topbar-actions">
            <ChevronSelect
              label="Preview state"
              value={previewState}
              onChange={(v) => setPreviewState(v as PreviewState)}
              options={[
                { value: 'ready', label: 'State: Ready' },
                { value: 'loading', label: 'State: Loading' },
                { value: 'empty', label: 'State: Empty' },
                { value: 'error', label: 'State: Error' },
              ]}
            />
            <button type="button" className="icon-btn" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
              {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                navigate('/app/projects/website-redesign/work-items');
                requestCreate();
              }}
            >
              <Plus size={14} aria-hidden="true" /> <span className="hide-xs">New work item</span>
            </button>
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>

      {paletteOpen ? (
        <div className="cmdk-wrap">
          <CommandPaletteScreen
            open={paletteOpen}
            onOpenChange={setPaletteOpen}
            context="Acme Studio"
            query={paletteQuery}
            onQueryChange={setPaletteQuery}
            commands={paletteCommands}
            pages={[]}
            results={[
              { id: 'r1', title: 'WEB-124: Fix login redirect on expired session', subtitle: 'Website Redesign' },
              { id: 'r2', title: 'Release notes — February', subtitle: 'Page' },
            ]}
            sequences={[{ id: 'goto-inbox', keys: ['g', 'i'], label: 'Go to inbox' }]}
            onSelectCommand={onSelectCommand}
            onSelectResult={(id) => {
              setPaletteOpen(false);
              setPaletteQuery('');
              if (id === 'r1') navigate('/app/projects/website-redesign/issues/WEB-124');
              else navigate('/app/pages');
            }}
            onSequence={(id) => {
              if (id === 'goto-inbox') {
                setPaletteOpen(false);
                setPaletteQuery('');
                navigate('/app/inbox');
              }
            }}
            onClose={() => {
              setPaletteOpen(false);
              setPaletteQuery('');
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

export const NAV_TITLE_BY_HREF = TITLE_BY_HREF;
