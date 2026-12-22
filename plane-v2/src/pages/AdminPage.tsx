import { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Building2,
  Check,
  Globe,
  HardDrive,
  KeyRound,
  Layers,
  RefreshCw,
  Shield,
  Users,
} from 'lucide-react';
import { useApp } from '../app/context';
import { AvatarChip, ErrorBlock, KpiCard, LoadingBlock, PageHeader, StatusBadge } from '../components/ui';

type Section = 'overview' | 'workspaces' | 'authentication' | 'settings';

const NAV: Array<{ id: Section; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Overview', icon: <Activity size={15} aria-hidden="true" /> },
  { id: 'workspaces', label: 'Workspaces', icon: <Building2 size={15} aria-hidden="true" /> },
  { id: 'authentication', label: 'Authentication', icon: <KeyRound size={15} aria-hidden="true" /> },
  { id: 'settings', label: 'Instance settings', icon: <Shield size={15} aria-hidden="true" /> },
];

const WORKSPACES = [
  { id: 'w1', name: 'Acme Studio', slug: 'acme-studio', plan: 'Pro', members: 12, active: true, owner: 'Ada Lovelace' },
  { id: 'w2', name: 'Northwind Labs', slug: 'northwind', plan: 'Enterprise', members: 48, active: true, owner: 'Grace Hopper' },
  { id: 'w3', name: 'Studio Lumen', slug: 'lumen', plan: 'Free', members: 4, active: true, owner: 'Inês Costa' },
  { id: 'w4', name: 'Orbit Research', slug: 'orbit-research', plan: 'Pro', members: 21, active: false, owner: 'Rui Pinto' },
];

const EVENTS = [
  { id: 'e1', time: '10:24', event: 'Workspace created', detail: 'orbit-research by rui@orbit.dev', tone: 'success' },
  { id: 'e2', time: '10:12', event: 'SSO configured', detail: 'northwind · SAML with Okta', tone: 'info' },
  { id: 'e3', time: '09:48', event: 'Deployment succeeded', detail: 'release 2026.02.16 · 4m 12s', tone: 'success' },
  { id: 'e4', time: '09:30', event: 'Login rate limited', detail: '203.0.113.24 · 18 attempts', tone: 'warning' },
];

