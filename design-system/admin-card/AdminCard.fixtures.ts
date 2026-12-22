/** Story data for AdminCard -- consumed by the generated stories. */
const base = {
  title: 'Instance details',
  description: 'Core configuration for this Plane instance.',
  children: 'Workspace count and instance version appear here.',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  actions: {
    with: { actions: 'Edit details' },
    without: {},
  },
};
