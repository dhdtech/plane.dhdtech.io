import { useState } from 'react';
import { BookOpen, Eye, PencilLine } from 'lucide-react';
import { PagesShell } from '@ds/pages-shell/PagesShell';
import { stateArgs as PAGE_ARGS } from '@ds/pages-shell/PagesShell.fixtures';
import { useApp } from '../app/context';

const EDITOR_BODY = (
  <article className="doc-content">
    <p>
      February shipped the new navigation shell, faster board drag-and-drop and a refreshed reporting view.
      This page collects the highlights for customers and the support team.
    </p>
    <h2>Highlights</h2>
    <ul>
      <li>Keyboard-first work item navigation with quick add in every column.</li>
      <li>Cycle rollover preserves estimates and carries incomplete items automatically.</li>
      <li>Public spaces now support reactions, voting and threaded comments.</li>
    </ul>
    <h2>Rollout notes</h2>
    <p>
      All workspaces receive the update on Tuesday. Enterprise instances can schedule the upgrade from
      instance settings, with no downtime required for the web client.
    </p>
    <blockquote>Support should point customers to the release notes page for the full change list.</blockquote>
  </article>
);

export function PagesPage() {
  const { previewState } = useApp();
  const [view, setView] = useState<'list' | 'editor'>('editor');
  const base = PAGE_ARGS.default as Record<string, unknown>;
  const props = {
    ...base,
    view,
    editor: EDITOR_BODY,
    loading: previewState === 'loading',
    error: previewState === 'error',
    pages: previewState === 'empty' ? [] : (base.pages as unknown[]),
  };

  return (
    <div className="page">
      <div className="page-head" style={{ alignItems: 'center' }}>
        <div>
          <div className="eyebrow"><BookOpen size={12} aria-hidden="true" /> Docs &amp; notes</div>
          <h1>Pages</h1>
          <p>Release notes, specs and decisions, kept next to the work they describe.</p>
        </div>
        <div className="view-tabs" role="tablist" aria-label="Pages view">
          <button type="button" className="view-tab" data-active={view === 'list' ? 'true' : undefined} onClick={() => setView('list')}>
            <Eye size={13} aria-hidden="true" /> Library
          </button>
          <button type="button" className="view-tab" data-active={view === 'editor' ? 'true' : undefined} onClick={() => setView('editor')}>
            <PencilLine size={13} aria-hidden="true" /> Editor
          </button>
        </div>
      </div>
      <div className="ds-screen">
        <PagesShell {...(props as any)} onSelectPage={() => setView('editor')} />
      </div>
    </div>
  );
}
