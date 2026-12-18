import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { DashboardPreviewPage } from './pages/DashboardPreviewPage.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { PlaceholderPage } from './pages/PlaceholderPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { ShowcasePage } from './pages/ShowcasePage.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';

export default function App() {
  return (
    <Routes>
      {/* Stitch-faithful Editorial Landing Page */}
      <Route path="/" element={<LandingPage />} />

      {/* Stitch-faithful Split-Screen Authentication Pages */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<AppShell />}>

        {/* Development-only Design System Showcase & Dashboard Preview */}
        {import.meta.env.DEV ? <Route path="/__showcase" element={<ShowcasePage />} /> : null}
        {import.meta.env.DEV ? (
          <Route path="/__dashboard-preview" element={<DashboardPreviewPage />} />
        ) : null}

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route
            path="/wardrobe"
            element={
              <PlaceholderPage
                eyebrow="ARCHIVE"
                title="MY WARDROBE"
                description="Wardrobe gallery will be implemented in Phase 9.5."
              />
            }
          />
          <Route
            path="/wardrobe/new"
            element={
              <PlaceholderPage
                eyebrow="CATALOG"
                title="ADD CLOTHING"
                description="Garment upload screen will be implemented in Phase 9.5."
              />
            }
          />
          <Route
            path="/studio"
            element={
              <PlaceholderPage
                eyebrow="COMPOSITION WORKSPACE · 01"
                title="OUTFIT STUDIO"
                description="Outfit Studio will be implemented in Phase 9.6."
              />
            }
          />
          <Route
            path="/lookbook"
            element={
              <PlaceholderPage
                eyebrow="SAVED LOOKS"
                title="PERSONAL LOOKBOOK"
                description="Personal Lookbook will be implemented in Phase 9.7."
              />
            }
          />
          <Route
            path="/settings"
            element={
              <PlaceholderPage
                eyebrow="ACCOUNT"
                title="PROFILE & SETTINGS"
                description="Profile & Settings will be implemented in Phase 9.8."
              />
            }
          />
        </Route>

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
