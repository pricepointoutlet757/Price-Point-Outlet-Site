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
 *   node scripts/brain-sync.mjs --pull              Write remote docs + LIVE_CLOUD_BRIEFING.md into wiki/ (refuses to overwrite unpushed edits unless --force)
 *   node scripts/brain-sync.mjs --brief             Refresh wiki/LIVE_CLOUD_BRIEFING.md from live D1 (docs, tasks, decisions, contacts, metrics, inbox)
 *   node scripts/brain-sync.mjs --push              Tier 4 lint (wiki-lint-and-sync --lint), then upload changed docs with revision checks
 *   node scripts/brain-sync.mjs --seed              First-time import: --schema + insert every local doc + staff starters + todos/decisions
 *   node scripts/brain-sync.mjs --seed-phase2       Apply schema + import TODO-01..17 and starter decisions (skips existing IDs)
 *   node scripts/brain-sync.mjs --seed-phase3       Apply schema + seed verified contacts, accounts map, and 4 skeleton chapters
 *   node scripts/brain-sync.mjs --seed-phase4       Apply schema + seed verified 2026 monthly metrics baseline
 *   add --force to override conflict guards · --dry-run to print SQL · --local to target the wrangler preview DB
 *
 * Requires: wrangler OAuth login (npx wrangler login). Override CLI with WRANGLER_CMD="npx -y wrangler@4.45.0".
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { lintCorpus } from '../portal/assets/brain-lint.js';
import { buildContextBrief } from '../portal-backend/context-brief.js';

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
  const report = lintCorpus(docs);
  for (const e of report.errors) console.error(`  ERROR ${e.slug} [${e.rule}]: ${e.msg}`);
  if (report.errors.length) throw new Error(`${report.errors.length} corpus lint error(s). Fix before pushing to D1.`);
  if (report.warnings.length) console.log(`  WARN (${report.warnings.length}): ${report.warnings.map((w) => `${w.slug}[${w.rule}]`).join(', ')}`);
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

function normalizeTodoStatus(raw) {
  const s = String(raw || '').trim();
  const detailMatch = s.match(/\((.+)\)/);
  const detail = detailMatch ? detailMatch[1].trim() : '';
  const dueMatch = s.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (/^COMPLETED|^DONE/i.test(s)) return { status: 'DONE', detail, completedAt: dueMatch ? dueMatch[1] : '', dueDate: '' };
  if (/^IN_PROGRESS/i.test(s)) return { status: 'IN_PROGRESS', detail, completedAt: '', dueDate: '' };
  if (/^EVENT_TRIGGERED|^HIRE/i.test(s)) return { status: 'TRIGGERED', detail, completedAt: '', dueDate: '' };
  if (/^SHELVED/i.test(s)) return { status: 'SHELVED', detail, completedAt: '', dueDate: dueMatch ? dueMatch[1] : '' };
  return { status: 'OPEN', detail, completedAt: '', dueDate: dueMatch ? dueMatch[1] : '' };
}

