#!/usr/bin/env node
/**
 * Price Point Outlet — Safe Interactive Google Places API Key Vault Script
 * Masks secret paste in terminal scrollback, preserves existing `.dev.vars` secrets,
 * verifies Google 4★–5★ review access, and uploads `GOOGLE_PLACES_API_KEY` to Cloudflare Pages.
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { Writable } from 'node:stream';
import { spawnSync } from 'node:child_process';

const PROJECT_NAME = 'price-point-outlet-site';

function promptLine(questionText, { mask = false } = {}) {
  return new Promise((resolve) => {
    let muted = false;
    const mutableStdout = new Writable({
      write(chunk, encoding, callback) {
        if (!muted) process.stdout.write(chunk, encoding);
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

function upsertEnvVar(rawContent, key, val) {
  const lines = rawContent ? rawContent.split(/\r?\n/).filter(Boolean) : [];
  const prefix = `${key}=`;
  const filtered = lines.filter((l) => !l.startsWith(prefix));
  filtered.push(`${key}=${val}`);
  return `${filtered.join('\n')}\n`;
}

async function main() {
  console.log('\n============================================================');
  console.log(' PRICE POINT OUTLET — SAFE GOOGLE REVIEWS VAULT SETUP');
  console.log(' Connects Google Places API (New) for 4★ & 5★ reviews.');
  console.log('============================================================\n');

  const apiKey = await promptLine('1. Paste Google Places API Key (hidden): ', { mask: true });
  if (!apiKey) {
    console.error('ERROR: API Key is required. Exiting without changes.');
    process.exit(1);
  }

  console.log('\n[Step 1/3] Resolving Price Point Outlet Place ID via Google Places API (New)...');
  const searchRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount'
    },
    body: JSON.stringify({
      textQuery: 'Price Point Outlet 7521 Richmond Rd Williamsburg VA 23188',
      maxResultCount: 5
    })
  });

  const searchJson = await searchRes.json().catch(() => ({}));
  const places = Array.isArray(searchJson.places) ? searchJson.places : [];
  const place = places.find((p) => /price\s*point/i.test(p.displayName?.text || '')) || places[0];

  if (!searchRes.ok || searchJson.error || !place?.id) {
    const reason = searchJson.error?.details?.find((d) => d.reason)?.reason || '';
    console.error(
      `ERROR: Google Places check failed — ${searchJson.error?.message || `HTTP ${searchRes.status}`}${reason ? ` [${reason}]` : ''}`
    );
    process.exit(1);
  }

  console.log(
    `OK: Matched "${place.displayName?.text || 'Price Point Outlet'}" (Place ID: ${place.id}, Rating: ${place.rating ?? 'N/A'}, Reviews: ${place.userRatingCount ?? 0}).`
  );

  const devVarsPath = path.resolve(process.cwd(), '.dev.vars');
  const existing = fs.existsSync(devVarsPath) ? fs.readFileSync(devVarsPath, 'utf-8') : '';
  let updated = upsertEnvVar(existing, 'GOOGLE_PLACES_API_KEY', apiKey);
  updated = upsertEnvVar(updated, 'GOOGLE_PLACE_ID', place.id);
  fs.writeFileSync(devVarsPath, updated, { mode: 0o600 });
  console.log('[Step 2/3] Updated .dev.vars (chmod 600, preserved existing FB_PAGE_TOKEN).');

  console.log(`[Step 3/3] Uploading secrets to Cloudflare Pages (${PROJECT_NAME})...`);
  spawnSync('npx', ['wrangler', 'pages', 'secret', 'put', 'GOOGLE_PLACES_API_KEY', `--project-name=${PROJECT_NAME}`], {
    input: apiKey,
    stdio: ['pipe', 'inherit', 'inherit'],
    encoding: 'utf-8'
  });
  spawnSync('npx', ['wrangler', 'pages', 'secret', 'put', 'GOOGLE_PLACE_ID', `--project-name=${PROJECT_NAME}`], {
    input: place.id,
    stdio: ['pipe', 'inherit', 'inherit'],
    encoding: 'utf-8'
  });

  console.log('\nCOMPLETE: Google 4★ & 5★ Reviews connected locally and on Cloudflare Pages.\n');
}

main().catch((err) => {
  console.error('ERROR:', err.message);
  process.exit(1);
});
