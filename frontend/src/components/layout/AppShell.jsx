import { Outlet } from 'react-router-dom';
import { AnnouncementBar } from './AnnouncementBar.jsx';
import { AppFooter } from './AppFooter.jsx';
import { AppHeader } from './AppHeader.jsx';

export function AppShell() {
  return (
    <div className="min-h-screen flex flex-col bg-primary-bg text-primary-text">
      <AnnouncementBar />
      <AppHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <AppFooter />
    </div>
  );
}
