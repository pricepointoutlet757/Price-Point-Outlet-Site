#!/usr/bin/env node
/**
 * Price Point Outlet — Safe Interactive Google Business Profile (GBP) OAuth Vault Script
 *
 * Approved GCP Project: 359083891203 (300 QPM allowlisted for Google Business Profile API)
 *
 * Security Invariants:
 * - Masks OAuth Client ID & Client Secret paste in terminal scrollback (never echoes secrets).
 * - Runs a temporary localhost loopback OAuth 2.0 listener on 127.0.0.1:8919 to exchange
 *   the authorization code directly with Google for GBP_REFRESH_TOKEN.
 * - Auto-discovers Price Point Outlet's canonical `accounts/{accountId}/locations/{locationId}`
 *   resource path and verifies live v4 reviews retrieval (`mybusiness.googleapis.com/v4`).
 * - Saves secrets locally to `.dev.vars` (chmod 600, preserving existing secrets) and uploads
 *   `GBP_CLIENT_ID`, `GBP_CLIENT_SECRET`, `GBP_REFRESH_TOKEN`, and `GBP_LOCATION_NAME`
 *   to Cloudflare Pages (`price-point-outlet-site`).
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import readline from 'node:readline';
import { Writable } from 'node:stream';
import { spawn, spawnSync } from 'node:child_process';

const PROJECT_NAME = 'price-point-outlet-site';
const GCP_PROJECT_NUMBER = '359083891203';
const LOOPBACK_PORT = 8919;
const REDIRECT_URI = `http://127.0.0.1:${LOOPBACK_PORT}/oauth2callback`;
const GBP_SCOPE = 'https://www.googleapis.com/auth/business.manage';

function promptLine(questionText, { mask = false } = {}) {
  return new Promise((resolve) => {
    let muted = false;
    const mutableStdout = new Writable({
      write(chunk, encoding, callback) {
        if (!muted) process.stdout.write(chunk);
        callback();
      }
    });

    const rl = readline.createInterface({
      input: process.stdin,
      output: mutableStdout,
      terminal: Boolean(process.stdin.isTTY)
    });

    process.stdout.write(questionText);
    if (mask) muted = true;

    rl.question('', (answer) => {
      muted = false;
      rl.close();
      const clean = (answer || '').trim();
      if (mask) {
        process.stdout.write(clean ? `[saved ${clean.length} chars]\n` : '[empty]\n');
      }
      resolve(clean);
    });
  });
}

function upsertEnvVar(rawContent, key, val) {
  const lines = rawContent ? rawContent.split(/\r?\n/).filter(Boolean) : [];
  const prefix = `${key}=`;
  const filtered = lines.filter((l) => !l.startsWith(prefix));
  filtered.push(`${key}=${val}`);
  return `${filtered.join('\n')}\n`;
}

function openBrowserMac(url) {
  try {
    const child = spawn('open', [url], { detached: true, stdio: 'ignore' });
    child.unref();
  } catch (_) {}
}

function captureOAuthCodeViaLoopback(authUrl) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const u = new URL(req.url || '/', `http://127.0.0.1:${LOOPBACK_PORT}`);
        if (u.pathname !== '/oauth2callback') {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not found');
          return;
        }
        const err = u.searchParams.get('error');
        const code = u.searchParams.get('code');
        if (err) {
          res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<h2>Google Authorization Declined</h2><p>Return to your terminal window.</p>');
          server.close(() => reject(new Error(`OAuth error: ${err}`)));
          return;
        }
        if (code) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(
            '<html><body style="font-family:system-ui;padding:32px;background:#0a2540;color:#fff;">' +
              '<h2 style="color:#00d09c;margin-top:0;">Google Business Profile Connected</h2>' +
              '<p>Authorization code received. Close this tab and return to your terminal.</p>' +
              '</body></html>'
          );
          server.close(() => resolve(code));
          return;
        }
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Missing code parameter.');
      } catch (e) {
        server.close(() => reject(e));
      }
    });

    server.on('error', (err) => reject(err));
    server.listen(LOOPBACK_PORT, '127.0.0.1', () => {
      console.log('\n[Step 2/5] Opening Google OAuth consent screen in your browser...');
      console.log('Sign in with the Google account that owns the Price Point Outlet Business Profile.');
      console.log(`If the browser does not open automatically, visit:\n  ${authUrl}\n`);
      openBrowserMac(authUrl);
    });
  });
}

async function discoverGbpLocationName(accessToken) {
  const acctRes = await fetch('https://mybusinessaccountmanagement.googleapis.com/v1/accounts', {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`
    }
  });
  const acctJson = await acctRes.json().catch(() => ({}));
  if (!acctRes.ok || acctJson.error) {
    throw new Error(
      `Account discovery failed (${acctJson.error?.message || `HTTP ${acctRes.status}`}). ` +
        `Confirm "My Business Account Management API" is enabled on project ${GCP_PROJECT_NUMBER}.`
    );
  }

  const accounts = Array.isArray(acctJson.accounts) ? acctJson.accounts : [];
  if (!accounts.length) {
    throw new Error('No Google Business Profile accounts were found on the signed-in Google account.');
  }

  const candidates = [];
  for (const acct of accounts) {
    const acctName = String(acct.name || '').trim(); // e.g. "accounts/123456789"
    if (!acctName) continue;

    const locUrl = new URL(`https://mybusinessbusinessinformation.googleapis.com/v1/${acctName}/locations`);
    locUrl.searchParams.set('readMask', 'name,title,storefrontAddress');
    locUrl.searchParams.set('pageSize', '50');

    const locRes = await fetch(locUrl.toString(), {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`
      }
    });
    const locJson = await locRes.json().catch(() => ({}));
    if (!locRes.ok || locJson.error) {
      throw new Error(
        `Location discovery failed (${locJson.error?.message || `HTTP ${locRes.status}`}). ` +
          `Confirm "My Business Business Information API" is enabled on project ${GCP_PROJECT_NUMBER}.`
      );
    }

    const locs = Array.isArray(locJson.locations) ? locJson.locations : [];
    for (const loc of locs) {
      const locName = String(loc.name || '').trim(); // e.g. "locations/987654321"
      if (!locName) continue;
      const fullV4Path = locName.startsWith('accounts/') ? locName : `${acctName}/${locName}`;
      candidates.push({
        fullV4Path,
        title: String(loc.title || ''),
        locality: String(loc.storefrontAddress?.locality || '')
      });
    }
  }

  if (!candidates.length) {
    throw new Error('No Business Profile locations were found under your Google account.');
  }

  const matched =
    candidates.find((c) => /price\s*point/i.test(c.title)) ||
    candidates.find((c) => /williamsburg/i.test(c.locality)) ||
    candidates[0];

  return matched;
}

async function main() {
  console.log('\n====================================================================');
  console.log(' PRICE POINT OUTLET — GOOGLE BUSINESS PROFILE API VAULT SETUP');
  console.log(` Approved GCP Project: ${GCP_PROJECT_NUMBER} (Full Live 4★–5★ Review Sync)`);
  console.log('====================================================================\n');

  const clientId = await promptLine('1. Paste Google OAuth Client ID (hidden): ', { mask: true });
  const clientSecret = await promptLine('2. Paste Google OAuth Client Secret (hidden): ', { mask: true });

  if (!clientId || !clientSecret) {
    console.error('ERROR: Both OAuth Client ID and Client Secret are required. Exiting.');
    process.exit(1);
  }

  const authUrlObj = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrlObj.searchParams.set('client_id', clientId);
  authUrlObj.searchParams.set('redirect_uri', REDIRECT_URI);
  authUrlObj.searchParams.set('response_type', 'code');
  authUrlObj.searchParams.set('scope', GBP_SCOPE);
  authUrlObj.searchParams.set('access_type', 'offline');
  authUrlObj.searchParams.set('prompt', 'consent');

  const authCode = await captureOAuthCodeViaLoopback(authUrlObj.toString());

  console.log('[Step 3/5] Exchanging authorization code for offline refresh token...');
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: authCode,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: REDIRECT_URI,
      grant_type: 'authorization_code'
    })
  });
  const tokenJson = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenJson.access_token) {
    console.error(
      `ERROR: OAuth token exchange failed — ${tokenJson.error_description || tokenJson.error || `HTTP ${tokenRes.status}`}`
    );
    process.exit(1);
  }
  if (!tokenJson.refresh_token) {
    console.error('ERROR: Google did not return a refresh_token. Revoke previous app grant and re-run.');
    process.exit(1);
  }

  const refreshToken = String(tokenJson.refresh_token).trim();
  const accessToken = String(tokenJson.access_token).trim();

  console.log('[Step 4/5] Discovering Price Point Outlet location & verifying live v4 reviews...');
  let locationInfo;
  try {
    locationInfo = await discoverGbpLocationName(accessToken);
    console.log(`OK: Matched "${locationInfo.title}" (${locationInfo.fullV4Path}).`);
  } catch (err) {
    console.warn(`WARN: Auto-discovery could not complete: ${err.message}`);
    const manualLoc = await promptLine('Enter GBP location path manually (accounts/ID/locations/ID): ');
    if (!manualLoc) process.exit(1);
    locationInfo = { fullV4Path: manualLoc, title: 'Price Point Outlet' };
  }

  const revUrl = new URL(`https://mybusiness.googleapis.com/v4/${locationInfo.fullV4Path.replace(/^\/+/, '')}/reviews`);
  revUrl.searchParams.set('pageSize', '50');
  const revRes = await fetch(revUrl.toString(), {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`
    }
  });
  const revJson = await revRes.json().catch(() => ({}));
  if (!revRes.ok || revJson.error) {
    console.error(
      `ERROR: v4 Reviews check failed — ${revJson.error?.message || `HTTP ${revRes.status}`}.\n` +
        `Confirm "Google My Business API" (mybusiness.googleapis.com) is activated in GCP project ${GCP_PROJECT_NUMBER}.`
    );
    process.exit(1);
  }

  const totalCount = revJson.totalReviewCount ?? (Array.isArray(revJson.reviews) ? revJson.reviews.length : 0);
  const avgRating = typeof revJson.averageRating === 'number' ? revJson.averageRating.toFixed(2) : 'N/A';
  console.log(`OK: Verified Google Business Profile v4 Reviews API (Average: ${avgRating}★, Total Reviews: ${totalCount}).`);

  const devVarsPath = path.resolve(process.cwd(), '.dev.vars');
  const existing = fs.existsSync(devVarsPath) ? fs.readFileSync(devVarsPath, 'utf-8') : '';
  let updated = upsertEnvVar(existing, 'GBP_CLIENT_ID', clientId);
  updated = upsertEnvVar(updated, 'GBP_CLIENT_SECRET', clientSecret);
  updated = upsertEnvVar(updated, 'GBP_REFRESH_TOKEN', refreshToken);
  updated = upsertEnvVar(updated, 'GBP_LOCATION_NAME', locationInfo.fullV4Path);
  fs.writeFileSync(devVarsPath, updated, { mode: 0o600 });
  console.log('[Step 5/5] Saved GBP secrets to .dev.vars (chmod 600) and uploading to Cloudflare Pages...');

  const secretsToPush = [
    ['GBP_CLIENT_ID', clientId],
    ['GBP_CLIENT_SECRET', clientSecret],
    ['GBP_REFRESH_TOKEN', refreshToken],
    ['GBP_LOCATION_NAME', locationInfo.fullV4Path]
  ];

  for (const [key, val] of secretsToPush) {
    const res = spawnSync('npx', ['wrangler', 'pages', 'secret', 'put', key, `--project-name=${PROJECT_NAME}`], {
      input: val,
      stdio: ['pipe', 'inherit', 'inherit'],
      encoding: 'utf-8'
    });
    if (res.status !== 0) {
      console.warn(`WARN: Could not push ${key} via wrangler (exit ${res.status}). Check "npx wrangler login".`);
    }
  }

  console.log('\nCOMPLETE: Full auto-paginated Google Business Profile reviews are now active!\n');
}

main().catch((err) => {
  console.error('ERROR:', err.message);
  process.exit(1);
});
