# StyleVault — UI/UX Specification

**Version:** 1.0 | **Phase:** 3 — UI/UX Design  
**Source Exports:** `design/stitch-export/stitch_stylevault_editorial_landing_page (6)/stitch_stylevault_editorial_landing_page/`  
**Related Documents:** [PRD.md](./PRD.md) | [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) | [ARCHITECTURE.md](./ARCHITECTURE.md) | [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) | [API_SPECIFICATION.md](./API_SPECIFICATION.md)

---

## 1. Complete User Navigation Flow

```mermaid
flowchart TD
    Landing["1. Landing Page (/)"]
    Login["6. Login (/login)"]
    Register["7. Registration (/register)"]
    Dashboard["8. Personal Dashboard (/dashboard)"]
    Wardrobe["2. My Wardrobe (/wardrobe)"]
    AddClothing["4. Add Clothing (/wardrobe/new)"]
    Studio["3. Outfit Studio (/studio)"]
    Lookbook["5. Personal Lookbook (/lookbook)"]
    Profile["9. Profile & Settings (/settings)"]

    Landing -->|"CREATE YOUR VAULT"| Register
    Landing -->|"ACCOUNT / SIGN IN"| Login
    Landing -->|"Protected links redirect if unauthenticated"| Login

    Register -->|"Success (201)"| Dashboard
    Register -->|"SIGN IN"| Login
    Login -->|"Success (200)"| Dashboard
    Login -->|"CREATE AN ACCOUNT"| Register

    Dashboard -->|"MY WARDROBE / ALL PIECES"| Wardrobe
    Dashboard -->|"+ ADD CLOTHING"| AddClothing
    Dashboard -->|"CREATE OUTFIT / OPEN IN STUDIO"| Studio
    Dashboard -->|"LOOKBOOK / SAVED"| Lookbook
    Dashboard -->|"PROFILE / SETTINGS"| Profile

    Wardrobe -->|"+ ADD CLOTHING"| AddClothing
    AddClothing -->|"SAVE / CANCEL"| Wardrobe
    Studio -->|"SAVE TO LOOKBOOK"| Lookbook
    Lookbook -->|"+ CREATE OUTFIT / EDIT IN STUDIO"| Studio
    Profile -->|"LOG OUT (POST /auth/logout)"| Login
```

---

## 2. Screen-by-Screen Specifications

### 2.1 Landing Page (`stylevault_desktop_landing/code.html`)
- **Purpose:** Public editorial introduction to StyleVault's brand, value proposition, and core capabilities.
- **Layout:** Top announcement bar → 3-zone header (`WARDROBE`, `OUTFIT STUDIO`, `LOOKBOOK` | `STYLEVAULT` | search, account, saved icons) → Hero section (oversized `180px` `STYLEVAULT` wordmark layered behind full-body monochrome model + `STYLE WITH INTENT.` + CTAs) → 3-column dark showcase strip → Secondary campaign split (`MAKE MORE OF WHAT YOU OWN.`) → 4-column capabilities strip → 4-column `THE DAILY ROTATION` sample cards → Dark footer.
- **UI Components:** `AnnouncementBar`, `PublicHeader`, `HeroBanner`, `FeatureShowcaseStrip`, `CapabilitiesStrip`, `GarmentCard` (sample preview), `Footer`.
- **User Interactions:** Clicking `CREATE YOUR VAULT` navigates to `/register`; clicking `EXPLORE THE STUDIO` or protected nav links routes through auth if unauthenticated; clicking `ARCHIVE 01` smooth-scrolls to `#rotation`.
- **Required Backend APIs:** None (public static page; optional `GET /api/v1/auth/me` check to swap `Account` icon to `Dashboard` if already signed in).
- **States:** Static editorial content (no loading/empty states).
- **Mobile Responsive:** Feature strip stacks `3 → 1` col; capabilities strip wraps `4 → 2` cols; `display-xl` scales from `180px` to `32px`; footer stacks vertically.

---

