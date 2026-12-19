/**
 * Corporate Brain Lint Engine (shared, zero dependencies, zero AI).
 *
 * Multi-tier enforcement:
 *   Tier 1  Browser editor   — portal/assets/portal-brain.js calls lintDocument() before save (fast feedback).
 *   Tier 2  Save API         — functions/api/portal/[[path]].js calls lintDocument(); any ERROR blocks the save (HTTP 422).
 *   Tier 3  Nightly Worker   — workers/brain-backup runs lintCorpus() over every document and records the report.
 *   Tier 4  Local CLI        — scripts/brain-sync.mjs runs scripts/wiki-lint-and-sync.mjs --lint before any push.
 *   Tier 5  GitHub CI        — .github/workflows/portal-ci.yml runs unit tests for this engine + renderer.
 *
 * Severity: ERROR = integrity/security (blocks save) · WARN = quality/freshness (reported, never blocks).
 */

export const ACTIVITY_SLUG = '07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG';
export const FACTS_SLUG = 'canonical-facts';
const START = '<!-- ACTIVITY_LOG_TABLE_START -->';
const END = '<!-- ACTIVITY_LOG_TABLE_END -->';
const MAX_BYTES = 900_000;

// Corporate tax IDs that legitimately look like hyphenated numbers.
const ALLOWED_TAX_IDS = new Set(['82-2440326']);

export const SECRET_RULES = [
  { id: 'SSN', re: /\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g, label: 'Social Security Number pattern' },
  { id: 'SSN_ST4', re: /\b10-(?!822440326F)\d{9}F\b/g, label: 'SSN-derived Virginia ST-4 number' },
  { id: 'META_TOKEN', re: /\bEAA[A-Za-z0-9]{30,}/g, label: 'Meta access token' },
  { id: 'GOOGLE_SECRET', re: /GOCSPX-[A-Za-z0-9_-]{10,}/g, label: 'Google OAuth client secret' },
  { id: 'GOOGLE_REFRESH', re: /\b1\/\/0[A-Za-z0-9_-]{20,}/g, label: 'Google OAuth refresh token' },
  { id: 'GOOGLE_ACCESS', re: /\bya29\.[A-Za-z0-9_-]{20,}/g, label: 'Google access token' },
  { id: 'API_KEY', re: /\bsk-[A-Za-z0-9_-]{20,}/g, label: 'API secret key' },
  { id: 'GOOGLE_API_KEY', re: /\bAIza[0-9A-Za-z_-]{35}\b/g, label: 'Google API key' },
  { id: 'PRIVATE_KEY', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g, label: 'Private key block' },
  { id: 'CARD', re: /\b(?:4\d{3}|5[1-5]\d{2}|3[47]\d{2})[ -]?\d{4}[ -]?\d{4}[ -]?\d{3,4}\b/g, label: 'Payment card number' }
];

const DONE_STATUS = /^(completed|submitted|filed|done|archived|paid|closed|resolved)$/i;

