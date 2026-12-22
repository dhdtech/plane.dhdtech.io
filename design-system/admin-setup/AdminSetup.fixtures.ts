/** Story data for AdminSetup -- consumed by the generated stories. */
import type { AdminSetupValues } from './AdminSetup';

export const submissions: Array<AdminSetupValues> = [];

const VALID: AdminSetupValues = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  company: 'Analytical Engines',
  email: 'ada@example.com',
  password: 'Stronger1!Passw0rd',
};

const base = {
  title: 'Set up your instance',
  description: 'Create the first administrator account.',
  initialValues: VALID,
  onSubmit: (values: AdminSetupValues) => {
    submissions.push(values);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { ...base, loading: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
