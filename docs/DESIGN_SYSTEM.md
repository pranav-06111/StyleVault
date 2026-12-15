# StyleVault — Design System

**Version:** 1.0 | **Phase:** 3 — UI/UX Design  
**Source of Truth:** `design/stitch-export/stitch_stylevault_editorial_landing_page (6)/stitch_stylevault_editorial_landing_page/stylevault_design_system.md`  
**Related Documents:** [PRD.md](./PRD.md) | [UI_UX_SPECIFICATION.md](./UI_UX_SPECIFICATION.md)

---

## 1. Design Philosophy: Contemporary Editorial Fashion Minimalism

STYLEVAULT embodies **contemporary editorial fashion minimalism**. Inspired by high-fashion lookbooks and architectural streetwear, the interface pairs oversized, high-contrast sans-serif typography with full-body studio photography, generous negative space, and stark black-and-white tonal shifts.

- **Flat & Deliberate Surfaces:** Every surface is flat. Drop shadows, rounded corners, backdrop blurs, and glassmorphism are **never** used.
- **Tonal & Typographic Hierarchy:** Visual hierarchy comes from surface contrast (`#E5E5E5` vs. `#0A0A0A` vs. `#F5F5F5`), dramatic typographic scale, and `1px` hairline dividers (`#D4D4D4`).
- **Editorial Voice:** Short, declarative, understated copy in uppercase with wide letter-spacing (`0.08em–0.14em`) for navigation, section headers, CTAs, and garment titles; sentence case for supporting editorial copy.
- **Preferred Terminology:** Use **Wardrobe**, **Outfit Studio**, **Lookbook**, **Vault**, and **Rotation**. Avoid *"closet"*, *"AI stylist"*, or *"dashboard"* in user-facing copy.

> **Note on PRD Section 10:** `PRD.md` listed an initial placeholder palette (`#F6F3ED`, `#D9CCB9`, `#59634F`) and explicitly deferred final design decisions to the UI/UX phase. This exported monochromatic Stitch system is now the **canonical source of truth** for implementation.

---

## 2. Brand Identity & Wordmark

- **Wordmark:** `STYLEVAULT` — rendered in **Red Hat Text** (`700` bold, uppercase, `tracking-widest`).
- **Tagline / Announcement Bar:** `YOUR WARDROBE. YOUR RULES.` (appears in the top `#0A0A0A` announcement strip across primary screens).
- **Edition / Archive Markers:** Editorial mono labels such as `PERSONAL STYLE / 001`, `ARCHIVE 01`, and `COMPOSITION WORKSPACE · 01` in **Red Hat Mono**.

---

## 3. Monochromatic Colour Palette & Design Tokens

The palette is strictly monochromatic—no chromatic accents are used anywhere in the UI.

| Token | Hex | Usage |
|---|---|---|
| `primary-bg` | `#E5E5E5` | Studio light gray canvas for navbar, hero composition, page headers, and garment image frames. |
| `secondary-bg` | `#F5F5F5` | Crisp off-white surface for capability strips, main workspace backgrounds, and garment galleries. |
| `primary-text` | `#0A0A0A` | Deep charcoal-black for headlines, wordmarks, active borders, and primary actions. |
| `secondary-text` | `#666666` | Neutral mid-gray for garment categories, metadata, inactive nav links, and supporting copy. |
| `dark-surface` | `#0A0A0A` | Contrasting black bands for top announcement bar, feature showcase strip, primary buttons, and footer. |
| `white` | `#FFFFFF` | High-contrast ink on dark surfaces, form input backgrounds, and clean gallery framing. |
| `surface-card` | `#EAEAEA` | Subtle inset surface for multi-garment lookbook collage cells. |
| `border-subtle` | `#D4D4D4` | `1px` hairline dividers, inactive input borders, and table/list separators. |
| `border-dark` | `#262626` | Hairline borders on `#0A0A0A` dark surfaces (footer and dark showcase blocks). |

---

## 4. Typography & Font Hierarchy

