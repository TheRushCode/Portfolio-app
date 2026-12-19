export const mobile = import.meta.env.MODE === 'mobile';
export const site = 'https://therushcode-portfolio.vercel.app';

export function publicUrl(path: string) {
  return mobile ? site + path : path;
}

export function mobileMediaUrl(url: string) {
  return url.startsWith('/api/v1/media/') ? publicUrl(url) : url;
}

export function resolveMobileMedia(value: unknown): unknown {
  if (typeof value === 'string') return mobileMediaUrl(value);
  if (Array.isArray(value)) return value.map(resolveMobileMedia);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, resolveMobileMedia(item)]),
    );
  }
  return value;
}

export async function openWebsite(path: string) {
  const { Browser } = await import('@capacitor/browser');
  await Browser.open({ url: site + path });
}

export async function publicGet(path: string) {
  if (import.meta.env.DEV) {
    const response = await fetch('/api/v1' + path, { signal: AbortSignal.timeout(10000) });
    return { status: response.status, data: await response.json() };
  }
  const { CapacitorHttp } = await import('@capacitor/core');
  return CapacitorHttp.get({
    url: site + '/api/v1' + path,
    connectTimeout: 8000,
    readTimeout: 10000,
  });
}

export async function sharePage(path: string) {
  const { Share } = await import('@capacitor/share');
  await Share.share({ url: site + path });
}
