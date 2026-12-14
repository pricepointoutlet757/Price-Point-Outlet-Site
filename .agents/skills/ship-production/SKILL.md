---
name: ship-production
description: >-
  Executes pre-flight QA, scans diffs for secrets, creates atomic conventional
  commits, deploys to Cloudflare Pages via main branch CI/CD (or manual wrangler
  fallback without double-deploying), and audits live https://pricepointoutlet.us
  in the integrated browser. Use when shipping verified changes to production.
---

# Ship Production Release (`ship-production`)

Execute this end-to-end release procedure only after changes are complete.

## 1. Pre-Flight QA Gate
Run the `local-preview-qa` skill on `http://localhost:8788`. Abort release immediately if any desktop, mobile, bilingual `EN`/`ES`, `/api/fb-feed`, or console check fails.

## 2. Secret Scan & Git Staging
1. Inspect repository status and unstaged/staged diffs:
   ```bash
   git status --short
   git diff
   ```
2. Scan staged files for forbidden artifacts or token leaks:
   ```bash
   git status --porcelain | grep -E '(\.wrangler|\.dev\.vars|\.env|node_modules|\.DS_Store)' && exit 1 || true
   git diff --cached | grep -Ei '(EAAG|EAA[A-Za-z0-9]{20,}|gho_|cloudflare_api_token)' && exit 1 || true
   ```
3. Write an atomic Conventional Commit message (`feat:`, `fix:`, `perf:`, `docs:`, `chore:`) in compact ASD-STE100 active voice.

## 3. Single-Trigger Deployment
1. Verify Cloudflare Pages Git integration status:
   ```bash
   npx wrangler pages project list
   ```
2. **Primary Path (`Git Provider: Yes` on `price-point-outlet-site`):**
   Push directly to `origin main` so Cloudflare Pages builds and deploys once:
   ```bash
   git push origin main
   ```
   Do **not** run `npx wrangler pages deploy` alongside `git push` when Git integration is active (prevents duplicate deployments).
3. **Fallback Path (Only if Git Provider is `No` or CI webhook is degraded):**
   ```bash
   npx wrangler pages deploy . --project-name=price-point-outlet-site --branch=main
   ```

## 4. Post-Deploy Live Production Audit & Multi-Engine SEO Ping
Invoke the `browser` subagent (`Model: "flash"`) on `https://pricepointoutlet.us`:
1. Confirm `HTTP 200` load and TLS validity on `https://pricepointoutlet.us`, `/sitemap.xml`, `/robots.txt`, and `/es/`.
2. Confirm `/api/fb-feed` returns `configured: true` with live Meta Graph posts (or surface `fb-token-diagnostics` immediately if `502` / token expired).
3. Verify at least one product card links directly to a live Facebook `permalink_url` and capture a live verification screenshot.
4. Run `node scripts/gsc-seo-engine.mjs --submit-sitemap --indexnow` to automatically resubmit `https://pricepointoutlet.us/sitemap.xml` via Google Search Console API (`errors=0`) and push all 14 `EN` + `ES` URLs via IndexNow to Bing, Yahoo, DuckDuckGo, and ChatGPT Search.

## 5. Mandatory Post-Launch Off-Site SEO & Local Discovery Reminder
Immediately after verifying live production on `https://pricepointoutlet.us`, present this exact off-site checklist to the user so no launch step is missed:
1. **Google Search Console (`search.google.com/search-console`):**
   - Verify Domain Property `pricepointoutlet.us` via Cloudflare DNS `TXT` record.
   - Submit `https://pricepointoutlet.us/sitemap.xml` (`14` clean `EN` + `ES` URLs).
   - Run **URL Inspection → Request Indexing** on `/`, `/how-we-do-it`, `/wholesale-pallets`, `/visit`, `/reviews`, `/meet-amanda`, `/community`, `/jobs`, and `/es/`.
2. **Cloudflare Dashboard (`www` Redirect + `IndexNow`) + Bing Webmaster Tools (`bing.com/webmasters`):**
   - Confirm Cloudflare Custom Domains / Redirect Rules 301-redirects `https://www.pricepointoutlet.us/*` → `https://pricepointoutlet.us/$1`.
   - Enable **Crawler Hints (`IndexNow`)** in Cloudflare Dashboard → Caching → Configuration (feeds Bing, DuckDuckGo, Yahoo, and ChatGPT Search).
   - Import Google Search Console verified property into Bing Webmaster Tools in 1 click.
3. **Google Business Profile (`ChIJF9mG64SNsIkRT49ZwIbhjk0`) & Apple Business Connect:**
   - Set GBP Website to `https://pricepointoutlet.us/?utm_source=gbp&utm_medium=local`, confirm `(757) 504-4436`, `7521-E Richmond Rd`, *Women-owned* + *Small business* badges, *"Located in: The Historic Candle Factory"*, and add 8–12 curated GBP **Products** department cards.
   - Claim `Price Point Outlet` on **Apple Business Connect** (`businessconnect.apple.com`) for iOS Apple Maps & CarPlay along `US-60`.
4. **Local Authority Backlinks & Citations:**
   - Request partner links to `https://pricepointoutlet.us` from **Habitat for Humanity Peninsula & Greater Williamsburg ReStore** (`habitatpgw.org`) and **CHKD Thrift Stores** (`chkd.org`).
   - Submit consistent NAP+W listings to **Visit Williamsburg**, **Greater Williamsburg Chamber**, **Yelp**, and **Nextdoor**.
