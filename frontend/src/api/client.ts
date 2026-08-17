import i18n from '../i18n';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

// Exercise demo images are served as plain static files from the backend's
// docroot (backend/public/exercise-images/*.png), one level up from /api.
const ASSET_BASE = API_BASE.replace(/\/api\/?$/, '');

export function exerciseImageUrl(filename: string): string {
  return `${ASSET_BASE}/exercise-images/${filename}`;
}

let csrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  csrfToken = token;
}

export class ApiError extends Error {
  status: number;
  field?: string;

  constructor(message: string, status: number, field?: string) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'DELETE' | 'PUT';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
};

/**
 * Fetch wrapper for the InstaGym API. Every endpoint is a standalone
 * `*.php` file, so `path` should look like `auth/login.php` or
 * `workout/session.php`. Mutating requests automatically attach the
 * X-CSRF-Token header from the token captured on login/register/me.
 */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query } = options;

  let url = `${API_BASE}/${path}`;
  if (query) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) params.set(key, String(value));
    }
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const headers: Record<string, string> = { 'X-App-Locale': i18n.language };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && csrfToken) headers['X-CSRF-Token'] = csrfToken;

  const res = await fetch(url, {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    // no body / non-JSON response
  }

  if (!res.ok) {
    const message = data?.error || `Request failed with status ${res.status}`;
    throw new ApiError(message, res.status, data?.field);
  }

  return data as T;
}
