/** Story data for AdminSignIn -- consumed by the generated stories. */
import type { AdminSignInValues } from './AdminSignIn';

export const attempts: Array<AdminSignInValues> = [];

const base = {
  title: 'Sign in to Plane Admin',
  description: 'Use your instance administrator credentials.',
  initialValues: { email: 'admin@example.com', password: 'correct-horse-battery' },
  onSubmit: (values: AdminSignInValues) => {
    attempts.push(values);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { ...base, loading: true },
  error: { ...base, error: 'Email or password is incorrect' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
