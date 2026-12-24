# StyleVault Free-Tier Provider Limits & Quota Estimates

**Verification Date:** 2026-12-23  
**Budget Target:** ₹0 / month (No credit card required on any selected free tier)

---

## 1. Verified Provider Free-Tier Matrix

| Provider | Free Plan | Credit Card Required | Compute / Build / Storage Limits | Bandwidth / Execution Quotas | Inactivity & Cold Starts | Quota Exhaustion Behavior | Official Docs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Vercel Hobby** | Yes (Personal / non-commercial only) | No | 1 concurrent build; 45 min max build; 100 deploys/day; 2,048 routes | **100 GB/month** Fast Data Transfer; 10 GB Fast Origin Transfer; 120s proxy timeout; 4.5 MB Serverless body cap *(external rewrite 5 MB limit pending live check)* | Edge-served static assets (no spin-down) | **Hard cap:** project paused until next cycle (no overage charges) | [vercel.com/pricing](https://vercel.com/pricing) / [vercel.com/docs/limits](https://vercel.com/docs/limits) |
| **Render Free Web Service** | Yes | No | **512 MB RAM**, **0.1 CPU**; ephemeral filesystem (no persistent local disk) | **750 free instance hours/month** per workspace; pooled free outbound bandwidth | Spins down after **15 min** idle; **~1 min** cold start on next request | Service suspended until next cycle or upgrade (no charges without card) | [render.com/docs/free](https://render.com/docs/free) / [render.com/pricing](https://render.com/pricing) |
| **Neon Free** | Yes | No | Up to **100 projects**, **1 GB** storage/project, **10 branches**/project, autoscale up to 2 CU | **100 CU-hours/month** per project; **5 GB/month** public egress | Scales to zero after **5 min** idle; sub-second wake-up | Compute suspended until next cycle if CU-hours/egress exhausted; **read-only** if > 1 GB storage | [neon.com/pricing](https://neon.com/pricing) / [neon.com/docs/introduction/plans](https://neon.com/docs/introduction/plans) |
| **Cloudinary Free** | Yes | No | **25 monthly credits** (rolling 30-day window); 1 credit = 1 GB storage OR 1 GB bandwidth OR 1,000 transformations; **1 product environment permitted** (observed 2026-12-24: `0.20 / 25` credits used, `\$0` bill) | Shared 25-credit pool; `private_download_url` with `expires_at` verified returning `200` valid / `401` expired | Always-on CDN | Delivery/uploads throttled or blocked until rolling credits free up (no charges without card) | [cloudinary.com/pricing](https://cloudinary.com/pricing) |
| **GitHub Actions** | Yes | No | Standard Linux runners (`ubuntu-latest`) | **Public repo:** Unlimited; **Private repo:** **2,000 Linux min/month** (hard cap at \$0 spending limit) | Scheduled workflows auto-disable after **60 days** of no repo activity | Jobs blocked until next cycle on private repos (if spending limit = \$0) | [docs.github.com/en/billing](https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions) |

---

## 2. Cloudinary Resource Estimates (Single Private Wardrobe)

Assuming realistic compressed JPEG/WebP garment photos averaging **400 KB** (`0.4 MB`) after upload (max upload cap is `5 MB`) and **0** on-the-fly transformations (StyleVault serves the uploaded original via `private_download_url`):

| Scale Scenario | Storage Used | Monthly Viewing Bandwidth (30 full-wardrobe loads/mo) | Monthly Credits Estimated (out of 25) |
| --- | --- | --- | --- |
| **100 clothing items + 50 outfits** | `~40 MB` (`0.04` credits) | `~1.2 GB` (`1.2` credits) | **~1.24 credits (~5%)** |
| **250 clothing items + 50 outfits** | `~100 MB` (`0.10` credits) | `~3.0 GB` (`3.0` credits) | **~3.10 credits (~12%)** |
| **500 clothing items + 50 outfits** | `~200 MB` (`0.20` credits) | `~6.0 GB` (`6.0` credits) | **~6.20 credits (~25%)** |

*Note:* Outfit collages reuse the same clothing item `imagePublicId` references without creating duplicate Cloudinary assets.

---

## 3. GitHub Actions Cleanup Worker Usage Estimates

Each run executes `npm ci` + `npm run worker:cleanup -- --once` (~45–60 seconds on `ubuntu-latest`):

| Schedule | Runs / Month | Estimated Linux Minutes / Month | % of Private 2,000-Min Quota |
| --- | --- | --- | --- |
| Every 6 hours | ~120 | ~120 min | 6.0% |
| Every 12 hours | ~60 | ~60 min | 3.0% |
| **Once daily (Recommended)** | **~30** | **~30 min** | **1.5% (0% on public repo)** |
