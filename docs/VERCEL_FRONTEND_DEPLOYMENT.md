# StyleVault Vercel Frontend Deployment Guide (Phase 10.5)

- **Provider:** Vercel Hobby (`₹0/month`, personal non-commercial use, no credit card required)
- **Production Frontend:** `https://style-vault-one.vercel.app`
- **Feature Branch Verification Deployment:** `https://style-vault-p0th0n1by-pranav-06111s-projects.vercel.app`
- **Backend Target:** `https://pranav-06111-stylevault.onrender.com` (`srv-dcmct87lot8c739d3a80`, Render Free)
- **Official Docs:** [vercel.com/pricing](https://vercel.com/pricing) · [vercel.com/docs/limits](https://vercel.com/docs/limits) · [vercel.com/docs/projects/project-configuration](https://vercel.com/docs/projects/project-configuration)

---

## 1. Vercel Project Configuration

- **Repository:** `pranav-06111/StyleVault`
- **Project Name:** `style-vault`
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

### Render `ALLOWED_ORIGINS` Configuration
During Phase 10.5 verification, Render `ALLOWED_ORIGINS` permits both exact origins (comma-separated, no trailing slash, no wildcards):
```text
https://style-vault-one.vercel.app,https://style-vault-p0th0n1by-pranav-06111s-projects.vercel.app
```

---

## 3. Phase 10.5 Verification Summary

### Manual Owner Verification (Approved)
- Vercel production (`https://style-vault-one.vercel.app`) and feature-branch (`https://style-vault-p0th0n1by-pranav-06111s-projects.vercel.app`) deployments succeeded (`Ready`).
- Render backend (`srv-dcmct87lot8c739d3a80`) switched to `main` and confirmed `Live` on Free (`$0/month`).
- Same-origin `/api/v1/health` check, production owner login, and end-to-end website functionality passed.
- All 9 approved Google Stitch screens and tracked photographic assets visually verified and preserved unchanged.

### Automated HTTPS & Security Checks
- `GET https://pranav-06111-stylevault.onrender.com/api/v1/health` -> `200` (`status: "ok"`, `database: "connected"`).
- `GET https://pranav-06111-stylevault.onrender.com/api/v1/nonexistent` -> `404` (`ROUTE_NOT_FOUND`).
- `GET https://pranav-06111-stylevault.onrender.com/api/v1/auth/me` (unauthenticated) -> `401` (`UNAUTHORIZED`).
- `POST https://pranav-06111-stylevault.onrender.com/api/v1/auth/register` -> `403` (`REGISTRATION_DISABLED`).
- CORS allowlist verified: exact production & preview origins return `Access-Control-Allow-Credentials: true`; unauthorized origin (`https://evil.example.com`) rejected with `403 CORS_FORBIDDEN`.
- Helmet headers verified (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Strict-Transport-Security`).
- Note: Preview URL (`style-vault-p0th0n1by-pranav-06111s-projects.vercel.app`) has Vercel Deployment Protection enabled for unauthenticated external HTTP clients; authenticated Vercel browser sessions reach the app and `/api/v1` proxy directly.

### Known Free-Tier & Proxy Limitations
- **Vercel Hobby 4.5 MB Request Body Limit:** Vercel's serverless/edge/routing layer enforces a `4.5 MB` request body cap (`413 FUNCTION_PAYLOAD_TOO_LARGE`) on Hobby, whereas StyleVault's backend/frontend allow up to `5 MB` (`MAX_IMAGE_SIZE_MB=5`). Uploads between `4.5 MB` and `5.0 MB` routed through Vercel's proxy are constrained by Vercel's `4.5 MB` platform cap.
- **Render Free Cold Start vs `15s` Frontend Timeout:** `frontend/src/services/apiClient.js` uses `timeout: 15000`. After 15 minutes of Render Free inactivity, the first cold-start request may time out (`REQUEST_TIMEOUT`) while Render wakes; retrying once awake succeeds, and duplicate mutations are prevented.
- **Proxy Topology (`Browser -> Vercel -> Render -> Express`):** `TRUST_PROXY=1` trusts the immediate Render proxy hop; keep `X-Forwarded-For` rate-limit behaviour under review.

---

## 4. Post-Merge Procedure (Execute After Manual PR Merge)

1. Merge the Phase 10.5 pull request (`feat/vercel-frontend-deployment` -> `main`) manually.
2. Wait for the Vercel `main` deployment to become **Ready**.
3. Verify the stable production domain (`https://style-vault-one.vercel.app`) loads all routes and assets cleanly.
4. Verify production `GET https://style-vault-one.vercel.app/api/v1/health` returns `200` JSON (`database: "connected"`).
5. Verify owner login, session persistence across refresh, and clothing/media workflows on `https://style-vault-one.vercel.app`.
6. Remove the temporary preview origin (`https://style-vault-p0th0n1by-pranav-06111s-projects.vercel.app`) from `ALLOWED_ORIGINS` on Render so only `https://style-vault-one.vercel.app` remains.
7. Redeploy Render if required for the updated `ALLOWED_ORIGINS` to take effect.
8. Verify production `GET https://style-vault-one.vercel.app/api/v1/health` and owner login again.

**Next Phase:** Phase 10.6 — PWA Implementation (not implemented in Phase 10.5).
