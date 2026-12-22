import { InboxScreen } from '@ds/inbox-screen/InboxScreen';
import { stateArgs as INBOX_ARGS } from '@ds/inbox-screen/InboxScreen.fixtures';
import { useApp } from '../app/context';
import { PageHeader } from '../components/ui';

export function InboxPage() {
  const { previewState } = useApp();
  const base = INBOX_ARGS.default as Record<string, unknown>;
  const props = {
    ...base,
    loading: previewState === 'loading',
    error: previewState === 'error',
    items: previewState === 'empty' ? [] : base.items,
  };
  return (
    <div className="page">
      <PageHeader
        eyebrow="Intake"
        title="Inbox"
        subtitle="Review requests from customers and teammates, then accept, decline or convert them into work items."
      />
      <div className="ds-screen">
        <InboxScreen {...(props as any)} />
      </div>
    </div>
  );
}