const STARTER_DECISIONS = [
  {
    id: 'DEC-001',
    date: '2025-08-19',
    title: 'Operate retail outlet as DBA Price Point Outlet under existing Virginia S-Corp DP Productions Incorporated',
    status: 'ACTIVE',
    decided_by: 'Amanda Fekete',
    options_considered: 'Form a new LLC vs. register Fictitious Name DBA under existing 2017 S-Corp (VA SCC ID 08204760).',
    rationale: 'Preserves 8+ years of uninterrupted Virginia corporate history, S-Corp tax efficiency, and 100% Woman-Owned control for SWaM, eVA, SAM.gov, and commercial underwriting.',
    review_date: '',
    evidence: 'VA SCC Fictitious Name #2508198962402'
  },
  {
    id: 'DEC-002',
    date: '2026-12-17',
    title: 'Target ~10,000 sq. ft. nearby warehouse expansion and direct Tier-1 merchandise grants instead of racking Suite 9',
    status: 'ACTIVE',
    decided_by: 'Amanda Fekete',
    options_considered: 'Install pallet racking/forklift inside Suite 9 vs. acquire ~10,000 sq. ft. nearby warehouse space while keeping Suite E showroom.',
    rationale: 'Suite 9 has an overhead sprinkler water-line clearance constraint and a 30-day landlord clause on courtesy space; business already outgrew ~6,850 sq. ft. active footprint.',
    review_date: '2027-03-01',
    evidence: 'Chapter 03 & 05 · Fund-Nation Dossier #12 · Amber Grant #1036-4951'
  },
  {
    id: 'DEC-003',
    date: '2026-12-18',
    title: 'Use Hampton Roads Workforce Council Policy 412 OJT and pre-hire WOTC screening for Q1 2027 hiring',
    status: 'ACTIVE',
    decided_by: 'Amanda Fekete',
    options_considered: 'Direct unsubsidized hiring vs. WIOA OJT (50% up to $5,000 / 6 mos) + pre-offer WOTC screening + JCC Economic Development intro.',
    rationale: 'Offsets Q1 2027 payroll ramp while keeping total headcount under Virginia 3-employee Workers Comp threshold on first hire; HRWC confirmed Logistics/Warehousing alignment.',
    review_date: '2027-01-13',
    evidence: 'Gmail 1a28b02f97538259 · TODO-12 · HRWC OJT Packet'
  },
  {
    id: 'DEC-004',
    date: '2026-12-18',
    title: 'Host Corporate Brain and Employee Portal on Cloudflare Pages/D1 with Google Access and nightly Drive backup (zero runtime AI)',
    status: 'ACTIVE',
    decided_by: 'Amanda Fekete',
    options_considered: 'Local-only Markdown wiki + manual Drive sync vs. paid SaaS wiki vs. $0/mo Cloudflare Access + D1 + scheduled Drive backup Worker.',
    rationale: 'Eliminates Mac dependency, keeps private data out of the public GitHub repo, provides role-separated Google sign-in for owners vs. staff, and runs deterministically with zero AI token spend.',
    review_date: '2027-06-01',
    evidence: 'Git 40bc8ab · D1 ppo-corporate-brain · Worker ppo-brain-backup'
  }
];

function cmdSeedPhase2() {
  cmdSchema();
  const existingTodos = DRY ? new Set() : new Set(query('SELECT id FROM todos').map((r) => r.id));
  const existingDecs = DRY ? new Set() : new Set(query('SELECT id FROM decisions').map((r) => r.id));
  const factsPath = path.join(WIKI, 'canonical-facts.json');
  const facts = fs.existsSync(factsPath) ? JSON.parse(fs.readFileSync(factsPath, 'utf8')) : {};
  const rawTodos = Array.isArray(facts.outstandingComplianceTodos) ? facts.outstandingComplianceTodos : [];

  const stmts = [];
  let addedTodos = 0;
  for (const item of rawTodos) {
    if (!item?.id || existingTodos.has(item.id)) continue;
    const norm = normalizeTodoStatus(item.status);
    const notesParts = [norm.detail, item.notes, item.action].filter(Boolean);
    const dueDate = item.dueDate || item.triggerDate || norm.dueDate || (item.id === 'TODO-17' ? '2027-01-13' : '');
    const decLink = item.id === 'TODO-12' ? 'DEC-003' : item.id === 'TODO-16' ? 'DEC-002' : '';
    stmts.push(
      `INSERT OR IGNORE INTO todos (id, title, domain, priority, status, owner, due_date, decision_id, evidence, notes, completed_at, updated_by) VALUES (` +
      `${sq(item.id)}, ${sq(item.title || item.id)}, ${sq(item.domain || '')}, ${sq(item.priority || 'MEDIUM')}, ${sq(norm.status)}, 'Amanda Fekete', ${sq(dueDate)}, ${sq(decLink)}, ${sq(item.targetLocation || '')}, ${sq(notesParts.join(' · '))}, ${sq(norm.completedAt)}, ${sq(ACTOR)});`
    );
    addedTodos++;
  }
  let addedDecs = 0;
  for (const d of STARTER_DECISIONS) {
    if (existingDecs.has(d.id)) continue;
    stmts.push(
      `INSERT OR IGNORE INTO decisions (id, date, title, status, decided_by, options_considered, rationale, review_date, evidence, updated_by) VALUES (` +
      `${sq(d.id)}, ${sq(d.date)}, ${sq(d.title)}, ${sq(d.status)}, ${sq(d.decided_by)}, ${sq(d.options_considered)}, ${sq(d.rationale)}, ${sq(d.review_date)}, ${sq(d.evidence)}, ${sq(ACTOR)});`
    );
    addedDecs++;
  }
  if (!stmts.length) { console.log('Phase 2 already seeded: all todos and starter decisions exist.'); return; }
  stmts.push(`INSERT INTO audit_log (email, action, target) VALUES (${sq(ACTOR)}, 'phase2.seed', ${sq(`${addedTodos} todos, ${addedDecs} decisions`)});`);
  execFile(stmts.join('\n'), 'seed-phase2');
  console.log(`✔ Seeded ${addedTodos} task(s) and ${addedDecs} decision(s)`);
}

