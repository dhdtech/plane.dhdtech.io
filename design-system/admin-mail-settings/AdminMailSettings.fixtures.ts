/** Story data for AdminMailSettings -- consumed by the generated stories. */
import type { AdminMailConfig } from './AdminMailSettings';

export const submissions: Array<AdminMailConfig> = [];
export const tlsChanges: boolean[] = [];
export const sslChanges: boolean[] = [];
export const testEmails = { count: 0 };

const base = {
  initialValues: {
    host: 'smtp.example.com',
    port: 587,
    from: 'admin@example.com',
    user: 'smtp-user',
    password: 'smtp-secret',
    tls: false,
    ssl: true,
  },
  onSubmit: (config: AdminMailConfig) => {
    submissions.push(config);
  },
  onTlsChange: (tls: boolean) => {
    tlsChanges.push(tls);
  },
  onSslChange: (ssl: boolean) => {
    sslChanges.push(ssl);
  },
  onTestEmail: () => {
    testEmails.count += 1;
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  saving: { ...base, saving: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  dialog: {
    with: { testEmailDialog: 'Test email dialog content' },
    without: {},
  },
};
