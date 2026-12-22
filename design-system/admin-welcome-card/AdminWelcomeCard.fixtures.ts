/** Story data for AdminWelcomeCard -- consumed by the generated stories. */
export const dismissals: string[] = [];

const base = {
  title: 'Welcome to Plane Admin',
  description: 'Start by creating a workspace and inviting your team.',
  dismissible: true,
  onDismiss: () => {
    dismissals.push('dismissed');
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  close: {
    with: { dismissible: true },
    without: { dismissible: false },
  },
};