### 2.2 My Wardrobe (`stylevault_my_wardrobe/code.html`)
- **Purpose:** Browse, search, filter, sort, favourite, edit, and delete the user's private clothing items (FR07, FR08).
- **Layout:** App shell header (`MY WARDROBE` active) → Page header (`X PIECES ARCHIVED`, `+ ADD CLOTHING` CTA) → Horizontal category tabs (`All Pieces`, `Tops`, `Bottoms`, `Outerwear`, `Dresses`, `Ethnic Wear`, `Footwear`, `Accessories`) → Search bar + Colour/Fit/Season/Sort dropdowns → 4-column `3:4` garment grid → Edit modal & Garment Detail modal → Footer.
- **UI Components:** `AppHeader`, `PageHeader`, `CategoryTabs`, `FilterBar` (search + selects), `GarmentCard`, `GarmentDetailModal`, `GarmentEditModal`, `EmptyState`.
- **User Interactions:** Switch category tabs, type search query, filter by colour/fit/season/favourites, sort (`recent`, `worn`, `alpha`), toggle favourite icon, click card to open `GarmentDetailModal` (edit or delete).
- **Navigation:** `+ ADD CLOTHING` → `/wardrobe/new`; header links → `/dashboard`, `/studio`, `/lookbook`, `/settings`.
- **Required Backend APIs:** `GET /api/v1/clothing` (with query params), `PATCH /api/v1/clothing/:id`, `DELETE /api/v1/clothing/:id`.
- **States:**
  - *Loading:* 8-card rectangular `#E5E5E5` skeleton grid.
  - *Empty:* Bordered `#E5E5E5` box (`NO PIECES MATCH THESE FILTERS` + `RESET FILTERS` or `+ ADD CLOTHING` if wardrobe is empty).
  - *Success:* Grid updates live with item count.
  - *Error:* Inline `1px` bordered error banner with retry action.
- **Mobile Responsive:** Grid collapses `4 → 2 (sm) → 1` col; filter dropdowns wrap cleanly; modals fit viewport with `p-gutter-lg`.

---

### 2.3 Outfit Studio (`stylevault_outfit_studio/code.html`)
- **Purpose:** Interactive workspace to select clothing items from the user's wardrobe, arrange them on a composition canvas, and save as an outfit (FR09–FR12).
- **Layout:** App shell header (`OUTFIT STUDIO` active) → Studio sub-header (`REARRANGE`, `RESET`) → 3-panel `12`-column workspace: Left (`3` cols: search, compact category chips, 2-col garment picker) | Centre (`6` cols: `#E5E5E5` drag-and-drop styling canvas with crosshair frame) | Right (`3` cols: `LOOK DETAILS` form with Title, Season, Occasion, active pieces list, Notes, `SAVE TO LOOKBOOK`, `CLEAR CANVAS`).
- **UI Components:** `AppHeader`, `WardrobePickerPanel`, `StylingCanvas` (draggable/selectable garment layers), `LookDetailsForm`, `SaveToast`.
- **User Interactions:** Click garments in left panel to add/remove from canvas; drag pieces on canvas to arrange using responsive percentage coordinates (`posX`, `posY`, `widthPct`, `zIndex`); click `REARRANGE` for auto-layout; fill Title/Season/Occasion/Notes and click `SAVE TO LOOKBOOK`.
- **Navigation:** After save, toast links or navigates to `/lookbook`; supports `?outfitId=:id` for editing an existing outfit.
- **Required Backend APIs:** `GET /api/v1/clothing`, `POST /api/v1/outfits`, `GET /api/v1/outfits/:id` & `PATCH /api/v1/outfits/:id` (when editing).
- **States:**
  - *Loading:* Skeleton picker grid + disabled save button.
  - *Empty:* `CANVAS EMPTY` prompt when 0 pieces selected; prompt to add clothing if wardrobe is empty.
  - *Success:* Inline `SAVED TO LOOKBOOK` banner.
  - *Error:* Inline validation/API error banner (e.g., missing title or 0 pieces).
- **Mobile Responsive:** 3-panel workspace stacks vertically (`1` col): Picker → Canvas → Look Details form.

---

