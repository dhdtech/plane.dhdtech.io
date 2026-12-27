import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, StickyNote } from 'lucide-react';
import { useApp } from '../app/context';
import { useSelectedProjectId } from '../app/activeProject';
import { usePlane } from '../app/workspace';
import { getWorkspaceStickies } from '../api/data';
import type { PlaneSticky } from '../api/types';
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader } from '../components/ui';
import { formatRelative } from '../app/util';

const COLORS = ['#fef3c7', '#dbeafe', '#dcfce7', '#fce7f3'];

export function StickiesPage() {
  const { previewState, setPreviewState } = useApp();
  const { workspace, projects } = usePlane();
  const [projectId] = useSelectedProjectId();
  const [stickies, setStickies] = useState<PlaneSticky[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!workspace) {
      setStickies([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      const list = await getWorkspaceStickies(workspace.slug);
      setStickies(list);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Could not load stickies.');
    } finally {
      setLoading(false);
    }
  }, [workspace]);

  useEffect(() => {
    void load();
  }, [load]);

  const project = projects.find((p) => p.id === projectId) ?? projects[0] ?? null;
  const eyebrow = project ? `${project.name} · ${project.identifier}` : (workspace?.name ?? 'Workspace');

  if (previewState === 'loading' || loading) {
    return (
      <div className="page">
        <PageHeader eyebrow={eyebrow} title="Stickies" subtitle="Quick notes for the team — keep ideas and decisions visible." />
        <LoadingBlock label="Loading stickies…" rows={4} />
      </div>
    );
  }

  if (previewState === 'error' || failure) {
    return (
      <div className="page">
        <PageHeader eyebrow={eyebrow} title="Stickies" subtitle="Quick notes for the team — keep ideas and decisions visible." />
        <ErrorBlock message={failure ?? 'Could not load stickies.'} onRetry={() => { setPreviewState('ready'); void load(); }} />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow={eyebrow}
        title="Stickies"
        subtitle="Quick notes for the team — keep ideas and decisions visible."
        actions={
          <button type="button" className="btn-secondary" onClick={() => { void load(); }}>
            <RefreshCw size={14} aria-hidden="true" /> Refresh
          </button>
        }
      />

      {previewState === 'empty' || stickies.length === 0 ? (
        <EmptyBlock
          title="No stickies yet"
          description="Create a sticky note in Plane to jot down quick ideas, reminders and decisions for your workspace."
        />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
          {stickies.map((sticky, index) => {
            const content = sticky.content || sticky.description || sticky.name || sticky.title || '';
            return (
              <article
                key={sticky.id}
                className="card stack"
                style={{ background: sticky.background_color || sticky.color || COLORS[index % COLORS.length], color: '#1f2937', border: '0', minHeight: 150, boxShadow: '0 1px 0 rgba(0,0,0,.06)' }}
              >
                <div className="row" style={{ justifyContent: 'space-between', color: 'rgba(31,41,55,.65)' }}>
                  <StickyNote size={15} aria-hidden="true" />
                  <span style={{ fontSize: 11 }}>{formatRelative(sticky.updated_at || sticky.created_at)}</span>
                </div>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{content}</p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
