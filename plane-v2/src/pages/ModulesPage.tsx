import { ModulesView } from '@ds/modules-view/ModulesView';
import {
  ARCHIVED,
  LEAD_OPTIONS,
  MEMBER_OPTIONS,
  MODULES,
  STATUS_OPTIONS,
  TIMELINE,
  stateArgs as MODULE_ARGS,
} from '@ds/modules-view/ModulesView.fixtures';
import { useApp } from '../app/context';

export function ModulesPage() {
  const { previewState } = useApp();
  const base = MODULE_ARGS.default as Record<string, unknown>;
  const props = {
    ...base,
    loading: previewState === 'loading',
    error: previewState === 'error' ? 'Could not load modules.' : null,
    modules: previewState === 'empty' ? [] : MODULES,
    archivedModules: previewState === 'empty' ? [] : ARCHIVED,
    timeline: previewState === 'empty' ? [] : TIMELINE,
    statusOptions: STATUS_OPTIONS,
    leadOptions: LEAD_OPTIONS,
    memberOptions: MEMBER_OPTIONS,
  };
  return (
    <div className="page">
      <div className="ds-screen">
        <ModulesView {...(props as any)} />
      </div>
    </div>
  );
}