### 2.4 Add Clothing (`stylevault_add_clothing/code.html`)
- **Purpose:** Upload a garment photograph and record clothing metadata (FR05, FR06).
- **Layout:** App shell header → Page header (`BACK TO MY WARDROBE`, `ADD CLOTHING`) → Two-column `12`-col layout: Left (`6` cols: `3:4` image preview with `REPLACE`/`REMOVE`, Ruixen-inspired dashed drag-and-drop upload zone, progress bar & validation feedback) | Right (`6` cols: `CLOTHING DETAILS` form with `MARK FAVOURITE`, Name, Category, Silhouette, visual Colour Swatches, Fit, Season, Brand, Personal Notes, Tags, `SAVE TO WARDROBE` / `CANCEL`).
- **UI Components:** `AppHeader`, `RuixenImageDropzone`, `ColourSwatchSelector`, `ClothingForm`, `SaveBanner`.
- **User Interactions:** Drag-and-drop or browse image file (`jpeg`, `png`, `webp`), preview/replace/remove image, select colour swatch (`role="radio"`), fill metadata, submit form.
- **Navigation:** `BACK TO MY WARDROBE` / `CANCEL` → `/wardrobe`; `VIEW WARDROBE` in success banner → `/wardrobe`.
- **Required Backend APIs:** `POST /api/v1/clothing` (`multipart/form-data`).
- **States:**
  - *Loading:* Progress bar animates during upload; submit button disabled.
  - *Empty:* Dropzone shown in place of preview when no image is selected.
  - *Success:* `PIECE SAVED TO YOUR WARDROBE ARCHIVE` banner with `VIEW WARDROBE` link.
  - *Error:* Inline mono error (`UNSUPPORTED FILE...` or API validation error).
- **Mobile Responsive:** Two-column form stacks `2 → 1` col; `Category/Silhouette` and `Fit/Season` pairs collapse to 1 column on `< sm`.

---

### 2.5 Personal Lookbook (`stylevault_personal_lookbook/code.html`)
- **Purpose:** View, search, filter by occasion/season/favourites, inspect, edit, and delete saved outfits (FR11, FR12, FR15).
- **Layout:** App shell header (`LOOKBOOK` active) → Page header (`X LOOKS ARCHIVED`, `+ CREATE OUTFIT`) → Occasion tabs (`All Looks`, `Casual`, `Formal`, `Streetwear`, `Occasionwear`, `Ethnic Wear`, `Favourites`) + Search, Season & Sort bar → 3-column collage card grid → Outfit Detail Preview modal (left: multi-garment composition; right: metadata, styling notes, included pieces list, `EDIT IN OUTFIT STUDIO`, `DELETE`).
- **UI Components:** `AppHeader`, `OccasionTabs`, `LookbookCard` (multi-garment collage), `OutfitDetailModal`, `EmptyState`.
- **User Interactions:** Filter by occasion/season/favourites, search looks or garment names, sort, open detail modal, delete outfit, or jump to Studio to edit.
- **Navigation:** `+ CREATE OUTFIT` / `EDIT IN OUTFIT STUDIO` → `/studio` (with `?outfitId=:id`).
- **Required Backend APIs:** `GET /api/v1/outfits`, `GET /api/v1/outfits/:id`, `DELETE /api/v1/outfits/:id`, `PATCH /api/v1/outfits/:id` (if toggling favourite).
- **States:** Loading skeleton collages, `NO LOOKS MATCH THESE FILTERS` empty state, inline error banner.
- **Mobile Responsive:** Grid collapses `3 → 2 (md) → 1` col; detail modal stacks composition above metadata.

---

### 2.6 Login (`stylevault_login/code.html`)
- **Purpose:** Authenticate returning users and establish an HTTP-only cookie session (FR02, FR04).
- **Layout:** Split 50/50 screen: Left (`6` cols: full-height monochrome editorial campaign photo + `STYLEVAULT · ARCHIVE 01` + dark caption strip) | Right (`6` cols: `BACK TO HOMEPAGE` + `STYLEVAULT` header, `WELCOME BACK.` form with Email, Password + visibility toggle, `FORGOT?` link, `SIGN IN` CTA, `CREATE AN ACCOUNT` link, minimal footer).
- **UI Components:** `AuthSplitLayout`, `ErrorBanner`, `PasswordInput` (with visibility toggle).
- **User Interactions:** Toggle password visibility, client-side email/password validation, submit credentials.
- **Navigation:** `BACK TO HOMEPAGE` → `/`; `CREATE AN ACCOUNT` → `/register`; on login success → `/dashboard`.
- **Required Backend APIs:** `POST /api/v1/auth/login`.
- **States:** Loading (`SIGNING IN...` disabled button), Error (`401` inline error banner `"Invalid email or password."`).
- **Mobile Responsive:** Split layout stacks vertically (`1` col); campaign aside sits above or collapses cleanly on small viewports.

