# StyleVault Frontend

Contemporary editorial fashion minimalism frontend for **StyleVault**, built with React, Vite, Tailwind CSS, React Router, TanStack Query, and Axios.

## Technology Stack

- **React 19** + **Vite** (JavaScript, ES modules)
- **Tailwind CSS v3** configured with Stitch-exported design tokens
- **React Router** (`react-router-dom`) for public and protected routes
- **TanStack Query** (`@tanstack/react-query`) for server state
- **Axios** (`axios`) with credentialed HttpOnly cookie requests and CSRF header forwarding
- **Vitest** + **React Testing Library** + **ESLint**

## Setup & Scripts

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies and run the dev server:
   ```bash
   npm install
   npm run dev
   ```

Available scripts:
- `npm run dev` — Start Vite development server on `http://localhost:5173`
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally
- `npm run lint` — Run ESLint across the frontend
- `npm test` — Run Vitest unit and component tests

## Environment Variables

Only public, non-sensitive variables prefixed with `VITE_` belong in `frontend/.env`:

- `VITE_API_BASE_URL` — Backend API base URL (default: `http://localhost:5000/api/v1`)

Never place database URLs, JWT secrets, or Cloudinary API secrets in frontend environment variables.

## Architecture

- `src/styles/` — Stitch-exported CSS variables (`tokens.css`) and Tailwind global base styles (`globals.css`)
- `src/components/ui/` — Reusable monochromatic editorial UI primitives (`Button`, `IconButton`, `Input`, `Textarea`, `Select`, `Checkbox`, `Label`, `Card`, `Modal`, `Spinner`, `Skeleton`, `EmptyState`, `ErrorState`, `Toast`)
- `src/components/layout/` — `AnnouncementBar`, 3-zone `AppHeader`, `AppFooter`, `AppShell`
- `src/context/` — `AuthContext` backed by `GET /api/v1/auth/me` (HttpOnly cookies, no `localStorage` tokens)
- `src/routes/` — `ProtectedRoute` guard
- `src/services/` — `apiClient.js` (credentialed Axios + single-flight refresh + CSRF header) and `queryClient.js`
- `src/pages/` — Placeholder pages for upcoming phases, `NotFoundPage`, and dev-only `ShowcasePage` (`/__showcase`)

## Design Tokens & Stitch Visual Fidelity Workflow

All visual tokens in `tailwind.config.js` and `src/styles/tokens.css` are derived directly from `design/stitch-export/`.

- **Palette:** `#E5E5E5` (`primary-bg`), `#F5F5F5` (`secondary-bg`), `#0A0A0A` (`primary-text` / `dark-surface`), `#666666` (`secondary-text`), `#FFFFFF` (`white`), `#EAEAEA` (`surface-card`), `#D4D4D4` (`border-subtle`), `#262626` (`border-dark`).
- **Typography:** `Red Hat Text` (display/headlines), `Instrument Sans` (UI/body/labels), `Red Hat Mono` (archival counts/mono labels).
- **Geometry:** Strictly `0px` border radius, zero drop shadows, flat tonal alternation, and `1px` hairline dividers.
- **Visual Verification:** Each future screen phase renders against its corresponding Stitch `code.html` / `screen.jpeg` reference at desktop and mobile viewports before acceptance.

## Asset Licensing, Stitch MCP Recovery & Known Limitations

