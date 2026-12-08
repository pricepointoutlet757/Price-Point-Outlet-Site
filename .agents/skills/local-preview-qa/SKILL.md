---
name: local-preview-qa
description: >-
  Launches a clean Cloudflare Pages local preview on port 8788 and executes full
  Chrome QA across desktop and mobile viewports, EN/ES language toggle, /api/fb-feed
  fallback/live state, and console/network health. Use before any commit, push, or
  production release, or when previewing UI and Pages Function changes locally.
---

# Local Preview & Browser QA (`local-preview-qa`)

Execute this deterministic QA gate before every commit or deployment.

## 1. Reset Port `8788` & Start Wrangler Dev Server
1. Terminate any stale listener on port `8788`:
   ```bash
   lsof -ti tcp:8788 | xargs kill -9 2>/dev/null || true
   ```
2. Start Cloudflare Pages local runtime as a background daemon (`IsDaemon: true`, `WaitMsBeforeAsync: 5000`):
   ```bash
   npx wrangler pages dev . --port 8788
   ```
3. Confirm readiness in task output (`Ready on http://localhost:8788`). Do not probe localhost with `curl` before delegating browser inspection when performing visual verification.

## 2. Integrated Chrome Verification (`browser` Subagent)
Invoke the `browser` subagent (`Model: "flash"`) against `http://localhost:8788` with these exact checks:

| Check ID | Target | Pass Criteria |
| :--- | :--- | :--- |
| **QA-01** | Desktop Layout (`1440x900`) | Zero horizontal overflow; hero, facts strip, B2G profile, showroom grid, and footer align cleanly. |
| **QA-02** | Mobile Layout (`390x844`) | Sticky header fits without wrapping collision; cards stack single-column; touch targets `>= 44x44px`. |
| **QA-03** | Bilingual Toggle (`#langToggleBtn`) | Clicking switches all `[data-i18n]` elements from English (`EN`) to Spanish (`ES`) and back; `localStorage` persists selection across reload. |
| **QA-04** | Feed Endpoint (`/api/fb-feed`) | Returns valid JSON (`HTTP 200`). Without `.dev.vars`, `configured: false` triggers graceful local fallback cards; with valid `FB_PAGE_TOKEN`, renders live posts linked to `permalink_url`. |
| **QA-05** | Console & Network | Zero uncaught JS exceptions, zero failed local asset requests (`4xx`/`5xx`), zero exposed tokens in network URLs or DOM. |

## 3. Artifact Capture
1. Capture full-viewport screenshots for Desktop (`EN`), Desktop (`ES`), and Mobile (`390x844`).
2. Verify claims against `BROWSER_HOST_FACTS` before marking QA passed.
