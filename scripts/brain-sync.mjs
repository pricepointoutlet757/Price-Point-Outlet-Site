#!/usr/bin/env node
/**
 * brain-sync.mjs — Local <-> Cloudflare D1 sync for the Corporate Brain (Tier 4 lint gate, zero AI).
 *
 * Source of truth: Cloudflare D1 `ppo-corporate-brain` (edited via /portal/brain/ or this script).
 * Local mirror:    wiki/*.md + wiki/canonical-facts.json (+ seed-only staff starter docs).
 *
 * Usage:
 *   node scripts/brain-sync.mjs --schema            Apply portal-backend/schema.sql to remote D1 (idempotent)
 *   node scripts/brain-sync.mjs --status            Compare local wiki/ vs remote revisions
 *   node scripts/brain-sync.mjs --pull              Write remote docs into wiki/ (refuses to overwrite unpushed local edits unless --force)
 *   node scripts/brain-sync.mjs --push              Tier 4 lint (wiki-lint-and-sync --lint), then upload changed docs with revision checks
 *   node scripts/brain-sync.mjs --seed              First-time import: --schema + insert every local doc + staff starter docs (skips existing slugs)
 *   add --force to override conflict guards · --dry-run to print SQL · --local to target the wrangler preview DB
 *
 * Requires: wrangler OAuth login (npx wrangler login). Override CLI with WRANGLER_CMD="npx -y wrangler@4.45.0".
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { lintDocument } from '../portal/assets/brain-lint.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const WIKI = path.join(ROOT, 'wiki');
const STATE_FILE = path.join(WIKI, '.brain-sync-state.json');
const DB_NAME = 'ppo-corporate-brain';
const WRANGLER = (process.env.WRANGLER_CMD || 'npx -y wrangler@4.45.0').split(/\s+/);
const CHUNK = 60_000; // keep each SQL statement well under D1's 100 KB limit
const args = new Set(process.argv.slice(2));
const FORCE = args.has('--force');
const DRY = args.has('--dry-run');
const ACTOR = `cli:${os.userInfo().username}`;
const TARGET = args.has('--local') ? '--local' : '--remote'; // --local = wrangler preview database (.wrangler/state)

// Brain chapters: Drive Google Doc titles must match scripts/wiki-lint-and-sync.mjs (nightly backup upserts by title).
const CHAPTER_TITLES = {
  '00_MASTER_CORPORATE_WIKI_INDEX': '00 — Master Corporate Wiki Index & Governance Playbook',
  '01_ENTITY_AND_CORPORATE_GOVERNANCE': '01 — Entity & Corporate Governance',
  '02_PRESIDENT_AND_LEADERSHIP_DOSSIER': '02 — President & Leadership Dossier (Amanda Fekete)',
  '03_FACILITIES_OPERATIONS_AND_TECHNOLOGY': '03 — Facilities, Operations & Technology',
  '04_FINANCIALS_TAX_AND_CAPITAL_LEDGER': '04 — Financials, Tax & Capital Ledger (2023–2026+)',
  '05_CERTIFICATIONS_GRANTS_AND_B2G_PIPELINE': '05 — Certifications, Grants & B2G Pipeline',
  '06_COMPLIANCE_CALENDAR_AND_DRIVE_INDEX': '06 — Compliance Calendar & S-CORP Drive Index',
  '07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG': '07 — Historical Corporate Timeline & Living Activity Log (1999–Present)'
};

const STAFF_STARTERS = [
  {
    slug: 'staff-01-welcome',
    title: 'Welcome to Price Point Outlet',
    sort: 10,
    content: `# Welcome to Price Point Outlet

Welcome to the team. This portal holds the procedures and resources you need for your shifts.

## Our Locations

| Location | Address | Use |
| :--- | :--- | :--- |
| **Retail Showroom (Suite E)** | 7521-E Richmond Rd, Williamsburg, VA 23188 | Customer sales floor and checkout |
| **Warehouse & Loading Dock (Suite 9)** | 7521 Richmond Rd, Suite 9, Williamsburg, VA 23188 | Truckload intake, sorting, and storage |

Both locations are in **The Historic Candle Factory** complex.

## Store Hours

| Days | Hours |
| :--- | :--- |
| Thursday – Saturday | 10:00 AM – 6:00 PM |
| Sunday | 10:00 AM – 5:00 PM |
| Monday – Wednesday | Closed to the public (warehouse intake and sourcing) |

## Who to Contact

- **Amanda Fekete** — Owner & Founder. Contact Amanda for schedules, questions, and approvals.
- Store phone: **(757) 504-4436**

> [!NOTE]
> Amanda adds more procedures to this portal over time. Check back before your shift.
`
  },
  {
    slug: 'staff-02-first-day',
    title: 'Your First Day Checklist',
    sort: 20,
    content: `# Your First Day Checklist

Complete these steps on your first day. Ask Amanda if a step is not clear.

- [ ] Bring an original, unexpired identity and work-authorization document for **Form I-9** (for example, a U.S. passport, or a driver's license plus a Social Security card).
- [ ] Complete **Form I-9 Section 1**, **IRS Form W-4**, and **Virginia Form VA-4**.
- [ ] Complete the **direct deposit** and **emergency contact** form.
- [ ] Read and sign your **offer letter**.
- [ ] Walk the **Suite E showroom** and the **Suite 9 warehouse** with Amanda.
- [ ] Learn the location of exits, the first-aid kit, and the fire extinguishers.

> [!IMPORTANT]
> Never post or send photos of tax forms, IDs, or bank details by text or social media. Give paper forms directly to Amanda.
`
  }
];

/* ---------------- helpers ---------------- */
const sq = (s) => `'${String(s).replace(/'/g, "''")}'`;

