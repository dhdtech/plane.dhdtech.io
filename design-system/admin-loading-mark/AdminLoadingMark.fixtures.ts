/** Story data for AdminLoadingMark -- consumed by the generated stories. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    brandLabel: 'Admin',
    label: 'Loading admin console…',
    loading: true,
  },
  loading: {
    brandLabel: 'Admin',
    label: 'Loading workspaces…',
    loading: true,
  },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
