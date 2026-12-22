/** Story data for AdminWorkspaceList -- consumed by the generated stories. */
export const created: string[] = [];

const WORKSPACES = [
  { id: 'ws-1', name: 'Engineering', description: 'Product engineering' },
  { id: 'ws-2', name: 'Design', description: 'Design system and brand' },
];

const base = {
  title: 'Workspaces',
  description: 'Manage workspaces on this instance.',
  workspaces: WORKSPACES,
  initialName: 'Mobile app',
  onCreate: (name: string) => {
    created.push(name);
  },
};

const EMPTY = { ...base, workspaces: [], empty: true, initialName: 'Mobile app' };

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  empty: EMPTY,
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  empty: {
    with: { ...EMPTY },
    without: { ...base, empty: false },
  },
};
