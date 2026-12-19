import { Capacitor } from '@capacitor/core';

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getPlatform(): 'android' | 'ios' | 'web' {
  try {
    const platform = Capacitor.getPlatform();
    if (platform === 'android' || platform === 'ios') return platform;
    return 'web';
  } catch {
    return 'web';
  }
}

export function getApiBase(): string {
  return (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '');
}

export function getApiOrigin(): string {
  const base = getApiBase();
  if (/^https?:\/\//i.test(base)) {
    return new URL(base).origin;
  }
  return typeof window !== 'undefined' ? window.location.origin : '';
}

/**
 * Resolves relative `/api/...` paths to the configured API origin when running
 * inside a native Capacitor WebView whose local origin is `https://localhost`
 * or `capacitor://localhost`.
 */
export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const base = getApiBase();
  if (path.startsWith('/api/')) {
    if (/^https?:\/\//i.test(base)) {
      return new URL(path, base).toString();
    }
    return path;
  }
  if (path.startsWith('/')) {
    return base + path;
  }
  return base + '/' + path;
}

/**
 * Resolves CMS media paths (`/api/v1/media/...`) to the API origin on native
 * builds while keeping bundled static images (`/photo2.jpg`, `/images/...`)
 * local to the app bundle.
 */
export function resolveMediaUrl(src?: string | null): string {
  if (!src) return '';
  if (src.startsWith('/api/')) return resolveApiUrl(src);
  return src;
}