- **Original Stitch Reference:** Project `17777774332204512032` (`StyleVault Editorial Landing Page`), Screen `node_4112249685890696860` (`STYLEVAULT — Desktop Landing`, `1280×2283`). Raw Stitch exports remain ignored locally under `design/stitch-export/`.
- **Google Stitch MCP Asset Recovery Workflow:** Because the raw HTML `lh3.googleusercontent.com/aida/...` URLs are session-gated outside an authenticated Google session, the 9 original Stitch-generated photographs (`hero_model.png`, `showcase_wardrobe.jpg`, `showcase_studio.jpg`, `showcase_lookbook.jpg`, `campaign_model.jpg`, `garment_trench.jpg`, `garment_trouser.jpg`, `garment_knit.jpg`, `garment_bag.jpg`) were recovered from the Stitch MCP `download_file` HTML export, verified via PNG/JPEG magic bytes and pixel dimensions, and stored permanently in `frontend/src/assets/editorial/` for portable fresh-clone builds and deployments.
- **Visual Fidelity & Responsive Adjustments:** `LandingPage` (`src/pages/LandingPage.jsx`) and `src/features/landing/` reproduce the 7-band Stitch structure, `contrast-115` filter, `LandingFooter`, and `bookmark` → `#saved-count` interaction. Responsive adjustments include a mobile navigation drawer (`< md`) and `display-xl-mobile` scaling. The React page was visually reviewed and approved in the browser by the project owner; automated pixel-diff screenshots via Chrome DevTools MCP were unavailable in this environment (`DevToolsActivePort` not active).
- **Editorial Sample Data vs. V1 Scope:** The four garments and `WORN ×` labels in `The Daily Rotation` are static editorial showcase copy from the Stitch reference; live wear-count analytics remain deferred to V2.
- **Phase 9.3 Authentication Pages (`LoginPage`, `RegisterPage`):**
  - **Stitch References:** Project `17777774332204512032`, Screen `node_17081854392286971167` (`STYLEVAULT — Login`, `1280×1024`) and Screen `node_5635173008944069763` (`STYLEVAULT — Create Account`, `1280×1024`).
  - **Recovered Photography:** `login_editorial_1.jpg` (`896×1200`) and `register_editorial_1.jpg` (`896×1200`) extracted from Stitch MCP `download_file` HTML and stored in `src/assets/auth/`.
  - **API & Session Strategy:** Integrated with `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/refresh`, and `POST /api/v1/auth/logout` using HttpOnly cookies (`withCredentials: true`), single-flight refresh rotation, `X-CSRF-Token` forwarding, and `getSafeRedirectPath()` open-redirect protection.
  - **V1 Deviations / Limitations:** `FORGOT?` displays an honest V1 notice (self-service password reset is deferred to V2); `Terms of Service` and `Privacy Policy` display inline archive privacy notices; password validation accepts both `12+` char passphrases and `8+` chars with uppercase + number (max `72` UTF-8 bytes) to match `backend/src/validators/auth.validator.js`, and the requirements indicator highlights dynamically for both options.
- **Phase 9.4 Personal Dashboard (`DashboardPage`, `/dashboard`):**
  - **Stitch Reference:** Project `17777774332204512032`, Screen `node_9103578068967392337` (`STYLEVAULT — Personal Dashboard`, `1280×3112`).
  - **Recovered Photography:** `garment_shirt.jpg` (`896×1200`), `garment_dress.jpg` (`896×1200`), and `garment_saree.jpg` (`896×1200`) recovered from Stitch MCP `download_file` HTML into `src/assets/dashboard/`, alongside existing `src/assets/editorial/` assets (`garment_trench.jpg`, `garment_trouser.jpg`, `garment_knit.jpg`, `garment_bag.jpg`).
  - **Architecture & Reusable Components:** Built in `src/features/dashboard/` (`DashboardWelcomeHeader`, `FeaturedOutfitSection`, `RecentClothingSection`, `FavouriteClothingSection`, `RecentOutfitsSection`, `DashboardLoadingState`, `DashboardContent`) using shared [GarmentCard.jsx](src/components/wardrobe/GarmentCard.jsx) and [OutfitCollagePreview.jsx](src/components/outfit/OutfitCollagePreview.jsx) (renders saved canvas `posX`, `posY`, `widthPct`, `zIndex` percentages proportionally with graceful image error fallbacks).
  - **API & TanStack Query Cache Isolation:** Connects to `GET /api/v1/dashboard` and `PATCH /api/v1/clothing/:id` (favourite toggle) via `useDashboard()` keyed by `['dashboard', user.id]`, gated on initialized authentication, with automatic non-auth cache clearing on logout via `AuthContext`.
  - **Backend Reliability & Auth Error Feedback:** Default `DB_CONNECTION_TIMEOUT_MS` raised to `15000` in `backend/src/config/env.js` to accommodate Neon cold starts, `withTransaction` / `mapDatabaseError` in `backend/src/config/db.js` map transient connection/timeout errors to `503 DATABASE_UNAVAILABLE`, and `LoginPage` / `RegisterPage` display clear service-unavailable/error messages instead of generic unexpected errors.
  - **Real Data vs. Dev Visual Preview:** `/dashboard` renders exclusively the authenticated user's real wardrobe stats, category breakdown, Cloudinary garment URLs, and saved outfit collages. A dev-only visual comparison route (`/__dashboard-preview`, gated by `import.meta.env.DEV` and excluded from production builds) renders local Stitch assets without exposing mock data on production routes.
  - **Testing & Remaining Limitations:** Covered by `tests/dashboard.test.jsx` and `tests/auth.test.jsx`. Screens for Add Clothing, Outfit Studio, Personal Lookbook, and Profile & Settings remain routed placeholders for Phases 9.6–9.8.
