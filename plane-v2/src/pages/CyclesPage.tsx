import { CyclesView } from '@ds/cycles-view/CyclesView';
import { stateArgs as CYCLE_ARGS, CYCLES, ARCHIVED, ISSUES } from '@ds/cycles-view/CyclesView.fixtures';
import { useApp } from '../app/context';

export function CyclesPage() {
  const { previewState } = useApp();
  const base = CYCLE_ARGS.default as Record<string, unknown>;
  const props = {
    ...base,
    loading: previewState === 'loading',
    error: previewState === 'error' ? 'Could not load cycles.' : null,
    cycles: previewState === 'empty' ? [] : CYCLES,
    archivedCycles: previewState === 'empty' ? [] : ARCHIVED,
    issues: previewState === 'empty' ? [] : ISSUES,
  };
  return (
    <div className="page">
      <div className="ds-screen">
        <CyclesView {...(props as any)} />
      </div>
    </div>
  );
}
