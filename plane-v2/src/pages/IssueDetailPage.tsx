import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Copy,
  Flag,
  Link2,
  MessageSquare,
  MoreHorizontal,
  Paperclip,
  Send,
  Share2,
  Tag,
  User,
} from 'lucide-react';
import { useApp } from '../app/context';
import {
  AvatarChip,
  ErrorBlock,
  LoadingBlock,
  PriorityBadge,
  StatusBadge,
} from '../components/ui';

interface Detail {
  key: string;
  title: string;
  status: string;
  priority: string;
  assignee: string;
  reporter: string;
  due: string;
  estimate: number;
  cycle: string;
  module: string;
  labels: string[];
  description: string;
  subIssues: Array<{ key: string; title: string; status: string }>;
  relations: Array<{ type: 'blocks' | 'blocked by' | 'relates to'; key: string; title: string; status: string }>;
  comments: Array<{ id: string; author: string; time: string; body: string }>;
  activity: Array<{ id: string; actor: string; text: string; time: string }>;
}

const DETAILS: Record<string, Detail> = {
  'WEB-124': {
    key: 'WEB-124',
    title: 'Fix login redirect on expired session',
    status: 'In progress',
    priority: 'High',
    assignee: 'Ada Lovelace',
    reporter: 'Grace Hopper',
    due: '2026-02-18',
    estimate: 3,
    cycle: 'Sprint 12',
    module: 'Billing migration',
    labels: ['Bug', 'Auth'],
    description:
      'When a session expires while the user is signed in, the middleware redirects to the marketing page instead of the sign-in screen.\n\nExpected behaviour: preserve the original destination in a `next` query parameter, redirect to `/sign-in`, and return the user to the requested page after successful authentication.\n\nAcceptance criteria:\n- Expired sessions redirect to `/sign-in?next=<path>`\n- After sign-in the user lands on the original path\n- The redirect does not loop when the session cookie is missing',
    subIssues: [
      { key: 'WEB-125', title: 'Handle expired session gracefully', status: 'In progress' },
      { key: 'WEB-128', title: 'Add regression test for redirect loop', status: 'Backlog' },
    ],
    relations: [
      { type: 'blocks', key: 'WEB-131', title: 'Build onboarding checklist', status: 'In progress' },
      { type: 'blocked by', key: 'WEB-121', title: 'Keyboard shortcuts for board moves', status: 'Done' },
      { type: 'relates to', key: 'WEB-135', title: 'Design settings sidebar', status: 'In review' },
    ],
    comments: [
      { id: 'c1', author: 'Rui Pinto', time: '2 hours ago', body: 'Reproduced on staging — the redirect loses the query string. Suggest building the `next` URL from `window.location.pathname + search`.' },
      { id: 'c2', author: 'Ada Lovelace', time: '1 hour ago', body: 'Good catch. I am adding middleware coverage for missing cookies as well.' },
    ],
    activity: [
      { id: 'a1', actor: 'Ada Lovelace', text: 'changed status from Backlog to In progress', time: '3 hours ago' },
      { id: 'a2', actor: 'Grace Hopper', text: 'created the work item', time: 'Yesterday' },
      { id: 'a3', actor: 'Rui Pinto', text: 'added label Bug', time: 'Yesterday' },
    ],
  },
  'WEB-131': {
    key: 'WEB-131',
    title: 'Build onboarding checklist',
    status: 'In progress',
    priority: 'High',
    assignee: 'Ada Lovelace',
    reporter: 'Dana Alves',
    due: '2026-02-17',
    estimate: 3,
    cycle: 'Sprint 12',
    module: 'Onboarding',
    labels: ['Feature'],
    description:
      'Guide new workspace admins through the first steps: invite teammates, create a first project, set up a cycle and publish a page.\n\nThe checklist should persist progress per workspace and collapse once all steps are complete.',
    subIssues: [],
    relations: [
      { type: 'blocked by', key: 'WEB-124', title: 'Fix login redirect on expired session', status: 'In progress' },
    ],
    comments: [],
    activity: [{ id: 'a1', actor: 'Ada Lovelace', text: 'started work on this item', time: 'Yesterday' }],
  },
};

