import { useCallback, useEffect, useState } from 'react';
import { BookOpen, FileText, RefreshCw } from 'lucide-react';
import { useApp } from '../app/context';
import { usePlane } from '../app/workspace';
import { getProjectBundle } from '../api/data';
import type { PlanePage } from '../api/types';
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader } from '../components/ui';
import { formatRelative, stripScripts } from '../app/util';

export function PagesPage() {
  const { previewState, navigate, setPreviewState } = useApp();
  const { workspace, projects } = usePlane();
  const [projectId, setProjectId] = useState<string>(projects[0]?.id ?? '');
  const [pages, setPages] = useState<PlanePage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId && projects[0]) setProjectId(projects[0].id);
  }, [projects, projectId]);

  const load = useCallback(async () => {
    if (!workspace || !projectId) {
      setPages([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      const bundle = await getProjectBundle(workspace.slug, projectId);
      setPages(bundle.pages);
      setSelectedId((current) => (current && bundle.pages.some((p) => p.id === current) ? current : bundle.pages[0]?.id ?? null));
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Could not load pages.');
    } finally {
      setLoading(false);
    }
  }, [workspace, projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  const project = projects.find((p) => p.id === projectId) ?? projects[0] ?? null;
  const selected = pages.find((p) => p.id === selectedId) ?? pages[0] ?? null;

  if (previewState === 'loading' || loading) {
    return (
      <div className="page">
        <PageHeader eyebrow={project?.name ?? 'Docs'} title="Pages" subtitle="Release notes, specs and decisions, kept next to the work they describe." />
        <LoadingBlock label="Loading pages…" rows={5} />
      </div>
    );
  }

  if (previewState === 'error' || failure) {
    return (
      <div className="page">
        <PageHeader eyebrow={project?.name ?? 'Docs'} title="Pages" subtitle="Release notes, specs and decisions, kept next to the work they describe." />
        <ErrorBlock message={failure ?? 'Could not load pages.'} onRetry={() => { setPreviewState('ready'); void load(); }} />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow={project ? `${project.name} · ${project.identifier}` : (workspace?.name ?? 'Workspace')}
        title="Pages"
        subtitle="Release notes, specs and decisions, kept next to the work they describe."
        actions={
          <>
            {projects.length > 1 ? (
              <select className="state-select" aria-label="Select project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            ) : null}
            <button type="button" className="btn-secondary" onClick={() => { void load(); }}>
              <RefreshCw size={14} aria-hidden="true" /> Refresh
            </button>
          </>
        }
      />

      {previewState === 'empty' || pages.length === 0 ? (
        <EmptyBlock
          title="No pages in this project yet"
          description={project ? `${project.name} has no pages. Create a page in Plane to document decisions and share release notes here.` : 'Select a project to see its pages.'}
          actionLabel={project ? 'Open work items' : undefined}
          onAction={project ? () => navigate(`/app/projects/${project.id}/work-items`) : undefined}
        />
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="stack" style={{ gap: 6 }}>
            {pages.map((page) => {
              const title = page.name ?? page.title ?? 'Untitled page';
              return (
                <button
                  key={page.id}
                  type="button"
                  className="list-row work-row"
                  style={{ border: '1px solid var(--color-border-default)', borderRadius: 10, background: selected?.id === page.id ? 'color-mix(in srgb, var(--color-brand-500) 10%, transparent)' : 'var(--color-surface-raised)' }}
                  onClick={() => setSelectedId(page.id)}
                >
                  <FileText size={15} aria-hidden="true" />
                  <span className="row-main">
                    <span className="row-title">{title}</span>
                    <span className="row-meta">Updated {formatRelative(page.updated_at)}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {selected ? (
            <article className="card stack">
              <div>
                <span className="eyebrow"><BookOpen size={12} aria-hidden="true" /> {project?.name ?? 'Page'}</span>
                <h2 style={{ margin: 0, fontFamily: 'var(--font-family-display)', fontSize: 22, color: 'var(--color-text-heading)' }}>{selected.name ?? selected.title ?? 'Untitled page'}</h2>
                <p className="muted" style={{ margin: '4px 0 0' }}>Last updated {formatRelative(selected.updated_at)}</p>
              </div>
              <div className="divider" />
              {selected.description_html ? (
                <div className="doc-content" dangerouslySetInnerHTML={{ __html: stripScripts(selected.description_html) }} />
              ) : (
                <p className="muted" style={{ margin: 0 }}>This page has no content yet.</p>
              )}
            </article>
          ) : null}
        </div>
      )}
    </div>
  );
}
