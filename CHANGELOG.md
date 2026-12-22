# Changelog

All notable changes to **StyleVault** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased] — V1.0.0 Release Preparation

### Added
- **Editorial Landing & Authentication (Phases 9.1–9.3):** Stitch-faithful editorial landing page, split-screen login & registration pages, HttpOnly cookie JWT access tokens, rotating refresh tokens with reuse detection, and CSRF double-submit protection.
- **Personal Dashboard (Phase 9.4):** Authenticated overview with real-time garment/outfit/favourite counts, recent clothing strip, and recent outfit collage previews.
- **My Wardrobe (Phase 9.5):** Server-side search (debounced), category/season/gender/favourite filters, sorting, pagination, optimistic favourite toggling, garment detail modal, and deletion protection (`409 CONFLICT` when referenced in outfits).
- **Add & Edit Clothing (Phase 9.6):** Multipart image upload with magic-byte, file-size (`5 MB`), dimension (`10000px`), and pixel (`40 MP`) validation; Cloudinary authenticated storage with short-lived signed URLs; metadata-only JSON PATCH and image replacement with asynchronous cleanup queue.
- **Outfit Studio (Phase 9.7):** Interactive 3-panel canvas supporting pointer, touch, and keyboard garment positioning, aspect-ratio-preserving resizing, deterministic layer ordering (`zIndex`), normalized percentage coordinates (`posX`, `posY`, `widthPct`), and up to 12 unique garments per outfit.
- **Personal Lookbook (Phase 9.8):** URL-synchronized outfit gallery, search/filter/sort/pagination, shared `OutfitCollagePreview`, optimistic outfit favourites, detail modal, and safe outfit deletion (preserving wardrobe garments).
- **Profile & Settings (Phase 9.9):** Account profile display, display name editing, current-password-verified email updates, password policy enforcement (`>= 8` chars w/ uppercase + number or `>= 12`-char passphrase, max `72` UTF-8 bytes), and revocation of other active sessions.
- **Frontend Hardening (Phase 9.10):** Route-based `React.lazy` code splitting (`565.77 kB` -> `383.76 kB` entry JS), monochrome `ErrorBoundary`, logout in-flight query cancellation, mobile header overflow fix, skip-to-content link, reduced-motion support, and landing image priority tuning.
- **Backend & Release Foundation (Phases 4–8.6, 10.1):** PostgreSQL migrations (`001`–`004`), user-scoped ownership enforcement, standalone `mediaCleanup` worker, production `trust proxy` configuration, and release readiness documentation.
