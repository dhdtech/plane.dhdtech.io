/** Story data for SpaceFilters; the generated stories read these exports only. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    layout: 'board',
    state: 'in-progress',
    priority: 'high',
    labels: ['bug'],
    stateOptions: [
      { value: 'todo', label: 'Todo' },
      { value: 'in-progress', label: 'In progress' },
      { value: 'done', label: 'Done' },
    ],
    priorityOptions: [
      { value: 'high', label: 'High' },
      { value: 'normal', label: 'Normal' },
      { value: 'low', label: 'Low' },
    ],
    labelOptions: [
      { value: 'bug', label: 'Bug' },
      { value: 'design', label: 'Design' },
    ],
    viewTitle: 'Public board',
    linkState: null,
    label: 'Public board filters',
  },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