const PHASE3_CONTACTS = [
  { id: 'CON-001', name: 'Crystal Fountain & Kelly Lusk', organization: 'T & K Accounting', category: 'Accounting/CPA', email: 'Crystal@t-kaccounting.com', phone: '(757) 345-6690', address: '7521 Richmond Rd, Suite G, Williamsburg, VA 23188', status: 'ACTIVE', last_contact: '2026-12-18', notes: 'S-Corp Form 1120-S, quarterly Form 941/940 payroll, VA-5/VEC filings, 2027 officer salary planning.' },
  { id: 'CON-002', name: 'Megan Pater', organization: 'Fund-Nation (EKCCF)', category: 'Grants', email: 'megan@fund-nation.org', phone: '', address: '', status: 'ACTIVE', last_contact: '2026-12-18', notes: 'Received 3-page Readiness Dossier (#12). Discovery call follow-up queued for Jan 8, 2027 after 2026 P&L close (TODO-16).' },
  { id: 'CON-003', name: 'LJ Fogarty', organization: 'Hampton Roads Workforce Council (VA Career Works)', category: 'Workforce', email: 'lfogarty@theworkforcecouncil.org', phone: '', address: 'Williamsburg, VA', status: 'ACTIVE', last_contact: '2026-12-18', notes: 'Policy 412 OJT (50% up to $5,000 / 6 mos) and free PT recruiting/soft-screening. Closed Dec 24–Jan 4.' },
  { id: 'CON-004', name: 'Beth Cook & Sarah Seward', organization: 'James City County Economic Development', category: 'Economic Dev', email: '', phone: '', address: 'James City County, VA', status: 'ACTIVE', last_contact: '2026-12-18', notes: 'Sent JCC Business Resource Flyer. Tentative Teams intro call afternoon of Wed, Jan 13, 2027 (TODO-17).' },
  { id: 'CON-005', name: 'Prime Storage Williamsburg, LLC (VA23)', organization: 'Prime Storage Group', category: 'Landlord', email: '', phone: '', address: '7521 Richmond Rd, Williamsburg, VA 23188', status: 'ACTIVE', last_contact: '2026-12-16', notes: 'Commercial lease 10/10/2025–09/30/2028 (Ste E + Ste 9A; courtesy Ste 9 + 2x 10x20 units). Need countersigned PDF (TODO-02).' },
  { id: 'CON-006', name: 'BayPort Credit Union — Commercial Banking', organization: 'BayPort Credit Union', category: 'Banking', email: '', phone: '', address: 'Williamsburg / Peninsula, VA', status: 'ACTIVE', last_contact: '2026-11-30', notes: 'Commercial Checking (**0700) & startup HELOC Loan #60. Sole signatory: Amanda Fekete.' },
  { id: 'CON-007', name: 'GEICO / Midvale Indemnity Co.', organization: 'GEICO Commercial BOP', category: 'Insurance', email: '', phone: '', address: '', status: 'ACTIVE', last_contact: '2026-12-17', notes: 'Policy BP00105929 (10/04/2026–10/04/2027, $1M/$2M CGL, $65K BPP umbrella across Ste E & Ste 9). Review $65K BPP cap (TODO-04).' },
  { id: 'CON-008', name: 'Virginia DGS eVA Vendor Support', organization: 'Commonwealth of Virginia DGS', category: 'B2G/State', email: 'eVAVendorSupport1099@dgs.virginia.gov', phone: '', address: 'Richmond, VA', status: 'ACTIVE', last_contact: '2026-12-18', notes: 'eVA Supplier SUP379054 / VLIN VA10143610 active; 6/6 docs & signed 2022 COVA Substitute W-9 confirmed.' },
  { id: 'CON-009', name: 'Habitat for Humanity ReStore', organization: 'Habitat for Humanity Peninsula & Greater Williamsburg', category: 'Charitable', email: '', phone: '', address: 'Williamsburg / Newport News, VA', status: 'ACTIVE', last_contact: '2026-12-16', notes: 'Ongoing household goods donation partner. Archive donation receipts (TODO-08).' },
  { id: 'CON-010', name: 'CHKD Thrift Stores', organization: "Children's Hospital of The King's Daughters", category: 'Charitable', email: '', phone: '', address: 'Hampton Roads, VA', status: 'ACTIVE', last_contact: '2026-12-16', notes: 'Ongoing community merchandise donation partner. Archive donation receipts (TODO-08).' }
];

