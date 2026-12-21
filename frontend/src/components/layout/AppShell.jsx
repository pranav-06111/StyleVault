import { Outlet } from 'react-router-dom';
import { AnnouncementBar } from './AnnouncementBar.jsx';
import { AppFooter } from './AppFooter.jsx';
import { AppHeader } from './AppHeader.jsx';

export function AppShell() {
  return (
    <div className="min-h-screen flex flex-col bg-primary-bg text-primary-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-dark-surface focus:text-white focus:px-gutter-md focus:py-gutter-sm focus:font-label focus:text-label-sm focus:uppercase focus:tracking-widest"
      >
        Skip to main content
      </a>
      <AnnouncementBar />
      <AppHeader />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <AppFooter />
    </div>
  );
}
