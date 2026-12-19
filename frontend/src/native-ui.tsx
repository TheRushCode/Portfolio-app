import { Briefcase, House, Info, Mail, Menu } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { onlineManager, useQueryClient } from '@tanstack/react-query';
import { publicDeepLink } from './deep-link';
import { errorToast } from './api';

// Leave internal routes, document anchors and OS links such as mailto to their usual handlers.
function openExternalLink(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  const anchor = target.closest<HTMLAnchorElement>('a[href]');
  if (!anchor) return;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin === window.location.origin || !['https:', 'http:'].includes(url.protocol)) return;
  event.preventDefault();
  void import('@capacitor/browser')
    .then(({ Browser }) => Browser.open({ url: url.href }))
    .catch(errorToast);
}

export function NativeEffects() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const navigateRef = useRef(navigate);
  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);
  const [connected, setConnected] = useState(true);
  useEffect(() => {
    let active = true;
    document.addEventListener('click', openExternalLink);
    let themeObserver: MutationObserver | undefined;
    void import('@capacitor/core')
      .then(({ Capacitor, SystemBars, SystemBarsStyle }) => {
        if (!active || !Capacitor.isNativePlatform()) return;
        const root = document.documentElement;
        const update = () => {
          const style =
            root.dataset.theme === 'light' ? SystemBarsStyle.Light : SystemBarsStyle.Dark;
          void SystemBars.setStyle({ style }).catch(() => {});
        };
        themeObserver = new MutationObserver(update);
        themeObserver.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
        update();
      })
      .catch(() => {});
    const listeners = [
      import('@capacitor/app').then(({ App }) =>
        App.addListener('backButton', ({ canGoBack }) => {
          if (active && canGoBack) navigateRef.current(-1);
          else if (active) void App.exitApp();
        }),
      ),
      import('@capacitor/app').then(async ({ App }) => {
        const open = (url: string) => {
          const route = publicDeepLink(url);
          if (active && route) navigateRef.current(route);
        };
        const listener = await App.addListener('appUrlOpen', ({ url }) => open(url));
        void App.getLaunchUrl()
          .then((event) => {
            if (event) open(event.url);
          })
          .catch(() => {});
        return listener;
      }),
      import('@capacitor/network').then(async ({ Network }) => {
        let previous: boolean | undefined;
        const update = ({ connected }: { connected: boolean }) => {
          if (!active) return;
          setConnected(connected);
          onlineManager.setOnline(connected);
          if (connected && previous === false) void queryClient.invalidateQueries();
          previous = connected;
        };
        const listener = await Network.addListener('networkStatusChange', update);
        void Network.getStatus()
          .then(update)
          .catch(() => {});
        return listener;
      }),
    ];
    return () => {
      active = false;
      document.removeEventListener('click', openExternalLink);
      themeObserver?.disconnect();
      for (const listener of listeners)
        void listener.then((handle) => handle.remove()).catch(() => {});
    };
  }, [queryClient]);
  let lastSync = 0;
  try {
    lastSync = Number(localStorage.getItem('public-api:last-sync'));
  } catch {
    /* Storage is optional. */
  }
  return connected ? null : (
    <div className="native-offline" role="status">
      Offline ·{' '}
      {lastSync ? `Last saved ${new Date(lastSync).toLocaleString()}` : 'No saved timestamp'}
    </div>
  );
}

export function NativeTabs({ onMore }: { onMore: () => void }) {
  return (
    <nav className="native-tabs" aria-label="App navigation">
      {(
        [
          ['/', 'Home', House],
          ['/projects', 'Projects', Briefcase],
          ['/about', 'About', Info],
          ['/contact', 'Contact', Mail],
        ] as const
      ).map(([path, label, Icon]) => (
        <NavLink key={path} to={path} end={path === '/'}>
          <Icon size={20} aria-hidden />
          {label}
        </NavLink>
      ))}
      <button type="button" onClick={onMore}>
        <Menu size={20} aria-hidden />
        More
      </button>
    </nav>
  );
}
