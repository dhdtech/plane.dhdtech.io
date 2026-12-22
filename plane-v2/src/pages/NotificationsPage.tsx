import { NotificationsScreen } from '@ds/notifications-screen/NotificationsScreen';
import { stateArgs as NOTIFICATION_ARGS } from '@ds/notifications-screen/NotificationsScreen.fixtures';
import { useApp } from '../app/context';

export function NotificationsPage() {
  const { previewState } = useApp();
  const base = NOTIFICATION_ARGS.default as Record<string, unknown>;
  const props = {
    ...base,
    loading: previewState === 'loading',
    error: previewState === 'error',
    notifications: previewState === 'empty' ? [] : base.notifications,
  };
  return (
    <div className="page">
      <div className="ds-screen">
        <NotificationsScreen {...(props as any)} />
      </div>
    </div>
  );
}
