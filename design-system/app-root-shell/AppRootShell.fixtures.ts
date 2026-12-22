/** Story data for AppRootShell. */
const noop = () => undefined;

const base = {
  appName: 'Plane',
  theme: 'light',
  locale: 'en-US',
  providers: [
    { id: 'theme', label: 'Theme', ready: true },
    { id: 'toast', label: 'Toast', ready: true },
    { id: 'locale', label: 'Locale', ready: true },
    { id: 'data', label: 'Data', ready: true },
    { id: 'state', label: 'State', ready: true },
  ],
  requiresAuth: false,
  authenticated: true,
  loading: false,
  error: false,
  disabled: false,
  onSignIn: noop,
  onRetry: noop,
  onNavigateHome: noop,
  portalHosts: { fullScreen: 'Full screen', contextMenu: 'Context menu', editor: 'Editor', toast: 'Saved' },
  children: 'Workspace overview',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
