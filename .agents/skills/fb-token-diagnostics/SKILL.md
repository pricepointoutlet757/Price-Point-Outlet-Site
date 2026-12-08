---
name: fb-token-diagnostics
description: >-
  Diagnoses Meta Graph API and FB_PAGE_TOKEN health across local .dev.vars and
  production Cloudflare Pages (/api/fb-feed), detects OAuth expiration error 190,
  verifies page permissions, and outputs exact token renewal and wrangler secret
  rotation commands. Use when Facebook feed posts fail to sync or expire.
---

# Facebook Page Token Diagnostics & Renewal (`fb-token-diagnostics`)

Use this runbook to diagnose `/api/fb-feed` failures for Price Point Outlet (Meta Graph API Page Node ID: `831836733344598`; Public Web Profile URL ID: `61581888696342`).

## 1. Non-Destructive Endpoint Health Check
Never print raw `FB_PAGE_TOKEN` values to stdout. Check sanitized endpoint status first:

```bash
# Check live production proxy status (never exposes token)
curl -sS https://pricepointoutlet.us/api/fb-feed | jq '{configured, syncedAt, error, postCount: (.data | length)}'
```

For local `.dev.vars` verification without printing the secret:
```bash
test -f .dev.vars && grep -q '^FB_PAGE_TOKEN=.' .dev.vars && echo "Local FB_PAGE_TOKEN: PRESENT" || echo "Local FB_PAGE_TOKEN: MISSING (Mock Fallback Active)"
```

## 2. Error Classification Matrix

| Symptom / Response | Root Cause | Action |
| :--- | :--- | :--- |
| `configured: false` | `FB_PAGE_TOKEN` unset in environment | Expected on `localhost` without `.dev.vars`; on production, upload secret via Step 4. |
| `HTTP 502` · `Code 190` (`subcode 463` / `467`) | Short-lived token expired or password/session invalidated | Generate permanent Page Access Token via Step 3, then rotate via Step 4. |
| `HTTP 502` · `Code 10` or `Code 200` | Missing `pages_read_engagement` or `pages_read_user_content` scope | Re-authorize token in Meta Graph API Explorer with both Page permissions enabled. |
| `HTTP 200` · `postCount: 0` | Token belongs to User profile instead of Page `61581888696342` | Exchange User token via `/me/accounts` and select Page token for ID `61581888696342`. |

## 3. Generate a Never-Expiring Page Access Token
1. Open **Meta Graph API Explorer** (`https://developers.facebook.com/tools/explorer/`).
2. Select your Meta App, set **User or Page** to **Get User Access Token**, and grant permissions:
   - `pages_show_list`
   - `pages_read_engagement`
   - `pages_read_user_content`
3. Click **Generate Access Token** and complete Meta login as Page Admin (Amanda Fekete / Joe Fekete).
4. Open **Access Token Debugger** (`https://developers.facebook.com/tools/debug/accesstoken/`), paste the short-lived User Token, click **Extend Access Token** (produces a 60-day User Token).
5. Call `GET https://graph.facebook.com/v24.0/me/accounts?access_token=<60_DAY_USER_TOKEN>` in Graph API Explorer, locate Page ID `61581888696342`, and copy its `access_token` field. Verify in Access Token Debugger that **Expires: Never**.

## 4. Rotate Token in Cloudflare Pages & Local Dev (Automated One-Command Exchange)
Run the workspace helper script in an interactive terminal to automatically exchange a 1-hour Graph Explorer User Token into a **never-expiring Page Access Token**, write `.dev.vars` (`chmod 600`), and upload `FB_PAGE_TOKEN` to Cloudflare Pages:
```bash
node scripts/setup-fb-token.mjs
```

### Manual Fallback Commands
1. Update production secret interactively (paste permanent Page token when prompted):
   ```bash
   npx wrangler pages secret put FB_PAGE_TOKEN --project-name=price-point-outlet-site
   ```
2. Trigger a fresh deployment or wait for edge cache TTL (`300s`) to expire, then re-run Step 1 to confirm `configured: true`, `ok: true`, and `postCount > 0`.
3. Optional local `.dev.vars` setup (gitignored):
   ```ini
   FB_PAGE_ID=61581888696342
   FB_PAGE_TOKEN=<PASTE_PERMANENT_PAGE_TOKEN>
   ```