const PHASE3_ACCOUNTS = [
  { id: 'ACC-001', service: 'Cloudflare (Pages, DNS, Email Routing, Zero Trust, D1, Workers)', category: 'Cloud/Web', login_identifier: 'Primary Store Google Account', mfa_holder: 'Amanda Fekete', recovery_method: 'Google OAuth + Cloudflare backup codes', url: 'https://dash.cloudflare.com/', notes: 'Hosts pricepointoutlet.us, Employee Portal Access (price-point-outlet.cloudflareaccess.com), D1 ppo-corporate-brain, Worker ppo-brain-backup.' },
  { id: 'ACC-002', service: 'Google Workspace / Drive / Gmail / GBP / Search Console', category: 'Email/Workspace', login_identifier: 'Primary Store Google Account', mfa_holder: 'Amanda Fekete', recovery_method: 'Google 2-Step Verification + recovery email/phone', url: 'https://drive.google.com/', notes: 'Owns S-CORP Repository, 00_CORPORATE_WIKI, PPO Books, Google Business Profile, and Google Cloud project 359083891203.' },
  { id: 'ACC-003', service: 'GitHub (Price-Point-Outlet-Site)', category: 'Cloud/Web', login_identifier: 'pricepointoutlet757', mfa_holder: 'Amanda Fekete', recovery_method: 'GitHub 2FA recovery codes', url: 'https://github.com/pricepointoutlet757/Price-Point-Outlet-Site', notes: 'Public website repository; auto-deploys main branch to Cloudflare Pages.' },
  { id: 'ACC-004', service: 'Helcim POS & Merchant Processing', category: 'Banking/POS', login_identifier: 'Primary Store Account', mfa_holder: 'Amanda Fekete', recovery_method: 'Owner phone + email verification', url: 'https://hub.helcim.com/', notes: 'Suite E retail point-of-sale and daily card settlement into BayPort Commercial Checking.' },
  { id: 'ACC-005', service: 'BayPort Credit Union Commercial Online Banking', category: 'Banking/POS', login_identifier: 'Amanda Fekete (Sole Signatory)', mfa_holder: 'Amanda Fekete', recovery_method: 'Branch verification / owner mobile MFA', url: 'https://www.bayportcu.org/', notes: 'Commercial Checking (**0700) and HELOC Loan #60.' },
  { id: 'ACC-006', service: 'Virginia SCC Clerk Information System (CIS)', category: 'Tax/State', login_identifier: 'Entity ID 08204760', mfa_holder: 'Amanda Fekete', recovery_method: 'CIS email recovery', url: 'https://cis.scc.virginia.gov/', notes: 'Corporate charter, Registered Agent, Annual Report, and DBA #2508198962402.' },
  { id: 'ACC-007', service: 'Virginia Tax Online Services for Businesses', category: 'Tax/State', login_identifier: 'FEIN 82-2440326 (10- / 30-)', mfa_holder: 'Amanda Fekete', recovery_method: 'Virginia Tax email/MFA + T & K Accounting', url: 'https://www.business.tax.virginia.gov/', notes: 'Sales Tax ST-4 (#10-822440326F-001) and Employer Withholding VA-5 (#30-822440326F-001).' },
  { id: 'ACC-008', service: 'Virginia SBSD SWaM Portal', category: 'B2G/Federal', login_identifier: 'Application #849502', mfa_holder: 'Amanda Fekete', recovery_method: 'Portal email recovery', url: 'https://www.sbsd.virginia.gov/', notes: 'Submitted 12/16/2026 (Small, Micro, Women-Owned).' },
  { id: 'ACC-009', service: 'Virginia eVA Vendor Portal', category: 'B2G/Federal', login_identifier: 'SUP379054 (VLIN VA10143610)', mfa_holder: 'Amanda Fekete', recovery_method: 'eVA email recovery', url: 'https://eva.virginia.gov/', notes: 'Active state procurement profile; 38 NIGP classes, SPCC Visa enabled, 6/6 docs published.' },
  { id: 'ACC-010', service: 'Federal SAM.gov & Login.gov', category: 'B2G/Federal', login_identifier: 'UEI T1ZUJUZ99LW8', mfa_holder: 'Amanda Fekete', recovery_method: 'Login.gov MFA + backup codes', url: 'https://sam.gov/', notes: 'All-Awards registration submitted 12/17/2026; IRS TIN passed; DLA CAGE review in progress.' },
  { id: 'ACC-011', service: 'Virginia Workforce Connection (VAWC)', category: 'Tax/State', login_identifier: 'PricePointOutlet', mfa_holder: 'Amanda Fekete', recovery_method: 'VAWC email recovery', url: 'https://www.vawc.virginia.gov/', notes: 'Employer account linked to VEC #00010721568 for Q1 2027 hiring & WIOA.' },
  { id: 'ACC-012', service: 'Facebook Business Page (Price Point Outlet)', category: 'Social/Marketing', login_identifier: 'Page ID 831836733344598', mfa_holder: 'Amanda Fekete', recovery_method: 'Meta Business Suite 2FA', url: 'https://www.facebook.com/profile.php?id=61581888696342', notes: 'Feeds /api/fb-feed on pricepointoutlet.us and daily GBP Hot Deals sync.' }
];