- **Phase 9.5 My Wardrobe (`WardrobePage`, `/wardrobe`):**
  - **Stitch Reference:** Project `17777774332204512032`, Screen `node_4822385640958775025` (`STYLEVAULT — My Wardrobe`, `1280×1478`).
  - **Recovered Photography:** `garment_jacket.jpg`, `garment_skirt.jpg`, and `garment_sneakers.jpg` (`896×1200` each) recovered from Stitch MCP `download_file` HTML into `src/assets/wardrobe/`, alongside reused assets from `src/assets/dashboard/` and `src/assets/editorial/`.
  - **API & TanStack Query Architecture:** Connects to `GET /api/v1/clothing`, `GET /api/v1/clothing/:id`, `PATCH /api/v1/clothing/:id`, and `DELETE /api/v1/clothing/:id` with URL-synced filters (`useWardrobeFilters`, 300ms debounced search, `category`, `color`, `fit`, `season`, `favourite`, `sort`, `page`) and user-scoped query keys (`['clothing', user.id, filters]`, `['clothing-detail', user.id, id]`).
  - **Optimistic Favourite & Deletion Behaviour:** `useToggleClothingFavourite` updates list and detail caches optimistically, rolls back on error, and invalidates `['clothing', user.id]` + `['dashboard', user.id]`. `DeleteClothingDialog` enforces confirmation and surfaces `409 CLOTHING_IN_USE` errors when a garment belongs to saved outfits.
  - **Dev Preview & V1 Limitations:** `/__wardrobe-preview` (gated by `import.meta.env.DEV`) renders local Stitch assets only. The Stitch `SORT: MOST WORN` option is disabled (`(V2)`) and `WORN` counts are omitted since wear-count tracking is deferred to V2.

### Phase 9.6 — Add & Edit Clothing (`/wardrobe/new`, `/wardrobe/:id/edit`)
- **Stitch Fidelity & Asset Provenance:** Converted `STYLEVAULT — Add Clothing` (Project `17777774332204512032`, Screen `node_5152846428559796602`, 1280×1562) into `ClothingForm`, `ClothingImageUpload`, `ClothingDetailsFields`, `ClothingTagsInput`, and `ClothingFormActions`. The embedded Stitch preview photograph (`garment_trench.jpg`, SHA-256 `85decca5...`) matched `frontend/src/assets/editorial/garment_trench.jpg` and was reused without duplication.
- **Image Upload & Preview:** Supports drag-and-drop, click-to-browse, keyboard activation (`Enter`/`Space`), local `URL.createObjectURL` previews with automatic `URL.revokeObjectURL` cleanup on replace/remove/unmount, and honest upload progress/loading states.
- **Backend-Aligned Validation:** Enforces JPEG/PNG/WebP MIME types, `5 MB` max file size (`MAX_IMAGE_SIZE_MB=5` in `backend/src/config/env.js`), `10000×10000px` max dimensions, and `40 MP` max resolution (`backend/src/utils/imageValidation.js`), plus exact backend enum values for `category`, `fit` (all 7 options including `slim` and `regular`), `season`, and `gender` (`SILHOUETTE`).
- **Multipart Create & Dual-Mode Edit:** `AddClothingPage` (`POST /api/v1/clothing`) submits `FormData` with the required `image` file and normalized metadata (`tags` serialized as JSON). `EditClothingPage` (`GET /api/v1/clothing/:id`, `PATCH /api/v1/clothing/:id`) prepopulates existing fields and signed Cloudinary URL, sends sparse JSON for metadata-only edits (preserving the existing image), and sends `FormData` only when replacing the photograph.
- **Cloudinary Lifecycle & Cache Sync:** Images remain private `authenticated` Cloudinary assets accessed via short-lived signed URLs; image replacement relies on backend transaction + `mediaCleanup.worker.js` for old asset cleanup. Mutations invalidate `['clothing', userId]`, `['clothing-detail', userId, id]`, `['dashboard', userId]`, and `['outfits', userId]`.
- **Testing & Dev Preview:** Covered by `frontend/tests/clothingEditor.test.jsx` (`npm test`). Development-only populated preview is available at `/__clothing-editor-preview` (`import.meta.env.DEV` only).
- **V1 Limitations:** Stitch displayed `MAX 10 MB` and 5 fit options; frontend aligns to the real V1 backend (`5 MB`, 7 fit options) and adds an optional custom colour input alongside the 5 Stitch colour swatches so any colour string (1–50 chars) can be saved.

