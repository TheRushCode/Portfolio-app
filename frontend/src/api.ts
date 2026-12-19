import { CapacitorHttp } from '@capacitor/core';
import { toast } from 'sonner';
import { exportAdminCsv } from './mobile/files';
import { getApiBase, isNativePlatform } from './mobile/platform';
import { secureStorage } from './mobile/storage';

const base = getApiBase();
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

async function nativeRefresh(): Promise<void> {
  const refreshToken = await secureStorage.getRefreshToken();
  if (!refreshToken) {
    await secureStorage.clearTokens();
    throw new ApiError('Please sign in', 401);
  }
  const response = await fetch(base + '/auth/refresh', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-client-platform': 'capacitor',
    },
    body: JSON.stringify({ refreshToken }),
  });
  if (!response.ok) {
    await secureStorage.clearTokens();
    throw new ApiError('Session expired. Please sign in again', response.status);
  }
  const data = (await response.json()) as {
    accessToken?: string;
    refreshToken?: string;
  };
  if (data.accessToken && data.refreshToken) {
    await secureStorage.setTokens(data.accessToken, data.refreshToken);
  }
}

export async function api<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const native = isNativePlatform();
  const method = (options.method || 'GET').toUpperCase();
  const write = !['GET', 'HEAD'].includes(method);
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('content-type', 'application/json');
  }

  if (native) {
    headers.set('x-client-platform', 'capacitor');
    const token = await secureStorage.getAccessToken();
    if (token && !headers.has('authorization')) {
      headers.set('authorization', `Bearer ${token}`);
    }
  } else if (write) {
    headers.set('x-csrf-token', await csrfToken());
  }

  let response: Response;
  try {
    response = await fetch(base + path, {
      ...options,
      headers,
      credentials: native ? 'omit' : 'include',
    });
  } catch (error) {
    if (native && method === 'GET') {
      const nativeHeaders: Record<string, string> = {};
      headers.forEach((value, key) => {
        nativeHeaders[key] = value;
      });
      const res = await CapacitorHttp.get({
        url: base + path,
        headers: nativeHeaders,
      });
      if (res.status >= 400) {
        const message =
          res.data && typeof res.data === 'object' && 'error' in res.data
            ? String((res.data as { error: string }).error)
            : 'Request failed';
        throw new ApiError(message, res.status);
      }
      return res.data as T;
    }
    throw error;
  }

  if (response.status === 401 && retry && (path.startsWith('/admin') || path === '/auth/me')) {
    if (native) {
      refreshRequest ??= nativeRefresh().finally(() => {
        refreshRequest = undefined;
      });
    } else {
      refreshRequest ??= api('/auth/refresh', { method: 'POST' }, false).finally(() => {
        refreshRequest = undefined;
      });
    }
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
  await exportAdminCsv(path, 'inquiries.csv');
}
