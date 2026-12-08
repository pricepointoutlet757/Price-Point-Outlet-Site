#!/usr/bin/env node
/**
 * Price Point Outlet — Google Business Profile Takeout Review Importer
 * Finds the newest `takeout-*.zip` in ~/Downloads (or accepts a path argument),
 * extracts all 4★ & 5★ written reviews for Price Point Outlet, and writes them
 * into `functions/api/reviews.js` (`GOOGLE_SEED_REVIEWS`) for live deduplication.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const GOOGLE_MAPS_PLACE_URL =
  'https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu';

function mapStarRating(raw) {
  if (typeof raw === 'number') return raw;
  const map = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };
  return map[String(raw || '').toUpperCase()] || 0;
}

function cleanComment(raw) {
  let text = String(raw || '').trim();
  if (!text) return '';
  const origIdx = text.indexOf('\n\n(Original)\n');
  if (text.startsWith('(Translated by Google)') && origIdx !== -1) {
    text = text.replace(/^\(Translated by Google\)\s*/i, '').slice(0, origIdx).trim();
  }
  return text;
}

function findDefaultTakeoutSource() {
  const downloads = path.join(os.homedir(), 'Downloads');
  if (!fs.existsSync(downloads)) return null;
  const entries = fs
    .readdirSync(downloads)
    .filter((name) => /^takeout/i.test(name) && !/\.download$/i.test(name))
    .map((name) => {
      const full = path.join(downloads, name);
      const stat = fs.statSync(full);
      return { full, mtimeMs: stat.mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);
  return entries[0]?.full || null;
}

function collectJsonPayloadsFromDir(dirPath, out = []) {
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectJsonPayloadsFromDir(full, out);
    } else if (/reviews.*\.json$/i.test(entry.name)) {
      out.push({ sourceName: full, content: fs.readFileSync(full, 'utf-8') });
    }
  }
  return out;
}

function collectJsonPayloads(targetPath) {
  const stat = fs.statSync(targetPath);
  if (stat.isDirectory()) {
    return collectJsonPayloadsFromDir(targetPath);
  }
  if (/\.json$/i.test(targetPath)) {
    return [{ sourceName: targetPath, content: fs.readFileSync(targetPath, 'utf-8') }];
  }
  if (/\.zip$/i.test(targetPath)) {
    const listing = execFileSync('/usr/bin/unzip', ['-Z1', targetPath], { encoding: 'utf-8' })
      .split(/\r?\n/)
      .filter((line) => /reviews.*\.json$/i.test(line));
    return listing.map((entry) => ({
      sourceName: entry,
      content: execFileSync('/usr/bin/unzip', ['-p', targetPath, entry], { encoding: 'utf-8' })
    }));
  }
  throw new Error(`Unsupported file format: ${targetPath}`);
}

function main() {
  const argPath = process.argv[2] ? path.resolve(process.argv[2]) : findDefaultTakeoutSource();
  if (!argPath || !fs.existsSync(argPath)) {
    console.error('ERROR: No Google Takeout archive found in ~/Downloads.');
    console.error('Usage: node scripts/import-google-takeout.mjs [path/to/takeout.zip]');
    process.exit(1);
  }

  console.log(`Reading Google Takeout source: ${argPath}`);
  const payloads = collectJsonPayloads(argPath);
  if (!payloads.length) {
    console.error('ERROR: No reviews*.json files found inside that archive. Make sure "Google Business Profile" was checked in Google Takeout.');
    process.exit(1);
  }

  // Prefer files in a Price Point Outlet folder if multiple locations exist in the account
  const ppoPayloads = payloads.filter((p) => /price\s*point/i.test(p.sourceName));
  const activePayloads = ppoPayloads.length ? ppoPayloads : payloads;

  const rawReviews = [];
  for (const p of activePayloads) {
    try {
      const parsed = JSON.parse(p.content);
      if (Array.isArray(parsed.reviews)) rawReviews.push(...parsed.reviews);
      else if (Array.isArray(parsed)) rawReviews.push(...parsed);
    } catch (_) {}
  }

  const seen = new Set();
  const seedItems = [];

  for (let i = 0; i < rawReviews.length; i++) {
    const r = rawReviews[i];
    if (!r) continue;
    const stars = mapStarRating(r.starRating ?? r.rating);
    if (stars < 4) continue;

    const text = cleanComment(r.comment ?? r.text?.text ?? r.text ?? '');
    if (!text) continue;

    const author = String(r.reviewer?.displayName || r.authorAttribution?.displayName || '').trim();
    const createdAt = r.createTime || r.updateTime || r.publishTime || null;
    const key = `${author.toLowerCase()}|${text.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 56)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    seedItems.push({
      id: `gg_seed_${r.reviewId || i}`,
      source: 'google',
      stars,
      recommends: true,
      author,
      text,
      createdAt,
      url: GOOGLE_MAPS_PLACE_URL
    });
  }

  seedItems.sort((a, b) => {
    const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tb - ta;
  });

  const reviewsApiPath = path.resolve(process.cwd(), 'functions/api/reviews.js');
  const currentCode = fs.readFileSync(reviewsApiPath, 'utf-8');
  const replacementBlock = `/* BEGIN_GOOGLE_SEED */\nconst GOOGLE_SEED_REVIEWS = ${JSON.stringify(seedItems, null, 2)};\n/* END_GOOGLE_SEED */`;

  if (!/\/\* BEGIN_GOOGLE_SEED \*\/[\s\S]*?\/\* END_GOOGLE_SEED \*\//.test(currentCode)) {
    console.error('ERROR: Could not find GOOGLE_SEED_REVIEWS markers in functions/api/reviews.js.');
    process.exit(1);
  }

  const nextCode = currentCode.replace(
    /\/\* BEGIN_GOOGLE_SEED \*\/[\s\S]*?\/\* END_GOOGLE_SEED \*\//,
    replacementBlock
  );
  fs.writeFileSync(reviewsApiPath, nextCode, 'utf-8');

  console.log(
    `COMPLETE: Imported ${seedItems.length} verified 4★ & 5★ written Google reviews (from ${rawReviews.length} total ratings) into functions/api/reviews.js.`
  );
}

main();