STYLEVAULT uses three Google Fonts:
- **Display & Headlines:** `Red Hat Text` (`500`, `600`, `700`)
- **UI, Labels & Body:** `Instrument Sans` (`400`, `500`, `600`, `700`)
- **Archival Index Markers & Counts:** `Red Hat Mono` (`400`, `500`)

| Token | Font Family | Size | Weight | Line Height | Letter Spacing | Usage |
|---|---|---|---|---|---|---|
| `display-xl` | Red Hat Text | `180px` (`32px` mobile) | `700` | `0.88` (`0.95` mobile) | `-0.04em` | Oversized hero background wordmark |
| `display-lg` | Red Hat Text | `44px` (`30px` mobile) | `700` | `1.05` (`1.1` mobile) | `-0.02em` | Page hero & section campaign headlines |
| `headline-lg` | Red Hat Text | `32px` | `700` | `1.1` | `-0.02em` | Section headers (`THE DAILY ROTATION`, `RECENTLY ADDED`) |
| `headline-md` | Red Hat Text | `20px` | `700` | `1.2` | `0.02em` | Navbar wordmark, modal titles, empty state headings |
| `title-md` | Instrument Sans | `14px` | `600` | `1.3` | `0.08em` | Feature block titles, lookbook card titles |
| `body-lg` | Instrument Sans | `16px` | `400` | `1.5` | `0em` | Editorial subheadings and lead paragraphs |
| `body-md` | Instrument Sans | `14px` | `400` | `1.5` | `0em` | Form inputs, styling notes, descriptions |
| `label-md` | Instrument Sans | `12px` | `600` | `1.2` | `0.12em` | Primary CTAs, garment titles, section labels |
| `label-sm` | Instrument Sans | `11px` | `500` | `1.2` | `0.14em` | Nav links, metadata, form labels, secondary CTAs |
| `mono-sm` | Red Hat Mono | `11px` | `500` | `1.3` | `0.12em` | Item counts (`8 PIECES ARCHIVED`), file sizes, look numbers |

---

## 5. Spacing, Shapes & Grid System

- **Max Content Width:** `1280px` (`max-w-7xl`) centered with `48px` (`page-margin`) horizontal padding on desktop.
- **Grid:** `12`-column CSS grid with `24px` (`gutter-lg`) gutters.
- **Border Radius:** Strictly `0px` (`rounded-none`) across all buttons, cards, inputs, modals, and image frames.
- **Elevation:** Zero drop shadows; depth is expressed via `#E5E5E5` / `#F5F5F5` / `#0A0A0A` surface alternation and `1px` `#D4D4D4` borders.

| Spacing Token | Value | Usage |
|---|---|---|
| `gutter-xs` | `4px` | Tight label/icon gaps |
| `gutter-sm` | `8px` | Card metadata spacing, announcement bar vertical padding |
| `gutter-md` | `16px` | Form input padding, grid gaps |
| `gutter-lg` | `24px` | Standard grid gutters, header padding |
| `gutter-xl` | `32px` | Button horizontal padding, section element gaps |
| `section-sm` | `40px` | Compact vertical band padding |
| `section-lg` | `80px` | Editorial hero and gallery vertical padding |
| `page-margin` | `48px` | Horizontal container padding |

---

## 6. Reusable Components

- **Buttons:**
  - *Primary (`button-primary`):* `bg-dark-surface text-white px-8 py-4 rounded-none uppercase label-md`, hover `opacity-85`.
  - *Secondary / Outline:* `border border-primary-text bg-transparent text-primary-text rounded-none uppercase`, hover inverts to `bg-dark-surface text-white`.
  - *Text / Underline CTA:* `bg-transparent text-primary-text border-b border-primary-text pb-1 uppercase`, hover `opacity-65`.
  - *Icon Button (`button-icon`):* `w-9 h-9` or `w-8 h-8` transparent rectangular target, hover `opacity-60`.
