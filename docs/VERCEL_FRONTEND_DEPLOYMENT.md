# StyleVault Vercel Frontend Deployment Guide (Phase 10.5)

**Provider:** Vercel Hobby (`₹0/month`, personal non-commercial use, no credit card required)  
**Backend Target:** `https://pranav-06111-stylevault.onrender.com` (`srv-dcmct87lot8c739d3a80`)  
**Official Docs:** [vercel.com/pricing](https://vercel.com/pricing) · [vercel.com/docs/limits](https://vercel.com/docs/limits) · [vercel.com/docs/projects/project-configuration](https://vercel.com/docs/projects/project-configuration)

---

## 1. Vercel Project Configuration

- **Repository:** `pranav-06111/StyleVault`
- **Project Name:** `stylevault`
- **Framework Preset:** `Vite`
- **Root Directory:** `frontend`
- **Install Command:** `npm ci`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Plan:** `Hobby` (`$0/month`, hard cap at `100 GB` Fast Data Transfer / `10 GB` Fast Origin Transfer; personal non-commercial use only)
- **Environment Variable (Production & Preview):**
  - `VITE_API_BASE_URL=/api/v1`

> **Never** add `DATABASE_URL`, `DIRECT_DATABASE_URL`, `JWT_ACCESS_SECRET`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, or owner passwords to Vercel environment variables.

---

## 2. Same-Origin Rewrite Architecture (`frontend/vercel.json`)

`frontend/vercel.json` routes `/api/v1` and `/api/v1/:path*` directly to `https://pranav-06111-stylevault.onrender.com/api/v1/...` **before** the SPA fallback `/((?!api/v1/).*)` -> `/index.html`, and attaches `Cache-Control: no-store, no-cache, must-revalidate` to `/api/v1/(.*)` so private responses are never cached by CDN edges.

---

## 3. Live Verification Checklist (Phases 10.5 Steps 12–18)
1. Update `ALLOWED_ORIGINS` on Render to the exact `https://<your-app>.vercel.app` URL (removing any placeholder origin).
2. Verify `GET https://<your-app>.vercel.app/api/v1/health` returns Render JSON (`200`), not React `index.html`.
3. Verify direct navigation & refresh on `/`, `/login`, `/register`, `/dashboard`, `/wardrobe`, `/wardrobe/new`, `/studio`, `/lookbook`, `/settings`.
4. Log in with your owner account on the live Vercel URL and verify `HttpOnly` cookies, refresh rotation, CSRF headers, logout, and `403 REGISTRATION_DISABLED`.
5. Test multipart image uploads (small JPEG/PNG/WebP and near `5 MB`) through the Vercel external rewrite proxy to confirm whether Vercel's `4.5 MB` Serverless limit applies to external rewrites.
6. After merging the Phase 10.5 PR into `main`, verify Vercel's **Production Branch** is set to `main`.
