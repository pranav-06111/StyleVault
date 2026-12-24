# StyleVault Render Backend Deployment Guide (Phase 10.4)

**Provider:** Render Free Web Service (`₹0/month`, no credit card required)  
**Service Name:** `stylevault-backend`  
**Region:** Singapore (paired with Neon `ap-southeast-1`)  
**Official Docs:** [render.com/docs/free](https://render.com/docs/free) · [render.com/docs/web-services](https://render.com/docs/web-services)

---

## 1. Render Service Configuration

- **Repository:** `pranav-06111/StyleVault`
- **Branch (initial deployment):** `feat/render-backend-deployment` *(switch to `main` in Render Settings after manual PR merge)*
- **Root Directory:** `backend`
- **Runtime:** `Node` (Node.js LTS 22+ / 24+)
- **Build Command:** `npm ci`
- **Start Command:** `npm start` (`node src/server.js`)
- **Instance Type:** `Free` (`512 MB RAM`, `0.1 CPU`, `750` free workspace hours/month)
- **Health Check Path:** `/api/v1/health`

---

## 2. Production Environment Variables (Render Dashboard)

Enter these in Render **Environment** (copy secret values from local `backend/.env.production.local`; **never** transfer `TEST_DATABASE_URL` or `DIRECT_DATABASE_URL` to the runtime service):

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Neon `stylevault-production` **pooled** (`-pooler`) URL |
| `JWT_ACCESS_SECRET` | 64-char random hex secret |
| `CLOUDINARY_CLOUD_NAME` | Your Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Your Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Your Cloudinary API secret |
| `CLOUDINARY_ASSET_PREFIX` | `stylevault/production` |
| `ALLOW_REGISTRATION` | `false` |
| `TRUST_PROXY` | `1` |
| `COOKIE_SAMESITE` | `lax` |
| `ALLOWED_ORIGINS` | Placeholder until Phase 10.5 Vercel URL (then exact `https://<app>.vercel.app`) |

---

## 3. Private Owner Provisioning (`npm run owner:provision`)

Run locally against `backend/.env.production.local` (never open public registration):
```bash
cd backend
npm run owner:provision
```
The CLI verifies `NODE_ENV=production`, displays sanitized DB identity, confirms `users` has `0` rows, prompts interactively with hidden password entry, hashes with `bcrypt`, and aborts if any user already exists.

---

## 4. Cold-Start & Proxy Notes
- **Render Free Spin-Down:** Spins down after 15 min idle (~1 min cold start on next request). Do not use artificial keep-alive pings.
- **Proxy Hop Verification:** `TRUST_PROXY=1` matches Render's single proxy for direct requests. Once Vercel sits in front (`Browser -> Vercel -> Render`), verify `req.ip` and rate-limiting behavior live in Phase 10.5/10.7 before adjusting hop counts.
- **Rollback:** Use Render's **Manual Deploy -> Rollback to previous deploy** in the Render Dashboard.
