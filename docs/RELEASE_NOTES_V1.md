# StyleVault V1.0.0 — Draft Release Notes

> **Status:** Draft prepared during Phase 10.1 (not yet tagged or released).

## Highlights

StyleVault V1 delivers a monochrome editorial digital wardrobe and outfit planning workspace built on React 19, Vite 8, Tailwind CSS, TanStack Query, Node.js/Express, Neon PostgreSQL, and Cloudinary authenticated media storage.

### What's Included in V1
- **Editorial Landing & Auth:** Split-screen authentication, HttpOnly JWT + rotating refresh-token sessions, and CSRF protection.
- **Personal Dashboard:** Live archive counts, recent wardrobe garments, and recent outfit collage previews.
- **My Wardrobe & Clothing Editor:** Authenticated image upload (JPEG/PNG/WebP up to 5 MB, 10000px, 40 MP), signed Cloudinary delivery, search/filter/sort/pagination, favourites, and metadata/image editing.
- **Outfit Studio & Personal Lookbook:** Interactive drag/resize/layer canvas with normalized percentage coordinates (`posX`, `posY`, `widthPct`, `zIndex`), URL-synced Lookbook gallery, and shared collage previews.
- **Profile & Settings:** Display name editing, current-password-verified email updates, password change with other-session revocation, and private cache clearing on logout.

### Known V1 Limitations & Deferred V2 Features
- **Public-Launch Prerequisites (Deferred to V2):** Self-service forgotten-password recovery, external email-verification delivery, account data export, permanent account deletion, and published Terms/Privacy pages. V1 is intended for **private personal use** behind an access-restricted deployment.
- **Optional V2 Product Enhancements:** Automatic garment background removal, wear-count tracking, and most-worn analytics.
