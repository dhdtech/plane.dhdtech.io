import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { formatDate, formatRelative, issueKey, parseProjectRoute, priorityLabel, stripScripts } from '../app/util';
import { usePlane } from '../app/workspace';
import {
  createIssueComment,
  getIssueByKey,
  getIssueComments,
  getIssueRelations,
  getProjectCore,
  getProjectMembers,
  htmlToText,
  invalidateProjectCache,
  patchIssue,
  textToHtml,
} from '../api/data';
import type { PlaneComment, PlaneIssue, PlaneIssueDetail, PlaneProjectMember, PlaneRelations, PlaneState } from '../api/types';
import {
  AvatarChip,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  PriorityBadge,
  StatusBadge,
} from '../components/ui';

const PRIORITIES = ['urgent', 'high', 'medium', 'low', 'none'];

export function IssueDetailPage() {
  const { path, navigate, previewState, setPreviewState } = useApp();
  const { workspace, projects, membersById } = usePlane();
  const route = parseProjectRoute(path);
  const keyValue = route.issueKeyValue ?? '';
  const projectFromRoute = projects.find((p) => p.id === route.projectId) ?? projects[0] ?? null;

  const [projectId, setProjectId] = useState<string | null>(route.projectId);
  const [issue, setIssue] = useState<PlaneIssueDetail | null>(null);
  const [states, setStates] = useState<PlaneState[]>([]);
  const [subIssues, setSubIssues] = useState<PlaneIssue[]>([]);
  const [comments, setComments] = useState<PlaneComment[]>([]);
  const [relations, setRelations] = useState<PlaneRelations>({});
  const [projectMembers, setProjectMembers] = useState<PlaneProjectMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [commentError, setCommentError] = useState(false);
  const [postingComment, setPostingComment] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [descriptionDraft, setDescriptionDraft] = useState('');
  const [editingDescription, setEditingDescription] = useState(false);
  const [savingField, setSavingField] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const project = projects.find((p) => p.id === (issue?.project_id ?? projectId)) ?? projectFromRoute;

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const load = useCallback(async () => {
    if (!workspace || !keyValue) {
      setLoading(false);
      setFailure('Work item key is missing from the URL.');
      return;
    }
    setLoading(true);
    setFailure(null);
    setNotFound(false);
    try {
      const detail = await getIssueByKey(workspace.slug, keyValue);
      setIssue(detail);
      setTitleDraft(detail.name);
      setDescriptionDraft(htmlToText(detail.description_html || '').replace(/\n\n+/g, '\n\n'));
      setProjectId(detail.project_id);
      const [commentsList, relationMap] = await Promise.all([
        getIssueComments(workspace.slug, detail.project_id, detail.id).catch(() => [] as PlaneComment[]),
        getIssueRelations(workspace.slug, detail.project_id, detail.id),
      ]);
      setComments(commentsList);
      setRelations(relationMap);
      const [core, members] = await Promise.all([
        getProjectCore(workspace.slug, detail.project_id),
        getProjectMembers(workspace.slug, detail.project_id).catch(() => [] as PlaneProjectMember[]),
      ]);
      setStates(core.states);
      setSubIssues(core.issues.filter((i) => i.parent_id === detail.id));
      setProjectMembers(members);
    } catch (err) {
      const status = (err as { status?: number } | null)?.status;
      if (status === 404) setNotFound(true);
      else setFailure(err instanceof Error ? err.message : 'Could not load this work item.');
    } finally {
      setLoading(false);
    }
  }, [workspace, keyValue]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(t);
  }, [copied]);

  const updateIssue = async (field: string, patch: Partial<PlaneIssue>, optimistic: Partial<PlaneIssueDetail>, successText: string) => {
    if (!workspace || !issue) return;
    setSavingField(field);
    setIssue((prev) => (prev ? { ...prev, ...optimistic } : prev));
    try {
      await patchIssue(workspace.slug, issue.project_id, issue.id, patch);
      invalidateProjectCache(issue.project_id);
      setNotice({ tone: 'ok', text: successText });
    } catch (err) {
      setIssue((prev) => (prev ? { ...prev, ...( { name: issue.name, state_id: issue.state_id, state__group: issue.state__group, priority: issue.priority, assignee_ids: issue.assignee_ids, target_date: issue.target_date, description_html: issue.description_html } as Partial<PlaneIssueDetail>) } : prev));
      setTitleDraft(issue.name);
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setSavingField(null);
    }
  };

  const state = useMemo(() => states.find((s) => s.id === issue?.state_id), [states, issue?.state_id]);
  const assigneeId = (issue?.assignee_ids ?? [])[0];
  const assigneeMember = assigneeId ? membersById[assigneeId] : undefined;
  const assigneeName = assigneeMember ? (assigneeMember.member.display_name || `${assigneeMember.member.first_name ?? ''} ${assigneeMember.member.last_name ?? ''}`.trim() || assigneeMember.member.email || '') : '';
  const projectMemberEntries = useMemo(() => {
    const ids = new Set(projectMembers.map((m) => m.member));
    const list = Object.values(membersById).filter((m) => ids.has(m.member.id));
    return list.length ? list : Object.values(membersById);
  }, [projectMembers, membersById]);

  const relationsList = useMemo(() => {
    const labels: Array<[keyof PlaneRelations, string]> = [
      ['blocking', 'blocks'],
      ['blocked_by', 'blocked by'],
      ['relates_to', 'relates to'],
      ['duplicate', 'duplicates'],
      ['duplicated_by', 'duplicated by'],
    ];
    const rows: Array<{ type: string; issue: PlaneIssue }> = [];
    for (const [key, label] of labels) {
      for (const item of (relations[key] ?? []) as PlaneIssue[]) {
        if (item && item.id) rows.push({ type: label, issue: item });
      }
    }
    return rows;
  }, [relations]);

  const copyLink = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
    setCopied(true);
  };

  const submitComment = async () => {
    if (!workspace || !issue) return;
    if (!commentDraft.trim()) {
      setCommentError(true);
      return;
    }
    setCommentError(false);
    setPostingComment(true);
    try {
      await createIssueComment(workspace.slug, issue.project_id, issue.id, textToHtml(commentDraft.trim()));
      const fresh = await getIssueComments(workspace.slug, issue.project_id, issue.id);
      setComments(fresh);
      setCommentDraft('');
      setNotice({ tone: 'ok', text: 'Comment posted.' });
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : 'Could not post comment.' });
    } finally {
      setPostingComment(false);
    }
  };

  const relationTarget = (rel: PlaneIssue): string | null => {
    const targetProject = projects.find((p) => p.id === rel.project_id);
    if (!targetProject) return null;
    return `/app/projects/${targetProject.id}/issues/${issueKey(targetProject, rel)}`;
  };
  const subIssueTarget = (sub: PlaneIssue): string | null => {
    const targetProject = projects.find((p) => p.id === sub.project_id) ?? project;
    if (!targetProject) return null;
    return `/app/projects/${targetProject.id}/issues/${issueKey(targetProject, sub)}`;
  };

  if (previewState === 'loading' || loading) {
    return (
      <div className="page">
        <button type="button" className="link-btn" onClick={() => navigate(project ? `/app/projects/${project.id}/work-items` : '/app/projects')}>
          <ArrowLeft size={13} aria-hidden="true" /> Work items
        </button>
        <LoadingBlock label="Loading work item…" rows={8} />
      </div>
    );
  }

  if (notFound || previewState === 'empty') {
    return (
      <div className="page">
        <button type="button" className="link-btn" onClick={() => navigate(project ? `/app/projects/${project.id}/work-items` : '/app/projects')}>
          <ArrowLeft size={13} aria-hidden="true" /> Work items
        </button>
        <EmptyBlock title="Work item not found" description={`The work item ${keyValue} does not exist or you do not have access to it.`} actionLabel="Back to work items" onAction={() => navigate(project ? `/app/projects/${project.id}/work-items` : '/app/projects')} />
      </div>
    );
  }

  if (previewState === 'error' || failure || !issue) {
    return (
      <div className="page">
        <button type="button" className="link-btn" onClick={() => navigate(project ? `/app/projects/${project.id}/work-items` : '/app/projects')}>
          <ArrowLeft size={13} aria-hidden="true" /> Work items
        </button>
        <ErrorBlock message={failure ?? 'Could not load this work item.'} onRetry={() => { setPreviewState('ready'); void load(); }} />
      </div>
    );
  }

  const displayProject = project;
  const descriptionHtml = stripScripts(issue.description_html || '');

  return (
    <div className="page issue-page">
      <div className="breadcrumbs">
        <button type="button" className="link-btn" onClick={() => navigate(displayProject ? `/app/projects/${displayProject.id}/work-items` : '/app/projects')}>
          <ArrowLeft size={13} aria-hidden="true" /> Work items
        </button>
        <span aria-hidden="true">/</span>
        <button type="button" className="link-btn" onClick={() => navigate('/app/projects')}>{displayProject?.name ?? 'Projects'}</button>
        <span aria-hidden="true">/</span>
        <span className="mono" style={{ fontSize: 12 }}>{keyValue}</span>
      </div>

      {notice ? (
        <div className="notice-bar" role="status" style={notice.tone === 'error' ? { borderColor: 'var(--color-error)', background: 'color-mix(in srgb, var(--color-error) 10%, transparent)' } : undefined}>
          <span>{notice.text}</span>
        </div>
      ) : null}

      <div className="issue-layout">
        <div className="stack" style={{ gap: 16, minWidth: 0 }}>
          <header className="card issue-head">
            <div className="row" style={{ gap: 8 }}>
              <span className="mono muted" style={{ fontSize: 12 }}>{keyValue}</span>
              <StatusBadge status={state?.name ?? 'Backlog'} />
              <PriorityBadge priority={priorityLabel(issue.priority)} />
              {savingField ? <span className="muted">Saving…</span> : null}
            </div>
            <input
              className="issue-title-input"
              aria-label="Work item title"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={() => {
                const next = titleDraft.trim();
                if (next && next !== issue.name) void updateIssue('name', { name: next }, { name: next }, 'Title updated.');
                else setTitleDraft(issue.name);
              }}
              onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
            />
            <div className="row" style={{ gap: 8 }}>
              <button type="button" className="btn-secondary" onClick={copyLink}>
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copied ? 'Link copied' : 'Copy link'}
              </button>
              <button type="button" className="btn-secondary" onClick={() => { navigator.clipboard?.writeText(`${issueKey(displayProject ?? undefined, issue)} ${issue.name}`).catch(() => undefined); setNotice({ tone: 'ok', text: 'Copied work item reference.' }); }}>
                <Share2 size={14} aria-hidden="true" /> Share
              </button>
              <button type="button" className="icon-btn" aria-label="More actions"><MoreHorizontal size={16} aria-hidden="true" /></button>
            </div>
          </header>

          <section className="card">
            <div className="section-row">
              <h2 className="card-title">Description</h2>
              <button type="button" className="link-btn" onClick={() => setEditingDescription((v) => !v)}>
                {editingDescription ? 'Cancel' : 'Edit'}
              </button>
            </div>
            {editingDescription ? (
              <div className="stack" style={{ gap: 8 }}>
                <textarea id="issue-description" className="field-input" rows={8} value={descriptionDraft} onChange={(e) => setDescriptionDraft(e.target.value)} placeholder="Add a description…" />
                <div className="row">
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={savingField === 'description'}
                    onClick={async () => {
                      await updateIssue('description', { description_html: textToHtml(descriptionDraft.trim()) || '<p></p>' }, { description_html: textToHtml(descriptionDraft.trim()) || '<p></p>' }, 'Description updated.');
                      setEditingDescription(false);
                    }}
                  >
                    {savingField === 'description' ? 'Saving…' : 'Save description'}
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => { setDescriptionDraft(htmlToText(issue.description_html || '').replace(/\n\n+/g, '\n\n')); setEditingDescription(false); }}>Cancel</button>
                </div>
              </div>
            ) : htmlToText(descriptionHtml) ? (
              <div className="doc-content" dangerouslySetInnerHTML={{ __html: descriptionHtml }} />
            ) : (
              <p className="muted" style={{ margin: 0 }}>No description yet. Click Edit to add context and acceptance criteria.</p>
            )}
          </section>

          <section className="card">
            <div className="section-row">
              <h2 className="card-title">Sub-issues <span className="muted">{subIssues.length}</span></h2>
              {displayProject ? <button type="button" className="link-btn" onClick={() => navigate(`/app/projects/${displayProject.id}/work-items`)}>Open project board</button> : null}
            </div>
            {subIssues.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>No sub-issues. Break this item down when the scope grows.</p>
            ) : (
              <div className="stack" style={{ gap: 2 }}>
                {subIssues.map((sub) => {
                  const target = subIssueTarget(sub);
                  return (
                    <button key={sub.id} type="button" className="list-row" onClick={() => target && navigate(target)}>
                      <span className="mono muted" style={{ fontSize: 11, width: 78, flex: 'none' }}>{displayProject?.identifier}-{sub.sequence_id}</span>
                      <span className="row-main"><span className="row-title">{sub.name}</span></span>
                      <StatusBadge status={states.find((s) => s.id === sub.state_id)?.name ?? 'Backlog'} />
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card">
            <div className="section-row">
              <h2 className="card-title"><Paperclip size={14} aria-hidden="true" /> Attachments <span className="muted">{issue.attachment_count ?? 0}</span></h2>
            </div>
            <p className="muted" style={{ margin: 0 }}>
              {issue.attachment_count ? `${issue.attachment_count} attachment${issue.attachment_count === 1 ? '' : 's'} linked to this work item.` : 'No attachments on this work item yet.'}
            </p>
          </section>

          <section className="card">
            <div className="section-row">
              <h2 className="card-title"><MessageSquare size={14} aria-hidden="true" /> Activity <span className="muted">{comments.length}</span></h2>
            </div>
            <div className="comment-composer">
              <AvatarChip name={assigneeName || userDisplayName(membersById)} size="md" />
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
                  <button type="button" className="btn-primary" onClick={() => { void submitComment(); }} disabled={postingComment}>
                    <Send size={13} aria-hidden="true" /> {postingComment ? 'Posting…' : 'Comment'}
                  </button>
                </div>
              </div>
            </div>
            <div className="divider" style={{ margin: '14px 0' }} />
            <div className="stack" style={{ gap: 14 }}>
              {comments.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>No comments yet. Start the conversation above.</p>
              ) : (
                comments.map((comment) => {
                  const actor = comment.actor_detail;
                  const name = actor ? (actor.display_name || `${actor.first_name ?? ''} ${actor.last_name ?? ''}`.trim() || 'Member') : 'Member';
                  return (
                    <div key={comment.id} className="comment">
                      <AvatarChip name={name} />
                      <div className="row-main">
                        <div className="row" style={{ gap: 8 }}>
                          <strong style={{ fontSize: 13, color: 'var(--color-text-heading)' }}>{name}</strong>
                          <span className="muted">{formatRelative(comment.created_at)}</span>
                          {comment.edited_at ? <span className="muted">· edited</span> : null}
                        </div>
                        {comment.comment_html ? (
                          <div className="doc-content" style={{ marginTop: 4 }} dangerouslySetInnerHTML={{ __html: stripScripts(comment.comment_html) }} />
                        ) : (
                          <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.55 }}>{comment.comment_stripped}</p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div className="activity-list">
                <div className="activity-item">
                  <span className="activity-dot ok" aria-hidden="true" />
                  <span>Created <span className="muted">· {formatDate(issue.created_at)}</span></span>
                </div>
                <div className="activity-item">
                  <span className="activity-dot" aria-hidden="true" />
                  <span>Last updated <span className="muted">· {formatRelative(issue.updated_at)}</span></span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside className="issue-side stack" aria-label="Work item properties">
          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 10 }}>Properties</h2>
            <div className="prop-row">
              <span className="prop-label"><StatusBadge status={state?.name ?? 'Backlog'} /></span>
              <select
                className="prop-select"
                aria-label="State"
                value={issue.state_id}
                disabled={savingField === 'state'}
                onChange={(e) => {
                  const nextState = states.find((s) => s.id === e.target.value);
                  if (!nextState) return;
                  void updateIssue('state', { state_id: nextState.id }, { state_id: nextState.id, state__group: nextState.group }, `State changed to ${nextState.name}.`);
                }}
              >
                {states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="prop-row">
              <span className="prop-label"><Flag size={14} aria-hidden="true" /><span>Priority</span></span>
              <select
                className="prop-select"
                aria-label="Priority"
                value={(issue.priority || 'none').toLowerCase()}
                disabled={savingField === 'priority'}
                onChange={(e) => {
                  const next = e.target.value;
                  void updateIssue('priority', { priority: next }, { priority: next }, `Priority set to ${priorityLabel(next)}.`);
                }}
              >
                {PRIORITIES.map((p) => <option key={p} value={p}>{priorityLabel(p)}</option>)}
              </select>
            </div>
            <div className="prop-row">
              <span className="prop-label"><User size={14} aria-hidden="true" /><span>Assignee</span></span>
              <select
                className="prop-select"
                aria-label="Assignee"
                value={assigneeId ?? ''}
                disabled={savingField === 'assignee'}
                onChange={(e) => {
                  const next = e.target.value || null;
                  void updateIssue('assignee', { assignee_ids: next ? [next] : [] }, { assignee_ids: next ? [next] : [] }, next ? 'Assignee updated.' : 'Work item unassigned.');
                }}
              >
                <option value="">Unassigned</option>
                {projectMemberEntries.map((entry) => {
                  const m = entry.member;
                  const name = m.display_name || `${m.first_name ?? ''} ${m.last_name ?? ''}`.trim() || m.email || m.id;
                  return <option key={m.id} value={m.id}>{name}</option>;
                })}
              </select>
            </div>
            <div className="prop-row">
              <span className="prop-label"><CalendarDays size={14} aria-hidden="true" /><span>Target date</span></span>
              <input
                type="date"
                className="prop-date"
                aria-label="Target date"
                value={issue.target_date ? issue.target_date.slice(0, 10) : ''}
                disabled={savingField === 'target_date'}
                onChange={(e) => {
                  const next = e.target.value || null;
                  void updateIssue('target_date', { target_date: next }, { target_date: next }, next ? 'Target date updated.' : 'Target date cleared.');
                }}
              />
            </div>
            <div className="prop-row">
              <span className="prop-label"><Clock size={14} aria-hidden="true" /><span>Estimate</span></span>
              <span className="mono" style={{ fontSize: 12 }}>{issue.estimate_point ? String(issue.estimate_point) : 'Not estimated'}</span>
            </div>
            <div className="prop-row">
              <span className="prop-label"><Tag size={14} aria-hidden="true" /><span>Labels</span></span>
              <span className="row" style={{ gap: 4 }}>
                {(issue.label_ids ?? []).length ? (
                  (issue.label_ids ?? []).map((labelId) => <span key={labelId} className="label-chip">{labelId.slice(0, 8)}</span>)
                ) : (
                  <span className="muted">None</span>
                )}
              </span>
            </div>
          </section>

          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 10 }}>Context</h2>
            <div className="prop-row"><span className="prop-label">Project</span><span className="prop-value">{displayProject?.name ?? 'Project'}</span></div>
            <div className="prop-row"><span className="prop-label">Work item</span><span className="prop-value mono">{keyValue}</span></div>
            <div className="prop-row"><span className="prop-label">Created</span><span className="prop-value">{formatDate(issue.created_at)}</span></div>
            <div className="prop-row"><span className="prop-label">Updated</span><span className="prop-value">{formatRelative(issue.updated_at)}</span></div>
          </section>

          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 10 }}><Link2 size={14} aria-hidden="true" /> Relations</h2>
            {relationsList.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>No linked work items yet.</p>
            ) : (
              <div className="stack" style={{ gap: 8 }}>
                {relationsList.map(({ type, issue: rel }) => {
                  const target = relationTarget(rel);
                  return (
                    <button
                      key={`${type}-${rel.id}`}
                      type="button"
                      className="relation-row"
                      onClick={() => target && navigate(target)}
                      disabled={!target}
                    >
                      <span className="relation-type">
                        {type === 'blocks' ? <ArrowRight size={12} aria-hidden="true" /> : type === 'blocked by' ? <ArrowLeft size={12} aria-hidden="true" /> : <Link2 size={12} aria-hidden="true" />}
                        {type}
                      </span>
                      <span className="mono muted" style={{ fontSize: 11 }}>{issueKey(projects.find((p) => p.id === rel.project_id), rel)}</span>
                      <span className="relation-title">{rel.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function userDisplayName(membersById: Record<string, { member: { display_name?: string; first_name?: string; last_name?: string; email?: string } }>): string {
  const first = Object.values(membersById)[0];
  if (!first) return 'You';
  return first.member.display_name || `${first.member.first_name ?? ''} ${first.member.last_name ?? ''}`.trim() || first.member.email || 'You';
}
