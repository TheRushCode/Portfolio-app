import React, { Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Link,
  Outlet,
  useLocation,
  useNavigate,
  Navigate,
} from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Dialog from '@radix-ui/react-dialog';
import { Toaster } from 'sonner';
import { Menu, X, Sun, Moon, Code2, ArrowUpRight, Shield } from 'lucide-react';
import {
  Home,
  About,
  Listing,
  Details,
  Services,
  Resume,
  Contact,
  Privacy,
  NotFound,
} from './public';
import { AuthPage, AdminGuard } from './auth';
import { useTheme } from './store';
import { api } from './api';
import { useContent } from './hooks';
import { Button } from './components/ui/button';
import { MobileBottomNav, OfflineBanner, PullToRefresh } from './mobile/components';
import { openExternalUrl } from './mobile/files';
import { hapticImpact } from './mobile/haptics';
import { initMobileAppLifecycle, syncStatusBar } from './mobile/lifecycle';
import { isNativePlatform } from './mobile/platform';
import './styles/globals.css';

const admin = () => import('./admin/pages');
const AdminLayout = lazy(() => admin().then((module) => ({ default: module.AdminLayout })));
const Dashboard = lazy(() => admin().then((module) => ({ default: module.Dashboard })));
const ContentManager = lazy(() => admin().then((module) => ({ default: module.ContentManager })));
const Messages = lazy(() => admin().then((module) => ({ default: module.Messages })));
const MediaLibrary = lazy(() => admin().then((module) => ({ default: module.MediaLibrary })));
const AnalyticsPage = lazy(() => admin().then((module) => ({ default: module.AnalyticsPage })));
const AuditPage = lazy(() => admin().then((module) => ({ default: module.AuditPage })));
const SecurityPage = lazy(() => admin().then((module) => ({ default: module.SecurityPage })));

const links = [
  ['/', 'Home'],
  ['/about', 'About'],
  ['/projects', 'Projects'],
  ['/services', 'Services'],
  ['/blog', 'Blog'],
  ['/resume', 'Resume'],
  ['/contact', 'Contact'],
];

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <Button
      className="icon-button"
      aria-label="Toggle color theme"
      onClick={() => {
        void hapticImpact('light');
        setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
      }}
    >
      {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
    </Button>
  );
}

function AppEffects() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const settings = useContent('settings');
  const preferences = settings.data?.items[0]?.data as
    { analyticsEnabled?: boolean; defaultTheme?: 'dark' | 'light' | 'system' } | undefined;
  const effectiveTheme = localStorage.getItem('theme') ? theme : preferences?.defaultTheme || theme;

  useEffect(() => {
    return initMobileAppLifecycle(navigate);
  }, [navigate]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved =
        effectiveTheme === 'system' ? (media.matches ? 'dark' : 'light') : effectiveTheme;
      document.documentElement.dataset.theme = resolved;
      void syncStatusBar(resolved);
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [effectiveTheme]);

  useEffect(() => {
    if (location.hash) {
      requestAnimationFrame(() =>
        document.getElementById(location.hash.slice(1))?.scrollIntoView(),
      );
    } else window.scrollTo(0, 0);
    if (
      preferences?.analyticsEnabled &&
      !location.pathname.startsWith('/admin') &&
      navigator.doNotTrack !== '1'
    )
      void api('/analytics', {
        method: 'POST',
        body: JSON.stringify({ path: location.pathname }),
      }).catch(() => {
        /* Optional aggregate telemetry never blocks navigation. */
      });
  }, [location.pathname, location.hash, preferences?.analyticsEnabled]);
  return null;
}

function Layout() {
  const [open, setOpen] = useState(false);
  const profile = useContent('profile').data?.items[0]?.data;
  const settings = useContent('settings').data?.items[0]?.data;
  const name = profile && 'name' in profile ? profile.name : 'Rushikesh Waghmare';
  const brand = settings && 'siteTitle' in settings ? settings.siteTitle : 'TheRushCode';
  const githubHref =
    profile && 'githubUrl' in profile && profile.githubUrl
      ? profile.githubUrl
      : 'https://github.com/TheRushCode';

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="site-header">
        <Link className="brand" to="/">
          <span className="brand-mark">&lt;/&gt;</span>
          {brand}
          <span className="brand-dot">.</span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.slice(1).map(([path, label]) => (
            <NavLink key={path} to={path}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          {profile && 'githubUrl' in profile && profile.githubUrl && (
            <a
              className="icon-link"
              href={githubHref}
              aria-label="GitHub profile"
              onClick={(event) => {
                if (isNativePlatform()) {
                  event.preventDefault();
                  void openExternalUrl(githubHref);
                }
              }}
            >
              <Code2 size={19} />
            </a>
          )}
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger asChild>
              <Button className="mobile-menu icon-button" aria-label="Open navigation">
                <Menu size={20} />
              </Button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="dialog-overlay" />
              <Dialog.Content className="dialog-content mobile-dialog">
                <Dialog.Title>Navigation</Dialog.Title>
                <Dialog.Description>Explore TheRushCode</Dialog.Description>
                <nav aria-label="Mobile navigation">
                  {links.map(([path, label]) => (
                    <NavLink key={path} to={path} onClick={() => setOpen(false)}>
                      {label}
                    </NavLink>
                  ))}
                  <NavLink to="/privacy" onClick={() => setOpen(false)}>
                    Privacy policy
                  </NavLink>
                  <NavLink
                    className="mobile-admin-link"
                    to="/admin/dashboard"
                    onClick={() => setOpen(false)}
                  >
                    <Shield size={16} aria-hidden="true" />
                    Admin CMS
                  </NavLink>
                </nav>
                <Dialog.Close asChild>
                  <Button aria-label="Close navigation">
                    <X size={18} />
                    Close
                  </Button>
                </Dialog.Close>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </header>
      <OfflineBanner />
      <PullToRefresh>
        <main id="main-content" className="public-main">
          <Outlet />
        </main>
      </PullToRefresh>
      <footer className="site-footer">
        <div>
          <Link className="brand" to="/">
            {brand}
            <span className="brand-dot">.</span>
          </Link>
          <p>Thoughtful software, built with purpose.</p>
        </div>
        <div>
          <Link to="/contact">
            Start a conversation <ArrowUpRight size={16} />
          </Link>
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/admin/dashboard">Admin CMS</Link>
          <span>
            © {new Date().getFullYear()} {name}
          </span>
        </div>
      </footer>
      <MobileBottomNav />
    </>
  );
}

function App() {
  return (
    <>
      <AppEffects />
      <Suspense
        fallback={
          <p className="loading-screen" role="status">
            Loading workspace…
          </p>
        }
      >
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="projects" element={<Listing />} />
            <Route path="projects/:slug" element={<Details />} />
            <Route path="services" element={<Services />} />
            <Route path="blog" element={<Listing blog />} />
            <Route path="blog/:slug" element={<Details blog />} />
            <Route path="resume" element={<Resume />} />
            <Route path="contact" element={<Contact />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="admin/login" element={<AuthPage />} />
          <Route path="admin/forgot-password" element={<AuthPage mode="forgot" />} />
          <Route path="admin/reset-password" element={<AuthPage mode="reset" />} />
          <Route element={<AdminGuard />}>
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="content/:kind" element={<ContentManager />} />
              <Route path="messages" element={<Messages />} />
              <Route path="media" element={<MediaLibrary />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="audit" element={<AuditPage />} />
              <Route path="security" element={<SecurityPage />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
      <Toaster richColors position={isNativePlatform() ? 'top-center' : 'bottom-right'} />
    </>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30000,
      gcTime: 1000 * 60 * 30,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