function todayEastern(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
function daysBetween(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

export function scanSecrets(text) {
  const hits = [];
  for (const rule of SECRET_RULES) {
    rule.re.lastIndex = 0;
    let m;
    while ((m = rule.re.exec(text))) {
      if (rule.id === 'SSN' && ALLOWED_TAX_IDS.has(m[0])) continue;
      hits.push({ id: rule.id, label: rule.label });
      break;
    }
  }
  return hits;
}

/** Parse Chapter 07 activity rows between markers. */
export function parseActivityLog(content) {
  const s = content.indexOf(START);
  const e = content.indexOf(END);
  if (s < 0 || e < 0 || e < s) return { valid: false, rows: [], newest: null, orderErrors: ['Activity log START/END markers missing or out of order'] };
  const rows = [];
  const orderErrors = [];
  let prev = '';
  for (const line of content.slice(s, e).split('\n')) {
    const m = line.match(/^\|\s*\*\*`(\d{4}-\d{2}-\d{2})`/);
    if (!m) continue;
    if (prev && m[1] < prev) orderErrors.push(`Row ${m[1]} is earlier than previous row ${prev}`);
    if (m[1] > prev) prev = m[1];
    rows.push(m[1]);
  }
  return { valid: true, rows, newest: prev || null, orderErrors };
}

/**
 * Lint one document as it would be saved.
 * @param {{slug:string, kind:string, content:string}} doc
 * @param {{knownSlugs?:Set<string>, now?:Date}} ctx
 * @returns {{errors:Array<{rule:string,msg:string}>, warnings:Array<{rule:string,msg:string}>}}
 */
export function lintDocument(doc, ctx = {}) {
  const errors = [];
  const warnings = [];
  const content = String(doc.content ?? '');

  if (new TextEncoder().encode(content).length > MAX_BYTES) errors.push({ rule: 'SIZE', msg: 'Document exceeds 900 KB' });

  for (const hit of scanSecrets(content)) errors.push({ rule: hit.id, msg: `Blocked sensitive data: ${hit.label}` });

  if (doc.kind === 'json') {
    let obj;
    try { obj = JSON.parse(content); } catch (e) { errors.push({ rule: 'JSON', msg: `Invalid JSON: ${String(e.message).slice(0, 120)}` }); }
    if (obj && doc.slug === FACTS_SLUG) {
      if (!/^\d{4}-\d{2}-\d{2}/.test(String(obj.lastVerified || ''))) errors.push({ rule: 'FACTS_LASTVERIFIED', msg: 'canonical-facts.lastVerified must be YYYY-MM-DD' });
      for (const key of ['entity', 'registrations', 'expirationsAndDeadlines']) {
        if (!(key in obj)) errors.push({ rule: 'FACTS_SCHEMA', msg: `canonical-facts is missing required key "${key}"` });
      }
      if (obj.expirationsAndDeadlines && !Array.isArray(obj.expirationsAndDeadlines)) errors.push({ rule: 'FACTS_SCHEMA', msg: 'expirationsAndDeadlines must be an array' });
    }
  } else {
    if (doc.slug === ACTIVITY_SLUG) {
      const log = parseActivityLog(content);
      if (!log.valid) errors.push({ rule: 'LOG_MARKERS', msg: log.orderErrors[0] });
      for (const msg of log.orderErrors.slice(log.valid ? 0 : 1)) errors.push({ rule: 'LOG_ORDER', msg });
    }
    if (!/^#\s+\S/m.test(content)) warnings.push({ rule: 'H1', msg: 'Document has no top-level "# " heading' });
    if (/(?<!`)status:\s*\*\*Draft \/ Not Submitted\*\*/i.test(content)) warnings.push({ rule: 'STALE_STATUS', msg: 'Stale "Draft / Not Submitted" status remains' });
    if (ctx.knownSlugs) {
      for (const m of content.matchAll(/\]\((?:\.\/)?([A-Za-z0-9_-]+)\.(md|json)(?:#[^)]*)?\)/g)) {
        if (!ctx.knownSlugs.has(m[1])) warnings.push({ rule: 'LINK', msg: `Link target "${m[1]}.${m[2]}" not found` });
      }
    }
  }
  return { errors, warnings };
}

/** Deadline radar over canonical-facts.expirationsAndDeadlines. */
export function deadlineRadar(facts, now = new Date()) {
  const today = todayEastern(now);
  const items = [];
  for (const item of (Array.isArray(facts?.expirationsAndDeadlines) ? facts.expirationsAndDeadlines : [])) {
    const due = String(item.expiresOn || item.dueDate || item.deadline || item.nextDueDate || item.targetDate || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) continue;
    const title = String(item.title || item.label || item.id || 'Deadline');
    const done = DONE_STATUS.test(String(item.status || '').trim()) || item.completed === true;
    const defaultWarn = /passport|real\s*id|driver/i.test(title) ? 180 : 60;
    const warnDays = Number(item.warningDays ?? item.warnDays ?? defaultWarn);
    const left = daysBetween(today, due);
    let state = 'OK';
    if (done) state = 'DONE';
    else if (left < 0) state = 'OVERDUE';
    else if (left <= warnDays) state = 'WARN';
    items.push({ id: item.id || title, title, due, left, warnDays, state });
  }
  return items.sort((a, b) => a.due.localeCompare(b.due));
}

/** Corpus-wide lint (nightly Worker + local parity). */
export function lintCorpus(docs, now = new Date()) {
  const knownSlugs = new Set(docs.map((d) => d.slug));
  const today = todayEastern(now);
  const report = { errors: [], warnings: [], radar: [], staleDocs: [], stats: { docs: docs.length } };
  for (const d of docs) {
    const r = lintDocument(d, { knownSlugs, now });
    r.errors.forEach((e) => report.errors.push({ slug: d.slug, ...e }));
    r.warnings.forEach((w) => report.warnings.push({ slug: d.slug, ...w }));
    // Freshness check: flag core brain docs untouched for > 90 days.
    if (d.updated_at && (/^0\d_/.test(d.slug) || d.slug === FACTS_SLUG)) {
      const age = daysBetween(String(d.updated_at).slice(0, 10), today);
      if (age > 90) {
        report.staleDocs.push({ slug: d.slug, updated_at: String(d.updated_at).slice(0, 10), ageDays: age });
        report.warnings.push({ slug: d.slug, rule: 'STALE_DOC', msg: `Not updated in ${age} days (last edit ${String(d.updated_at).slice(0, 10)})` });
      }
    }
  }
  const factsDoc = docs.find((d) => d.slug === FACTS_SLUG);
  const logDoc = docs.find((d) => d.slug === ACTIVITY_SLUG);
  let facts = null;
  try { facts = factsDoc ? JSON.parse(factsDoc.content) : null; } catch { /* reported above */ }
  if (!factsDoc) report.errors.push({ slug: FACTS_SLUG, rule: 'MISSING', msg: 'canonical-facts document missing' });
  if (!logDoc) report.errors.push({ slug: ACTIVITY_SLUG, rule: 'MISSING', msg: 'Chapter 07 activity log missing' });
  if (facts && logDoc) {
    const log = parseActivityLog(logDoc.content);
    const lv = String(facts.lastVerified || '').slice(0, 10);
    if (log.newest && lv && lv < log.newest) report.warnings.push({ slug: FACTS_SLUG, rule: 'FRESHNESS', msg: `lastVerified ${lv} is older than newest activity row ${log.newest}` });
    report.stats.activityRows = log.rows.length;
  }
  if (facts) {
    report.radar = deadlineRadar(facts, now);
    for (const r of report.radar) {
      if (r.state === 'OVERDUE') report.errors.push({ slug: FACTS_SLUG, rule: 'DEADLINE_OVERDUE', msg: `${r.title} was due ${r.due} (${-r.left}d ago)` });
      if (r.state === 'WARN') report.warnings.push({ slug: FACTS_SLUG, rule: 'DEADLINE_WINDOW', msg: `${r.title} due ${r.due} (${r.left}d left)` });
    }
  }
  return report;
}
