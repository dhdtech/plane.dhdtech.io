/** Story data for AdminAuthLayout -- consumed by the generated stories. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    brandLabel: 'Admin',
    title: 'Sign in to Plane Admin',
    description: 'Use your instance credentials to continue.',
    children: 'Sign-in form content',
  },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  banner: {
    with: { banner: 'Your session has expired. Sign in again.' },
    without: {},
  },
};
