import { App } from '@capacitor/app';
import { Keyboard } from '@capacitor/keyboard';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { NavigateFunction } from 'react-router-dom';
import { toast } from 'sonner';
import { isNativePlatform, getPlatform } from './platform';
import { initNotificationListeners } from './notifications';

export async function syncStatusBar(theme: 'dark' | 'light'): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light });
    if (getPlatform() === 'android') {
      await StatusBar.setOverlaysWebView({ overlay: false });
      await StatusBar.setBackgroundColor({
        color: theme === 'dark' ? '#080b14' : '#f8fafc',
      });
    }
  } catch {
    /* Ignore status bar errors on unsupported devices. */
  }
}

export function initMobileAppLifecycle(navigate: NavigateFunction): () => void {
  if (!isNativePlatform()) return () => {};

  void SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => {});
  initNotificationListeners((path) => {
    void navigate(path);
  });

  if (getPlatform() === 'ios') {
    void Keyboard.setScroll({ isDisabled: false }).catch(() => {});
  }

  let lastBackPress = 0;
  const backPromise = App.addListener('backButton', ({ canGoBack }) => {
    const openDialog = document.querySelector('[role="dialog"]');
    if (openDialog) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return;
    }
    if (window.location.pathname !== '/' && canGoBack) {
      void navigate(-1);
      return;
    }
    if (window.location.pathname !== '/') {
      void navigate('/');
      return;
    }
    const now = Date.now();
    if (now - lastBackPress < 2000) {
      void App.exitApp();
      return;
    }
    lastBackPress = now;
    toast('Press back again to exit');
  });

  const urlPromise = App.addListener('appUrlOpen', ({ url }) => {
    try {
      const parsed = new URL(url);
      let path = parsed.pathname || '/';
      if (parsed.protocol === 'therushcode:' && parsed.host) {
        path = '/' + parsed.host + (parsed.pathname === '/' ? '' : parsed.pathname);
      }
      const target = `${path}${parsed.search}${parsed.hash}`;
      if (target) void navigate(target);
    } catch {
      /* Ignore malformed external deep links. */
    }
  });

  return () => {
    void backPromise.then((handle) => handle.remove());
    void urlPromise.then((handle) => handle.remove());
  };
}
