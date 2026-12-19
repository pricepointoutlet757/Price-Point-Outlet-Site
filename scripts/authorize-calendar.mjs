#!/usr/bin/env node
/**
 * authorize-calendar.mjs — One-time OAuth setup for Native Google Calendar API in Executive Overview ($0/mo).
 *
 * 1. Opens Google OAuth consent for `calendar.readonly` (read-only).
 * 2. Auto-discovers `PricePointOutlet` (primary) and `PPO Store` calendar IDs.
 * 3. Saves GCAL_REFRESH_TOKEN to local gitignored .dev.vars (chmod 600) and stores
 *    GCAL_REFRESH_TOKEN + GCAL_CALENDAR_IDS as encrypted Cloudflare Pages secrets.
 *
 * Usage: node scripts/authorize-calendar.mjs
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEV_VARS = path.join(ROOT, '.dev.vars');
const WRANGLER = (process.env.WRANGLER_CMD || 'npx -y wrangler@4.45.0').split(/\s+/);
const PROJECT = 'price-point-outlet-site';
const PORT = 53689;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;

function readDevVars() {
  const out = {};
  if (!fs.existsSync(DEV_VARS)) return out;
  for (const line of fs.readFileSync(DEV_VARS, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}

function upsertDevVar(key, val) {
  let content = fs.existsSync(DEV_VARS) ? fs.readFileSync(DEV_VARS, 'utf8') : '';
  const re = new RegExp(`^${key}=.*$`, 'm');
  if (re.test(content)) content = content.replace(re, `${key}=${val}`);
  else content = `${content.replace(/\s*$/, '')}\n${key}=${val}\n`;
  fs.writeFileSync(DEV_VARS, content, { mode: 0o600 });
}

function putSecret(name, value) {
  const res = spawnSync(WRANGLER[0], [...WRANGLER.slice(1), 'pages', 'secret', 'put', name, '--project-name', PROJECT], {
    cwd: ROOT, input: `${value}\n`, encoding: 'utf8'
  });
  if (res.status !== 0) throw new Error(`Failed storing ${name} in Cloudflare Pages.`);
  console.log(`  ✔ ${name} stored (Pages: ${PROJECT})`);
}

async function main() {
  const vars = readDevVars();
  const clientId = (vars.GBP_CLIENT_ID || '').trim();
  const clientSecret = (vars.GBP_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) throw new Error('Missing GBP_CLIENT_ID / GBP_CLIENT_SECRET in .dev.vars');

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'https://www.googleapis.com/auth/calendar.readonly');
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('prompt', 'consent');

  const code = await new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url, `http://127.0.0.1:${PORT}`);
      if (u.pathname !== '/callback') return res.end('ok');
      const err = u.searchParams.get('error');
      const c = u.searchParams.get('code');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<h2>Calendar connected!</h2><p>You can close this tab and return to Terminal.</p>');
      srv.close();
      if (err) reject(new Error(`OAuth error: ${err}`));
      else if (!c) reject(new Error('No authorization code returned.'));
      else resolve(c);
    });
    srv.listen(PORT, '127.0.0.1', () => {
      console.log('Opening Google Calendar consent in your browser (select the store Google account)...');
      try { execFileSync('open', [authUrl.toString()]); } catch { console.log(authUrl.toString()); }
    });
  });

  const tokRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: REDIRECT_URI, grant_type: 'authorization_code' })
  });
  const tok = await tokRes.json();
  if (!tokRes.ok || !tok.refresh_token) throw new Error(`Token exchange failed: ${tok.error_description || tok.error || 'no refresh_token'}`);

  // Auto-discover user calendars (skip Holidays / Birthdays)
  const listRes = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
    headers: { Authorization: `Bearer ${tok.access_token}` }
  });
  const listJson = await listRes.json();
  if (!listRes.ok) throw new Error(`Calendar list failed (HTTP ${listRes.status}): ${listJson.error?.message || ''}`);

  const cals = (listJson.items || [])
    .filter((c) => !/#holiday@|#contacts@/.test(c.id))
    .map((c) => ({ id: c.id, name: c.summary || (c.primary ? 'Primary' : 'Calendar'), primary: Boolean(c.primary) }));
  console.log(`Found ${cals.length} calendar(s): ${cals.map((c) => c.name).join(', ')}`);

  upsertDevVar('GCAL_REFRESH_TOKEN', tok.refresh_token);
  upsertDevVar('GCAL_CALENDAR_IDS', JSON.stringify(cals));
  console.log('  ✔ Saved GCAL_REFRESH_TOKEN & GCAL_CALENDAR_IDS to local .dev.vars (chmod 600)');

  putSecret('GCAL_REFRESH_TOKEN', tok.refresh_token);
  putSecret('GCAL_CALENDAR_IDS', JSON.stringify(cals));
  console.log('\nDone! Reply "Done" in Antigravity so the Pages deploy activates the new Calendar secrets.');
}

main().catch((e) => { console.error(`✖ ${e.message}`); process.exit(1); });
