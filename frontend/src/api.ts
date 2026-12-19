import { toast } from 'sonner';
import { mobile, publicGet, resolveMobileMedia } from './mobile';
const base = import.meta.env.VITE_API_URL || '/api/v1';
let csrf: string | undefined;
let csrfRequest: Promise<string> | undefined;
let refreshRequest: Promise<unknown> | undefined;
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
async function csrfToken(): Promise<string> {
  if (csrf) return csrf;
  csrfRequest ??= fetch(base + '/csrf', { credentials: 'include' })
    .then(async (response) => {
      if (!response.ok)
        throw new ApiError('Unable to initialize a secure session', response.status);
      const data = (await response.json()) as { token: string };
      csrf = data.token;
      return data.token;
    })
    .finally(() => {
      csrfRequest = undefined;
    });
  return csrfRequest;
}
export async function api<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const write = options.method && !['GET', 'HEAD'].includes(options.method);
  if (mobile) {
    if (write || !/^\/(content\/|facets\/|github$)/.test(path)) {
      throw new ApiError('Open the website to complete this action.', 403);
    }
    const key = 'public-api:v1:' + path;
    const cacheable =
      /^\/content\/(profile|projects|skills|education|experience|certifications|blogs)(\/|\?|$)/.test(
        path,
      );
    let response;
    try {
      response = await publicGet(path);
    } catch {
      if (cacheable) {
        try {
          const cached = JSON.parse(localStorage.getItem(key) ?? 'null');
          if (cached && Date.now() - cached.at < 7 * 86400000)
            return resolveMobileMedia(cached.data) as T;
        } catch {
          // Storage is optional.
        }
      }
      throw new ApiError('Unable to reach the portfolio. Check your connection.', 0);
    }
    if (response.status < 200 || response.status >= 300) {
      throw new ApiError('Unable to load this content.', response.status);
    }
    if (cacheable) {
      try {
        const at = Date.now();
        const entries = Object.keys(localStorage)
          .filter((candidate) => candidate.startsWith('public-api:v1:'))
          .map((candidate) => {
            try {
              return {
                candidate,
                at: Number(JSON.parse(localStorage.getItem(candidate) ?? '{}').at) || 0,
              };
            } catch {
              return { candidate, at: 0 };
            }
          })
          .sort((a, b) => b.at - a.at);
        entries.forEach((entry, index) => {
          if (index >= 49 || at - entry.at >= 7 * 86400000)
            localStorage.removeItem(entry.candidate);
        });
        localStorage.setItem(key, JSON.stringify({ at, data: response.data }));
        localStorage.setItem('public-api:last-sync', String(at));
      } catch {
        // Storage is optional.
      }
    }
    return resolveMobileMedia(response.data) as T;
  }
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData))
    headers.set('content-type', 'application/json');
  if (write) headers.set('x-csrf-token', await csrfToken());
  const response = await fetch(base + path, { ...options, headers, credentials: 'include' });
  if (response.status === 401 && retry && (path.startsWith('/admin') || path === '/auth/me')) {
    refreshRequest ??= api('/auth/refresh', { method: 'POST' }, false).finally(() => {
      refreshRequest = undefined;
    });
    await refreshRequest;
    return api<T>(path, options, false);
  }
  if (!response.ok) {
    const data = (await response.json().catch(() => ({ error: 'Request failed' }))) as {
      error: string;
      issues?: { path: string; message: string }[];
    };
    throw new ApiError(
      data.error +
        (data.issues
          ? '. ' + data.issues.map((issue) => issue.path + ': ' + issue.message).join(', ')
          : ''),
      response.status,
    );
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
export const errorToast = (error: unknown) =>
  toast.error(error instanceof Error ? error.message : 'Something went wrong');
export type PageResult<T> = { items: T[]; total: number; page: number; limit: number };
export async function downloadCsv(path: string) {
  const response = await fetch(base + path, { credentials: 'include' });
  if (!response.ok) throw new ApiError('Export failed. Please sign in again.', response.status);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = 'inquiries.csv';
  link.click();
  URL.revokeObjectURL(url);
}
