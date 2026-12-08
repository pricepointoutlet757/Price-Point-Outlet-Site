---
trigger: always_on
---

# Cloudflare Pages & Meta Graph API Security Rules

## 1. Zero Client-Side Secret Exposure
- Never place `FB_PAGE_TOKEN`, Cloudflare API tokens, OAuth tokens, or private keys in `index.html`, client JavaScript, CSS, `docs/`, or Git commits.
- Read `FB_PAGE_TOKEN` exclusively inside `functions/api/fb-feed.js` via `context.env.FB_PAGE_TOKEN`.
- Store local development tokens only in `.dev.vars` (gitignored, `chmod 600`). Store production tokens only via `npx wrangler pages secret put FB_PAGE_TOKEN --project-name=price-point-outlet-site`.
- **Mandatory User Secret Intake Protocol:** Whenever credentials, API keys, or tokens are needed from an external portal, (1) write retrieval steps strictly in ASD-STE100, and (2) provide a local interactive vault script (`scripts/*.mjs`) with masked terminal input so the user pastes secrets directly into the script—never into chat or plain-text files manually.
- Never echo raw token values in terminal output, logs, error payloads, or chat responses.

## 2. Pages Function Handler Constraints (`functions/api/fb-feed.js`)
- Use Cloudflare Pages Functions ES Modules syntax: `export async function onRequestGet(context)` (and `onRequestOptions` if preflight is required).
- Sanitize upstream error responses: never leak `access_token` query strings or full upstream URLs containing `access_token=` in error JSON returned to clients.
- Scope `Access-Control-Allow-Origin` strictly to allowed origins:
  - `https://pricepointoutlet.us`
  - `https://www.pricepointoutlet.us`
  - `https://price-point-outlet-site.pages.dev`
  - `http://localhost:8788`
  - `http://127.0.0.1:8788`
- Return `Vary: Origin` whenever `Access-Control-Allow-Origin` echoes a dynamic allowed origin.

## 3. Edge Cache & Rate-Limit Protection
- Normalize the Edge Cache key to the canonical GET URL without arbitrary cache-busting query strings so attackers cannot bypass `caches.default` and exhaust Meta Graph API rate limits.
- Cache successful upstream responses (`HTTP 200`, `configured: true`, `ok: true`) at the Cloudflare edge using `caches.default` and `Cache-Control: public, max-age=300, s-maxage=300, stale-while-revalidate=600`.
- Set `Cache-Control: no-store` on unconfigured responses (`configured: false`) and upstream Meta error responses (`ok: false`, returned with HTTP `200` JSON so Cloudflare custom-domain proxies never replace JSON diagnostics with plain-text `error code: 502` pages) so transient Meta outages or expired tokens never poison edge caches.
