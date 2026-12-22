import { Inbox } from 'lucide-react';
import { useApp } from '../app/context';
import { usePlane } from '../app/workspace';
import { EmptyBlock, PageHeader } from '../components/ui';

export function InboxPage() {
  const { navigate } = useApp();
  const { workspace, projects } = usePlane();
  const intakeProjects = projects.filter((p) => p.inbox_view);

  return (
    <div className="page">
      <PageHeader
        eyebrow={workspace?.name ?? 'Intake'}
        title="Inbox"
        subtitle="Requests from customers and teammates waiting for triage."
      />
      <EmptyBlock
        title="Your inbox is clear"
        description={
          intakeProjects.length
            ? `No pending intake requests across ${intakeProjects.length} project${intakeProjects.length === 1 ? '' : 's'} with intake enabled.`
            : 'No project in this workspace has intake enabled yet. Enable intake in project settings to receive requests here.'
        }
        actionLabel={projects[0] ? 'Go to work items' : 'Go to projects'}
        onAction={() => navigate(projects[0] ? `/app/projects/${projects[0].id}/work-items` : '/app/projects')}
      />
      <div className="card row" style={{ gap: 10, color: 'var(--color-text-muted)' }}>
        <Inbox size={16} aria-hidden="true" />
        <span className="muted">Accepted intake requests become work items in the project they were submitted to.</span>
      </div>
    </div>
  );
}