---

### 2.7 Registration (`stylevault_create_account/code.html`)
- **Purpose:** Register a new user account and initialize a private wardrobe session (FR01, FR03).
- **Layout:** Split 50/50 screen matching Login: Left (`STYLEVAULT · NEW VAULT` campaign photo) | Right (`MAKE STYLE YOUR OWN.` form with Full Name, Email Address, Password with live 3-item checklist `8+ CHARS` / `1 UPPERCASE` / `1 NUMBER`, Confirm Password, `CREATE YOUR VAULT` CTA, `SIGN IN` link).
- **UI Components:** `AuthSplitLayout`, `ErrorBanner`, `PasswordRequirementsChecklist`, `PasswordInput`.
- **User Interactions:** Live password strength checklist updates on input, password visibility toggles, submit registration.
- **Navigation:** `SIGN IN` → `/login`; on `201 Created` → `/dashboard`.
- **Required Backend APIs:** `POST /api/v1/auth/register`.
- **States:** Loading disabled submit, Error (`409` duplicate email or `400` validation banner).
- **Mobile Responsive:** Stacks `2 → 1` col; 3-item password checklist stacks `3 → 1` col on `< sm`.

---

### 2.8 Personal Dashboard (`stylevault_personal_dashboard/code.html`)
- **Purpose:** Authenticated home overview displaying wardrobe/outfit counts, featured rotation, recently added clothing, favourite pieces, and recently saved outfits (FR13–FR15).
- **Layout:** App shell header (`OVERVIEW` active) → Welcome header (`X PIECES ARCHIVED · Y LOOKS SAVED`, greeting, `+ ADD CLOTHING`, `CREATE OUTFIT`) → Featured Outfit 7/5 editorial split → `RECENTLY ADDED` 4-col grid → `FAVOURITE PIECES` 4-col grid → `RECENTLY SAVED OUTFITS` 3-col collage grid → Footer.
- **UI Components:** `AppHeader`, `DashboardWelcomeHeader`, `FeaturedLookCard`, `GarmentCard`, `LookbookCard`.
- **User Interactions:** Quick-action CTAs, toggle favourites, click lookbook cards or `OPEN IN STUDIO`.
- **Navigation:** Links directly to `/wardrobe`, `/wardrobe/new`, `/studio`, `/lookbook`, `/settings`.
- **Required Backend APIs:** `GET /api/v1/dashboard` (plus `PATCH /api/v1/clothing/:id` for favourite toggles).
- **States:** Skeleton sections while loading; onboarding empty state prompting `+ ADD CLOTHING` for new users with 0 items.
- **Mobile Responsive:** Welcome header actions wrap; 7/5 featured split stacks to 1 col; 4-col and 3-col grids collapse to `2 → 1` col.

---

### 2.9 Profile & Settings (`stylevault_profile_settings/code.html`)
- **Purpose:** Manage personal account details, password, privacy visibility summary, and logout (FR02, FR16).
- **Layout:** App shell header (`PROFILE` active) → Page header (`PROFILE & SETTINGS`, `LOG OUT` button) → Status feedback banner → 3 horizontal `12`-col sections (`4`-col label/description + `8`-col form/data):
  1. *Identity & Profile Details:* Sharp rectangular initials avatar, Full Name, Email Address, `SAVE CHANGES`.
  2. *Password Management:* Current Password, New Password, Confirm New Password, `UPDATE PASSWORD`.
  3. *Private Account:* Read-only `<dl>` (`ARCHIVE VISIBILITY: PRIVATE BY DEFAULT`, `MEMBER SINCE`, `SAVED ARCHIVE` counts) + `LOG OUT`.
