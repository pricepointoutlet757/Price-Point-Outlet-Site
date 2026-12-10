#!/usr/bin/env node
/**
 * 1-Click Google Search Console Bogus Sitemap Entry Cleaner
 *
 * Google Search Console's web UI hides the "Remove sitemap" option on entries
 * that failed initial parsing as `Type: Unknown` ("Sitemap is HTML").
 *
 * This script uses your existing OAuth Client in `.dev.vars` (zero pasting,
 * zero secret output, and does NOT overwrite `.dev.vars`) to obtain a temporary
 * in-memory token for `https://www.googleapis.com/auth/webmasters`, deletes
 * ONLY non-XML webpage entries (`https://pricepointoutlet.us/` and `/visit`),
 * and leaves `https://pricepointoutlet.us/sitemap.xml` untouched.
 *
 * Prerequisite (one-time in GCP Project 359083891203):
 *   Enable Google Search Console API:
 *   https://console.cloud.google.com/apis/library/searchconsole.googleapis.com?project=359083891203
 *
 * Usage:
 *   node scripts/clean-gsc-sitemaps.mjs
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';

const DEV_VARS_PATH = path.join(process.cwd(), '.dev.vars');
const LOOPBACK_PORT = 8919;
const REDIRECT_URI = `http://127.0.0.1:${LOOPBACK_PORT}/oauth2callback`;
const GSC_SCOPE = 'https://www.googleapis.com/auth/webmasters';
const API_BASE = 'https://www.googleapis.com/webmasters/v3';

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
            '<h2 style="color:#00d09c;margin-top:0;">Search Console Cleanup Authorized</h2>' +
            '<p>Removing bogus non-XML sitemap entries now. You can close this tab.</p>' +
            '</body></html>'
        );
        server.close(() => resolve(code));
      }
    });
    server.on('error', reject);
    server.listen(LOOPBACK_PORT, '127.0.0.1', () => {
      console.log('Opening Google sign-in tab (sign in with your Search Console owner account)...');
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
  const clientId = vars.GBP_CLIENT_ID;
  const clientSecret = vars.GBP_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    console.error('Missing GBP_CLIENT_ID or GBP_CLIENT_SECRET in .dev.vars.');
    process.exit(1);
  }

  const authParams = new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: GSC_SCOPE,
    access_type: 'online',
    prompt: 'consent'
  });
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${authParams.toString()}`;
  const code = await captureOAuthCode(authUrl);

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
  const tokenJson = await tokenRes.json();
  if (!tokenRes.ok || !tokenJson.access_token) {
    console.error('OAuth token exchange failed:', tokenJson.error_description || tokenJson.error || tokenRes.status);
    process.exit(1);
  }

  const headers = { Authorization: `Bearer ${tokenJson.access_token}` };

  const sitesRes = await fetch(`${API_BASE}/sites`, { headers });
  const sitesJson = await sitesRes.json().catch(() => ({}));
  if (!sitesRes.ok) {
    console.error('Search Console API error:', sitesJson.error?.message || sitesRes.status);
    console.error(
      'Enable Google Search Console API first at:\n  https://console.cloud.google.com/apis/library/searchconsole.googleapis.com?project=359083891203'
    );
    process.exit(1);
  }

  const matchingSites = (sitesJson.siteEntry || [])
    .map((s) => s.siteUrl)
    .filter((u) => u && u.includes('pricepointoutlet.us'));

  if (!matchingSites.length) {
    console.error('No pricepointoutlet.us Search Console property found on that Google account.');
    process.exit(1);
  }

  for (const siteUrl of matchingSites) {
    console.log(`\nChecking property: ${siteUrl}`);
    const listUrl = `${API_BASE}/sites/${encodeURIComponent(siteUrl)}/sitemaps`;
    const listRes = await fetch(listUrl, { headers });
    const listJson = await listRes.json().catch(() => ({}));
    const entries = listJson.sitemap || [];

    for (const sm of entries) {
      const feedPath = sm.path || '';
      if (feedPath.endsWith('.xml')) {
        console.log(`  [KEEP]   ${feedPath} (errors=${sm.errors || 0})`);
        continue;
      }
      const delUrl = `${API_BASE}/sites/${encodeURIComponent(siteUrl)}/sitemaps/${encodeURIComponent(feedPath)}`;
      const delRes = await fetch(delUrl, { method: 'DELETE', headers });
      if (delRes.ok || delRes.status === 204) {
        console.log(`  [DELETED] ${feedPath}`);
      } else {
        const errBody = await delRes.text();
        console.error(`  [FAILED]  ${feedPath} -> HTTP ${delRes.status}: ${errBody}`);
      }
    }
  }

  console.log('\nDone! Refresh your Google Search Console Sitemaps page.');
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
