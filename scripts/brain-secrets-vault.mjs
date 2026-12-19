#!/usr/bin/env node
/**
 * brain-secrets-vault.mjs — Store Employee Portal + nightly backup secrets in Cloudflare (masked input, zero echo).
 *
 * Writes encrypted secrets only; never prints values; never writes them to Git-tracked files.
 *
 *   Pages project "price-point-outlet-site" (production):
 *     ACCESS_TEAM_DOMAIN   e.g. price-point-outlet.cloudflareaccess.com
 *     ACCESS_AUD           Application Audience (AUD) tag(s) of both Access apps, comma-separated
 *     ADMIN_EMAILS         Owner Google accounts allowed into /portal/brain (comma-separated)
 *
 *   Worker "ppo-brain-backup" (nightly Drive backup):
 *     GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GDRIVE_REFRESH_TOKEN
 *     -> read silently from local .dev.vars (GBP_CLIENT_ID, GBP_CLIENT_SECRET, GDRIVE_REFRESH_TOKEN)
 *
 * Usage:
 *   node scripts/brain-secrets-vault.mjs            # Pages portal secrets (prompts) + backup Worker secrets (.dev.vars)
 *   node scripts/brain-secrets-vault.mjs --pages    # only Pages portal secrets
 *   node scripts/brain-secrets-vault.mjs --worker   # only backup Worker secrets
 *   node scripts/brain-secrets-vault.mjs --calendar # store private combined Google Calendar embed URL (GCAL_EMBED_URL)
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WRANGLER = (process.env.WRANGLER_CMD || 'npx -y wrangler@4.45.0').split(/\s+/);
const PROJECT = 'price-point-outlet-site';
const WORKER_CONFIG = 'workers/brain-backup/wrangler.toml';
const args = new Set(process.argv.slice(2));
const doCalendar = args.has('--calendar');
const doPages = !doCalendar && !args.has('--worker');
const doWorker = !doCalendar && !args.has('--pages');

function ask(question, { mask = false, def = '' } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = (s) => { if (!muted) rl.output.write(s); else if (s.includes('\n')) rl.output.write('\n'); else rl.output.write('*'); };
    rl.question(`${question}${def ? ` [${mask ? 'saved default' : def}]` : ''}: `, (ans) => { rl.close(); resolve((ans || '').trim() || def); });
    muted = mask;
  });
}

function putSecret(name, value, target) {
  const base = target === 'pages'
    ? ['pages', 'secret', 'put', name, '--project-name', PROJECT]
    : ['secret', 'put', name, '--config', WORKER_CONFIG];
  const res = spawnSync(WRANGLER[0], [...WRANGLER.slice(1), ...base], { cwd: ROOT, input: `${value}\n`, encoding: 'utf8' });
  if (res.status !== 0) {
    const err = String(res.stderr || res.stdout || '').split('\n').filter((l) => /error|✘/i.test(l)).slice(0, 3).join(' ');
    throw new Error(`Failed to store ${name} (${target}): ${err.replace(/[A-Za-z0-9_\-./]{24,}/g, '[REDACTED]')}`);
  }
  console.log(`  ✔ ${name} stored (${target === 'pages' ? `Pages: ${PROJECT}` : 'Worker: ppo-brain-backup'})`);
}

function readDevVars() {
  const file = path.join(ROOT, '.dev.vars');
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}

async function main() {
  console.log('# Corporate Brain Secrets Vault (values are masked and never printed)\n');
  if (doCalendar) {
    console.log('## Private Google Calendar Embed (PricePointOutlet + PPO Store)');
    console.log('In Google Calendar -> Settings -> Settings for my calendars -> PPO Store -> Integrate calendar -> copy "Calendar ID".\n');
    const primaryId = await ask('Primary Calendar ID (store Google email)', { mask: true });
    if (!primaryId || !primaryId.includes('@')) throw new Error('Primary Calendar ID must be a valid calendar email/ID.');
    const storeId = await ask('Second Calendar ID (PPO Store — press Enter to skip)', { mask: true });
    const params = new URLSearchParams({
      ctz: 'America/New_York',
      mode: 'AGENDA',
      showTitle: '0',
      showPrint: '0',
      showTz: '0',
      wkst: '1'
    });
    params.append('src', primaryId);
    params.append('color', '#00d09c');
    if (storeId) {
      params.append('src', storeId);
      params.append('color', '#ff1fa9');
    }
    const embedUrl = `https://calendar.google.com/calendar/embed?${params.toString()}`;
    putSecret('GCAL_EMBED_URL', embedUrl, 'pages');
    console.log('  → Calendar embed applies on the next Pages deployment (push to main, or "Retry deployment" in Cloudflare Pages).\n');
  }
  if (doPages) {
    console.log('## Pages portal secrets');
    console.log('Find the AUD tag: Cloudflare One > Access > Applications > (app) > Overview/Settings > "Application Audience (AUD) Tag".\n');
    const team = await ask('Team domain', { def: 'price-point-outlet.cloudflareaccess.com' });
    if (!/^[a-z0-9-]+\.cloudflareaccess\.com$/i.test(team)) throw new Error('Team domain must look like <name>.cloudflareaccess.com');
    const audPortal = await ask('AUD tag — "PPO Employee Portal" app', { mask: true });
    const audBrain = await ask('AUD tag — "PPO Corporate Brain" app (Enter to skip if one app)', { mask: true });
    const auds = [audPortal, audBrain].filter(Boolean);
    if (!auds.length || auds.some((a) => !/^[a-f0-9]{64}$/i.test(a))) throw new Error('Each AUD tag must be a 64-character hex string.');
    const admins = await ask('Owner admin emails (comma-separated)', { mask: true });
    if (!admins || !admins.split(',').every((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.trim()))) throw new Error('ADMIN_EMAILS must be one or more comma-separated email addresses.');
    putSecret('ACCESS_TEAM_DOMAIN', team.toLowerCase(), 'pages');
    putSecret('ACCESS_AUD', auds.join(','), 'pages');
    putSecret('ADMIN_EMAILS', admins.toLowerCase().replace(/\s+/g, ''), 'pages');
    console.log('  → Secrets apply on the next Pages deployment (push to main, or "Retry deployment" in the dashboard).\n');
  }
  if (doWorker) {
    console.log('## Backup & Weekly Review Worker secrets (from .dev.vars)');
    const v = readDevVars();
    const map = {
      GOOGLE_CLIENT_ID: v.GBP_CLIENT_ID,
      GOOGLE_CLIENT_SECRET: v.GBP_CLIENT_SECRET,
      GDRIVE_REFRESH_TOKEN: v.GDRIVE_REFRESH_TOKEN,
      GMAIL_REFRESH_TOKEN: v.GBP_REFRESH_TOKEN
    };
    for (const [name, value] of Object.entries(map)) {
      if (!value) throw new Error(`.dev.vars is missing the source value for ${name}.`);
      putSecret(name, value, 'worker');
    }
    const reviewTo = (v.PORTAL_DEV_EMAIL || '').trim() || await ask('Weekly review recipient email', { mask: true });
    if (reviewTo && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(reviewTo)) putSecret('REVIEW_EMAIL_TO', reviewTo.toLowerCase(), 'worker');
  }
  console.log('\nDone.');
}

main().catch((e) => { console.error(`✖ ${e.message}`); process.exit(1); });