- **UI Components:** `AppHeader`, `StatusBanner`, `InitialsAvatar`, `ProfileForm`, `PasswordForm`, `AccountSummaryList`.
- **User Interactions:** Edit name/email, update password, dismiss feedback banner, log out.
- **Navigation:** `LOG OUT` calls `POST /api/v1/auth/logout` and redirects to `/login`.
- **Required Backend APIs:** `GET /api/v1/auth/me`, `PATCH /api/v1/users/me`, `PATCH /api/v1/users/me/password`, `POST /api/v1/auth/logout`.
- **States:** `aria-live="polite"` success/error status banner, loading button states.
- **Mobile Responsive:** `4/8` split sections stack vertically; 2-column input pairs collapse to 1 column on `< sm`.

---

## 3. React Component & HTML Conversion Strategy

### Converting Exported Stitch HTML to Modular React Components
1. **Extract Design Tokens:** Translate the inline `<script>tailwind.config = ...</script>` from the Stitch HTML into `frontend/tailwind.config.js` and load Google Fonts + Material Symbols in `frontend/index.html`.
2. **Replace Multi-Page Links with React Router:** Convert static `<a href="../my-wardrobe/MyWardrobe.html">` links into `<Link to="/wardrobe">` and `<NavLink>` (using `isActive` for the `border-b border-primary-text` active state).
3. **Strip Demo Inline `<script>` Tags:** Replace hardcoded arrays and DOM manipulation (`document.getElementById`) with React state, custom hooks (`useWardrobe`, `useOutfits`, `useAuth`), and `fetch` / API client calls (`credentials: 'include'`).
4. **Shared Layout Shells:**
   - `<AppLayout />`: `AnnouncementBar` + `AppHeader` + `<Outlet />` + `Footer` (shared across screens 2, 3, 4, 5, 8, 9).
   - `<AuthSplitLayout />`: 50/50 campaign photo + form container (shared across Login & Registration).
   - `<ProtectedRoute />`: Checks auth context (`GET /api/v1/auth/me`), redirects unauthenticated users to `/login`.

### Planned Reusable React Components (`frontend/src/components/`)
- `layout/`: `AnnouncementBar`, `AppHeader`, `PublicHeader`, `Footer`, `AuthSplitLayout`
- `ui/`: `Button`, `Input`, `Select`, `StatusBanner`, `Modal`, `EmptyState`, `SkeletonGrid`
- `wardrobe/`: `GarmentCard`, `GarmentGrid`, `CategoryTabs`, `FilterBar`, `ColourSwatchPicker`, `RuixenImageUpload`, `GarmentDetailModal`
- `studio/`: `WardrobePickerPanel`, `StylingCanvas`, `LookDetailsForm`
- `lookbook/`: `LookbookCard`, `OutfitDetailModal`

### Image Asset Management Strategy
- **Public Editorial Assets (Landing, Login, Registration):** Download/store static campaign imagery locally in `frontend/src/assets/` (never rely on temporary `lh3.googleusercontent.com` export URLs in production).
- **User-Uploaded Garments:** Never store in `frontend/`; upload via `POST /api/v1/clothing` to **Cloudinary** (authenticated/private) and render using short-lived signed `imageUrl`s returned by the backend API.

### Ruixen UI File-Upload Component Reference
`stylevault_add_clothing/code.html` implements a Ruixen-inspired editorial file-upload pattern (`#dropzone`, `#preview-wrapper`, `#upload-feedback`):
- Supports drag-and-drop, keyboard activation (`tabindex="0"`, `role="button"`), and hidden `<input type="file" accept="image/jpeg,image/png,image/webp">`.
- Displays a `3:4` preview with top-right `REPLACE` and `REMOVE` rectangular controls, file metadata (`FILENAME · SIZE`), a `1px` progress bar, and inline validation feedback.

---

## 4. Resolved V1 Specifications & Deferred V2 Features

All Phase 3 UI-to-backend compatibility gaps have been resolved as follows:

### Included & Aligned in V1
| Feature | UI / Design Alignment | Backend Schema & API Mapping |
|---|---|---|
| **Clothing & Outfit Favourites** | `MyWardrobe`, `AddClothing`, `PersonalDashboard`, and `PersonalLookbook` favourite toggles & `SAVED` / `Favourites` filters. | `clothing_items.is_favourite`, `outfits.is_favourite`; `PATCH` updates + `?favourite=true` query filters + `favouriteClothing` on `GET /dashboard`. |
| **Optional Brand & Gender** | `AddClothing` optional `BRAND` and `SILHOUETTE` (`Unisex`, `Women's`, `Men's`) without restrictive styling rules. | `clothing_items.brand`, `clothing_items.gender`, `outfits.gender`. |
| **Normalized Clothing Tags** | `AddClothing` comma-separated `TAGS` input. | Normalized `tags` + `clothing_item_tags` tables scoped to `user_id`; `tags` array in `POST/PATCH /clothing` and `?tag=` filter in `GET /clothing`. |
| **Personal Notes** | `AddClothing`, `MyWardrobe`, `OutfitStudio`, `PersonalLookbook`. | `clothing_items.notes` and `outfits.notes` (`TEXT NULL`). |
| **Season & Fit Filtering** | `All-Season`, `Autumn / Winter`, `Spring / Summer`; canonical fits (`slim`, `regular`, `tailored`, `relaxed`, `oversized`, `draped`, `cropped`). | `season` on `clothing_items` & `outfits`; `fit` on `clothing_items`; `?season=` & `?fit=` filters. |
| **Persistent Outfit Canvas** | `OutfitStudio` drag-and-drop arrangement & `PersonalLookbook` preview. | `outfit_items.pos_x`, `pos_y`, `width_pct`, `z_index` (`NUMERIC(5,2)` percentages `0–100` for responsive scaling across viewports). |
| **Authenticated Password Change** | `ProfileSettings` `PASSWORD MANAGEMENT` form. | `PATCH /api/v1/users/me/password` (verifies `currentPassword`, revokes all other active `sessions`). |
| **Wardrobe & Outfit Stats** | `PersonalDashboard` & `ProfileSettings` counts. | `GET /api/v1/dashboard` (`totalClothingItems`, `totalOutfits`, `totalFavourites`, `byCategory`). |
| **5 MB Upload & Passphrases** | Align Stitch `AddClothing` `MAX 10 MB` copy to `5 MB`; update registration/password hints to accept strong passphrases (`8+` chars, `12+` char passphrases). | `multer` `5 MB` limit; `bcrypt`-safe password validation (`8–72` bytes). |

### Deferred to V2 (Omit / Disable in V1 React Conversion)
- **Wear Count & Most-Worn Sorting:** Omit `WORN X×` badges on Landing and `SORT: MOST WORN` option in `MyWardrobe` until V2.
- **Forgot-Password / Email Recovery:** Omit or mark `FORGOT?` link on `Login` as V2; email-address editing in `ProfileSettings` should be read-only in V1 until email re-verification is built.
- **Advanced Analytics, Social/Community & AI:** Deferred to V2/V3 per `PRD.md`.

---

## 5. Exported Asset & Redistribution Audit

Inspecting `design/stitch-export/` revealed the following external dependencies and redistribution considerations:

| Asset / Reference | Location | Status & Recommendation |
|---|---|---|
| `docs/*.md` & `stylevault_design_system.md` | `docs/`, `design/` | **Safe to commit publicly.** Original project documentation and token specs. |
| `*/code.html` | `design/stitch-export/.../` | **Safe as reference HTML**, though `cdn.tailwindcss.com` is prototype-only and must be replaced by Vite's local Tailwind build in `frontend/`. |
| `lh3.googleusercontent.com` URLs & `screen.jpeg` | Inside `code.html` & export folder | **Keep local / do not redistribute in production.** External Google-hosted Stitch imagery may expire and lacks verified commercial redistribution rights; replace with original or properly licensed studio photos in `frontend/src/assets/`. |
| `stitch_stylevault_editorial_landing_page (6).zip` | `design/stitch-export/` | **Do not commit.** Redundant compressed archive of the extracted folder; keep local or exclude before committing `design/`. |
| `fonts.googleapis.com` | `code.html` `<link>` | **Safe** (Google Fonts CDN for Red Hat Text, Instrument Sans, Red Hat Mono, Material Symbols Outlined). |