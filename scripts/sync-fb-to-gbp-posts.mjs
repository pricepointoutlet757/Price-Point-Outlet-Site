#!/usr/bin/env node
/**
 * Deterministic Zero-AI Facebook Hot Deals -> Google Business Profile LocalPosts Sync
 *
 * Usage:
 *   node scripts/sync-fb-to-gbp-posts.mjs                     # Dry-run preview (default, 0 writes)
 *   node scripts/sync-fb-to-gbp-posts.mjs --publish --limit=5 # Publish up to 5 new priced deals to Google Maps
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DEV_VARS_PATH = path.join(ROOT, '.dev.vars');
const STATE_PATH = path.join(ROOT, '.wrangler', 'gbp-synced-posts.json');
const DEFAULT_FB_PAGE_ID = '831836733344598';
const SITE_HOME_URL = 'https://pricepointoutlet.us/';

function parseDevVars(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

function sanitizeError(msg) {
  return String(msg || 'Unknown error')
    .replace(/access_token=[^&\s"']+/gi, 'access_token=[REDACTED]')
    .replace(/client_secret=[^&\s"']+/gi, 'client_secret=[REDACTED]')
    .replace(/refresh_token=[^&\s"']+/gi, 'refresh_token=[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [REDACTED]');
}

function makeRefCode(fbPostId) {
  return crypto.createHash('sha256').update(String(fbPostId)).digest('hex').slice(0, 6).toUpperCase();
}

function extractPriceText(msg) {
  if (!msg) return '';
  const cleaned = msg.replace(
    /\b(?:retail|msrp|was|reg(?:ular)?|comp(?:are)?|online|amazon|walmart|target)\s*(?:price|is|:)?\s*\$[0-9]{1,4}(?:\.[0-9]{1,2})?/gi,
    ' '
  );
  const matches = cleaned.match(/\$[0-9]{1,4}(?:\.[0-9]{1,2})?(?:\s*(?:each|ea\.?))?/gi);
  return matches && matches.length ? matches[0].trim().replace(/\s+/g, ' ') : '';
}

function loadSyncState() {
  try {
    if (fs.existsSync(STATE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.syncedFbIds)) {
        return parsed;
      }
    }
  } catch (_) {}
  return { syncedFbIds: [], history: [] };
}

function saveSyncState(state) {
  try {
    fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
    fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch (_) {}
}

async function fetchExistingGbpPosts(gbpLocationName, accessToken) {
  const all = [];
  let pageToken = '';
  let pages = 0;

  while (pages < 3) {
    pages++;
    const url = new URL(`https://mybusiness.googleapis.com/v4/${gbpLocationName}/localPosts`);
    url.searchParams.set('pageSize', '50');
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const res = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`
      }
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      if (pages === 1) {
        throw new Error(sanitizeError(json.error?.message || `HTTP ${res.status}`));
      }
      break;
    }

    if (Array.isArray(json.localPosts)) all.push(...json.localPosts);
    if (json.nextPageToken) {
      pageToken = json.nextPageToken;
    } else {
      break;
    }
  }

  return all;
}

async function main() {
  const args = process.argv.slice(2);
  const publish = args.includes('--publish');
  const limitArg = args.find((a) => a.startsWith('--limit='));
  const daysArg = args.find((a) => a.startsWith('--days='));
  const maxPosts = Math.max(1, Math.min(10, limitArg ? parseInt(limitArg.split('=')[1], 10) || 5 : 5));
  const lookbackDays = Math.max(1, Math.min(30, daysArg ? parseInt(daysArg.split('=')[1], 10) || 7 : 7));
  const cutoffMs = Date.now() - lookbackDays * 86400000;

  const env = { ...parseDevVars(DEV_VARS_PATH), ...process.env };
  const fbToken = (env.FB_PAGE_TOKEN || '').trim();
  const fbPageId = (env.FB_PAGE_ID || DEFAULT_FB_PAGE_ID).trim();
  const gbpClientId = (env.GBP_CLIENT_ID || '').trim();
  const gbpClientSecret = (env.GBP_CLIENT_SECRET || '').trim();
  const gbpRefreshToken = (env.GBP_REFRESH_TOKEN || '').trim();
  const gbpLocationName = (env.GBP_LOCATION_NAME || '').trim().replace(/^\/+/, '');

  if (!fbToken || !gbpClientId || !gbpClientSecret || !gbpRefreshToken || !gbpLocationName) {
    console.error('Missing required FB_PAGE_TOKEN or GBP_* credentials.');
    process.exit(1);
  }

  // 1. Exchange GBP OAuth Refresh Token
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: gbpClientId,
      client_secret: gbpClientSecret,
      refresh_token: gbpRefreshToken,
      grant_type: 'refresh_token'
    })
  });
  const tokenJson = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenJson.access_token) {
    console.error('GBP OAuth refresh failed:', sanitizeError(tokenJson.error_description || tokenJson.error));
    process.exit(1);
  }

  // 2. Fetch existing Google Business Profile LocalPosts for stateless deduplication
  const existingPosts = await fetchExistingGbpPosts(gbpLocationName, tokenJson.access_token);
  const existingRefs = new Set();
  const existingFingerprints = new Set();

  for (const p of existingPosts) {
    const sum = String(p?.summary || '').trim();
    if (!sum) continue;
    existingFingerprints.add(sum.slice(0, 80).toLowerCase());
    const refMatch = sum.match(/\(Ref #([A-F0-9]{6})\)/i);
    if (refMatch) existingRefs.add(refMatch[1].toUpperCase());
  }

  // 3. Fetch latest Facebook Showroom Deals
  const fbUrl = new URL(`https://graph.facebook.com/v24.0/${encodeURIComponent(fbPageId)}/posts`);
  fbUrl.searchParams.set('fields', 'id,message,full_picture,created_time,permalink_url');
  fbUrl.searchParams.set('limit', '25');
  fbUrl.searchParams.set('access_token', fbToken);

  const fbRes = await fetch(fbUrl.toString(), { headers: { Accept: 'application/json' } });
  const fbJson = await fbRes.json().catch(() => ({}));
  if (!fbRes.ok || fbJson.error) {
    console.error('Meta Graph posts fetch failed:', sanitizeError(fbJson.error?.message || fbRes.status));
    process.exit(1);
  }

  const state = loadSyncState();
  const syncedIds = new Set(state.syncedFbIds);
  const candidates = [];

  // Process oldest-to-newest among recent qualifying posts so newest ends up on top of Google Maps
  const rawFbPosts = Array.isArray(fbJson.data) ? [...fbJson.data] : [];
  const qualifying = [];

  for (const post of rawFbPosts) {
    if (!post?.id || syncedIds.has(post.id)) continue;

    const createdMs = post.created_time ? new Date(post.created_time).getTime() : 0;
    if (createdMs && createdMs < cutoffMs) continue;

    const refCode = makeRefCode(post.id);
    if (existingRefs.has(refCode)) continue;

    const msg = String(post.message || '').trim();
    if (!msg || /\bsold\b/i.test(msg) || !post.full_picture) continue;

    const price = extractPriceText(msg);
    if (!price) continue;

    const cleanBody = msg.replace(/\s+/g, ' ').slice(0, 950);
    const bodyWithoutPrice = cleanBody
      .replace(/\$[0-9]{1,4}(?:\.[0-9]{1,2})?(?:\s*(?:each|ea\.?))?/gi, '')
      .replace(/[^\p{L}\p{N}]+/gu, '')
      .trim();
    const headlinePart = bodyWithoutPrice
      ? `${price} at Price Point Outlet (Suite E, 7521-E Richmond Rd, Williamsburg, VA) — ${cleanBody}`
      : `${price} — Fresh showroom arrival at Price Point Outlet (Suite E, 7521-E Richmond Rd, Williamsburg, VA).`;
    const summary = `${headlinePart}\n\nIn-store purchase only; first come, first served. (Ref #${refCode})`.slice(
      0,
      1450
    );

    if (existingFingerprints.has(summary.slice(0, 80).toLowerCase())) continue;

    qualifying.push({
      fbPostId: post.id,
      refCode,
      price,
      createdTime: post.created_time,
      payload: {
        languageCode: 'en-US',
        topicType: 'STANDARD',
        summary,
        callToAction: {
          actionType: 'LEARN_MORE',
          url: SITE_HOME_URL
        },
        media: [
          {
            mediaFormat: 'PHOTO',
            sourceUrl: post.full_picture
          }
        ]
      }
    });
  }

  candidates.push(...qualifying.slice(0, maxPosts).reverse());

  console.log(
    `Mode: ${publish ? 'LIVE PUBLISH' : 'DRY-RUN PREVIEW'} | Lookback: ${lookbackDays}d | Existing GBP Posts: ${existingPosts.length} | Eligible New FB Deals: ${candidates.length}`
  );

  if (!candidates.length) {
    console.log('No unsynced priced Facebook deals found in lookback window.');
    return;
  }

  for (let i = 0; i < candidates.length; i++) {
    const item = candidates[i];
    console.log(`\n[${i + 1}/${candidates.length}] FB Post ${item.fbPostId} (${item.price}, Ref #${item.refCode}):`);
    console.log(`  CTA URL: ${SITE_HOME_URL}`);
    console.log(`  Summary: ${item.payload.summary.replace(/\n+/g, ' ').slice(0, 150)}...`);

    if (!publish) continue;

    const createRes = await fetch(`https://mybusiness.googleapis.com/v4/${gbpLocationName}/localPosts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${tokenJson.access_token}`
      },
      body: JSON.stringify(item.payload)
    });
    const createJson = await createRes.json().catch(() => ({}));
    if (!createRes.ok || createJson.error) {
      console.error(
        `  Failed to publish ${item.fbPostId}:`,
        sanitizeError(createJson.error?.message || createRes.status)
      );
      continue;
    }

    console.log(`  Published GBP LocalPost: ${createJson.name} (state=${createJson.state || 'LIVE'})`);
    state.syncedFbIds.push(item.fbPostId);
    state.history.push({
      fbPostId: item.fbPostId,
      refCode: item.refCode,
      gbpPostName: createJson.name || null,
      price: item.price,
      syncedAt: new Date().toISOString()
    });
    saveSyncState(state);
  }
}

main().catch((err) => {
  console.error('Sync aborted:', sanitizeError(err?.message));
  process.exit(1);
});
