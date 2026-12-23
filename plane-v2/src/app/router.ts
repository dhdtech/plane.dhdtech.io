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

export function navigate(path: string): void {
  const next = `#${path.startsWith('/') ? path : `/${path}`}`;
  if (window.location.hash !== next) window.location.hash = next;
  else window.dispatchEvent(new HashChangeEvent('hashchange'));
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