- **Inputs & Selects:**
  - *Form Inputs:* `bg-white border border-border-subtle rounded-none px-4 py-3`, focus `border-primary-text ring-0`.
  - *Inline Filter/Search Inputs:* `bg-transparent border-0 border-b border-border-subtle rounded-none`, focus `border-primary-text`.
- **Navigation Shell:**
  - Top announcement bar (`#0A0A0A`) + 3-zone header (`#E5E5E5` with `1px` bottom border): left primary links (`OVERVIEW`, `MY WARDROBE`, `OUTFIT STUDIO`, `LOOKBOOK`), centered `STYLEVAULT` wordmark, right utilities (`SAVED`, `PROFILE`, `SETTINGS`).
  - Minimal `#0A0A0A` footer with wordmark, quick links, and `© 2026 STYLEVAULT`.
- **Garment & Lookbook Cards:**
  - Sharp `0px` `aspect-[3/4]` or `aspect-square` image container on `#E5E5E5` (`primary-bg`), top-right icon overlay (`bookmark` / `favorite`), uppercase `label-md` title + `label-sm` category/metadata below.

---

## 7. Garment Photography Guidelines

- **Aspect Ratios:** `3:4` portrait (`aspect-[3/4]`) for wardrobe cards, add-clothing previews, and lookbook collages; `1:1` (`aspect-square`) for landing page showcase strips.
- **Framing:** Full-garment studio or clean flat-lay photography on neutral/light backgrounds (`object-cover`; `mix-blend-multiply` where appropriate on `#E5E5E5` studio cards).
- **Hover Motion:** Subtle `scale-105` image zoom over `250ms cubic-bezier(0.2, 0, 0, 1)`.

---

## 8. Icons & Interaction States

- **Iconography:** **Material Symbols Outlined** (`wght: 300` thin outline by default via `.icon-thin`; `FILL: 1, wght: 400` via `.icon-filled` for active/saved states such as favourited garments).
- **Motion Tokens:**
  - `state-change`: `150ms ease-out` (opacity shifts, border highlights, colour inversions).
  - `surface-enter`: `250ms cubic-bezier(0.2, 0, 0, 1)` (image scale, progress bar).
- **Zero-Chrome Feedback:** Inline validation banners (`border border-primary-text bg-primary-bg`), `aria-live="polite"` status bars, and `1px` progress bars.

---

## 9. Accessibility, Responsiveness & Gender-Inclusive Guidelines

- **Accessibility:**
  - High contrast `#0A0A0A` on `#F5F5F5`/`#E5E5E5` and `#FFFFFF` on `#0A0A0A` (exceeds WCAG AA contrast ratios).
  - Semantic landmarks (`<header>`, `<nav aria-label="Primary">`, `<main>`, `<footer>`), `role="tablist"` / `role="tab"` with `aria-selected`, `role="dialog"` with `aria-modal="true"`, `aria-pressed` on toggles, and `sr-only` labels for icon-only or filter controls.
  - Visible focus outlines (`focus:border-primary-text`, `focus-visible:outline-2`).
- **Responsiveness:**
  - Mobile-first breakpoints (`sm`, `md`, `lg`): `4`-column grids collapse to `2`-column (`sm`) and `1`-column; `3`-column lookbook collapses to `2` and `1`; split auth pages stack vertically; `display-xl` scales from `180px` down to `32px` on mobile.
- **Gender-Inclusive Design:**
  - Monochromatic editorial aesthetic avoids gendered colour coding.
  - Wardrobe & Lookbook support optional `Unisex`, `Women's`, and `Men's` metadata without restrictive styling rules alongside inclusive categories (`Tops`, `Bottoms`, `Outerwear`, `Dresses`, `Ethnic Wear`, `Footwear`, `Accessories`).
- **Implementation Copy Adjustments:** When converting Stitch HTML to React, align the `AddClothing` dropzone limit label from `MAX 10 MB` to `MAX 5 MB` and update registration/password hints to support strong passphrases (`8+` chars / `12+` char passphrases).