const PHASE3_SKELETON_DOCS = [
  {
    slug: 'staff-03-store-operations',
    title: 'Store Operations Playbook (Draft Skeleton)',
    audience: 'staff',
    sort: 30,
    content: `# Store Operations Playbook

> [!NOTE]
> **Skeleton template** — sections below are ready to be filled out as store procedures are finalized.

## 1. Opening Checklist (Thu–Sun)
- [ ] *(Add opening steps)*

## 2. Closing & Cash Reconciliation Checklist
- [ ] *(Add closing steps)*

## 3. Helcim POS, Pricing & Return Policy
- *(Add register, discount bin, and return rules)*

## 4. Monday–Wednesday Warehouse Intake (Suite 9)
- *(Add truckload unloading, inspection, sorting, and pallet staging steps)*

## 5. Donations & Waste Handling (Habitat ReStore / CHKD / Pallets)
- *(Add donation staging and recycling steps)*
`
  },
  {
    slug: 'staff-04-employee-handbook',
    title: 'Employee Handbook & Policies (Draft Skeleton)',
    audience: 'staff',
    sort: 40,
    content: `# Employee Handbook & Policies

> [!NOTE]
> **Skeleton template** — sections below are ready to be filled out before Q1 2027 onboarding.

## 1. Welcome & Equal Opportunity
- *(Add welcome note and EEO policy)*

## 2. Schedules, Timekeeping & Paydays
- *(Add shift schedule, clock-in, break, and payroll schedule rules)*

## 3. Attendance, Time Off & Call-Out Procedure
- *(Add notice requirements and contact steps)*

## 4. Dress Code, Safety & Warehouse Rules
- *(Add footwear, lifting, and Suite 9 safety standards)*

## 5. Employee Discount & Store Purchase Policy
- *(Add staff purchase rules)*
`
  },
  {
    slug: 'staff-05-glossary',
    title: 'Price Point Outlet Glossary (Draft Skeleton)',
    audience: 'staff',
    sort: 50,
    content: `# Price Point Outlet Glossary

> [!NOTE]
> **Skeleton template** — add store, retail, and B2G terms over time.

| Term | Plain-English Meaning |
| :--- | :--- |
| **Bin Day / Restock** | *(Add store definition)* |
| **COGS** | Cost of Goods Sold (direct cost of merchandise acquired for resale). |
| **eVA** | Virginia's electronic procurement portal (\`SUP379054\`). |
| **NIGP** | Commodity classification codes used by Virginia state and local buyers. |
| **OJT / WIOA** | On-the-Job Training wage subsidy program through Hampton Roads Workforce Council. |
| **SWaM** | Virginia Small, Women-owned, and Minority-owned business certification (\`#849502\`). |
`
  },
  {
    slug: '10_MEETING_AND_CALL_NOTES',
    title: '10 — Meeting & Call Notes',
    audience: 'brain',
    sort: 10,
    content: `# 10 — Meeting & Call Notes

> [!NOTE]
> Record notes from lender, grant, CPA, economic development, and supplier calls below. Copy any action items into **Task board** (\`#tool=tasks\`) and major choices into **Decisions** (\`#tool=decisions\`).

---

## Upcoming — \`2027-01-13\` · James City County Economic Development Intro Call
- **Attendees:** Amanda Fekete, Beth Cook (JCC Economic Development), Sarah Seward (JCC)
- **Format:** Microsoft Teams (afternoon — tentative)
- **Agenda (TODO-17):**
  - Greater Williamsburg Chamber free ribbon cutting
  - VSBFA (Karen White) & HRSBDC warm introductions
  - Local warehouse expansion leads (\`~10,000 sq. ft.\` nearby space)
- **Notes & Outcomes:** *(Fill in during/after call)*

---

## Template — \`YYYY-MM-DD\` · Meeting Title
- **Attendees:**
- **Key Points:**
- **Decisions Made:** *(Link \`DEC-XXX\`)*
- **Follow-Up Tasks:** *(Link \`TODO-XX\`)*
`
  }
];

