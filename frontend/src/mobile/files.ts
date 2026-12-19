import { Browser } from '@capacitor/browser';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { CapacitorHttp } from '@capacitor/core';
import { toast } from 'sonner';
import { hapticImpact, hapticNotification } from './haptics';
import { isNativePlatform, resolveApiUrl } from './platform';
import { secureStorage } from './storage';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to encode file'));
    reader.readAsDataURL(blob);
  });
}

export async function openExternalUrl(url: string): Promise<void> {
  if (!url) return;
  if (!isNativePlatform() || url.startsWith('mailto:') || url.startsWith('tel:')) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  await hapticImpact('light');
  await Browser.open({ url, presentationStyle: 'popover' });
}

export async function shareContent(options: {
  title: string;
  text?: string;
  url: string;
}): Promise<void> {
  await hapticImpact('light');
  if (isNativePlatform()) {
    await Share.share({
      title: options.title,
      text: options.text || options.title,
      url: options.url,
      dialogTitle: options.title,
    });
    return;
  }
  if (typeof navigator !== 'undefined' && 'share' in navigator) {
    try {
      await navigator.share({ title: options.title, text: options.text, url: options.url });
      return;
    } catch {
      /* Fallback to clipboard copy if user dismissed or platform rejected. */
    }
  }
  await navigator.clipboard.writeText(options.url);
  toast.success('Link copied to clipboard');
}

export async function downloadAndShareResume(
  slug: string,
  title = 'TheRushCode Resume',
): Promise<void> {
  const url = resolveApiUrl('/api/v1/resume/' + slug + '/download');
  await hapticImpact('medium');

  if (!isNativePlatform()) {
    const link = document.createElement('a');
    link.href = url;
    link.download = `TheRushCode-${slug}.pdf`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
    return;
  }

  let base64Data = '';
  try {
    const response = await CapacitorHttp.get({
      url,
      responseType: 'blob',
    });
    if (response.status >= 400) {
      throw new Error('Unable to download resume PDF');
    }
    if (typeof response.data === 'string') {
      base64Data = response.data;
    } else if (response.data instanceof Blob) {
      base64Data = await blobToBase64(response.data);
    }
  } catch {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Unable to download resume PDF');
    base64Data = await blobToBase64(await res.blob());
  }

  const fileName = `TheRushCode-${slug}.pdf`;
  const saved = await Filesystem.writeFile({
    path: fileName,
    data: base64Data,
    directory: Directory.Cache,
  });

  await hapticNotification('success');
  await Share.share({
    title,
    text: 'Resume PDF from TheRushCode',
    url: saved.uri,
    dialogTitle: 'Save or share resume PDF',
  });
}

export async function exportAdminCsv(path: string, filename = 'inquiries.csv'): Promise<void> {
  const url = resolveApiUrl('/api/v1' + path);
  const headers: Record<string, string> = {};
  if (isNativePlatform()) {
    headers['x-client-platform'] = 'capacitor';
    const token = await secureStorage.getAccessToken();
    if (token) headers.authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    credentials: isNativePlatform() ? 'omit' : 'include',
    headers,
  });
  if (!response.ok) throw new Error('Export failed. Please sign in again.');

  const blob = await response.blob();
  if (!isNativePlatform()) {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(objectUrl);
    return;
  }

  const base64Data = await blobToBase64(blob);
  const saved = await Filesystem.writeFile({
    path: filename,
    data: base64Data,
    directory: Directory.Cache,
  });
  await hapticNotification('success');
  await Share.share({
    title: 'Exported Inquiries',
    url: saved.uri,
    dialogTitle: 'Save or share inquiries CSV',
  });
}

export async function openAdminMediaPreview(path: string): Promise<void> {
  const url = resolveApiUrl(path);
  if (!isNativePlatform()) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  const token = await secureStorage.getAccessToken();
  const response = await fetch(url, {
    headers: {
      'x-client-platform': 'capacitor',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!response.ok) throw new Error('Unable to preview media file');
  const blob = await response.blob();
  const base64Data = await blobToBase64(blob);
  const ext = blob.type.includes('pdf')
    ? 'pdf'
    : blob.type.includes('png')
      ? 'png'
      : blob.type.includes('webp')
        ? 'webp'
        : 'jpg';
  const saved = await Filesystem.writeFile({
    path: `preview-${Date.now()}.${ext}`,
    data: base64Data,
    directory: Directory.Cache,
  });
  await Share.share({
    title: 'Media Preview',
    url: saved.uri,
    dialogTitle: 'Preview or save media',
  });
}
