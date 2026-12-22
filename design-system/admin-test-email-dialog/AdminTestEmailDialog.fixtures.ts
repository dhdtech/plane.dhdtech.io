/** Story data for AdminTestEmailDialog -- consumed by the generated stories. */
export const openChanges: boolean[] = [];
export const sent: string[] = [];

const base = {
  open: true,
  title: 'Send test email',
  description: 'Send a test message to verify your mail settings.',
  initialRecipient: 'admin@example.com',
  triggerLabel: 'Send test email',
  onOpenChange: (open: boolean) => {
    openChanges.push(open);
  },
  onSend: (recipient: string) => {
    sent.push(recipient);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  open: { ...base, title: 'Send a test message' },
  loading: { ...base, loading: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
