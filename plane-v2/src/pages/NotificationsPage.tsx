import { useCallback, useEffect, useState } from 'react';
import { Bell, RefreshCw } from 'lucide-react';
import { useApp } from '../app/context';
import { usePlane } from '../app/workspace';
import { getNotifications } from '../api/data';
import type { PlaneNotification } from '../api/types';
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader, StatusBadge } from '../components/ui';
import { formatRelative } from '../app/util';

export function NotificationsPage() {
  const { previewState, setPreviewState } = useApp();
  const { workspace } = usePlane();
  const [notifications, setNotifications] = useState<PlaneNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!workspace) {
      setNotifications([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      const list = await getNotifications(workspace.slug);
      setNotifications(list);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, [workspace]);

  useEffect(() => {
    void load();
  }, [load]);

  if (previewState === 'loading' || loading) {
    return (
      <div className="page">
        <PageHeader eyebrow={workspace?.name ?? 'Activity'} title="Notifications" subtitle="Mentions, assignments, comments and status changes." />
        <LoadingBlock label="Loading notifications…" rows={5} />
      </div>
    );
  }

  if (previewState === 'error' || failure) {
    return (
      <div className="page">
        <PageHeader eyebrow={workspace?.name ?? 'Activity'} title="Notifications" subtitle="Mentions, assignments, comments and status changes." />
        <ErrorBlock message={failure ?? 'Could not load notifications.'} onRetry={() => { setPreviewState('ready'); void load(); }} />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow={workspace?.name ?? 'Activity'}
        title="Notifications"
        subtitle="Mentions, assignments, comments and status changes — grouped so nothing slips through."
        actions={
          <button type="button" className="btn-secondary" onClick={() => { void load(); }}>
            <RefreshCw size={14} aria-hidden="true" /> Refresh
          </button>
        }
      />

      {previewState === 'empty' || notifications.length === 0 ? (
        <EmptyBlock
          title="You are all caught up"
          description="When someone mentions you, assigns you work or comments on your items, notifications will appear here."
        />
      ) : (
        <div className="card stack" style={{ gap: 2 }}>
          {notifications.map((n) => (
            <div key={n.id} className="feed-row" style={{ padding: '10px 6px' }}>
              <span className="stat-icon" aria-hidden="true"><Bell size={14} aria-hidden="true" /></span>
              <div className="row-main">
                <span className="feed-text" style={{ fontWeight: 600, color: 'var(--color-text-heading)' }}>{n.title || n.message || 'Notification'}</span>
                <span className="row-meta">{n.description || ''} {n.created_at ? `· ${formatRelative(n.created_at)}` : ''}</span>
              </div>
              <StatusBadge status={n.read_at || n.is_read ? 'Read' : 'Unread'} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
