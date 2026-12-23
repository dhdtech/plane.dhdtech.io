export class ApiError extends Error {
  status: number;
  detail: string;
  constructor(status: number, detail: string) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

let csrfToken: string | null = null;

export function resetCsrfToken(): void {
  csrfToken = null;
}

export async function getCsrfToken(force = false): Promise<string> {
  if (csrfToken && !force) return csrfToken;
  const response = await fetch('/auth/get-csrf-token/', {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new ApiError(response.status, 'Could not obtain a security token.');
  const data = (await response.json()) as { csrf_token?: string };
  if (!data.csrf_token) throw new ApiError(500, 'Security token missing from response.');
  csrfToken = data.csrf_token;
  return csrfToken;
}

export interface RequestOptions {
  method?: string;
  body?: unknown;
  form?: Record<string, string>;
  headers?: Record<string, string>;
  raw?: boolean;
}

function errorDetail(payload: unknown, fallback: string): string {
  if (!payload) return fallback;
  if (typeof payload === 'string') return payload;
  if (typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    if (typeof record.detail === 'string') return record.detail;
    if (typeof record.error === 'string') return record.error;
    if (record.error && typeof record.error === 'object') return JSON.stringify(record.error);
    const first = Object.values(record)[0];
    if (typeof first === 'string') return first;
    if (Array.isArray(first) && typeof first[0] === 'string') return first[0];
  }
  return fallback;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const headers: Record<string, string> = { Accept: 'application/json', ...(options.headers ?? {}) };
  let body: BodyInit | undefined;

  if (options.form) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = new URLSearchParams(options.form).toString();
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  if (method !== 'GET' && method !== 'HEAD') {
    headers['X-CSRFToken'] = await getCsrfToken();
  }

  let response: Response;
  try {
    response = await fetch(path, { method, credentials: 'include', headers, body, redirect: 'follow' });
  } catch {
    throw new ApiError(0, 'Network error — could not reach the Plane API.');
  }

  if (response.status === 401) {
    resetCsrfToken();
    throw new ApiError(401, 'Your session has expired. Please sign in again.');
  }

  if (!response.ok) {
    let payload: unknown = null;
    const contentType = response.headers.get('content-type') ?? '';
    try {
      if (contentType.includes('json')) payload = await response.json();
      else payload = (await response.text()).slice(0, 200);
    } catch {
      /* ignore parse failure */
    }
    throw new ApiError(response.status, errorDetail(payload, `Request failed with status ${response.status}.`));
  }

  if (response.status === 204) return undefined as T;
  if (options.raw) return (await response.text()) as T;
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('json')) return undefined as T;
  return (await response.json()) as T;
}

export const apiGet = <T>(path: string) => apiRequest<T>(path);
export const apiPost = <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'POST', body });
export const apiPatch = <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'PATCH', body });
export const apiDelete = <T>(path: string) => apiRequest<T>(path, { method: 'DELETE' });

export async function signIn(email: string, password: string): Promise<Record<string, unknown>> {
  const token = await getCsrfToken(true);
  const form = new URLSearchParams({ csrfmiddlewaretoken: token, email, password }).toString();
  try {
    await fetch('/auth/sign-in/', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
      redirect: 'manual',
    });
  } catch {
    /* an opaque redirect still carries the session cookie */
  }
  resetCsrfToken();
  const me = await fetch('/api/users/me/', { credentials: 'include', headers: { Accept: 'application/json' } });
  if (me.status === 401) throw new ApiError(401, 'Invalid email or password.');
  if (!me.ok) throw new ApiError(me.status, 'Could not sign in. Please try again.');
  return (await me.json()) as Record<string, unknown>;
}

export async function signOut(): Promise<void> {
  try {
    const token = await getCsrfToken(true);
    await fetch('/auth/sign-out/', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrfmiddlewaretoken: token }).toString(),
      redirect: 'manual',
    });
  } catch {
    /* clearing local state is enough */
  }
  resetCsrfToken();
}


export async function requestMagicCode(email: string): Promise<{ key?: string }> {
  return apiRequest<{ key?: string }>('/auth/magic-generate/', { method: 'POST', body: { email } });
}

export async function completeMagicSignIn(email: string, code: string, nextPath?: string): Promise<void> {
  const token = await getCsrfToken(true);
  const params = new URLSearchParams({ csrfmiddlewaretoken: token, email, code });
  if (nextPath) params.set('next_path', nextPath);
  try {
    await fetch('/auth/magic-sign-in/', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      redirect: 'manual',
    });
  } catch {
    /* opaque redirect still carries the session cookie */
  }
  resetCsrfToken();
  const me = await fetch('/api/users/me/', { credentials: 'include', headers: { Accept: 'application/json' } });
  if (me.status === 401) throw new ApiError(401, 'The code is invalid or has expired.');
  if (!me.ok) throw new ApiError(me.status, 'Could not sign in with that code.');
}

export async function requestPasswordReset(email: string): Promise<void> {
  await apiRequest<unknown>('/auth/forgot-password/', { method: 'POST', body: { email } });
}

export async function completePasswordReset(uidb64: string, token: string, password: string): Promise<void> {
  const csrf = await getCsrfToken(true);
  const body = new URLSearchParams({ csrfmiddlewaretoken: csrf, password });
  const res = await fetch(`/auth/reset-password/${encodeURIComponent(uidb64)}/${encodeURIComponent(token)}/`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    redirect: 'follow',
  });
  resetCsrfToken();
  let finalUrl: URL | null = null;
  try {
    finalUrl = new URL(res.url);
  } catch {
    finalUrl = null;
  }
  const errorCode = finalUrl?.searchParams.get('error_code');
  if (errorCode) {
    const messages: Record<string, string> = {
      PASSWORD_TOO_WEAK: 'Choose a stronger password with at least 8 characters, mixing letters and numbers.',
      INVALID_PASSWORD_TOKEN: 'This reset link is invalid. Request a new password reset link.',
      EXPIRED_PASSWORD_TOKEN: 'This reset link has expired. Request a new password reset link.',
      INVALID_PASSWORD: 'Enter a new password.',
    };
    throw new ApiError(400, messages[errorCode] ?? 'Could not reset your password. Please try again.');
  }
  if (!res.ok) throw new ApiError(res.status, 'Could not reset your password. Please try again.');
}