function detailFor(key: string): Detail {
  if (DETAILS[key]) return DETAILS[key];
  return {
    key,
    title: key === 'WEB-135' ? 'Design settings sidebar' : key === 'WEB-127' ? 'Migrate billing tables to new schema' : `Work item ${key}`,
    status: 'In progress',
    priority: 'Medium',
    assignee: 'Ada Lovelace',
    reporter: 'Grace Hopper',
    due: '2026-02-24',
    estimate: 2,
    cycle: 'Sprint 12',
    module: 'Core platform',
    labels: ['Feature'],
    description: 'This work item is part of the Website Redesign project. Add a description to capture context, scope and acceptance criteria.',
    subIssues: [],
    relations: [],
    comments: [{ id: 'c1', author: 'Rui Pinto', time: 'Yesterday', body: 'Looks good to me — moving this forward.' }],
    activity: [
      { id: 'a1', actor: 'Ada Lovelace', text: 'created the work item', time: '2 days ago' },
      { id: 'a2', actor: 'Rui Pinto', text: 'changed priority to Medium', time: 'Yesterday' },
    ],
  };
}

export function IssueDetailPage() {
  const { path, navigate, previewState, setPreviewState } = useApp();
  const key = decodeURIComponent(path.split('/issues/')[1]?.split('/')[0] ?? 'WEB-124');
  const [detail, setDetail] = useState<Detail>(() => detailFor(key));
  const [copied, setCopied] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [commentError, setCommentError] = useState(false);

  useEffect(() => {
    setDetail(detailFor(key));
  }, [key]);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(t);
  }, [copied]);

  const update = (patch: Partial<Detail>) => setDetail((prev) => ({ ...prev, ...patch }));

  const copyLink = () => {
    const url = window.location.href;
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setCopied(true);
  };

  const submitComment = () => {
    if (!commentDraft.trim()) {
      setCommentError(true);
      return;
    }
    setCommentError(false);
    const next = {
      id: `c${detail.comments.length + 1}`,
      author: 'Ada Lovelace',
      time: 'Just now',
      body: commentDraft.trim(),
    };
    update({
      comments: [...detail.comments, next],
      activity: [{ id: `a${detail.activity.length + 1}`, actor: 'Ada Lovelace', text: 'commented on this work item', time: 'Just now' }, ...detail.activity],
    });
    setCommentDraft('');
  };

  if (previewState === 'loading') {
    return (
      <div className="page">
        <button type="button" className="link-btn" onClick={() => navigate('/app/projects/website-redesign/work-items')}>
          <ArrowLeft size={13} aria-hidden="true" /> Work items
        </button>
        <LoadingBlock label="Loading work item…" rows={8} />
      </div>
    );
  }

  if (previewState === 'error') {
    return (
      <div className="page">
        <button type="button" className="link-btn" onClick={() => navigate('/app/projects/website-redesign/work-items')}>
          <ArrowLeft size={13} aria-hidden="true" /> Work items
        </button>
        <ErrorBlock message={`Could not load ${key}.`} onRetry={() => setPreviewState('ready')} />
      </div>
    );
  }

  if (previewState === 'empty') {
    return (
      <div className="page">
        <button type="button" className="link-btn" onClick={() => navigate('/app/projects/website-redesign/work-items')}>
          <ArrowLeft size={13} aria-hidden="true" /> Work items
        </button>
        <div className="card" style={{ padding: 28, textAlign: 'center' }}>
          <h2 className="card-title" style={{ justifyContent: 'center' }}>Work item not found</h2>
          <p className="muted" style={{ marginTop: 8 }}>The work item {key} does not exist or was removed.</p>
          <button type="button" className="btn-secondary" style={{ marginTop: 14 }} onClick={() => navigate('/app/projects/website-redesign/work-items')}>
            Back to Work items
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page issue-page">
      <div className="breadcrumbs">
        <button type="button" className="link-btn" onClick={() => navigate('/app/projects/website-redesign/work-items')}>
          <ArrowLeft size={13} aria-hidden="true" /> Work items
        </button>
        <span aria-hidden="true">/</span>
        <button type="button" className="link-btn" onClick={() => navigate('/app/projects')}>Website Redesign</button>
        <span aria-hidden="true">/</span>
        <span className="mono" style={{ fontSize: 12 }}>{detail.key}</span>
      </div>

      <div className="issue-layout">
        <div className="stack" style={{ gap: 16, minWidth: 0 }}>
          <header className="card issue-head">
            <div className="row" style={{ gap: 8 }}>
              <span className="mono muted" style={{ fontSize: 12 }}>{detail.key}</span>
              <StatusBadge status={detail.status} />
              <PriorityBadge priority={detail.priority} />
            </div>
            <input
              className="issue-title-input"
              aria-label="Work item title"
              value={detail.title}
              onChange={(e) => update({ title: e.target.value })}
            />
            <div className="row" style={{ gap: 8 }}>
              <button type="button" className="btn-secondary" onClick={copyLink}>
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copied ? 'Link copied' : 'Copy link'}
              </button>
              <button type="button" className="btn-secondary"><Share2 size={14} aria-hidden="true" /> Share</button>
              <button type="button" className="icon-btn" aria-label="More actions"><MoreHorizontal size={16} aria-hidden="true" /></button>
            </div>
          </header>

          <section className="card">
            <div className="section-row">
              <h2 className="card-title">Description</h2>
              <button type="button" className="link-btn">Edit</button>
            </div>
            <div className="doc-content">
              {detail.description.split('\n\n').map((para, i) => {
                if (para.startsWith('- ')) {
                  return (
                    <ul key={i}>
                      {para.split('\n').map((line, j) => <li key={j}>{line.replace(/^- /, '')}</li>)}
                    </ul>
                  );
                }
                return <p key={i}>{para}</p>;
              })}
            </div>
          </section>

          <section className="card">
            <div className="section-row">
              <h2 className="card-title">Sub-issues <span className="muted">{detail.subIssues.length}</span></h2>
              <button type="button" className="link-btn" onClick={() => navigate('/app/projects/website-redesign/work-items')}>Add sub-issue</button>
            </div>
            {detail.subIssues.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>No sub-issues. Break this item down when the scope grows.</p>
            ) : (
              <div className="stack" style={{ gap: 2 }}>
                {detail.subIssues.map((sub) => (
                  <button key={sub.key} type="button" className="list-row" onClick={() => navigate(`/app/projects/website-redesign/issues/${sub.key}`)}>
                    <span className="mono muted" style={{ fontSize: 11, width: 58, flex: 'none' }}>{sub.key}</span>
                    <span className="row-main"><span className="row-title">{sub.title}</span></span>
                    <StatusBadge status={sub.status} />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="section-row">
              <h2 className="card-title"><Paperclip size={14} aria-hidden="true" /> Attachments <span className="muted">{detail.relations.length ? '2' : '0'}</span></h2>
              <button type="button" className="link-btn">Upload</button>
            </div>
            {detail.relations.length ? (
              <div className="attach-grid">
                <div className="attach-tile">
                  <span className="attach-thumb" aria-hidden="true">IMG</span>
                  <div><strong>expired-session.png</strong><span className="muted">248 KB</span></div>
                </div>
                <div className="attach-tile">
                  <span className="attach-thumb" aria-hidden="true">PDF</span>
                  <div><strong>redirect-spec.pdf</strong><span className="muted">1.2 MB</span></div>
                </div>
              </div>
            ) : (
              <p className="muted" style={{ margin: 0 }}>Drag files here or click upload to attach screenshots and specs.</p>
            )}
          </section>

          <section className="card">
            <div className="section-row">
              <h2 className="card-title"><MessageSquare size={14} aria-hidden="true" /> Activity <span className="muted">{detail.comments.length + detail.activity.length}</span></h2>
            </div>
            <div className="comment-composer">
              <AvatarChip name="Ada Lovelace" size="md" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <label htmlFor="comment-box" className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Add a comment</label>
                <textarea
                  id="comment-box"
                  className="field-input"
                  rows={3}
                  value={commentDraft}
                  aria-invalid={commentError}
                  onChange={(e) => { setCommentDraft(e.target.value); setCommentError(false); }}
                  placeholder="Leave a comment or update the team…"
                />
                {commentError ? <span className="field-error">Write a comment before posting.</span> : null}
                <div className="row" style={{ marginTop: 8, justifyContent: 'space-between' }}>
                  <span className="muted">Markdown supported</span>
                  <button type="button" className="btn-primary" onClick={submitComment}>
                    <Send size={13} aria-hidden="true" /> Comment
                  </button>
                </div>
              </div>
            </div>
            <div className="divider" style={{ margin: '14px 0' }} />
            <div className="stack" style={{ gap: 14 }}>
              {detail.comments.map((c) => (
                <div key={c.id} className="comment">
                  <AvatarChip name={c.author} />
                  <div className="row-main">
                    <div className="row" style={{ gap: 8 }}>
                      <strong style={{ fontSize: 13, color: 'var(--color-text-heading)' }}>{c.author}</strong>
                      <span className="muted">{c.time}</span>
                    </div>
                    <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>{c.body}</p>
                  </div>
                </div>
              ))}
              <div className="activity-list">
                {detail.activity.map((a) => (
                  <div key={a.id} className="activity-item">
                    <span className="activity-dot" aria-hidden="true" />
                    <span><strong>{a.actor}</strong> {a.text} <span className="muted">· {a.time}</span></span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        <aside className="issue-side stack" aria-label="Work item properties">
          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 10 }}>Properties</h2>
            <div className="prop-row">
              <span className="prop-label"><StatusBadge status={detail.status} /></span>
              <select className="prop-select" aria-label="State" value={detail.status} onChange={(e) => update({ status: e.target.value })}>
                {['Backlog', 'In progress', 'In review', 'Done'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="prop-row">
              <span className="prop-label"><Flag size={14} aria-hidden="true" /><span>Priority</span></span>
              <select className="prop-select" aria-label="Priority" value={detail.priority} onChange={(e) => update({ priority: e.target.value })}>
                {['Urgent', 'High', 'Medium', 'Low', 'None'].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="prop-row">
              <span className="prop-label"><User size={14} aria-hidden="true" /><span>Assignee</span></span>
              <span className="row" style={{ gap: 6 }}><AvatarChip name={detail.assignee} /><span style={{ fontSize: 12 }}>{detail.assignee}</span></span>
            </div>
            <div className="prop-row">
              <span className="prop-label"><CalendarDays size={14} aria-hidden="true" /><span>Due date</span></span>
              <input type="date" className="prop-date" aria-label="Due date" value={detail.due} onChange={(e) => update({ due: e.target.value })} />
            </div>
            <div className="prop-row">
              <span className="prop-label"><Clock size={14} aria-hidden="true" /><span>Estimate</span></span>
              <span className="mono" style={{ fontSize: 12 }}>{detail.estimate} points</span>
            </div>
            <div className="prop-row">
              <span className="prop-label"><Tag size={14} aria-hidden="true" /><span>Labels</span></span>
              <span className="row" style={{ gap: 4 }}>
                {detail.labels.map((l) => <span key={l} className="label-chip">{l}</span>)}
              </span>
            </div>
          </section>

          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 10 }}>Context</h2>
            <div className="prop-row"><span className="prop-label">Project</span><span className="prop-value">Website Redesign</span></div>
            <div className="prop-row"><span className="prop-label">Cycle</span><span className="prop-value">{detail.cycle}</span></div>
            <div className="prop-row"><span className="prop-label">Module</span><span className="prop-value">{detail.module}</span></div>
            <div className="prop-row"><span className="prop-label">Reporter</span><span className="prop-value">{detail.reporter}</span></div>
          </section>

          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 10 }}><Link2 size={14} aria-hidden="true" /> Relations</h2>
            {detail.relations.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>No linked work items yet.</p>
            ) : (
              <div className="stack" style={{ gap: 8 }}>
                {detail.relations.map((r) => (
                  <button key={`${r.type}-${r.key}`} type="button" className="relation-row" onClick={() => navigate(`/app/projects/website-redesign/issues/${r.key}`)}>
                    <span className="relation-type">{r.type === 'blocks' ? <ArrowRight size={12} aria-hidden="true" /> : r.type === 'blocked by' ? <ArrowLeft size={12} aria-hidden="true" /> : <Link2 size={12} aria-hidden="true" />}{r.type}</span>
                    <span className="mono muted" style={{ fontSize: 11 }}>{r.key}</span>
                    <span className="relation-title">{r.title}</span>
                    <StatusBadge status={r.status} />
                  </button>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
