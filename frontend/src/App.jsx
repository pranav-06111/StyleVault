import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { PlaceholderPage } from './pages/PlaceholderPage.jsx';
import { ShowcasePage } from './pages/ShowcasePage.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        {/* Public Routes */}
        <Route
          path="/"
          element={
            <PlaceholderPage
              eyebrow="STYLEVAULT · ARCHIVE 01"
              title="YOUR WARDROBE. YOUR RULES."
              description="Editorial landing page will be implemented in Phase 9.2."
            />
          }
        />
        <Route
          path="/login"
          element={
            <PlaceholderPage
              eyebrow="AUTHENTICATION"
              title="WELCOME BACK."
              description="Login screen will be implemented in Phase 9.3."
            />
          }
        />
        <Route
          path="/register"
          element={
            <PlaceholderPage
              eyebrow="NEW VAULT"
              title="MAKE STYLE YOUR OWN."
              description="Registration screen will be implemented in Phase 9.3."
            />
          }
        />

        {/* Development-only Design System Showcase */}
        {import.meta.env.DEV ? <Route path="/__showcase" element={<ShowcasePage />} /> : null}

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route
            path="/dashboard"
            element={
              <PlaceholderPage
                eyebrow="OVERVIEW"
                title="PERSONAL DASHBOARD"
                description="Personal dashboard will be implemented in Phase 9.4."
              />
            }
          />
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
