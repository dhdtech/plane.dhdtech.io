import { useMemo, useState } from 'react';
import { LayoutGrid, List, Search, X } from 'lucide-react';
import { SpacePeek } from '@ds/space-peek/SpacePeek';
import { SpaceShell } from '@ds/space-shell/SpaceShell';
import { SpaceWorkItemLayouts } from '@ds/space-work-item-layouts/SpaceWorkItemLayouts';
import { stateArgs as PEEK_ARGS } from '@ds/space-peek/SpacePeek.fixtures';
import { defaultGroups, stateArgs as SPACE_ARGS } from '@ds/space-work-item-layouts/SpaceWorkItemLayouts.fixtures';
import { useApp } from '../app/context';
import { LoadingBlock, ErrorBlock } from '../components/ui';

type SpaceItem = (typeof defaultGroups)[number]['items'][number];

export function SpacePage() {
  const { previewState, navigate, setPreviewState } = useApp();
  const [layout, setLayout] = useState<'board' | 'list'>('board');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [groups, setGroups] = useState(() => JSON.parse(JSON.stringify(defaultGroups)) as typeof defaultGroups);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const allItems = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const filteredGroups = useMemo(
    () =>
      groups
        .map((g) => ({
          ...g,
          items: g.items.filter((item) => {
            const q = query.trim().toLowerCase();
            if (q && !`${item.identifier} ${item.title}`.toLowerCase().includes(q)) return false;
            if (filter !== 'all' && !item.labels.map((l: string) => l.toLowerCase()).includes(filter)) return false;
            return true;
          }),
        }))
        .filter((g) => g.items.length > 0 || filter === 'all'),
    [groups, query, filter],
  );

  const selected = allItems.find((i) => i.id === selectedId) ?? null;
  const peekItem = selected
    ? {
        id: selected.id,
        identifier: selected.identifier,
        title: selected.title,
        description: 'Public work item in Website Redesign. Sign in to comment, vote or follow progress.',
        properties: [
          { id: 'state', label: 'State', value: selected.state },
          { id: 'priority', label: 'Priority', value: selected.priority },
          { id: 'labels', label: 'Labels', value: (selected.labels as string[]).join(', ') },
        ],
        reactions: selected.reactions,
        votes: selected.votes,
        voted: selected.voted,
        shareLink: `/spaces/website-redesign?peek=${selected.id}`,
        comments: [
          { id: 'c1', author: 'Ada Lovelace', body: 'Thanks for the report — we are on it this cycle.', createdAt: '2026-02-14T10:00:00Z' },
        ],
      }
    : (PEEK_ARGS.default.item as any);

  const toggleReaction = (payload: { reactionId: string; active: boolean }) => {
    if (!selectedId) return;
    setGroups((prev) =>
      prev.map((g) => ({
        ...g,
        items: g.items.map((item) =>
          item.id === selectedId
            ? {
                ...item,
                reactions: item.reactions.map((r) =>
                  r.id === payload.reactionId
                    ? { ...r, selected: payload.active, count: Math.max(0, r.count + (payload.active ? 1 : -1)) }
                    : r,
                ),
              }
            : item,
        ),
      })),
    );
  };

  const toggleVote = (next: boolean) => {
    if (!selectedId) return;
    setGroups((prev) =>
      prev.map((g) => ({
        ...g,
        items: g.items.map((item) =>
          item.id === selectedId ? { ...item, voted: next, votes: Math.max(0, item.votes + (next ? 1 : -1)) } : item,
        ),
      })),
    );
  };

  const controls = (
    <>
      <label className="search-field">
        <Search size={14} aria-hidden="true" />
        <input aria-label="Search public work items" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search work items…" />
      </label>
      <select className="state-select" aria-label="Filter by label" value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="all">All labels</option>
        <option value="bug">Bug</option>
        <option value="design">Design</option>
        <option value="mobile">Mobile</option>
      </select>
      <div className="view-tabs" role="tablist" aria-label="Layout">
        <button type="button" className="view-tab" data-active={layout === 'board' ? 'true' : undefined} aria-selected={layout === 'board'} onClick={() => setLayout('board')}>
          <LayoutGrid size={13} aria-hidden="true" /> Board
        </button>
        <button type="button" className="view-tab" data-active={layout === 'list' ? 'true' : undefined} aria-selected={layout === 'list'} onClick={() => setLayout('list')}>
          <List size={13} aria-hidden="true" /> List
        </button>
      </div>
    </>
  );

  return (
    <div className="space-page">
      <div className="space-top">
        <div className="space-top-inner">
          <a className="plane-lockup" href="#/spaces/website-redesign" aria-label="Plane">
            <img className="logo-light" src="/brand/logo-on-light.svg" alt="Plane" />
            <img className="logo-dark" src="/brand/logo-on-dark.svg" alt="Plane" />
          </a>
          <span className="muted" aria-hidden="true">/</span>
          <strong style={{ fontSize: 14, color: 'var(--color-text-heading)' }}>Website Redesign</strong>
          <span className="row" style={{ marginLeft: 'auto' }}>
            <button type="button" className="btn-secondary" onClick={() => navigate('/app/home')}>Open workspace</button>
            <button type="button" className="btn-primary" onClick={() => navigate('/sign-in')}>Sign in</button>
          </span>
        </div>
      </div>

      <div className="space-body">
        {previewState === 'loading' ? (
          <LoadingBlock label="Loading public space…" rows={6} />
        ) : previewState === 'error' ? (
          <ErrorBlock message="Unable to load this public board." onRetry={() => setPreviewState('ready')} />
        ) : (
          <SpaceShell
            projectName="Website Redesign"
            ownerName="Ada Lovelace"
            poweredBy="Plane"
            controls={controls}
          >
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="muted">
                {query || filter !== 'all' ? `${filteredGroups.reduce((n, g) => n + g.items.length, 0)} matching items` : `${allItems.length} public work items · Updated 2 hours ago`}
              </span>
              {(query || filter !== 'all') ? (
                <button type="button" className="link-btn" onClick={() => { setQuery(''); setFilter('all'); }}>
                  <X size={13} aria-hidden="true" /> Clear filters
                </button>
              ) : null}
            </div>
            <SpaceWorkItemLayouts
              layout={layout}
              variant="auto"
              groups={previewState === 'empty' ? [] : (filteredGroups as any)}
              properties={['identifier', 'state', 'labels', 'priority', 'dueDate']}
              hasMore={false}
              empty={previewState === 'empty' || filteredGroups.every((g) => g.items.length === 0)}
              emptyMessage="No public work items match your filters."
              label="Public board"
              onPeek={(id) => setSelectedId(id)}
              onReaction={(payload: any) => toggleReaction(payload)}
              onVote={(payload: any) => toggleVote(Boolean(payload?.voted ?? payload?.active ?? payload))}
            />
          </SpaceShell>
        )}
      </div>

      {selected ? (
        <div className="sheet-scrim" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}>
          <div className="sheet-panel" role="dialog" aria-modal="true" aria-label={`${selected.identifier}: ${selected.title}`}>
            <div style={{ padding: 16 }}>
              <SpacePeek
                open
                mode="side"
                embedded
                item={peekItem as any}
                signedIn={false}
                label={`${selected.identifier}: ${selected.title}`}
                onClose={() => setSelectedId(null)}
                onSignIn={() => navigate('/sign-in')}
                onReaction={(payload: any) => toggleReaction(payload)}
                onVote={(payload: any) => toggleVote(Boolean(payload?.voted ?? payload?.active ?? payload))}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
