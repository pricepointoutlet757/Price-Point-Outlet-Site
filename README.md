# Price Point Outlet — Cloudflare Pages + Live Facebook Sync

## Files
- `index.html`: Self-contained storefront website (auto-loads `/api/fb-feed` when deployed on Cloudflare Pages).
- `functions/api/fb-feed.js`: Cloudflare Pages Function that securely proxies Meta Graph API `v24.0` using `FB_PAGE_TOKEN` and caches posts for 5 minutes.

## Cloudflare Pages Environment Variables
- `FB_PAGE_TOKEN`: Your permanent Facebook Page Access Token.
- `FB_PAGE_ID`: `61581888696342` (optional; defaults to `61581888696342`).
