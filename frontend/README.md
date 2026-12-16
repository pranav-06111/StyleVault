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

## Asset Licensing & Known Limitations

- Original Google Stitch exports remain ignored locally under `design/stitch-export/` and are not redistributed.
- **Phase 9.2 Editorial Landing Page**: Implemented in `src/pages/LandingPage.jsx` and `src/features/landing/` (`LandingHeader`, `LandingHero`, `FeatureShowcaseStrip`, `EditorialCampaignSection`, `CapabilitiesStrip`, `DailyRotationSection`), using project-owned monochromatic editorial SVG assets in `src/assets/editorial/` to preserve Stitch's aspect ratios and composition without redistributing unverified external photography.
- Screens for Auth, Dashboard, Wardrobe, Add Clothing, Outfit Studio, Lookbook, and Profile Settings are routed placeholders and will be implemented in Phases 9.3–9.8.
