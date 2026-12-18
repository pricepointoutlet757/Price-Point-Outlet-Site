#!/usr/bin/env node
/**
 * Restores Price Point Outlet's standard year-round Google Business Profile regularHours:
 *   - Thursday:  10:00 AM – 6:00 PM (10:00 – 18:00)
 *   - Friday:    10:00 AM – 6:00 PM (10:00 – 18:00)
 *   - Saturday:  10:00 AM – 6:00 PM (10:00 – 18:00)
 *   - Sunday:    10:00 AM – 5:00 PM (10:00 – 17:00)
 *   - Mon–Wed:   Closed (omitted from regularHours.periods)
 *
 * Uses official Business Information API v1 (`locations.patch?updateMask=regularHours`),
 * which leaves `specialHours` (e.g., Dec 31 New Year's Eve) 100% untouched.
 *
 * Flags:
 *   --dry-run                       Reads live GBP hours and prints planned diff without patching.
 *   --apply                         Executes PATCH if current regularHours differ from target.
 *   --only-on-or-after=YYYY-MM-DD   Safety date gate in America/New_York timezone for cron runs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEV_VARS_PATH = path.join(ROOT, '.dev.vars');

const TARGET_REGULAR_PERIODS = [
  { openDay: 'THURSDAY', openTime: { hours: 10 }, closeDay: 'THURSDAY', closeTime: { hours: 18 } },
  { openDay: 'FRIDAY', openTime: { hours: 10 }, closeDay: 'FRIDAY', closeTime: { hours: 18 } },
  { openDay: 'SATURDAY', openTime: { hours: 10 }, closeDay: 'SATURDAY', closeTime: { hours: 18 } },
  { openDay: 'SUNDAY', openTime: { hours: 10 }, closeDay: 'SUNDAY', closeTime: { hours: 17 } }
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

function getEasternDateIso() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function normalizePeriod(p) {
  const oh = Number(p?.openTime?.hours || 0);
  const om = Number(p?.openTime?.minutes || 0);
  const ch = Number(p?.closeTime?.hours || 0);
  const cm = Number(p?.closeTime?.minutes || 0);
  return `${String(p?.openDay || '').toUpperCase()}:${oh}:${om}-${String(p?.closeDay || p?.openDay || '').toUpperCase()}:${ch}:${cm}`;
}

function periodsMatchTarget(currentPeriods) {
  if (!Array.isArray(currentPeriods)) return false;
  const cur = currentPeriods.map(normalizePeriod).sort().join('|');
  const tgt = TARGET_REGULAR_PERIODS.map(normalizePeriod).sort().join('|');
  return cur === tgt;
}

async function main() {
  const args = process.argv.slice(2);
  const isApply = args.includes('--apply');
  const isDryRun = args.includes('--dry-run') || !isApply;
  const gateArg = args.find((a) => a.startsWith('--only-on-or-after='));
  const gateDate = gateArg ? gateArg.split('=')[1].trim() : '';

  const easternToday = getEasternDateIso();
  console.log(`[GBP Regular Hours Restore] Eastern Date: ${easternToday} | Mode: ${isDryRun ? 'DRY-RUN' : 'APPLY'}`);

  if (gateDate && easternToday < gateDate) {
    console.log(`[SKIP] Current Eastern date (${easternToday}) is before gate date (${gateDate}). Exiting cleanly.`);
    return;
  }

  const fileVars = parseDevVars(DEV_VARS_PATH);
  const clientId = process.env.GBP_CLIENT_ID || fileVars.GBP_CLIENT_ID;
  const clientSecret = process.env.GBP_CLIENT_SECRET || fileVars.GBP_CLIENT_SECRET;
  const refreshToken = process.env.GBP_REFRESH_TOKEN || fileVars.GBP_REFRESH_TOKEN;
  const locationName = process.env.GBP_LOCATION_NAME || fileVars.GBP_LOCATION_NAME;

  if (!clientId || !clientSecret || !refreshToken || !locationName) {
    throw new Error('Missing GBP_CLIENT_ID, GBP_CLIENT_SECRET, GBP_REFRESH_TOKEN, or GBP_LOCATION_NAME.');
  }

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    })
  });
  const tokenJson = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(`GBP OAuth refresh failed: ${tokenJson.error_description || tokenJson.error || tokenRes.status}`);
  }

  const shortLoc = locationName.replace(/^accounts\/[^/]+\//, '');
  const getUrl = `https://mybusinessbusinessinformation.googleapis.com/v1/${shortLoc}?readMask=name,title,regularHours,specialHours`;
  const getRes = await fetch(getUrl, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${tokenJson.access_token}`
    }
  });
  const currentLoc = await getRes.json().catch(() => ({}));
  if (!getRes.ok || currentLoc.error) {
    throw new Error(`GBP GET HTTP ${getRes.status}: ${JSON.stringify(currentLoc.error || currentLoc)}`);
  }

  const currentPeriods = currentLoc.regularHours?.periods || [];
  const specialCount = (currentLoc.specialHours?.specialHourPeriods || []).length;
  console.log(`Location: ${currentLoc.title || shortLoc}`);
  console.log('Current live regularHours:', JSON.stringify(currentPeriods));
  console.log(`Preserved specialHours entries on profile: ${specialCount} (untouched by updateMask=regularHours)`);
  console.log('Target regularHours:', JSON.stringify(TARGET_REGULAR_PERIODS));

  if (periodsMatchTarget(currentPeriods)) {
    console.log('[NO-OP] Live Google Business Profile regularHours already match Thu–Sat 10a–6p, Sun 10a–5p.');
    return;
  }

  if (isDryRun) {
    console.log('[DRY-RUN PASS] OAuth & GBP read verified. Run with --apply on Dec 25 evening to switch regularHours.');
    return;
  }

  const patchUrl = `https://mybusinessbusinessinformation.googleapis.com/v1/${shortLoc}?updateMask=regularHours`;
  const patchRes = await fetch(patchUrl, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenJson.access_token}`
    },
    body: JSON.stringify({
      regularHours: {
        periods: TARGET_REGULAR_PERIODS
      }
    })
  });
  const patchJson = await patchRes.json().catch(() => ({}));
  if (!patchRes.ok || patchJson.error) {
    throw new Error(`GBP PATCH HTTP ${patchRes.status}: ${JSON.stringify(patchJson.error || patchJson)}`);
  }

  console.log('[APPLIED] Successfully restored regularHours on Google Business Profile:');
  console.log(JSON.stringify(patchJson.regularHours?.periods || [], null, 2));
}

main().catch((err) => {
  console.error('[FATAL]', err.message);
  process.exit(1);
});
