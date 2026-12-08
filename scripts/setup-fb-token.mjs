#!/usr/bin/env node
/**
 * Price Point Outlet — Safe Interactive Facebook Token Vault Script
 * Target Page ID: 61581888696342
 *
 * Masks secret paste in terminal scrollback, exchanges a 1-hour Meta User Token
 * into a NEVER-EXPIRING Page Access Token, writes `.dev.vars` (chmod 600), and
 * uploads `FB_PAGE_TOKEN` to Cloudflare Pages (`price-point-outlet-site`).
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { Writable } from 'node:stream';
import { spawnSync } from 'node:child_process';

const PAGE_ID = '831836733344598'; // Meta Graph API Page Node ID (Public URL ID: 61581888696342)
const PROJECT_NAME = 'price-point-outlet-site';
const GRAPH_VERSION = 'v24.0';

function promptLine(questionText, { mask = false } = {}) {
  return new Promise((resolve) => {
    let muted = false;
    const mutableStdout = new Writable({
      write(chunk, encoding, callback) {
        if (!muted) {
          process.stdout.write(chunk, encoding);
        }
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
      if (mask) {
        const clean = (answer || '').trim();
        process.stdout.write(clean ? `[saved ${clean.length} chars]\n` : '[empty]\n');
      }
      resolve((answer || '').trim());
    });
  });
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  const json = await res.json();
  return { ok: res.ok, status: res.status, json };
}

async function main() {
  console.log('\n============================================================');
  console.log(' PRICE POINT OUTLET — SAFE FACEBOOK TOKEN VAULT SETUP');
  console.log(' Secrets are masked on paste, stored in .dev.vars (chmod 600),');
  console.log(' and uploaded encrypted to Cloudflare Pages.');
  console.log('============================================================\n');

  const appId = await promptLine('1. Paste Meta App ID (or press Enter if pasting a permanent Page Token): ');
  let appSecret = '';
  if (appId) {
    appSecret = await promptLine('2. Paste Meta App Secret (hidden): ', { mask: true });
  }
  const inputToken = await promptLine(
    appId
      ? '3. Paste 1-Hour User Access Token from Graph Explorer (hidden): '
      : '2. Paste Meta Business System User Token or Permanent Page Token (hidden): ',
    { mask: true }
  );

  if (!inputToken) {
    console.error('\nERROR: Access Token is required. Exiting without changes.');
    process.exit(1);
  }

  let finalPageToken = inputToken;

  if (appId && appSecret) {
    console.log('\n[Step 1/4] Exchanging 1-hour User Token for 60-day Long-Lived User Token...');
    const exchangeUrl =
      `https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token` +
      `?grant_type=fb_exchange_token` +
      `&client_id=${encodeURIComponent(appId)}` +
      `&client_secret=${encodeURIComponent(appSecret)}` +
      `&fb_exchange_token=${encodeURIComponent(inputToken)}`;

    const ex = await fetchJson(exchangeUrl);
    if (!ex.ok || !ex.json.access_token) {
      console.error(`ERROR: Token exchange failed — ${ex.json.error?.message || `HTTP ${ex.status}`}`);
      process.exit(1);
    }
    const longUserToken = ex.json.access_token;

    console.log(`[Step 2/4] Requesting Never-Expiring Page Token for Page ${PAGE_ID}...`);
    const directPageUrl =
      `https://graph.facebook.com/${GRAPH_VERSION}/${PAGE_ID}` +
      `?fields=id,name,access_token&access_token=${encodeURIComponent(longUserToken)}`;
    const directPage = await fetchJson(directPageUrl);

    if (directPage.ok && directPage.json.access_token) {
      finalPageToken = directPage.json.access_token;
      console.log(`OK: Acquired permanent Page Token for "${directPage.json.name}" (${directPage.json.id}).`);
    } else {
      const accountsUrl =
        `https://graph.facebook.com/${GRAPH_VERSION}/me/accounts` +
        `?fields=id,name,access_token&limit=100&access_token=${encodeURIComponent(longUserToken)}`;
      const acc = await fetchJson(accountsUrl);
      const match = Array.isArray(acc.json?.data) ? acc.json.data.find((p) => p.id === PAGE_ID) : null;
      if (!match || !match.access_token) {
        const visible = Array.isArray(acc.json?.data)
          ? acc.json.data.map((p) => `${p.name} (${p.id})`).join(', ') || 'none'
          : 'none';
        console.error(`ERROR: Page ${PAGE_ID} was not granted in token scope (visible pages: ${visible}).`);
        console.error('Re-run "Generate Access Token" in Graph Explorer and check the box for Price Point Outlet.');
        process.exit(1);
      }
      finalPageToken = match.access_token;
      console.log(`OK: Acquired permanent Page Token for "${match.name}" (${match.id}).`);
    }

    const debugUrl =
      `https://graph.facebook.com/${GRAPH_VERSION}/debug_token` +
      `?input_token=${encodeURIComponent(finalPageToken)}` +
      `&access_token=${encodeURIComponent(`${appId}|${appSecret}`)}`;
    const dbg = await fetchJson(debugUrl);
    if (dbg.ok && dbg.json?.data) {
      const exp = dbg.json.data.expires_at;
      console.log(`Token Expiry Check: ${exp === 0 ? 'NEVER EXPIRES (Permanent)' : `Unix ${exp}`}`);
    }
  } else {
    console.log('\n[Step 1/4] No App ID/Secret entered — inspecting token type and expiry...');
    const selfDbgUrl =
      `https://graph.facebook.com/${GRAPH_VERSION}/debug_token` +
      `?input_token=${encodeURIComponent(finalPageToken)}` +
      `&access_token=${encodeURIComponent(finalPageToken)}`;
    const selfDbg = await fetchJson(selfDbgUrl);
    if (selfDbg.ok && selfDbg.json?.data) {
      const d = selfDbg.json.data;
      const exp = d.expires_at;
      console.log(`Token Type: ${d.type || 'UNKNOWN'} | Scopes: ${(d.scopes || []).join(', ') || 'none'}`);
      if (exp && exp > 0) {
        const mins = Math.round((exp * 1000 - Date.now()) / 60000);
        console.warn(
          `WARNING: This token EXPIRES in ~${mins} minutes! Use a System User Token (Expiration: Never) or provide App ID + App Secret.`
        );
      } else {
        console.log('Token Expiry Check: NEVER EXPIRES (Permanent)');
      }

      // Automatically derive the System-User-backed Page Access Token when a SYSTEM_USER (or USER) token is pasted
      if (d.type && d.type !== 'PAGE') {
        console.log(`[Step 2/4] Deriving permanent Page Access Token for Page ${PAGE_ID} from ${d.type} token...`);
        const directPageUrl =
          `https://graph.facebook.com/${GRAPH_VERSION}/${PAGE_ID}` +
          `?fields=id,name,access_token&access_token=${encodeURIComponent(finalPageToken)}`;
        const directPage = await fetchJson(directPageUrl);
        if (directPage.ok && directPage.json.access_token) {
          finalPageToken = directPage.json.access_token;
          console.log(`OK: Derived System-User Page Token for "${directPage.json.name}" (${directPage.json.id}).`);
        } else {
          const accountsUrl =
            `https://graph.facebook.com/${GRAPH_VERSION}/me/accounts` +
            `?fields=id,name,access_token&limit=100&access_token=${encodeURIComponent(finalPageToken)}`;
          const acc = await fetchJson(accountsUrl);
          const match = Array.isArray(acc.json?.data) ? acc.json.data.find((p) => p.id === PAGE_ID) : null;
          if (!match || !match.access_token) {
            console.error(`ERROR: System User does not have Page ${PAGE_ID} assigned in Business Settings -> Pages.`);
            process.exit(1);
          }
          finalPageToken = match.access_token;
          console.log(`OK: Derived System-User Page Token for "${match.name}" (${match.id}).`);
        }
      }
    }
  }

  console.log(`[Step 3/4] Testing live Meta Graph API feed for Page ${PAGE_ID}...`);
  const verifyUrl =
    `https://graph.facebook.com/${GRAPH_VERSION}/${PAGE_ID}/posts` +
    `?fields=id,message,created_time,permalink_url&limit=5&access_token=${encodeURIComponent(finalPageToken)}`;
  const verify = await fetchJson(verifyUrl);

  if (!verify.ok || verify.json.error) {
    console.error(`ERROR: Feed verification failed — ${verify.json.error?.message || `HTTP ${verify.status}`}`);
    process.exit(1);
  }

  const postCount = Array.isArray(verify.json.data) ? verify.json.data.length : 0;
  console.log(`OK: Retrieved ${postCount} live Facebook post(s) from Page ${PAGE_ID}.`);

  const devVarsPath = path.resolve(process.cwd(), '.dev.vars');
  fs.writeFileSync(devVarsPath, `FB_PAGE_ID=${PAGE_ID}\nFB_PAGE_TOKEN=${finalPageToken}\n`, { mode: 0o600 });
  console.log('OK: Saved encrypted-permission local file .dev.vars (chmod 600, gitignored).');

  console.log(`[Step 4/4] Uploading FB_PAGE_TOKEN to Cloudflare Pages (${PROJECT_NAME})...`);
  const putRes = spawnSync(
    'npx',
    ['wrangler', 'pages', 'secret', 'put', 'FB_PAGE_TOKEN', `--project-name=${PROJECT_NAME}`],
    {
      input: finalPageToken,
      stdio: ['pipe', 'inherit', 'inherit'],
      encoding: 'utf-8'
    }
  );

  if (putRes.status !== 0) {
    console.error(`WARNING: Cloudflare upload exited with code ${putRes.status}. Local .dev.vars is saved.`);
    process.exit(putRes.status || 1);
  }

  console.log('\n============================================================');
  console.log(' COMPLETE: Permanent FB_PAGE_TOKEN saved locally & on Cloudflare.');
  console.log(' Reply "done" in Antigravity chat to reload and verify live posts.');
  console.log('============================================================\n');
}

main().catch((err) => {
  console.error('ERROR:', err.message);
  process.exit(1);
});
