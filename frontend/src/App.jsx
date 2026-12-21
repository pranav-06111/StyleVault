import { Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { ErrorBoundary } from './components/ui/ErrorBoundary.jsx';
import { Spinner } from './components/ui/Spinner.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import { lazyRoute } from './utils/lazyRoute.js';

const LoginPage = lazyRoute(() => import('./pages/LoginPage.jsx'), 'LoginPage');
const RegisterPage = lazyRoute(() => import('./pages/RegisterPage.jsx'), 'RegisterPage');
const DashboardPage = lazyRoute(() => import('./pages/DashboardPage.jsx'), 'DashboardPage');
const WardrobePage = lazyRoute(() => import('./pages/WardrobePage.jsx'), 'WardrobePage');
const AddClothingPage = lazyRoute(() => import('./pages/AddClothingPage.jsx'), 'AddClothingPage');
const EditClothingPage = lazyRoute(() => import('./pages/EditClothingPage.jsx'), 'EditClothingPage');
const OutfitStudioPage = lazyRoute(() => import('./pages/OutfitStudioPage.jsx'), 'OutfitStudioPage');
const EditOutfitPage = lazyRoute(() => import('./pages/EditOutfitPage.jsx'), 'EditOutfitPage');
const LookbookPage = lazyRoute(() => import('./pages/LookbookPage.jsx'), 'LookbookPage');
const ProfilePage = lazyRoute(() => import('./pages/ProfilePage.jsx'), 'ProfilePage');
const NotFoundPage = lazyRoute(() => import('./pages/NotFoundPage.jsx'), 'NotFoundPage');

const ShowcasePage = import.meta.env.DEV
  ? lazyRoute(() => import('./pages/ShowcasePage.jsx'), 'ShowcasePage')
  : null;
const DashboardPreviewPage = import.meta.env.DEV
  ? lazyRoute(() => import('./pages/DashboardPreviewPage.jsx'), 'DashboardPreviewPage')
  : null;
const WardrobePreviewPage = import.meta.env.DEV
  ? lazyRoute(() => import('./pages/WardrobePreviewPage.jsx'), 'WardrobePreviewPage')
  : null;
const ClothingEditorPreviewPage = import.meta.env.DEV
  ? lazyRoute(() => import('./pages/ClothingEditorPreviewPage.jsx'), 'ClothingEditorPreviewPage')
  : null;
const StudioPreviewPage = import.meta.env.DEV
  ? lazyRoute(() => import('./pages/StudioPreviewPage.jsx'), 'StudioPreviewPage')
  : null;
const LookbookPreviewPage = import.meta.env.DEV
  ? lazyRoute(() => import('./pages/LookbookPreviewPage.jsx'), 'LookbookPreviewPage')
  : null;
const ProfilePreviewPage = import.meta.env.DEV
  ? lazyRoute(() => import('./pages/ProfilePreviewPage.jsx'), 'ProfilePreviewPage')
  : null;

function RouteFallback() {
  return (
    <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-lg flex justify-center min-h-[320px] items-center">
      <Spinner label="LOADING VIEW..." />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Stitch-faithful Editorial Landing Page */}
          <Route path="/" element={<LandingPage />} />

          {/* Stitch-faithful Split-Screen Authentication Pages */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<AppShell />}>
            {/* Development-only Design System Showcase & Previews */}
            {import.meta.env.DEV && ShowcasePage ? (
              <Route path="/__showcase" element={<ShowcasePage />} />
            ) : null}
            {import.meta.env.DEV && DashboardPreviewPage ? (
              <Route path="/__dashboard-preview" element={<DashboardPreviewPage />} />
            ) : null}
            {import.meta.env.DEV && WardrobePreviewPage ? (
              <Route path="/__wardrobe-preview" element={<WardrobePreviewPage />} />
            ) : null}
            {import.meta.env.DEV && ClothingEditorPreviewPage ? (
              <Route path="/__clothing-editor-preview" element={<ClothingEditorPreviewPage />} />
            ) : null}
            {import.meta.env.DEV && StudioPreviewPage ? (
              <Route path="/__studio-preview" element={<StudioPreviewPage />} />
            ) : null}
            {import.meta.env.DEV && LookbookPreviewPage ? (
              <Route path="/__lookbook-preview" element={<LookbookPreviewPage />} />
            ) : null}
            {import.meta.env.DEV && ProfilePreviewPage ? (
              <Route path="/__profile-preview" element={<ProfilePreviewPage />} />
            ) : null}

            {/* Protected Routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/wardrobe" element={<WardrobePage />} />
              <Route path="/wardrobe/new" element={<AddClothingPage />} />
              <Route path="/wardrobe/:id/edit" element={<EditClothingPage />} />
              <Route path="/studio" element={<OutfitStudioPage />} />
              <Route path="/studio/:id/edit" element={<EditOutfitPage />} />
              <Route path="/lookbook" element={<LookbookPage />} />
              <Route path="/settings" element={<ProfilePage />} />
              <Route path="/profile" element={<Navigate to="/settings" replace />} />
            </Route>

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
