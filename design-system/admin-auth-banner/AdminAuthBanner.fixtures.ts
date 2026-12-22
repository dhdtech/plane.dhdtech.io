/** Story data for AdminAuthBanner -- consumed by the generated stories. */
export const dismissals: string[] = [];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    tone: 'info',
    title: 'Session notice',
    message: 'Your session is active in another tab.',
    dismissible: true,
    onDismiss: () => {
      dismissals.push('dismissed');
    },
  },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  close: {
    with: { dismissible: true },
    without: { dismissible: false },
  },
};
