/** Story data for AdminFailureView -- consumed by the generated stories. */
export const retries = { count: 0 };

const base = {
  title: 'Something went wrong',
  message: 'The admin page could not be loaded. Try again.',
  illustrationLabel: 'Connection lost illustration',
  retryLabel: 'Try again',
  onRetry: () => {
    retries.count += 1;
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { ...base, loading: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
