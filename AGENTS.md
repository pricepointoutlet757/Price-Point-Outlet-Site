# Price Point Outlet — Workspace Operating Manual (`AGENTS.md`)

## 1. Communication Standard (ASD-STE100)
Write all responses, code comments, commit messages, and documentation in ~80% ASD-STE100 (Simplified Technical English):
- Use active voice and imperative verbs.
- Write compact sentences (max 20 words for procedural steps; max 25 words for descriptive text).
- Present structured comparisons, parameters, and status checks in high-density Markdown tables.
- Omit conversational filler, speculative prose, and redundant summaries.

## 2. Corporate & Brand Ground Truth
Maintain exact legal, operational, and geographic accuracy across all UI copy, structured data, and B2G documentation:

| Attribute | Canonical Value |
| :--- | :--- |
| **Legal Entity** | DP Productions Inc. |
| **Trade Name (DBA)** | Price Point Outlet |
| **Ownership & Governance** | Woman-Owned Virginia Small Business — **Amanda Fekete (Owner & Founder)**. **Strict Site Rule:** Never reference Joe on any public webpage, structured data, or UI copy; all site-facing leadership and founder voice belong solely to Amanda Fekete (first-person, casual-professional, humble). |
| **Strategic Positioning** | Dual-purpose: (1) B2G / Institutional compliance (Virginia SWaM, commercial lenders, grants, wholesale liquidation contracts) and (2) B2C hybrid retail outlet & discount bins (40–70% below retail every day) |
| **Physical Footprint** | The Historic Candle Factory, Williamsburg, VA 23188 — Retail Storefront (`Suite E`): `7521-E Richmond Rd` \| Warehouse & Loading Dock (`Suite 9`): `7521 Richmond Rd, Suite 9` |
| **Operating Hours** | Thu–Sat: 10:00 AM – 6:00 PM \| Sun: 10:00 AM – 5:00 PM \| Mon–Wed: Closed (Warehouse intake & sourcing) |
| **Primary NAICS** | `459999` (All Other Miscellaneous Retailers), `423990` (Other Miscellaneous Durable Goods Merchant Wholesalers) |
| **Production Domain** | `https://pricepointoutlet.us` (Cloudflare Pages project: `price-point-outlet-site`) |
| **GitHub Repository** | `pricepointoutlet757/Price-Point-Outlet-Site` (`main` branch; GitHub auto-build active) |
| **Brand Assets** | Full Logo: `/assets/logo.svg` (source `SVG-01.svg`) \| Standalone Mascot: `/assets/mascot.jpg` & `/assets/mascot.webp` (source `JPG-01.jpg`) |
| **Brand Palette** | Magenta `#ff1fa9` `rgb(255,31,169)` \| Mint `#00d09c` `rgb(0,208,156)` \| Navy `#0a2540` `rgb(10,37,64)` \| Yellow `#ffde59` `rgb(255,222,89)` |
| **Brand Typography** | Display / Headings: `Paytone One` \| Body & UI: `Bricolage Grotesque` |

## 3. Architecture & Technical Invariants

### 3.1 Static Frontend (`index.html`)
- Keep zero-build static deployment unless the user explicitly approves a build pipeline.
- Maintain strict bilingual `EN` / `ES` parity: every static user-facing string must map through `data-i18n` keys in both `i18n.en` and `i18n.es` dictionaries with `localStorage` persistence.
- Link every live and fallback product card directly to its exact Facebook post `permalink_url` (or page fallback URL `https://www.facebook.com/profile.php?id=61581888696342` when mock data has no post permalink).
- Render a clean local fallback dataset on `localhost:8788` when `.dev.vars` lacks a live `FB_PAGE_TOKEN`.

### 3.2 Cloudflare Pages Function (`functions/api/fb-feed.js`)
- Export ES Module handler `export async function onRequestGet(context)`.
- Read secrets strictly from `context.env.FB_PAGE_TOKEN` and `context.env.FB_PAGE_ID` (default Meta Graph Page Node ID `831836733344598`; public web profile URL uses `61581888696342`). Never hardcode tokens in source files or client scripts.
- Query Meta Graph API v21+ (`v24.0` endpoint, paginated up to `75` posts via `25`-post batches):
  `GET https://graph.facebook.com/v24.0/{page-id}/posts?fields=id,message,full_picture,created_time,permalink_url,attachments{media,subattachments}&limit=25`
- Enforce Cloudflare Edge Caching via `caches.default` and `Cache-Control: public, max-age=300` on valid responses (`no-store` on missing token or upstream `502` errors) to protect Meta rate limits.

## 4. Git Hygiene & Mandatory Pre-Commit Verification Gate
1. **Secret & Artifact Exclusion:** Never stage or commit `.wrangler/`, `.dev.vars*`, `.env*`, `node_modules/`, or `.DS_Store`.
2. **Mandatory Live Preview Gate (`localhost:8788`):** Never push to `origin/main` or deploy to Cloudflare Pages without executing local preview verification on `http://localhost:8788` via `npx wrangler pages dev . --port 8788` and inspecting desktop (`1440x900`), mobile (`390x844`), `EN`/`ES` toggle state, `/api/fb-feed` payload, and zero browser console errors.
3. **Single-Trigger Deployment:** Cloudflare Pages Git integration (`Git Provider: Yes`) auto-builds `main`. Push to `origin main` as the primary release path; run manual `npx wrangler pages deploy` only if Git integration is disabled or an emergency hotfix requires direct upload.

## 5. Multi-Agent Workspace Topology
Delegate specialized workstreams to workspace custom agents and skills:
- **Agents (`.agents/agents/`):** `architect` (docs, SWaM/B2G compliance, specs), `builder` (`index.html`, CSS/JS, `functions/api/fb-feed.js`), `verifier` (Chrome viewport QA, `/api/fb-feed` validation, live `pricepointoutlet.us` audit).
- **Skills (`.agents/skills/`):** `local-preview-qa`, `ship-production`, `fb-token-diagnostics`.
