import { ProfilePages } from '@ds/profile-pages/ProfilePages';
import { stateArgs as PROFILE_ARGS } from '@ds/profile-pages/ProfilePages.fixtures';
import { useApp } from '../app/context';

export function ProfilePage() {
  const { previewState } = useApp();
  const base = PROFILE_ARGS.default as Record<string, unknown>;
  const props = {
    ...base,
    loading: previewState === 'loading',
    error: previewState === 'error',
    empty: previewState === 'empty',
    activity: previewState === 'empty' ? [] : base.activity,
  };
  return (
    <div className="page">
      <div className="ds-screen">
        <ProfilePages {...(props as any)} />
      </div>
    </div>
  );
}