### Phase 9.7 — Outfit Studio (`/studio`, `/studio/:id/edit`)
- **Stitch Fidelity & Asset Provenance:** Converted `STYLEVAULT — Outfit Studio` (Project `17777774332204512032`, Screen `node_16728766651318565576`, `1280×1553`) into `StudioHeader`, `StudioWardrobePanel`, `StudioGarmentCard`, `OutfitCanvas`, `OutfitCanvasItem`, `CanvasToolbar`, `OutfitMetadataFields`, `StudioActions`, and `OutfitStudioWorkspace`. All 9 embedded Stitch garment photographs matched existing tracked assets (`garment_trench.jpg`, `garment_shirt.jpg`, `garment_trouser.jpg`, `garment_knit.jpg`, `garment_jacket.jpg`, `garment_dress.jpg`, `garment_skirt.jpg`, `garment_sneakers.jpg`, `garment_bag.jpg`) by SHA-256 hash and were reused without duplication.
- **Wardrobe Selector Integration:** `useStudioWardrobe` fetches the authenticated user's real wardrobe via `GET /api/v1/clothing` (`limit: 8` per page) with 300ms debounced search, category tabs, favourites filter, pagination, loading skeletons, empty-wardrobe `+ ADD CLOTHING` CTA, and retry handling.
- **Interactive Canvas & Normalized Geometry:** `canvasGeometry.js` converts pointer movement and element positions into normalized percentage coordinates (`posX: 0–100`, `posY: 0–100`, `widthPct: 12–85`, `zIndex: 0–1000`, max `12` unique garments). Supports pointer drag, corner resize (preserving `aspect-[3/4]`), layer controls (`BACK`, `DOWN`, `UP`, `FRONT`), keyboard nudging/resizing/layering/removal, `REARRANGE`, `RESET`, and `CLEAR CANVAS` confirmation.
- **Shared Collage Rendering:** `OutfitCollagePreview.jsx` and `OutfitCanvasItem.jsx` share `getCollageItemStyle()` and `aspect-[3/4]` geometry so saved compositions render identically across Studio, Personal Dashboard, and upcoming Lookbook previews.
- **Create & Edit Outfit APIs:** `OutfitStudioPage` (`POST /api/v1/outfits`) creates outfits transactionally and transitions into `/studio/:id/edit` (also supporting `/studio?outfitId=<id>` links from the Dashboard). `EditOutfitPage` (`GET /api/v1/outfits/:id`, `PATCH /api/v1/outfits/:id`) hydrates saved layout and metadata once, omits `items` on metadata-only edits to preserve layout, and updates `items` when canvas geometry changes.
- **Cache Sync & Unsaved Changes:** `useOutfits.js` scopes caches by `['outfits', userId, filters]` and `['outfit-detail', userId, outfitId]`, invalidates `['outfits', userId]` and `['dashboard', userId]` on mutations, and `useOutfitEditor` tracks dirty state (`beforeunload` + reset confirmation) without letting background refetches overwrite drafts.
- **Testing & Dev Preview:** Covered by `frontend/tests/outfitStudio.test.jsx` (`npm test`). Development-only populated preview is available at `/__studio-preview` (`import.meta.env.DEV` only).
- **V1 Limitations:** Personal Lookbook (`/lookbook`) belongs to Phase 9.8, so saving a new outfit keeps the user in `/studio/:id/edit` rather than redirecting to a placeholder. User-uploaded garment photographs retain their original backgrounds (automatic background removal is deferred beyond V1), and rotation/undo-redo history are deferred since the backend persists `{ clothingItemId, posX, posY, widthPct, zIndex }`.