function cmdSeedPhase3() {
  cmdSchema();
  const existingCons = DRY ? new Set() : new Set(query('SELECT id FROM contacts').map((r) => r.id));
  const existingAccs = DRY ? new Set() : new Set(query('SELECT id FROM accounts_map').map((r) => r.id));
  const existingDocs = DRY ? new Set() : new Set(query('SELECT slug FROM documents').map((r) => r.slug));

  const stmts = [];
  let nCon = 0;
  for (const c of PHASE3_CONTACTS) {
    if (existingCons.has(c.id)) continue;
    stmts.push(
      `INSERT OR IGNORE INTO contacts (id, name, organization, category, email, phone, address, status, last_contact, notes, updated_by) VALUES (` +
      `${sq(c.id)}, ${sq(c.name)}, ${sq(c.organization)}, ${sq(c.category)}, ${sq(c.email)}, ${sq(c.phone)}, ${sq(c.address)}, ${sq(c.status)}, ${sq(c.last_contact)}, ${sq(c.notes)}, ${sq(ACTOR)});`
    );
    nCon++;
  }
  let nAcc = 0;
  for (const a of PHASE3_ACCOUNTS) {
    if (existingAccs.has(a.id)) continue;
    stmts.push(
      `INSERT OR IGNORE INTO accounts_map (id, service, category, login_identifier, mfa_holder, recovery_method, url, notes, updated_by) VALUES (` +
      `${sq(a.id)}, ${sq(a.service)}, ${sq(a.category)}, ${sq(a.login_identifier)}, ${sq(a.mfa_holder)}, ${sq(a.recovery_method)}, ${sq(a.url)}, ${sq(a.notes)}, ${sq(ACTOR)});`
    );
    nAcc++;
  }
  let nDoc = 0;
  for (const d of PHASE3_SKELETON_DOCS) {
    if (existingDocs.has(d.slug)) continue;
    stmts.push(
      `INSERT OR IGNORE INTO documents (slug, title, kind, audience, sort_order, content, revision, updated_by) VALUES (` +
      `${sq(d.slug)}, ${sq(d.title)}, 'markdown', ${sq(d.audience)}, ${d.sort}, ${sq(d.content)}, 1, ${sq(ACTOR)});`
    );
    nDoc++;
  }
  if (!stmts.length) { console.log('Phase 3 already seeded: all contacts, accounts, and skeleton chapters exist.'); return; }
  stmts.push(`INSERT INTO audit_log (email, action, target) VALUES (${sq(ACTOR)}, 'phase3.seed', ${sq(`${nCon} contacts, ${nAcc} accounts, ${nDoc} skeleton docs`)});`);
  execFile(stmts.join('\n'), 'seed-phase3');
  console.log(`✔ Seeded ${nCon} contact(s), ${nAcc} account(s), and ${nDoc} skeleton chapter(s)`);
}

