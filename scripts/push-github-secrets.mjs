#!/usr/bin/env node
/**
 * Uploads the 6 required Facebook & Google Business Profile secrets from local .dev.vars
 * directly into GitHub Actions Repository Secrets via `gh secret set` (zero terminal echo).
 *
 * Usage:
 *   node scripts/push-github-secrets.mjs
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const REPO = 'pricepointoutlet757/Price-Point-Outlet-Site';
const DEV_VARS_PATH = path.join(process.cwd(), '.dev.vars');
const REQUIRED_KEYS = [
  'FB_PAGE_ID',
  'FB_PAGE_TOKEN',
  'GBP_CLIENT_ID',
  'GBP_CLIENT_SECRET',
  'GBP_REFRESH_TOKEN',
  'GBP_LOCATION_NAME'
];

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

const vars = parseDevVars(DEV_VARS_PATH);
const missing = REQUIRED_KEYS.filter((k) => !vars[k]);
if (missing.length) {
  console.error(`Missing keys in .dev.vars: ${missing.join(', ')}`);
  process.exit(1);
}

for (const key of REQUIRED_KEYS) {
  const res = spawnSync('gh', ['secret', 'set', key, '--repo', REPO], {
    input: vars[key],
    encoding: 'utf8',
    stdio: ['pipe', 'inherit', 'inherit']
  });
  if (res.status !== 0) {
    console.error(`Failed to set GitHub secret: ${key}. Ensure \`gh auth login\` is authenticated.`);
    process.exit(1);
  }
  console.log(`Encrypted GitHub Actions secret: ${key} -> ${REPO}`);
}

console.log('All 6 GitHub Actions secrets configured for daily Sun-Sun GBP sync.');
