import { useRef, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Home, FolderGit2, BookOpen, FileText, Mail, WifiOff, RefreshCw } from 'lucide-react';
import { hapticImpact, hapticSelection } from './haptics';
import { useNetworkStatus } from './network';
import { Button } from '../components/ui/button';

export function OfflineBanner() {
  const { connected } = useNetworkStatus();
  const client = useQueryClient();
  if (connected) return null;
  return (
    <div className="offline-banner" role="status" aria-live="polite">
      <WifiOff size={16} aria-hidden="true" />
      <span>You are offline. Showing cached portfolio data where available.</span>
      <Button
        type="button"
        onClick={() => {
          void hapticImpact('light');
          void client.invalidateQueries();
        }}
      >
        Retry
      </Button>
    </div>
  );
}

export function PullToRefresh({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);
  const startX = useRef<number | null>(null);
  const triggeredHaptic = useRef(false);
  const threshold = 68;

  return (
    <div
      className="pull-refresh-container"
      onTouchStart={(event) => {
        if (refreshing || window.scrollY > 2) return;
        if (document.querySelector('[role="dialog"]')) return;
        const touch = event.touches[0];
        startY.current = touch.clientY;
        startX.current = touch.clientX;
        triggeredHaptic.current = false;
      }}
      onTouchMove={(event) => {
        if (startY.current === null || startX.current === null || refreshing) return;
        if (window.scrollY > 2) {
          startY.current = null;
          setPullDistance(0);
          return;
        }
        const touch = event.touches[0];
        const dy = touch.clientY - startY.current;
        const dx = Math.abs(touch.clientX - startX.current);
        if (dy <= 8 || dx > dy) {
          setPullDistance(0);
          return;
        }
        const damped = Math.min(96, dy * 0.45);
        setPullDistance(damped);
        if (damped >= threshold && !triggeredHaptic.current) {
          triggeredHaptic.current = true;
          void hapticImpact('light');
        }
      }}
      onTouchEnd={() => {
        if (pullDistance >= threshold && !refreshing) {
          setRefreshing(true);
          setPullDistance(48);
          void hapticImpact('medium');
          void client.invalidateQueries().finally(() => {
            setTimeout(() => {
              setRefreshing(false);
              setPullDistance(0);
            }, 450);
          });
        } else {
          setPullDistance(0);
        }
        startY.current = null;
        startX.current = null;
      }}
    >
      {(pullDistance > 6 || refreshing) && (
        <div
          className="pull-indicator glass"
          style={{ transform: `translate(-50%, ${Math.max(8, pullDistance - 24)}px)` }}
          role="status"
        >
          <RefreshCw size={15} className={refreshing ? 'spin' : undefined} aria-hidden="true" />
          <span>
            {refreshing
              ? 'Refreshing…'
              : pullDistance >= threshold
                ? 'Release to refresh'
                : 'Pull to refresh'}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}

const mobileTabs = [
  { to: '/', label: 'Home', Icon: Home, end: true },
  { to: '/projects', label: 'Projects', Icon: FolderGit2, end: false },
  { to: '/blog', label: 'Blog', Icon: BookOpen, end: false },
  { to: '/resume', label: 'Resume', Icon: FileText, end: false },
  { to: '/contact', label: 'Contact', Icon: Mail, end: false },
];

export function MobileBottomNav() {
  return (
    <nav className="mobile-bottom-nav glass" aria-label="Bottom navigation">
      {mobileTabs.map(({ to, label, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => {
            void hapticSelection();
          }}
        >
          <Icon size={19} aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