### Phase 9.8 — Personal Lookbook (`/lookbook`)
- **Stitch Fidelity & Asset Provenance:** Converted `STYLEVAULT — Personal Lookbook` (Project `17777774332204512032`, Screen `node_16270679943365254808`, `1280×1854`) into `LookbookHeader`, `LookbookFilterBar`, `LookbookGrid`, `LookbookPagination`, `LookbookLoadingState`, `OutfitCard`, `OutfitDetailModal`, `DeleteOutfitDialog`, and `LookbookContent`. All 17 embedded Stitch photographs matched existing tracked assets by SHA-256 hash and were reused without duplication.
- **Outfit API & Shared Collage Rendering:** Integrates `GET /api/v1/outfits`, `GET /api/v1/outfits/:id`, `PATCH /api/v1/outfits/:id`, and `DELETE /api/v1/outfits/:id` via `outfitService.js` and `useOutfits.js`. `OutfitCard` and `OutfitDetailModal` reuse `OutfitCollagePreview` (`getCollageItemStyle()` + `aspect-[3/4]`) so saved compositions render identically across Lookbook, Studio, and Dashboard.
- **Search, Filters, Sorting & Pagination:** `useLookbookFilters` syncs `search` (300ms debounced), `occasion` tabs, `season`, `favourite`, `sort` (`newest`, `oldest`, `name_asc`, `most_pieces`), and `page` (`limit: 9`) with URL search parameters, resetting `page` to `1` on filter changes.
- **Favourite & Deletion Behaviour:** `useToggleOutfitFavourite` updates list and detail caches optimistically via metadata-only `PATCH` (omitting `items` to preserve canvas layout) and rolls back on error. `DeleteOutfitDialog` confirms deletion, explains that wardrobe garments remain untouched, and steps back a page when deleting the last item on `page > 1`.
- **Studio Loop & Cache Sync:** Saving in `OutfitStudioPage` (`/studio`) or `EditOutfitPage` (`/studio/:id/edit`) now navigates to `/lookbook` and invalidates `['outfits', userId]`, `['outfit-detail', userId, id]`, and `['dashboard', userId]`.
- **Testing & Dev Preview:** Covered by `frontend/tests/lookbook.test.jsx` (`npm test`). Development-only populated preview is available at `/__lookbook-preview` (`import.meta.env.DEV` only).
- **V1 Limitations:** Stitch tabs display the 5 primary Stitch occasions (`Casual`, `Formal`, `Streetwear`, `Occasionwear`, `Ethnic Wear`) plus `All Looks` and `Favourites` (while URL params support all backend occasions). Wear counts and calendar usage remain deferred to V2. Route-based code splitting and chunk-size optimization (for the `> 500 kB` Vite bundle advisory) are deferred to Phase 9.10 (Final Frontend Hardening).

## Phase 9.9 — Profile & Settings

- **Architecture:** Implemented at `/settings` (with `/profile` redirecting to `/settings`) using `ProfilePage.jsx` and modular components under `frontend/src/features/profile/` (`ProfileHeader.jsx`, `ProfileDetailsForm.jsx`, `PasswordChangeForm.jsx`, `PrivacySettingsSection.jsx`, `ProfileLoadingState.jsx`, `ProfileContent.jsx`, `profileService.js`, `useProfile.js`, `profileValidation.js`).
- **Original Stitch Design & Capability Audit:** Faithfully matches Google Stitch screen `node_5304336140435769630` (`STYLEVAULT — Profile & Settings`, Project `17777774332204512032`, `1280×1242`) with monochrome editorial styling, zero-radius hairline geometry, Red Hat Text / Instrument Sans / Red Hat Mono typography, and Material Symbols Outlined icons. No embedded photographic assets were present in the Stitch screen.
  - **Supported V1 operations:** Viewing account details (`GET /api/v1/auth/me`), updating display name (`PATCH /api/v1/users/me`), updating email address with current password verification (`PATCH /api/v1/users/me`), changing password (`PATCH /api/v1/users/me/password`), and signing out (`POST /api/v1/auth/logout`).
  - **Deferred V2 capabilities:** Data export and account deletion are not implemented in the V1 backend and are honestly marked `UNAVAILABLE IN V1` without fake local persistence or simulated success messages.
