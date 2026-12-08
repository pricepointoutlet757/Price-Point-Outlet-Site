# Operations Runbook — Price Point Outlet (`OPERATIONS_RUNBOOK.md`)

## 1. Environment & Infrastructure Summary

| Resource | Identifier / Target |
| :--- | :--- |
| **Local Workspace** | `/Users/joe/PricePointOutlet.us` |
| **GitHub Repository** | `https://github.com/pricepointoutlet757/Price-Point-Outlet-Site` (`main`) |
| **Cloudflare Account** | `pricepointoutlet757@gmail.com` (`3e12a1989c5052bdbb78dee284637ef6`) |
| **Cloudflare Pages Project** | `price-point-outlet-site` (`Git Provider: Yes` — auto-deploys `main`) |
| **Production URL** | `https://pricepointoutlet.us` (`price-point-outlet-site.pages.dev`) |
| **Facebook IDs** | Graph API Page Node ID: `831836733344598` \| Public Profile URL ID: `61581888696342` |
| **Required Pages Secrets** | `FB_PAGE_TOKEN`, `GOOGLE_PLACES_API_KEY`, `GOOGLE_PLACE_ID` (`ChIJF9mG64SNsIkRT49ZwIbhjk0`) |
| **GBP API Allowlist Case** | Case ID `0-0263000041811` (Submitted `2026-12-05`; ~7–10 business days for full Google review pagination) |

---

## 2. Local Development & Preview (`Port 8788`)

### 2.1 Start Local Preview Without Live Token (Mock Fallback Mode)
```bash
cd /Users/joe/PricePointOutlet.us
lsof -ti tcp:8788 | xargs kill -9 2>/dev/null || true
npx wrangler pages dev . --port 8788
```
- Browse `http://localhost:8788`.
- Verify `/api/fb-feed` returns `{"configured":false,"data":[]}` (`HTTP 200`, `Cache-Control: no-store`) and the UI displays local fallback showcase cards cleanly.

### 2.2 Enable Live Facebook Feed Locally (Optional)
Create `/Users/joe/PricePointOutlet.us/.dev.vars` (protected by `.gitignore` — never commit):
```ini
FB_PAGE_ID=61581888696342
FB_PAGE_TOKEN=<PASTE_PERMANENT_PAGE_TOKEN>
```
Restart `npx wrangler pages dev . --port 8788` to test live Meta Graph API sync locally.

---

## 3. Production Deployment Workflow

Cloudflare Pages Git integration (`Git Provider: Yes`) automatically builds and deploys commits pushed to `main`.

```bash
# 1. Verify clean git status and zero leaked secrets
git status
git diff

# 2. Stage, commit, and push to trigger Cloudflare Pages build
git add index.html functions/ docs/ AGENTS.md GEMINI.md .agents/ .gitignore
git commit -m "feat: <concise ASD-STE100 summary>"
git push origin main

# 3. Monitor deployment status
npx wrangler pages deployment list --project-name=price-point-outlet-site
```

> [!IMPORTANT]
> Do **not** run `npx wrangler pages deploy` immediately after `git push origin main` while Git integration is active; doing so triggers redundant parallel deployments. Reserve `npx wrangler pages deploy . --project-name=price-point-outlet-site --branch=main` strictly for emergency CLI deploys if GitHub webhooks are unavailable.

---

## 4. `FB_PAGE_TOKEN` Rotation Procedure

Rotate `FB_PAGE_TOKEN` whenever Meta invalidates permissions or returns OAuth error `190`:

1. Obtain a permanent Page Access Token for Page ID `61581888696342` (follow `.agents/skills/fb-token-diagnostics/SKILL.md`).
2. Upload the encrypted secret to Cloudflare Pages:
   ```bash
   npx wrangler pages secret put FB_PAGE_TOKEN --project-name=price-point-outlet-site
   ```
3. Redeploy latest `main` (or trigger a redeploy in Cloudflare dashboard) so isolate workers pick up the updated secret binding:
   ```bash
   npx wrangler pages deployment list --project-name=price-point-outlet-site
   ```
4. Verify live feed health (waits past or bypasses old cache):
   ```bash
   curl -sS https://pricepointoutlet.us/api/fb-feed | jq '{configured, syncedAt, error, postCount: (.data | length)}'
   ```

---

## 5. Custom Domain & Renewal Tracking (`pricepointoutlet.us`)

| Check | Command / Action | Cadence |
| :--- | :--- | :--- |
| **HTTPS & Edge Reachability** | `curl -sSI https://pricepointoutlet.us \| head -n 10` | Every release |
| **TLS Certificate Expiry** | `echo \| openssl s_client -servername pricepointoutlet.us -connect pricepointoutlet.us:443 2>/dev/null \| openssl x509 -noout -dates` | Monthly |
| **`.us` Registry WHOIS Expiry** | `whois pricepointoutlet.us \| grep -Ei 'Expiry Date\|Expiration\|Registrar'` | Quarterly (keep Cloudflare Registrar / DNS auto-renew enabled >= 60 days prior to expiration) |

---

## 6. Emergency Rollback Procedure

If a bad commit reaches `https://pricepointoutlet.us`, execute one of two instant recovery paths:

### Option A: Instant Cloudflare Edge Rollback (< 15 seconds)
1. List recent deployments and copy the last known-good Deployment ID:
   ```bash
   npx wrangler pages deployment list --project-name=price-point-outlet-site
   ```
2. Promote the previous known-good production deployment in Cloudflare Dashboard (**Workers & Pages -> `price-point-outlet-site` -> Deployments -> Rollback to this deployment**) or push a clean Git revert below.

### Option B: Clean Git Revert (Canonical History)
```bash
git revert HEAD --no-edit
git push origin main
```
Cloudflare Pages automatically builds the reverted commit and restores `https://pricepointoutlet.us` within ~30 seconds.