function wrangler(argsList, { json = false } = {}) {
  const full = [...WRANGLER.slice(1), ...argsList];
  const out = execFileSync(WRANGLER[0], full, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  if (!json) return out;
  const start = out.indexOf('[');
  return JSON.parse(out.slice(start));
}

function query(sql) {
  const res = wrangler(['d1', 'execute', DB_NAME, TARGET, '--json', '--command', sql], { json: true });
  return res[0]?.results || [];
}

function execFile(sql, label) {
  if (DRY) { console.log(`-- [dry-run] ${label}\n${sql.slice(0, 2000)}${sql.length > 2000 ? '\n-- …truncated' : ''}`); return; }
  const tmp = path.join(os.tmpdir(), `brain-sync-${process.pid}-${Date.now()}.sql`);
  fs.writeFileSync(tmp, sql, { mode: 0o600 });
  try {
    wrangler(['d1', 'execute', DB_NAME, TARGET, '--yes', `--file=${tmp}`]);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

function contentAssignSql(slug, content) {
  // First chunk sets content; following chunks append (avoids 100 KB statement limit).
  const parts = [];
  for (let i = 0; i < content.length; i += CHUNK) parts.push(content.slice(i, i + CHUNK));
  if (parts.length === 0) parts.push('');
  return parts.map((p, i) => i === 0
    ? `UPDATE documents SET content = ${sq(p)} WHERE slug = ${sq(slug)};`
    : `UPDATE documents SET content = content || ${sq(p)} WHERE slug = ${sq(slug)};`).join('\n');
}

function readState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch { return { docs: {} }; }
}
function writeState(state) {
  fs.writeFileSync(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`);
}
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}

function localDocs() {
  const docs = [];
  for (const f of fs.readdirSync(WIKI).sort()) {
    const m = f.match(/^(\d{2}_[A-Z0-9_]+)\.md$/);
    if (m) {
      docs.push({ slug: m[1], title: CHAPTER_TITLES[m[1]] || m[1], kind: 'markdown', audience: 'brain', sort: Number(f.slice(0, 2)), file: path.join(WIKI, f) });
    }
  }
  const facts = path.join(WIKI, 'canonical-facts.json');
  if (fs.existsSync(facts)) docs.push({ slug: 'canonical-facts', title: 'Canonical Facts Registry (canonical-facts.json)', kind: 'json', audience: 'brain', sort: 90, file: facts });
  for (const d of docs) d.content = fs.readFileSync(d.file, 'utf8').replace(/\r\n/g, '\n');
  return docs;
}

function runLocalLint() {
  // Tier 4: full existing linter (links, drift, PII, founder voice, radar) + shared engine per doc.
  console.log('• Tier 4 lint: node scripts/wiki-lint-and-sync.mjs --lint');
  try {
    execFileSync(process.execPath, [path.join(ROOT, 'scripts/wiki-lint-and-sync.mjs'), '--lint'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    process.stdout.write(String(e.stdout || ''));
    throw new Error('wiki-lint-and-sync --lint failed. Fix errors before pushing.');
  }
  const docs = localDocs();
  const known = new Set(docs.map((d) => d.slug));
  let bad = 0;
  for (const d of docs) {
    const r = lintDocument(d, { knownSlugs: known });
    for (const e of r.errors) { console.error(`  ERROR ${d.slug}: ${e.msg}`); bad++; }
  }
  if (bad) throw new Error(`${bad} shared-engine lint error(s). Fix before pushing.`);
  console.log('  PASS (0 errors)');
}

/* ---------------- commands ---------------- */
function cmdSchema() {
  const sql = fs.readFileSync(path.join(ROOT, 'portal-backend/schema.sql'), 'utf8');
  execFile(sql, 'schema');
  // Additive migrations for databases created before a column existed.
  const cols = DRY ? [] : query("SELECT name FROM pragma_table_info('backup_runs')").map((r) => r.name);
  const adds = [];
  if (!DRY && !cols.includes('lint_errors')) adds.push("ALTER TABLE backup_runs ADD COLUMN lint_errors INTEGER NOT NULL DEFAULT 0;");
  if (!DRY && !cols.includes('lint_warnings')) adds.push("ALTER TABLE backup_runs ADD COLUMN lint_warnings INTEGER NOT NULL DEFAULT 0;");
  if (!DRY && !cols.includes('report')) adds.push("ALTER TABLE backup_runs ADD COLUMN report TEXT NOT NULL DEFAULT '{}';");
  if (adds.length) execFile(adds.join('\n'), 'migrations');
  console.log('✔ Schema applied');
}

function remoteMeta() {
  return new Map(query('SELECT slug, revision, updated_at, updated_by, length(content) AS size FROM documents').map((r) => [r.slug, r]));
}

function cmdSeed() {
  runLocalLint();
  cmdSchema();
  const remote = DRY ? new Map() : remoteMeta();
  const state = readState();
  const toInsert = [
    ...localDocs(),
    ...STAFF_STARTERS.map((s) => ({ ...s, kind: 'markdown', audience: 'staff' }))
  ].filter((d) => !remote.has(d.slug));
  const hrRunbook = path.join(ROOT, 'docs/onboarding-2027/00_NEW_HIRE_ONBOARDING_CHECKLIST_2027.md');
  if (fs.existsSync(hrRunbook) && !remote.has('hr-2027-new-hire-runbook')) {
    toInsert.push({ slug: 'hr-2027-new-hire-runbook', title: 'HR — 2027 New-Hire Onboarding Runbook (Owner)', kind: 'markdown', audience: 'brain', sort: 95,
      content: fs.readFileSync(hrRunbook, 'utf8').replace(/\r\n/g, '\n') });
  }
  if (!toInsert.length) { console.log('Nothing to seed: every slug already exists remotely.'); return; }
  for (const d of toInsert) {
    const sql = `INSERT INTO documents (slug, title, kind, audience, sort_order, content, revision, updated_by) VALUES (${sq(d.slug)}, ${sq(d.title)}, ${sq(d.kind)}, ${sq(d.audience)}, ${d.sort || 100}, '', 1, ${sq(ACTOR)});\n${contentAssignSql(d.slug, d.content)}\nINSERT INTO audit_log (email, action, target) VALUES (${sq(ACTOR)}, 'doc.seed', ${sq(d.slug)});`;
    execFile(sql, `seed ${d.slug}`);
    if (d.file) state.docs[d.slug] = { revision: 1, hash: hash(d.content) };
    console.log(`  + ${d.slug} (${Math.round(d.content.length / 1024)} KB, ${d.audience})`);
  }
  if (!DRY) writeState(state);
  console.log(`✔ Seeded ${toInsert.length} document(s)`);
}

function cmdStatus() {
  const remote = remoteMeta();
  const state = readState();
  const rows = [];
  for (const d of localDocs()) {
    const r = remote.get(d.slug);
    const s = state.docs[d.slug] || {};
    const localChanged = s.hash ? s.hash !== hash(d.content) : true;
    const remoteChanged = r ? r.revision !== s.revision : false;
    rows.push({ slug: d.slug, remote: r ? `r${r.revision} ${r.updated_by}` : 'MISSING', local: localChanged ? 'EDITED' : 'clean', remoteNewer: remoteChanged ? 'YES' : '' });
  }
  console.table(rows);
}

function cmdPull() {
  const state = readState();
  const docs = query("SELECT slug, kind, audience, content, revision FROM documents WHERE slug = 'canonical-facts' OR slug GLOB '[0-9][0-9]_*'");
  const local = new Map(localDocs().map((d) => [d.slug, d]));
  let written = 0;
  for (const r of docs) {
    const l = local.get(r.slug);
    const s = state.docs[r.slug];
    if (l && s && s.hash !== hash(l.content) && !FORCE) {
      console.error(`  ✖ ${r.slug}: local edits not pushed. Run --push first, or --pull --force to discard local edits.`);
      continue;
    }
    const file = r.slug === 'canonical-facts' ? path.join(WIKI, 'canonical-facts.json') : path.join(WIKI, `${r.slug}.md`);
    if (!DRY) fs.writeFileSync(file, r.content);
    state.docs[r.slug] = { revision: r.revision, hash: hash(r.content.replace(/\r\n/g, '\n')) };
    written++;
  }
  if (!DRY) writeState(state);
  console.log(`✔ Pulled ${written} document(s) into wiki/`);
}

function cmdPush() {
  runLocalLint();
  const remote = remoteMeta();
  const state = readState();
  let pushed = 0;
  for (const d of localDocs()) {
    const r = remote.get(d.slug);
    const s = state.docs[d.slug];
    const h = hash(d.content);
    if (s && s.hash === h) continue; // unchanged locally
    if (!r) { console.error(`  ✖ ${d.slug}: missing remotely. Run --seed.`); continue; }
    if (s && r.revision !== s.revision && !FORCE) {
      console.error(`  ✖ ${d.slug}: remote changed (r${r.revision} by ${r.updated_by}) since your last pull (r${s.revision}). Run --pull, re-apply, then --push.`);
      continue;
    }
    const next = r.revision + 1;
    const sql = [
      `INSERT INTO document_revisions (slug, revision, content, updated_at, updated_by) SELECT slug, revision, content, updated_at, updated_by FROM documents WHERE slug = ${sq(d.slug)} AND revision = ${r.revision};`,
      contentAssignSql(d.slug, d.content).replace(/WHERE slug = ('[^']*')/g, `WHERE slug = $1 AND revision = ${r.revision}`),
      `UPDATE documents SET revision = ${next}, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now'), updated_by = ${sq(ACTOR)} WHERE slug = ${sq(d.slug)} AND revision = ${r.revision};`,
      `INSERT INTO audit_log (email, action, target) VALUES (${sq(ACTOR)}, 'doc.push', ${sq(`${d.slug}@r${next}`)});`
    ].join('\n');
    execFile(sql, `push ${d.slug}`);
    state.docs[d.slug] = { revision: next, hash: h };
    pushed++;
    console.log(`  ↑ ${d.slug} → r${next}`);
  }
  if (!DRY) writeState(state);
  console.log(`✔ Pushed ${pushed} document(s)`);
}

try {
  if (args.has('--schema')) cmdSchema();
  else if (args.has('--seed')) cmdSeed();
  else if (args.has('--status')) cmdStatus();
  else if (args.has('--pull')) cmdPull();
  else if (args.has('--push')) cmdPush();
  else {
    console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 17).join('\n'));
  }
} catch (err) {
  console.error(`✖ ${String(err.message || err).replace(/(token|secret)=\S+/gi, '$1=[REDACTED]')}`);
  if (err.stderr) console.error(String(err.stderr).slice(-1500));
  process.exit(1);
}
