import { ProjectSettings } from '@ds/project-settings/ProjectSettings';
import { stateArgs as PROJECT_SETTINGS_ARGS } from '@ds/project-settings/ProjectSettings.fixtures';
import { WorkspaceSettings } from '@ds/workspace-settings/WorkspaceSettings';
import { stateArgs as WORKSPACE_SETTINGS_ARGS } from '@ds/workspace-settings/WorkspaceSettings.fixtures';
import { useApp } from '../app/context';

export function SettingsPage() {
  const { path, previewState } = useApp();
  const isProject = path.startsWith('/app/settings/project');
  const base = (isProject ? PROJECT_SETTINGS_ARGS.default : WORKSPACE_SETTINGS_ARGS.default) as Record<string, unknown>;
  const props = {
    ...base,
    ...(isProject
      ? {
          projectName: 'Website Redesign',
          general: { name: 'Website Redesign', identifier: 'WEB', description: 'Customer-facing marketing site and public space refresh.' },
        }
      : {
          workspaceName: 'Acme Studio',
          general: { name: 'Acme Studio', slug: 'acme-studio', description: 'Product team workspace for planning and shipping.', timezone: 'UTC' },
          deleteConfirmValue: 'Acme Studio',
        }),
    loading: previewState === 'loading',
    error: previewState === 'error',
    disabled: previewState === 'loading' || previewState === 'error',
  };
  return (
    <div className="page">
      <div className="ds-screen">
        {isProject ? <ProjectSettings {...(props as any)} /> : <WorkspaceSettings {...(props as any)} />}
      </div>
    </div>
  );
}
