# System Architecture — Price Point Outlet (`pricepointoutlet.us`)

## 1. Architectural Overview
Price Point Outlet runs a zero-build, edge-cached hybrid web architecture on **Cloudflare Pages**. Static bilingual (`EN`/`ES`) HTML/CSS/JS serves instant institutional (B2G) and retail (B2C) content from Cloudflare's global CDN, while a serverless Pages Function (`functions/api/fb-feed.js`) proxies Meta Graph API posts through Cloudflare Edge Cache (`caches.default`) without exposing credentials to the browser.

| Layer | Component | Runtime / Location | Responsibility |
| :--- | :--- | :--- | :--- |
| **DNS & Edge TLS** | Custom Domain | `https://pricepointoutlet.us` | Terminates TLS 1.3, enforces HTTPS, routes static + `/api/*` traffic |
| **Static Client** | Storefront & B2G Portal | `/index.html` | Renders B2G credentials, EN/ES `data-i18n` UI, and live/fallback product grid |
| **Edge Compute** | Meta Graph Proxy | `/functions/api/fb-feed.js` | Reads `context.env.FB_PAGE_TOKEN`, queries Graph API `v24.0`, normalizes JSON |
| **Edge Cache** | Cloudflare Cache API | `caches.default` (`TTL: 300s`) | Absorbs page-load traffic so visitor spikes never exhaust Meta rate limits |
| **Upstream Data** | Meta Graph API | `graph.facebook.com/v24.0/61581888696342/posts` | Supplies daily product photos, pricing captions, timestamps, and `permalink_url` |
| **CI/CD Source** | GitHub Repository | `pricepointoutlet757/Price-Point-Outlet-Site` (`main`) | Triggers automatic Cloudflare Pages builds on push to `main` |

---

## 2. Runtime Data-Flow Diagram (Meta Graph API to Bilingual Client)

```mermaid
flowchart LR
    Visitor["Visitor Browser (EN / ES)"]
    CFEdge["Cloudflare CDN & TLS (pricepointoutlet.us)"]
    StaticHTML["Static Asset (/index.html)"]
    PagesFn["Pages Function (/functions/api/fb-feed.js)"]
    EdgeCache["Cloudflare Edge Cache (caches.default, 300s TTL)"]
    MetaAPI["Meta Graph API v24.0 (Page ID: 61581888696342)"]
    Fallback["Local Mock Showcase (4 Curated Categories)"]

    Visitor -->|"1. GET /"| CFEdge
    CFEdge -->|"Sub-50ms CDN Hit"| StaticHTML
    StaticHTML -->|"2. Render EN/ES UI + Initial Grid"| Visitor
    Visitor -->|"3. Async GET /api/fb-feed"| CFEdge
    CFEdge --> PagesFn
    PagesFn -->|"4. Check Cache Key"| EdgeCache
    EdgeCache -->|"Cache HIT (HTTP 200)"| Visitor
    EdgeCache -->|"Cache MISS"| MetaAPI
    MetaAPI -->|"JSON Posts + permalink_url"| PagesFn
    PagesFn -->|"waitUntil(cache.put) + HTTP 200"| EdgeCache
    PagesFn -->|"configured: false or HTTP 502"| Fallback
    Fallback -->|"Graceful Degradation"| Visitor
```

---

## 3. Request & Failure State Machine (`/api/fb-feed`)

| Condition | HTTP Status | `Cache-Control` | Client UI Behavior |
| :--- | :--- | :--- | :--- |
| **Edge Cache Hit** | `200 OK` | `public, max-age=300` | Renders live Facebook arrival cards (`permalink_url`) + emerald live indicator |
| **Edge Cache Miss + Valid Token** | `200 OK` | `public, max-age=300` | Fetches up to 25 posts from Meta Graph `v24.0`, stores in `caches.default`, renders live grid |
| **Missing `FB_PAGE_TOKEN` (`localhost`)** | `200 OK` | `no-store` | Returns `{ configured: false, data: [] }`; client retains curated local fallback cards |
| **Expired Token (`Code 190`) / Meta 5xx** | `502 Bad Gateway` | `no-store` | Prevents caching errors; client preserves fallback showcase with zero broken UI |

---

## 4. GitHub to Cloudflare Pages CI/CD Pipeline

```mermaid
flowchart TD
    Dev["Local Workspace (/Users/joe/PricePointOutlet.us)"]
    WranglerDev["Local Preview (npx wrangler pages dev . --port 8788)"]
    ChromeQA["Antigravity Integrated Chrome QA (Desktop + Mobile + EN/ES)"]
    SecretScan["Pre-Commit Gate (.gitignore + Secret Diff Scan)"]
    GitHub["GitHub: pricepointoutlet757/Price-Point-Outlet-Site (main)"]
    CFBuild["Cloudflare Pages Auto-Build (price-point-outlet-site)"]
    Prod["Live Production (https://pricepointoutlet.us)"]

    Dev --> WranglerDev
    WranglerDev --> ChromeQA
    ChromeQA -->|"PASS"| SecretScan
    SecretScan -->|"git push origin main"| GitHub
    GitHub -->|"Git Provider Webhook"| CFBuild
    CFBuild -->|"Atomic Edge Deploy"| Prod
```

---

## 5. Security & Performance Boundaries
1. **Credential Isolation:** `FB_PAGE_TOKEN` lives strictly inside Cloudflare encrypted environment secrets (production) or gitignored `.dev.vars` (local). Client bundles contain zero tokens.
2. **Bilingual State Engine:** Client dictionary (`I18N.en` / `I18N.es`) mutates `[data-i18n]` text nodes synchronously in `< 2ms` with zero page reload and persists language selection in `localStorage`.
3. **Direct Social Attribution:** Normalized post parser extracts price badges (`$XX`), sold flags (`SOLD`), timestamps, high-resolution `full_picture` media, and exact `permalink_url` targets.
