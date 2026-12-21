import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { AddClothingPage } from './pages/AddClothingPage.jsx';
import { ClothingEditorPreviewPage } from './pages/ClothingEditorPreviewPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { DashboardPreviewPage } from './pages/DashboardPreviewPage.jsx';
import { EditClothingPage } from './pages/EditClothingPage.jsx';
import { EditOutfitPage } from './pages/EditOutfitPage.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { LookbookPage } from './pages/LookbookPage.jsx';
import { LookbookPreviewPage } from './pages/LookbookPreviewPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { OutfitStudioPage } from './pages/OutfitStudioPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { ProfilePreviewPage } from './pages/ProfilePreviewPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { ShowcasePage } from './pages/ShowcasePage.jsx';
import { StudioPreviewPage } from './pages/StudioPreviewPage.jsx';
import { WardrobePage } from './pages/WardrobePage.jsx';
import { WardrobePreviewPage } from './pages/WardrobePreviewPage.jsx';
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
        {import.meta.env.DEV ? (
          <Route path="/__wardrobe-preview" element={<WardrobePreviewPage />} />
        ) : null}
        {import.meta.env.DEV ? (
          <Route path="/__clothing-editor-preview" element={<ClothingEditorPreviewPage />} />
        ) : null}
        {import.meta.env.DEV ? (
          <Route path="/__studio-preview" element={<StudioPreviewPage />} />
        ) : null}
        {import.meta.env.DEV ? (
          <Route path="/__lookbook-preview" element={<LookbookPreviewPage />} />
        ) : null}
        {import.meta.env.DEV ? (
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
  );
}
