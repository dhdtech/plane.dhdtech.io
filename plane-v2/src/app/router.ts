import { useEffect, useState } from 'react';

const LEGACY_AUTH_PATHS: Record<string, string> = {
  '/sign-in': '/sign-in',
  '/sign-up': '/sign-up',
  '/accounts/forgot-password': '/accounts/forgot-password',
  '/accounts/reset-password': '/accounts/reset-password',
  '/accounts/set-password': '/accounts/set-password',
};

export function legacyAuthPathFor(pathname: string): string | null {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return LEGACY_AUTH_PATHS[normalized] ?? null;
}

export function readPath(): string {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === '/') {
    const legacy = legacyAuthPathFor(window.location.pathname);
    if (legacy) return legacy;
    return '/app/home';
  }
  return raw.startsWith('/') ? raw : `/${raw}`;
}

export interface NavigateOptions {
  replace?: boolean;
  state?: Record<string, unknown> | null;
}

export function navigate(path: string, options: NavigateOptions = {}): void {
  const next = `#${path.startsWith('/') ? path : `/${path}`}`;
  const same = window.location.hash === next;
  if (same) {
    if (options.state !== undefined) window.history.replaceState(options.state, '');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  if (options.replace) {
    window.history.replaceState(options.state ?? null, '', next);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  window.location.hash = next;
  if (options.state !== undefined) {
    try {
      window.history.replaceState(options.state, '', next);
    } catch {
      /* history state unavailable */
    }
  }
}

const WORK_ITEMS_PATH_KEY = 'plane:work-items:last-path:';

export function rememberWorkItemsPath(projectId: string, path: string): void {
  try {
    window.sessionStorage.setItem(`${WORK_ITEMS_PATH_KEY}${projectId}`, path);
  } catch {
    /* storage unavailable */
  }
}

export function readWorkItemsPath(projectId: string): string | null {
  try {
    const value = window.sessionStorage.getItem(`${WORK_ITEMS_PATH_KEY}${projectId}`);
    return value && value.startsWith(`/app/projects/${projectId}/work-items`) ? value : null;
  } catch {
    return null;
  }
}

export function useHashPath(): string {
  const [path, setPath] = useState<string>(() => readPath());
  useEffect(() => {
    const onChange = () => setPath(readPath());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return path;
}