const PHASE4_METRICS = [
  { month: '2026-10', net_store_sales: 388451.66, other_revenue: 14042.11, cogs: 304705.66, opex: 78187.59, truckloads: 18, cash_eoy: 0, heloc_balance: 0, notes: 'Cumulative 10-month proven reconciled baseline (Jan 1 – Oct 31, 2026; $38,845.17/mo avg; $59,600.52 net income incl. $40K flood insurance).' },
  { month: '2026-11', net_store_sales: 75260.41, other_revenue: 0, cogs: 0, opex: 0, truckloads: 0, cash_eoy: 50121.57, heloc_balance: 25000, notes: 'Record Nov POS net store sales (+93.7% vs Jan–Oct avg); $82,305.61 BayPort deposits; HELOC paid down ~58% from $60,330.' },
  { month: '2026-12', net_store_sales: 40345.73, other_revenue: 0, cogs: 0, opex: 0, truckloads: 0, cash_eoy: 0, heloc_balance: 25000, notes: 'Partial realized Dec 1–14 POS net sales ($78,091.46 full-Dec pace); update on 12/31/2026 year-end close.' }
];

function cmdSeedPhase4() {
  cmdSchema();
  const existing = DRY ? new Set() : new Set(query('SELECT month FROM monthly_metrics').map((r) => r.month));
  const stmts = [];
  let added = 0;
  for (const m of PHASE4_METRICS) {
    if (existing.has(m.month)) continue;
    stmts.push(
      `INSERT OR IGNORE INTO monthly_metrics (month, net_store_sales, other_revenue, cogs, opex, truckloads, cash_eoy, heloc_balance, notes, updated_by) VALUES (` +
      `${sq(m.month)}, ${m.net_store_sales}, ${m.other_revenue}, ${m.cogs}, ${m.opex}, ${m.truckloads}, ${m.cash_eoy}, ${m.heloc_balance}, ${sq(m.notes)}, ${sq(ACTOR)});`
    );
    added++;
  }
  if (!stmts.length) { console.log('Phase 4 already seeded: monthly metrics baseline exists.'); return; }
  stmts.push(`INSERT INTO audit_log (email, action, target) VALUES (${sq(ACTOR)}, 'phase4.seed', ${sq(`${added} monthly metric baseline rows`)});`);
  execFile(stmts.join('\n'), 'seed-phase4');
  console.log(`✔ Seeded ${added} monthly metric row(s)`);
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
  cmdSeedPhase2();
  cmdSeedPhase3();
  cmdSeedPhase4();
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

function writeLiveBriefing() {
  const docs = query('SELECT slug, title, kind, audience, content, revision, updated_at FROM documents ORDER BY audience, sort_order, title');
  let todos = [];
  let decisions = [];
  let contacts = [];
  let metrics = [];
  let inbox = [];
  try { todos = query('SELECT * FROM todos ORDER BY id'); } catch { /* pre-migration */ }
  try { decisions = query('SELECT * FROM decisions ORDER BY date DESC, id DESC'); } catch { /* pre-migration */ }
  try { contacts = query('SELECT * FROM contacts ORDER BY status, category, name'); } catch { /* pre-migration */ }
  try { metrics = query('SELECT * FROM monthly_metrics ORDER BY month ASC'); } catch { /* pre-migration */ }
  try { inbox = query("SELECT * FROM inbox_queue WHERE status = 'PENDING' ORDER BY received_at DESC LIMIT 20"); } catch { /* pre-migration */ }
  const brief = buildContextBrief({ docs, todos, decisions, contacts, metrics, inbox });
  const outPath = path.join(WIKI, 'LIVE_CLOUD_BRIEFING.md');
  if (!DRY) fs.writeFileSync(outPath, brief.markdown, 'utf8');
  console.log(`✔ Wrote wiki/LIVE_CLOUD_BRIEFING.md (${Math.round(brief.markdown.length / 1024)} KB · ${brief.summary.counts.activeTodos} active tasks · ${brief.summary.counts.decisions} decisions · ${brief.summary.counts.contacts} contacts)`);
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
  writeLiveBriefing();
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
  else if (args.has('--seed-phase2')) cmdSeedPhase2();
  else if (args.has('--seed-phase3')) cmdSeedPhase3();
  else if (args.has('--seed-phase4')) cmdSeedPhase4();
  else if (args.has('--status')) cmdStatus();
  else if (args.has('--pull')) cmdPull();
  else if (args.has('--brief')) writeLiveBriefing();
  else if (args.has('--push')) cmdPush();
  else {
    console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 17).join('\n'));
  }
} catch (err) {
  console.error(`✖ ${String(err.message || err).replace(/(token|secret)=\S+/gi, '$1=[REDACTED]')}`);
  if (err.stderr) console.error(String(err.stderr).slice(-1500));
  process.exit(1);
}