export function AdminPage() {
  const { navigate, previewState, setPreviewState } = useApp();
  const [section, setSection] = useState<Section>('overview');
  const [instanceName, setInstanceName] = useState('Plane Cloud');
  const [baseUrl, setBaseUrl] = useState('https://plane2.example.com');
  const [emailFrom, setEmailFrom] = useState('Plane <no-reply@plane2.example.com>');
  const [saved, setSaved] = useState(false);
  const [authMethods, setAuthMethods] = useState([
    { id: 'google', name: 'Google OAuth', detail: 'Allow users to sign in with Google Workspace', enabled: true },
    { id: 'github', name: 'GitHub OAuth', detail: 'Allow users to sign in with GitHub accounts', enabled: true },
    { id: 'magic', name: 'Magic link', detail: 'Send one-time sign-in links by email', enabled: false },
    { id: 'saml', name: 'SAML SSO', detail: 'Enterprise single sign-on with Okta or Azure AD', enabled: false },
  ]);

  return (
    <div className="admin-frame">
      <aside className="admin-side" aria-label="Admin navigation">
        <a className="plane-lockup" href="#/app/home" aria-label="Plane">
          <img className="logo-light" src="/brand/logo-on-light.svg" alt="Plane" />
          <img className="logo-dark" src="/brand/logo-on-dark.svg" alt="Plane" />
        </a>
        <span className="nav-label">Admin console</span>
        <nav className="nav-section" aria-label="Admin sections">
          {NAV.map((n) => (
            <button key={n.id} type="button" className="nav-item" data-active={section === n.id ? 'true' : undefined} aria-current={section === n.id ? 'page' : undefined} onClick={() => setSection(n.id)}>
              {n.icon} {n.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-foot">
          <button type="button" className="nav-item" onClick={() => navigate('/app/home')}>
            <ArrowLeft size={15} aria-hidden="true" /> Back to workspace
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="page" style={{ maxWidth: 1180 }}>
          <PageHeader
            eyebrow="Instance administration"
            title={NAV.find((n) => n.id === section)?.label ?? 'Overview'}
            subtitle={
              section === 'overview'
                ? 'Health, usage and recent events across this Plane instance.'
                : section === 'workspaces'
                  ? 'Every workspace hosted on this instance.'
                  : section === 'authentication'
                    ? 'Sign-in methods and access policies for the instance.'
                    : 'Core configuration for this deployment.'
            }
            actions={
              <>
                <button type="button" className="btn-secondary" onClick={() => setPreviewState(previewState === 'ready' ? 'loading' : 'ready')}>
                  <RefreshCw size={14} aria-hidden="true" /> Refresh
                </button>
                <StatusBadge status="Healthy" />
              </>
            }
          />

          {previewState === 'loading' ? (
            <LoadingBlock label="Loading admin data…" rows={6} />
          ) : previewState === 'error' ? (
            <ErrorBlock message="Admin data could not be loaded." onRetry={() => setPreviewState('ready')} />
          ) : previewState === 'empty' ? (
            <div className="card" style={{ padding: 28, textAlign: 'center' }}>
              <h2 className="card-title" style={{ justifyContent: 'center' }}>Nothing to show yet</h2>
              <p className="muted" style={{ marginTop: 8 }}>Once workspaces start using this instance, metrics and events will appear here.</p>
            </div>
          ) : (
            <>
              {section === 'overview' ? (
                <>
                  <div className="grid-4">
                    <KpiCard label="Workspaces" value="24" delta="+3 this month" icon={<Building2 size={15} aria-hidden="true" />} />
                    <KpiCard label="Active users" value="1,284" delta="+8.4% vs last week" icon={<Users size={15} aria-hidden="true" />} />
                    <KpiCard label="Storage used" value="68%" delta="1.36 TB of 2 TB" icon={<HardDrive size={15} aria-hidden="true" />} />
                    <KpiCard label="Sign-ins (24h)" value="3.2k" delta="99.98% success" icon={<KeyRound size={15} aria-hidden="true" />} />
                  </div>
                  <div className="grid-2">
                    <section className="card">
                      <div className="section-row">
                        <div>
                          <h2 className="card-title">Usage by workspace</h2>
                          <p className="card-sub">Monthly active members across the largest workspaces</p>
                        </div>
                        <span className="muted">Last 30 days</span>
                      </div>
                      <div className="stack">
                        {[
                          { name: 'Northwind Labs', value: 48, max: 60 },
                          { name: 'Orbit Research', value: 21, max: 60 },
                          { name: 'Acme Studio', value: 12, max: 60 },
                          { name: 'Studio Lumen', value: 4, max: 60 },
                        ].map((row) => (
                          <div key={row.name}>
                            <div className="section-row" style={{ marginBottom: 5 }}>
                              <span style={{ fontSize: 12 }}>{row.name}</span>
                              <span className="muted mono">{row.value}</span>
                            </div>
                            <div className="progress-track"><span className="progress-fill" style={{ width: `${(row.value / row.max) * 100}%`, background: 'var(--color-brand-500)' }} /></div>
                          </div>
                        ))}
                      </div>
                    </section>
                    <section className="card">
                      <div className="section-row">
                        <div>
                          <h2 className="card-title">Recent events</h2>
                          <p className="card-sub">Admin and system activity</p>
                        </div>
                      </div>
                      <div className="stack" style={{ gap: 0 }}>
                        {EVENTS.map((ev) => (
                          <div key={ev.id} className="feed-row">
                            <span className="mono muted" style={{ fontSize: 11, width: 40, flex: 'none' }}>{ev.time}</span>
                            <div className="row-main">
                              <span className="feed-text" style={{ color: 'var(--color-text-heading)', fontWeight: 500 }}>{ev.event}</span>
                              <span className="row-meta">{ev.detail}</span>
                            </div>
                            <StatusBadge status={ev.tone === 'success' ? 'Done' : ev.tone === 'info' ? 'Info' : 'Warning'} />
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                  <section className="card">
                    <div className="section-row">
                      <div>
                        <h2 className="card-title"><Layers size={15} aria-hidden="true" /> Service health</h2>
                        <p className="card-sub">Components powering this instance</p>
                      </div>
                    </div>
                    <div className="grid-4">
                      {[
                        { name: 'Web app', detail: 'v2026.02.16' },
                        { name: 'Database', detail: '12ms avg query' },
                        { name: 'Object storage', detail: '99.99% uptime' },
                        { name: 'Background jobs', detail: '0 queued' },
                      ].map((s) => (
                        <div key={s.name} className="pulse-tile" style={{ border: 0, padding: 10 }}>
                          <span className="activity-dot ok" aria-hidden="true" />
                          <div><strong style={{ fontSize: 12 }}>{s.name}</strong><p className="muted">{s.detail}</p></div>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              ) : null}

              {section === 'workspaces' ? (
                <div className="table-wrap">
                  <table className="wi-table">
                    <thead>
                      <tr>
                        <th>Workspace</th>
                        <th>Slug</th>
                        <th>Plan</th>
                        <th>Members</th>
                        <th>Owner</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {WORKSPACES.map((w) => (
                        <tr key={w.id}>
                          <td><strong style={{ color: 'var(--color-text-heading)' }}>{w.name}</strong></td>
                          <td className="mono" style={{ fontSize: 11 }}>{w.slug}</td>
                          <td>{w.plan}</td>
                          <td>{w.members}</td>
                          <td><span className="row" style={{ gap: 6 }}><AvatarChip name={w.owner} />{w.owner}</span></td>
                          <td><StatusBadge status={w.active ? 'Published' : 'Draft'} /></td>
                          <td><button type="button" className="link-btn">Manage</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {section === 'authentication' ? (
                <>
                  <section className="card stack" style={{ gap: 14 }}>
                    <div>
                      <h2 className="card-title">Sign-in methods</h2>
                      <p className="card-sub">Choose how members can authenticate to this instance.</p>
                    </div>
                    {authMethods.map((m) => (
                      <div key={m.id} className="prop-row" style={{ gap: 12 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <strong style={{ fontSize: 13, color: 'var(--color-text-heading)' }}>{m.name}</strong>
                          <p className="muted" style={{ margin: '3px 0 0' }}>{m.detail}</p>
                        </div>
                        <button
                          type="button"
                          className={m.enabled ? 'btn-secondary' : 'btn-primary'}
                          aria-pressed={m.enabled}
                          onClick={() => setAuthMethods((prev) => prev.map((x) => (x.id === m.id ? { ...x, enabled: !x.enabled } : x)))}
                        >
                          {m.enabled ? <><Check size={14} aria-hidden="true" /> Enabled</> : 'Enable'}
                        </button>
                      </div>
                    ))}
                  </section>
                  <section className="card stack">
                    <div>
                      <h2 className="card-title"><Globe size={15} aria-hidden="true" /> Access policy</h2>
                      <p className="card-sub">Restrict sign-ups to verified email domains.</p>
                    </div>
                    <div className="form-grid">
                      <div className="form-field">
                        <label htmlFor="admin-domains">Allowed domains</label>
                        <input id="admin-domains" className="field-input" defaultValue="acme.studio, northwind.dev" />
                        <span className="muted">Comma-separated. Leave blank to allow every domain.</span>
                      </div>
                      <div className="form-field">
                        <label htmlFor="admin-session">Session lifetime</label>
                        <select id="admin-session" className="field-input" defaultValue="30">
                          <option value="7">7 days</option>
                          <option value="30">30 days</option>
                          <option value="90">90 days</option>
                        </select>
                      </div>
                    </div>
                    <div><button type="button" className="btn-primary" onClick={() => setSaved(true)}>{saved ? 'Saved' : 'Save policy'}</button></div>
                  </section>
                </>
              ) : null}

              {section === 'settings' ? (
                <>
                  <section className="card stack">
                    <div>
                      <h2 className="card-title">Instance details</h2>
                      <p className="card-sub">Shown in invitation emails and the sign-in header.</p>
                    </div>
                    <div className="form-grid">
                      <div className="form-field">
                        <label htmlFor="instance-name">Instance name</label>
                        <input id="instance-name" className="field-input" value={instanceName} onChange={(e) => { setInstanceName(e.target.value); setSaved(false); }} />
                      </div>
                      <div className="form-field">
                        <label htmlFor="base-url">Base URL</label>
                        <input id="base-url" className="field-input" value={baseUrl} onChange={(e) => { setBaseUrl(e.target.value); setSaved(false); }} />
                      </div>
                      <div className="form-field" style={{ gridColumn: '1 / -1' }}>
                        <label htmlFor="email-from">Email sender</label>
                        <input id="email-from" className="field-input" value={emailFrom} onChange={(e) => { setEmailFrom(e.target.value); setSaved(false); }} />
                      </div>
                    </div>
                    <div className="row">
                      <button type="button" className="btn-primary" onClick={() => setSaved(true)}>{saved ? <><Check size={14} aria-hidden="true" /> Saved</> : 'Save changes'}</button>
                      {saved ? <span className="muted">Instance settings updated.</span> : null}
                    </div>
                  </section>
                  <section className="card stack" style={{ borderColor: 'color-mix(in srgb, var(--color-error) 40%, var(--color-border-default))' }}>
                    <div>
                      <h2 className="card-title" style={{ color: 'var(--color-error)' }}>Danger zone</h2>
                      <p className="card-sub">Irreversible maintenance actions for this instance.</p>
                    </div>
                    <div className="prop-row">
                      <div>
                        <strong style={{ fontSize: 13 }}>Rebuild search index</strong>
                        <p className="muted" style={{ margin: '3px 0 0' }}>Re-indexes all workspaces. Search is read-only for about two minutes.</p>
                      </div>
                      <button type="button" className="btn-secondary">Rebuild</button>
                    </div>
                  </section>
                </>
              ) : null}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