- **Profile, Email & Password Security:**
  - `profileValidation.js` mirrors backend Zod schemas (`updateProfileSchema`, `changePasswordSchema`): display name `1–100` chars, valid email up to `255` chars (requiring `currentPassword` when email changes), and password policy (`>= 8` chars with uppercase + number OR `>= 12`-char passphrase, max `72` UTF-8 bytes).
  - **Email & Session Revocation Guarantees:** Email updates require current-password verification and database uniqueness enforcement (there is no external email-verification delivery flow in V1). Email changes and password changes revoke *other* active sessions' refresh tokens in PostgreSQL via `revokeOtherUserSessions`, while the current session remains active (with a newly signed access token on email change). Existing short-lived access tokens for revoked sessions expire naturally according to their JWT TTL rather than being immediately blocklisted. Password form inputs are cleared on success.
- **Cache Synchronization:** `useUpdateProfile` updates `AuthContext` (`setUser`) and invalidates `['auth', 'me']` and `['dashboard', user.id]`. Logout clears private query cache data.
- **Development-Only Preview:** Isolated preview available at `/__profile-preview` (gated behind `import.meta.env.DEV` and excluded from production builds). Uses `profilePreviewFixture.js` without mutating real account data.
- **Testing:** `frontend/tests/profile.test.jsx` adds 8 Vitest tests covering loading/auth states, profile validation, email-change current-password enforcement, password policy validation, server error handling, and unavailable V2 controls. Run with `npm test` inside `frontend/`.
- **V1 Limitations:** Account data export and permanent account deletion are deferred to V2. External email-verification delivery is not implemented in V1. Profile avatar upload and style/notification preference toggles are not part of the V1 schema.

## Phase 9.10 — Final Frontend Hardening

- **Route-Based Code Splitting (`App.jsx` & `lazyRoute.js`):** All secondary, authenticated, and dev-only preview routes are lazy-loaded with `React.lazy` + `Suspense` and a single-retry wrapper (`lazyRoute.js`). Main entry JavaScript decreased from `565.77 kB` (`160.59 kB` gzip) to `383.76 kB` (`121.81 kB` gzip) with zero Vite `> 500 kB` chunk warnings, and all 7 `/__*-preview` routes and fixture modules are excluded from the production bundle.
- **Global & Route Error Boundaries (`ErrorBoundary.jsx`):** Monochrome editorial fallback catches runtime errors and dynamic chunk-load failures without exposing stack traces in production and provides `TRY AGAIN`, `RELOAD PAGE`, and `BACK TO HOMEPAGE` recovery actions.
- **Auth & Cache Race Hardening (`AuthContext.jsx`):** `clearAuthenticatedUser` cancels in-flight private and auth queries before clearing non-auth cache entries, and `logout` deduplicates concurrent clicks.
- **Accessibility & Responsive Polish:** Added a keyboard-accessible `Skip to main content` link (`#main-content`) in `AppShell.jsx`, moved authenticated `SAVED` and `SETTINGS` links into the mobile drawer on `< sm` viewports in `AppHeader.jsx` to prevent narrow-viewport header overflow, added `@media (prefers-reduced-motion: reduce)` in `globals.css`, and added `fetchPriority="high"` / `loading="lazy"` / `decoding="async"` on landing editorial imagery.
- **Testing & Verification:** Covered by `frontend/tests/hardening.test.jsx` (`81/81` frontend tests passing across 12 files). See [docs/FRONTEND_VERIFICATION.md](../docs/FRONTEND_VERIFICATION.md) and [docs/DEPLOYMENT_CHECKLIST.md](../docs/DEPLOYMENT_CHECKLIST.md).
