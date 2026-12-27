#!/usr/bin/env node
/**
 * Price Point Outlet — Automated Google Search Console & IndexNow SEO Growth Engine
 *
 * Unattended zero-cost CLI powered by official Google Search Console API + IndexNow Protocol:
 *   1. --submit-sitemap : Submits https://pricepointoutlet.us/sitemap.xml & verifies 0 errors
 *   2. --indexnow       : Pushes all canonical EN + ES sitemap URLs to Bing, Yahoo, DuckDuckGo & ChatGPT Search
 *   3. --inspect        : Audits live Google index verdict, crawl date, canonicals & JSON-LD rich results across all sitemap URLs
 *   4. --keywords       : Pulls real organic search queries, striking-distance ranks (#4–#20), CTR gaps, and missing on-page terms -> docs/seo-keyword-radar.md
 *   5. --all (default)  : Runs --submit-sitemap, --inspect, --keywords, and --indexnow
 *
 * Usage:
 *   node scripts/gsc-seo-engine.mjs --all
 *   node scripts/gsc-seo-engine.mjs --inspect
 *   node scripts/gsc-seo-engine.mjs --keywords
 *   node scripts/gsc-seo-engine.mjs --submit-sitemap --indexnow
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DEV_VARS_PATH = path.join(ROOT, '.dev.vars');
const SITEMAP_PATH = path.join(ROOT, 'sitemap.xml');
const RADAR_DOC_PATH = path.join(ROOT, 'docs', 'seo-keyword-radar.md');

const SITE_PROPERTY = 'sc-domain:pricepointoutlet.us';
const PROD_ORIGIN = 'https://pricepointoutlet.us';
const SITEMAP_URL = `${PROD_ORIGIN}/sitemap.xml`;
const INDEXNOW_KEY = 'e4b91c7a2f8d4e0b9c6a3f1d8e5b2c4a';
const INDEXNOW_KEY_LOCATION = `${PROD_ORIGIN}/${INDEXNOW_KEY}.txt`;
const WEBMASTERS_V3 = 'https://www.googleapis.com/webmasters/v3';
const INSPECTION_V1 = 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect';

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

function sanitizeError(msg) {
  return String(msg || 'Unknown error')
    .replace(/access_token=[^&\s"']+/gi, 'access_token=[REDACTED]')
    .replace(/client_secret=[^&\s"']+/gi, 'client_secret=[REDACTED]')
    .replace(/refresh_token=[^&\s"']+/gi, 'refresh_token=[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [REDACTED]');
}

function readSitemapUrls() {
  if (!fs.existsSync(SITEMAP_PATH)) return [];
  const xml = fs.readFileSync(SITEMAP_PATH, 'utf8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
}

function collectLocalCorpusText() {
  const htmlFiles = [
    'index.html',
    'how-we-do-it.html',
    'wholesale-pallets.html',
    'visit.html',
    'reviews.html',
    'community.html',
    'jobs.html',
    'meet-amanda.html',
    'bin-store.html',
    'hampton-roads-outlet.html',
    'thrift-store-alternative-williamsburg.html'
  ];
  let combined = '';
  for (const f of htmlFiles) {
    const fp = path.join(ROOT, f);
    if (fs.existsSync(fp)) {
      combined += ' ' + fs.readFileSync(fp, 'utf8').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ');
    }
  }
  return combined.toLowerCase().replace(/\s+/g, ' ');
}

function isoDateDaysAgo(daysAgo) {
  const dt = new Date(Date.now() - daysAgo * 86400000);
  return dt.toISOString().slice(0, 10);
}

async function getGoogleAccessToken(env) {
  const clientId = (env.GBP_CLIENT_ID || '').trim();
  const clientSecret = (env.GBP_CLIENT_SECRET || '').trim();
  const refreshToken = (env.GBP_REFRESH_TOKEN || '').trim();
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Missing GBP_CLIENT_ID, GBP_CLIENT_SECRET, or GBP_REFRESH_TOKEN in .dev.vars.');
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    throw new Error(`OAuth token refresh failed: ${sanitizeError(json.error_description || json.error || res.status)}`);
  }
  const scopes = String(json.scope || '');
  if (!scopes.includes('webmasters')) {
    throw new Error(
      'GBP_REFRESH_TOKEN does not yet include the Search Console (webmasters) scope. Run: node scripts/authorize-gmail-delivery.mjs --skip-email'
    );
  }
  return json.access_token;
}

async function submitAndVerifySitemap(accessToken) {
  console.log('\n=== 1. Google Search Console Sitemap Submission ===');
  const headers = { Authorization: `Bearer ${accessToken}` };
  const putUrl = `${WEBMASTERS_V3}/sites/${encodeURIComponent(SITE_PROPERTY)}/sitemaps/${encodeURIComponent(SITEMAP_URL)}`;
  const putRes = await fetch(putUrl, { method: 'PUT', headers });
  if (!putRes.ok && putRes.status !== 204) {
    const body = await putRes.text();
    throw new Error(`Sitemap submit HTTP ${putRes.status}: ${sanitizeError(body)}`);
  }

  const getRes = await fetch(putUrl, { headers });
  const sm = await getRes.json().catch(() => ({}));
  const submitted = (sm.contents || []).reduce((acc, c) => acc + Number(c.submitted || 0), 0);
  const indexed = (sm.contents || []).reduce((acc, c) => acc + Number(c.indexed || 0), 0);
  console.log(
    `Submitted: ${SITEMAP_URL} | Pending: ${Boolean(sm.isPending)} | Errors: ${sm.errors || 0} | Warnings: ${sm.warnings || 0} | URLs Submitted: ${submitted} | Sitemap-Attributed Indexed: ${indexed}`
  );
  return { errors: Number(sm.errors || 0), warnings: Number(sm.warnings || 0), submitted, indexed };
}

async function pushIndexNow(urls) {
  console.log('\n=== 2. IndexNow Instant Multi-Engine Push (Bing · Yahoo · DuckDuckGo · ChatGPT Search) ===');
  if (!urls.length) {
    console.log('No URLs found in sitemap.xml.');
    return { ok: false, status: 0 };
  }
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: 'pricepointoutlet.us',
      key: INDEXNOW_KEY,
      keyLocation: INDEXNOW_KEY_LOCATION,
      urlList: urls
    })
  });
  const ok = res.status === 200 || res.status === 202;
  const note = !ok ? ` (${(await res.text()).slice(0, 140)})` : '';
  console.log(`IndexNow POST (${urls.length} URLs) -> HTTP ${res.status} ${ok ? 'ACCEPTED' : 'NOTICE'}${note}`);
  return { ok, status: res.status };
}

async function inspectAllPages(accessToken, urls) {
  console.log('\n=== 3. Live 14-Page Google URL Inspection & Rich-Result Schema Audit ===');
  const results = [];
  for (const u of urls) {
    const res = await fetch(INSPECTION_V1, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        inspectionUrl: u,
        siteUrl: SITE_PROPERTY,
        languageCode: 'en-US'
      })
    });
    const json = await res.json().catch(() => ({}));
    const idx = json.inspectionResult?.indexStatusResult || {};
    const rich = json.inspectionResult?.richResultsResult || {};
    const richTypes = (rich.detectedItems || []).map((d) => d.richResultType).filter(Boolean);
    const lastCrawl = idx.lastCrawlTime ? idx.lastCrawlTime.slice(0, 16).replace('T', ' ') + 'Z' : 'Never';
    const canMatch = idx.googleCanonical ? idx.googleCanonical === u : null;
    const row = {
      url: u,
      path: u.replace(PROD_ORIGIN, '') || '/',
      verdict: idx.verdict || json.error?.status || 'UNKNOWN',
      coverageState: idx.coverageState || json.error?.message || 'Unknown',
      lastCrawl,
      googleCanonical: idx.googleCanonical || '—',
      userCanonical: idx.userCanonical || '—',
      canonicalMatch: canMatch,
      richVerdict: rich.verdict || '—',
      richTypes
    };
    results.push(row);
    console.log(
      `  ${row.path.padEnd(20)} | ${String(row.verdict).padEnd(8)} | ${row.coverageState.padEnd(36)} | Crawl: ${row.lastCrawl.padEnd(18)} | Schema: ${richTypes.join(', ') || '—'}`
    );
  }
  return results;
}

async function analyzeKeywordsAndCtr(accessToken, inspectionRows) {
  console.log('\n=== 4. Search Analytics Keyword, Striking-Distance & CTR Opportunity Radar ===');
  const startDate = isoDateDaysAgo(90);
  const endDate = isoDateDaysAgo(2);
  const endpoint = `${WEBMASTERS_V3}/sites/${encodeURIComponent(SITE_PROPERTY)}/searchAnalytics/query`;
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`
  };

  const [qRes, pRes] = await Promise.all([
    fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ startDate, endDate, dimensions: ['query'], rowLimit: 100 })
    }),
    fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ startDate, endDate, dimensions: ['page'], rowLimit: 50 })
    })
  ]);

  const qJson = await qRes.json().catch(() => ({}));
  const pJson = await pRes.json().catch(() => ({}));
  const queryRows = Array.isArray(qJson.rows) ? qJson.rows : [];
  const pageRows = Array.isArray(pJson.rows) ? pJson.rows : [];

  const totalClicks = pageRows.reduce((s, r) => s + Number(r.clicks || 0), 0);
  const totalImpressions = pageRows.reduce((s, r) => s + Number(r.impressions || 0), 0);
  const avgCtr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;

  const corpus = collectLocalCorpusText();
  const strikingDistance = queryRows.filter((r) => r.position >= 4 && r.position <= 20);
  const lowCtrHighImp = queryRows.filter((r) => r.impressions >= 10 && r.ctr < 0.03);
  const uncoveredQueries = queryRows.filter((r) => {
    const term = String(r.keys?.[0] || '').toLowerCase().trim();
    return term && !corpus.includes(term);
  });

  console.log(
    `90-Day Website Organic Totals (${startDate} -> ${endDate}): ${totalClicks} Clicks | ${totalImpressions} Impressions | ${avgCtr.toFixed(1)}% CTR | ${queryRows.length} Tracked Queries`
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const inspTable =
    inspectionRows && inspectionRows.length
      ? `## 1. Live 14-Page Google Index & Schema Inspection (\`${todayIso}\`)\n\n| Page | Verdict | Google Coverage State | Last Crawl (UTC) | Rich Results |\n| :--- | :--- | :--- | :--- | :--- |\n` +
        inspectionRows
          .map(
            (r) =>
              `| \`${r.path}\` | **${r.verdict}** | ${r.coverageState} | \`${r.lastCrawl}\` | ${r.richTypes.join(', ') || '—'} |`
          )
          .join('\n') +
        '\n\n'
      : '';

  const queryTable = queryRows.length
    ? queryRows
        .slice(0, 25)
        .map(
          (r) =>
            `| \`${r.keys[0]}\` | ${r.clicks} | ${r.impressions} | ${(r.ctr * 100).toFixed(1)}% | #${r.position.toFixed(1)} |`
        )
        .join('\n')
    : '| *(New domain — Google Search Console query rows populate 48–72h after initial impressions)* | 0 | 0 | 0.0% | — |';

  const pageTable = pageRows.length
    ? pageRows
        .slice(0, 15)
        .map(
          (r) =>
            `| \`${r.keys[0].replace(PROD_ORIGIN, '') || '/'}\` | ${r.clicks} | ${r.impressions} | ${(r.ctr * 100).toFixed(1)}% | #${r.position.toFixed(1)} |`
        )
        .join('\n')
    : '| *(Awaiting first indexed organic Search impressions)* | 0 | 0 | 0.0% | — |';

  const strikingMd = strikingDistance.length
    ? strikingDistance
        .slice(0, 10)
        .map(
          (r) =>
            `- \`${r.keys[0]}\` — Rank **#${r.position.toFixed(1)}** (${r.impressions} impressions, ${r.clicks} clicks): reinforce exact phrase in page subheading or FAQ.`
        )
        .join('\n')
    : '- No positions #4–#20 backlog yet; re-run weekly as newly indexed pages accumulate impressions.';

  const uncoveredMd = uncoveredQueries.length
    ? uncoveredQueries
        .slice(0, 10)
        .map((r) => `- \`${r.keys[0]}\` (${r.impressions} impressions at #${r.position.toFixed(1)}) — add natural FAQ or department mention.`)
        .join('\n')
    : '- All tracked queries currently appear in crawlable site copy.';

  const lowCtrMd = lowCtrHighImp.length
    ? lowCtrHighImp
        .slice(0, 10)
        .map(
          (r) =>
            `- \`${r.keys[0]}\` (${r.impressions} impressions, ${(r.ctr * 100).toFixed(1)}% CTR at #${r.position.toFixed(1)}) — sharpen \`<title>\` / \`<meta description>\` value hook.`
        )
        .join('\n')
    : '- No low-CTR high-impression snippet bottlenecks detected yet.';

  const md = `# SEO Keyword, Index & CTR Optimization Radar — Price Point Outlet

Generated: \`${todayIso}\` via Google Search Console API (\`${SITE_PROPERTY}\`)

${inspTable}## 2. Trailing 90-Day Organic Search Queries (\`${startDate}\` to \`${endDate}\`)

| Search Query | Clicks | Impressions | CTR | Avg Position |
| :--- | ---: | ---: | ---: | ---: |
${queryTable}

## 3. Landing Page Organic Performance

| Page Path | Clicks | Impressions | CTR | Avg Position |
| :--- | ---: | ---: | ---: | ---: |
${pageTable}

## 4. Automated Optimization Recommendations

### A. Striking-Distance Keywords (Positions #4–#20 -> Push to Top 3)
${strikingMd}

### B. Discovered Search Terms Missing Verbatim From Static Copy
${uncoveredMd}

### C. High-Impression / Low-CTR Snippet Opportunities
${lowCtrMd}
`;

  fs.mkdirSync(path.dirname(RADAR_DOC_PATH), { recursive: true });
  fs.writeFileSync(RADAR_DOC_PATH, md, 'utf8');
  console.log(`Saved full SEO radar report -> ${RADAR_DOC_PATH}`);
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const runAll =
    args.size === 0 ||
    args.has('--all') ||
    (!args.has('--submit-sitemap') && !args.has('--indexnow') && !args.has('--inspect') && !args.has('--keywords'));

  const urls = readSitemapUrls();
  const env = { ...parseDevVars(DEV_VARS_PATH), ...process.env };

  if (args.has('--indexnow') && !runAll && !args.has('--submit-sitemap') && !args.has('--inspect') && !args.has('--keywords')) {
    await pushIndexNow(urls);
    return;
  }

  const accessToken = await getGoogleAccessToken(env);

  if (runAll || args.has('--submit-sitemap')) {
    await submitAndVerifySitemap(accessToken);
  }
  if (runAll || args.has('--indexnow')) {
    await pushIndexNow(urls);
  }
  let inspectionRows = null;
  if (runAll || args.has('--inspect')) {
    inspectionRows = await inspectAllPages(accessToken, urls);
  }
  if (runAll || args.has('--keywords')) {
    await analyzeKeywordsAndCtr(accessToken, inspectionRows);
  }
}

main().catch((err) => {
  console.error('SEO Engine error:', sanitizeError(err?.message || err));
  process.exit(1);
});
