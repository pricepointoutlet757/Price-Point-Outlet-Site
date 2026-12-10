#!/usr/bin/env node
/**
 * Zero-Paste 1-Click OAuth Scope Upgrade for Automated Monthly Gmail Reports & Website Contact Delivery
 *
 * Reuses existing GBP_CLIENT_ID & GBP_CLIENT_SECRET from .dev.vars (zero pasting required),
 * opens the Google consent tab for `business.manage` + `gmail.send`, saves the upgraded
 * GBP_REFRESH_TOKEN locally and to Cloudflare Pages, and sends a real sample Monthly Report
 * email immediately to pricepointoutlet757@gmail.com to confirm delivery.
 *
 * Usage:
 *   node scripts/authorize-gmail-delivery.mjs
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const PROJECT_NAME = 'price-point-outlet-site';
const DEV_VARS_PATH = path.join(process.cwd(), '.dev.vars');
const LOOPBACK_PORT = 8919;
const REDIRECT_URI = `http://127.0.0.1:${LOOPBACK_PORT}/oauth2callback`;
const COMBINED_SCOPES = [
  'https://www.googleapis.com/auth/business.manage',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/webmasters'
].join(' ');

function parseDevVars(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

function upsertEnvVar(rawContent, key, val) {
  const lines = rawContent ? rawContent.split(/\r?\n/).filter(Boolean) : [];
  const prefix = `${key}=`;
  const filtered = lines.filter((l) => !l.startsWith(prefix));
  filtered.push(`${key}=${val}`);
  return `${filtered.join('\n')}\n`;
}

function captureOAuthCode(authUrl) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const u = new URL(req.url || '/', `http://127.0.0.1:${LOOPBACK_PORT}`);
      if (u.pathname !== '/oauth2callback') {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const err = u.searchParams.get('error');
      const code = u.searchParams.get('code');
      if (err) {
        res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h2>Authorization Declined</h2><p>Return to your terminal.</p>');
        server.close(() => reject(new Error(err)));
        return;
      }
      if (code) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(
          '<html><body style="font-family:system-ui;padding:32px;background:#0a2540;color:#fff;">' +
            '<h2 style="color:#00d09c;margin-top:0;">Google GBP + Gmail + Search Console Authorized</h2>' +
            '<p>Close this tab and return to your terminal.</p>' +
            '</body></html>'
        );
        server.close(() => resolve(code));
      }
    });
    server.on('error', reject);
    server.listen(LOOPBACK_PORT, '127.0.0.1', () => {
      console.log('Opening Google sign-in tab in your browser (sign in as pricepointoutlet757@gmail.com)...');
      try {
        const child = spawn('open', [authUrl], { detached: true, stdio: 'ignore' });
        child.unref();
      } catch (_) {}
      console.log(`If the tab did not open automatically, click:\n  ${authUrl}\n`);
    });
  });
}

async function main() {
  const vars = parseDevVars(DEV_VARS_PATH);
  const clientId = (vars.GBP_CLIENT_ID || '').trim();
  const clientSecret = (vars.GBP_CLIENT_SECRET || '').trim();

  if (!clientId || !clientSecret) {
    console.error('GBP_CLIENT_ID or GBP_CLIENT_SECRET not found in .dev.vars. Run setup-gbp-reviews.mjs first.');
    process.exit(1);
  }

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', COMBINED_SCOPES);
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('prompt', 'consent');

  const code = await captureOAuthCode(authUrl.toString());

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: REDIRECT_URI,
      grant_type: 'authorization_code'
    })
  });
  const tokenJson = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenJson.refresh_token) {
    console.error('OAuth exchange failed:', tokenJson.error_description || tokenJson.error || tokenRes.status);
    process.exit(1);
  }

  const newRefresh = String(tokenJson.refresh_token).trim();
  const existingContent = fs.existsSync(DEV_VARS_PATH) ? fs.readFileSync(DEV_VARS_PATH, 'utf8') : '';
  fs.writeFileSync(DEV_VARS_PATH, upsertEnvVar(existingContent, 'GBP_REFRESH_TOKEN', newRefresh), {
    encoding: 'utf8',
    mode: 0o600
  });
  console.log('Updated GBP_REFRESH_TOKEN in .dev.vars (chmod 600).');

  // Update Cloudflare Pages secret so /api/contact also delivers directly via Gmail API!
  const cf = spawnSync('npx', ['wrangler', 'pages', 'secret', 'put', 'GBP_REFRESH_TOKEN', `--project-name=${PROJECT_NAME}`], {
    input: newRefresh,
    encoding: 'utf8',
    stdio: ['pipe', 'inherit', 'inherit']
  });
  if (cf.status === 0) {
    console.log(`Updated GBP_REFRESH_TOKEN in Cloudflare Pages (${PROJECT_NAME}).`);
  }

  if (process.argv.includes('--skip-email')) {
    console.log('Scope upgrade complete (--skip-email). Ready for unattended GBP, Gmail, and Search Console API tasks.');
    process.exit(0);
  }

  console.log('\nSending your first live Monthly Traction Report email to pricepointoutlet757@gmail.com...');
  const sendRun = spawnSync('node', ['scripts/send-monthly-report.mjs', '--send'], {
    stdio: 'inherit'
  });
  process.exit(sendRun.status || 0);
}

main().catch((err) => {
  console.error('Authorization failed:', err?.message || err);
  process.exit(1);
});
