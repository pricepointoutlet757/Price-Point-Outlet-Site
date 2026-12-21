/**
 * Employee Portal & Corporate Brain API (/api/portal/*)
 * Auth is enforced by ./_middleware.js (context.data.portalUser).
 *
 * Staff + admin:
 *   GET  /api/portal/me
 *   GET  /api/portal/staff/docs
 *   GET  /api/portal/staff/docs/:slug
 * Admin only (/api/portal/brain/*):
 *   GET  /brain/context                   compact LLM context briefing (?format=markdown|json)
 *   GET  /brain/export                    all documents, todos, and decisions (search index)
 *   GET  /brain/docs                      list all documents (metadata)
 *   GET  /brain/todos | POST /brain/todos | PUT /brain/todos/:id | DELETE /brain/todos/:id
 *   GET  /brain/decisions | POST /brain/decisions | PUT /brain/decisions/:id
 *   GET  /brain/contacts | POST /brain/contacts | PUT /brain/contacts/:id | DELETE /brain/contacts/:id
 *   GET  /brain/accounts | POST /brain/accounts | PUT /brain/accounts/:id | DELETE /brain/accounts/:id
 *   GET  /brain/inbox | POST /brain/inbox/:gmailId/approve | POST /brain/inbox/:gmailId/dismiss
 *   GET  /brain/metrics | POST /brain/metrics | DELETE /brain/metrics/:month
 *   GET  /brain/calendar                  upcoming 30-day Google Calendar events (native API, owners only)
 *   GET  /brain/docs/:slug                read document
 *   PUT  /brain/docs/:slug                save {content, revision, title?}  (409 on stale revision)
 *   POST /brain/docs                      create {slug, title, audience, kind}
 *   GET  /brain/docs/:slug/revisions      revision history
 *   GET  /brain/revisions/:id             read one revision
 *   POST /brain/log                       append Chapter 07 activity row {date?, category, event, evidence}
 *   GET  /brain/staff | POST /brain/staff {email,name} | DELETE /brain/staff/:email
 *   GET  /brain/audit                     last 100 audit entries
 *   GET  /brain/lint                      on-demand corpus lint + deadline radar (Tier 3 parity)
 *   GET  /brain/backups                   last 20 nightly Drive backup runs
 */
import { parseEmailList } from '../../../portal-backend/auth.js';
import { lintDocument, lintCorpus, scanSecrets, parseActivityLog } from '../../../portal/assets/brain-lint.js';
import { buildContextBrief } from '../../../portal-backend/context-brief.js';

const ACTIVITY_DOC = '07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG';
const FACTS_DOC = 'canonical-facts';
const END_MARKER = '<!-- ACTIVITY_LOG_TABLE_END -->';

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}
const fail = (status, error, extra = {}) => json({ ok: false, error, ...extra }, status);

function scanForbidden(text) {
  const hits = scanSecrets(text);
  return hits.length ? hits[0].label : null;
}

function todayEastern() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
}

function cell(v) {
  return String(v || '').replace(/\r?\n+/g, ' ').replace(/\|/g, '/').trim().slice(0, 1200);
}

async function audit(db, email, action, target = '') {
  await db.prepare('INSERT INTO audit_log (email, action, target) VALUES (?1, ?2, ?3)')
    .bind(email, action, String(target).slice(0, 300)).run();
}

async function readJson(request) {
  try { return await request.json(); } catch { return null; }
}

/** Save with optimistic concurrency + revision history. Returns new revision or null on conflict. */
async function saveDocument(db, doc, newContent, email, newTitle) {
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const nextRev = doc.revision + 1;
  // Compare-and-swap on revision: only one concurrent writer wins.
  const upd = await db.prepare(
    'UPDATE documents SET content = ?1, title = ?2, revision = ?3, updated_at = ?4, updated_by = ?5 WHERE slug = ?6 AND revision = ?7'
  ).bind(newContent, newTitle || doc.title, nextRev, now, email, doc.slug, doc.revision).run();
  if (!upd.meta || upd.meta.changes !== 1) return null;
  // Keep the superseded version in history.
  await db.prepare('INSERT INTO document_revisions (slug, revision, content, updated_at, updated_by) VALUES (?1, ?2, ?3, ?4, ?5)')
    .bind(doc.slug, doc.revision, doc.content, doc.updated_at, doc.updated_by).run();
  return { revision: nextRev, updated_at: now, updated_by: email };
}

async function getDoc(db, slug) {
  return db.prepare('SELECT * FROM documents WHERE slug = ?1').bind(slug).first();
}

async function validateContent(db, doc, content) {
  if (typeof content !== 'string') return { error: 'content_must_be_string' };
  const { results } = await db.prepare('SELECT slug FROM documents').all();
  const knownSlugs = new Set(results.map((r) => r.slug));
  const report = lintDocument({ slug: doc.slug, kind: doc.kind, content }, { knownSlugs });
  if (report.errors.length) return { error: 'lint_failed', lint: report };
  return { lint: report };
}

async function appendChapter07Row(db, user, { date, category, event, evidence }) {
  const dateStr = String(date || todayEastern()).trim();
  const cat = cell(category);
  const evt = cell(event);
  const evd = cell(evidence) || 'Internal Operational Record';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return { error: 'invalid_date', status: 400 };
  if (!cat || !evt) return { error: 'category_and_event_required', status: 400 };
  const hit = scanForbidden(`${cat} ${evt} ${evd}`);
  if (hit) return { error: `blocked_sensitive_data: ${hit}`, status: 422 };

  const logDoc = await getDoc(db, ACTIVITY_DOC);
  if (!logDoc) return { error: 'activity_log_missing', status: 404 };
  const endIdx = logDoc.content.indexOf(END_MARKER);
  if (endIdx < 0) return { error: 'activity_log_marker_missing', status: 422 };

  const newest = parseActivityLog(logDoc.content).newest;
  if (newest && dateStr < newest) return { error: 'chronological_guard', status: 422, extra: { newest } };

  const row = `| **\`${dateStr}\`** | ${cat} | ${evt} | ${evd} |`;
  const before = logDoc.content.slice(0, endIdx).replace(/[ \t]*$/, '');
  const updated = `${before.endsWith('\n') ? before : `${before}\n`}${row}\n${logDoc.content.slice(endIdx)}`;
  const saved = await saveDocument(db, logDoc, updated, user.email);
  if (!saved) return { error: 'stale_revision_retry', status: 409 };

  const facts = await getDoc(db, FACTS_DOC);
  if (facts) {
    try {
      const obj = JSON.parse(facts.content);
      const prev = String(obj.lastVerified || '').slice(0, 10);
      if (!prev || prev < dateStr) {
        obj.lastVerified = dateStr;
        await saveDocument(db, facts, `${JSON.stringify(obj, null, 2)}\n`, user.email);
      }
    } catch { /* facts JSON invalid: leave untouched */ }
  }
  await audit(db, user.email, 'log.append', `${dateStr} ${cat}`);
  return { ok: true, row, revision: saved.revision };
}

const TODO_PRIORITIES = new Set(['HIGH', 'MEDIUM', 'LOW']);
const TODO_STATUSES = new Set(['OPEN', 'IN_PROGRESS', 'TRIGGERED', 'SHELVED', 'DONE']);
const DECISION_STATUSES = new Set(['ACTIVE', 'REVISIT', 'SUPERSEDED']);

async function nextSequenceId(db, table, prefix, pad) {
  const { results } = await db.prepare(`SELECT id FROM ${table}`).all();
  let max = 0;
  const re = new RegExp(`^${prefix}-(\\d+)$`);
  for (const r of results) {
    const m = String(r.id || '').match(re);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${prefix}-${String(max + 1).padStart(pad, '0')}`;
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sendPortalEmail(env, { to, subject, html }) {
  const clientId = String(env.GOOGLE_CLIENT_ID || env.GBP_CLIENT_ID || '').trim();
  const clientSecret = String(env.GOOGLE_CLIENT_SECRET || env.GBP_CLIENT_SECRET || '').trim();
  const refresh = String(env.GMAIL_REFRESH_TOKEN || env.GDRIVE_REFRESH_TOKEN || '').trim();
  if (!to || !clientId || !clientSecret || !refresh) return { sent: false, reason: 'gmail_not_configured' };
  try {
    const tokRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refresh, grant_type: 'refresh_token' })
    });
    const tok = await tokRes.json().catch(() => ({}));
    if (!tokRes.ok || !tok.access_token) return { sent: false, reason: 'oauth_failed' };
    const mime = [`To: ${to}`, `Subject: ${subject}`, 'MIME-Version: 1.0', 'Content-Type: text/html; charset=UTF-8', '', html].join('\r\n');
    const r = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tok.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: toBase64Url(mime) })
    });
    return { sent: r.ok, status: r.status };
  } catch {
    return { sent: false, reason: 'send_error' };
  }
}

async function uploadOnboardingDocToDrive(env, { fileName, mimeType, bytes }) {
  const clientId = String(env.GOOGLE_CLIENT_ID || env.GBP_CLIENT_ID || '').trim();
  const clientSecret = String(env.GOOGLE_CLIENT_SECRET || env.GBP_CLIENT_SECRET || '').trim();
  const refresh = String(env.GDRIVE_REFRESH_TOKEN || '').trim();
  const folderId = String(env.HR_DRIVE_FOLDER_ID || '1jh5rh488_eszwBO9nqML07kHZebLsoBQ').trim();
  if (!clientId || !clientSecret || !refresh) return { ok: false, error: 'drive_not_configured' };
  const tokRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refresh, grant_type: 'refresh_token' })
  });
  const tok = await tokRes.json().catch(() => ({}));
  if (!tokRes.ok || !tok.access_token) return { ok: false, error: 'drive_oauth_failed' };
  const boundary = `ppo_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const meta = JSON.stringify({ name: fileName, parents: [folderId] });
  const enc = new TextEncoder();
  const part1 = enc.encode(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: ${mimeType || 'application/octet-stream'}\r\n\r\n`);
  const part3 = enc.encode(`\r\n--${boundary}--`);
  const body = new Uint8Array(part1.length + bytes.length + part3.length);
  body.set(part1, 0);
  body.set(bytes, part1.length);
  body.set(part3, part1.length + bytes.length);
  const upRes = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink', {
    method: 'POST',
    headers: { Authorization: `Bearer ${tok.access_token}`, 'Content-Type': `multipart/related; boundary=${boundary}` },
    body
  });
  const up = await upRes.json().catch(() => ({}));
  if (!upRes.ok || !up.id) return { ok: false, error: up?.error?.message || `drive_http_${upRes.status}` };
  return { ok: true, fileId: up.id, name: up.name, webViewLink: up.webViewLink || `https://drive.google.com/file/d/${up.id}/view` };
}

async function logEmployeeActivity(db, email, actorName, action, detail = '') {
  try {
    const at = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    await db.prepare('INSERT INTO employee_activity (at, email, actor_name, action, detail) VALUES (?1, ?2, ?3, ?4, ?5)')
      .bind(at, String(email || '').toLowerCase(), String(actorName || '').slice(0, 120), String(action || '').slice(0, 80), String(detail || '').slice(0, 500)).run();
  } catch { /* non-fatal */ }
}

function addDaysIsoStr(isoDate, days) {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(String(isoDate || '')) ? isoDate : todayEastern();
  const [y, m, d] = base.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

async function ensureHireComplianceTasks(db, hire) {
  const tag = String(hire.full_name || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase() || hire.id.replace(/[^A-Z0-9]/g, '');
  const startIso = /^\d{4}-\d{2}-\d{2}$/.test(String(hire.start_date || '')) ? hire.start_date : todayEastern();
  const due20 = addDaysIsoStr(startIso, 20);
  const due28 = addDaysIsoStr(startIso, 28);
  await db.prepare(
    "INSERT OR IGNORE INTO todos (id, title, domain, priority, status, owner, due_date, decision_id, evidence, notes, updated_by) VALUES (?1,?2,'HR & Governance','HIGH','OPEN','Amanda Fekete',?3,'DEC-003','va-newhire.com',?4,'portal:onboarding')"
  ).bind(`HIRE-VA-${tag}`, `File 20-Day Virginia New-Hire Report for ${hire.full_name} (Start ${startIso})`, due20, `Mandatory va-newhire.com report within 20 days of hire (${hire.email}).`).run();
  await db.prepare(
    "INSERT OR IGNORE INTO todos (id, title, domain, priority, status, owner, due_date, decision_id, evidence, notes, updated_by) VALUES (?1,?2,'HR & Governance','HIGH','OPEN','Amanda Fekete',?3,'DEC-003','virginiaworks.gov (WOTC)',?4,'portal:onboarding')"
  ).bind(`HIRE-WOTC-${tag}`, `Submit 28-Day Federal WOTC (Form 8850 + ETA 9061) for ${hire.full_name}`, due28, `Ensure IRS Form 8850 Page 1 signed on/before offer date. Submit within 28 days of ${startIso}.`).run();
}

function pdfSafeText(s) {
  return String(s ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapPdfLines(text, maxChars = 76) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur ? `${cur} ${w}` : w).length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = cur ? `${cur} ${w}` : w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : ['(Not specified)'];
}

function fmtUsDate(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[2]}/${m[3]}/${m[1]}` : String(iso || todayEastern());
}

function buildOfferLetterPdfBase64(hire, intake) {
  const offerDate = fmtUsDate(todayEastern());
  const startDate = fmtUsDate(hire.start_date || todayEastern());
  const fullName = intake.full_name || hire.full_name || 'Employee';
  const streetFull = [intake.street, intake.apt ? `Apt ${intake.apt}` : ''].filter(Boolean).join(', ');
  const cityStateZip = [intake.city, intake.state || 'VA', intake.zip].filter(Boolean).join(', ') || intake.city_state_zip || '';
  const ops = [];
  let y = 742;
  const line = (txt, { x = 54, bold = false, size = 10, dy = 15, color = '0.04 0.15 0.25' } = {}) => {
    ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${color} rg 1 0 0 1 ${x} ${y} Tm (${pdfSafeText(txt)}) Tj ET`);
    y -= dy;
  };
  const kv = (label, value, { maxChars = 66 } = {}) => {
    const wrapped = wrapPdfLines(value, maxChars);
    ops.push(`BT /F2 9.5 Tf 0.04 0.15 0.25 rg 1 0 0 1 54 ${y} Tm (${pdfSafeText(label)}) Tj ET`);
    wrapped.forEach((wl, idx) => {
      ops.push(`BT /F1 9.5 Tf 0.12 0.16 0.23 rg 1 0 0 1 196 ${y - idx * 13} Tm (${pdfSafeText(wl)}) Tj ET`);
    });
    y -= Math.max(15, wrapped.length * 13 + 3);
  };
  const hr = () => {
    ops.push(`0.82 0.86 0.90 RG 0.75 w 54 ${y + 6} m 558 ${y + 6} l S`);
    y -= 10;
  };

  // Header banner
  ops.push('0.04 0.15 0.25 rg 54 720 504 48 re f');
  ops.push('1 0.12 0.66 rg 54 717 504 3 re f');
  ops.push(`BT /F2 15 Tf 1 0.87 0.35 rg 1 0 0 1 68 746 Tm (PRICE POINT OUTLET - AT-WILL EMPLOYMENT OFFER LETTER) Tj ET`);
  ops.push(`BT /F1 9 Tf 0.90 0.94 0.98 rg 1 0 0 1 68 730 Tm (DP Productions Incorporated | 7521 Richmond Rd, Suite E & Suite 9, Williamsburg, VA 23188 | FEIN 82-2440326) Tj ET`);
  y = 696;

  line(`Offer Date: ${offerDate}`, { bold: true, size: 10, dy: 18 });
  line(`Dear ${fullName},`, { bold: true, size: 10.5, dy: 16 });
  for (const l of wrapPdfLines('We are pleased to offer you employment with DP Productions Incorporated DBA Price Point Outlet under the terms below. Please review all details carefully and sign at the bottom to accept.', 86)) {
    line(l, { size: 9.5, dy: 13 });
  }
  y -= 6;
  hr();

  line('1. POSITION, SCHEDULE & COMPENSATION', { bold: true, size: 10.5, dy: 16 });
  kv('Employee Legal Name:', fullName);
  kv('Position Title:', hire.position || 'Warehouse & Inventory Operations Associate');
  kv('Employment Status:', hire.employment_status || 'Full-Time');
  kv('Starting Hourly Rate:', hire.hourly_rate ? `$${hire.hourly_rate} per hour (non-exempt; 1.5x overtime above 40 hrs/wk)` : 'As agreed');
  kv('Target Start Date:', startDate);
  kv('Work Location:', '7521 Richmond Rd, Suite E (Showroom) & Suite 9 (Warehouse), Williamsburg, VA 23188');
  kv('Expected Schedule:', hire.schedule || 'As scheduled by Owner');
  kv('Key Duties / Role Scope:', hire.duties || 'Warehouse receiving, inventory inspection/pricing, and showroom support');
  kv('Payroll Method:', 'Company Business Check (issued bi-weekly)');
  y -= 4;
  hr();

  line('2. EMPLOYEE CONTACT & EMERGENCY INFORMATION', { bold: true, size: 10.5, dy: 16 });
  kv('Email & Mobile Phone:', `${hire.email}  |  ${intake.phone || '(On file)'}`);
  kv('Date of Birth:', fmtUsDate(intake.dob || ''));
  kv('Home Address:', `${streetFull}${streetFull && cityStateZip ? ', ' : ''}${cityStateZip}`);
  kv('Emergency Contact:', `${intake.emergency_name || '(On file)'}  |  ${intake.emergency_phone || ''}`);
  kv('Form I-9 Status:', `${intake.i9_status || 'U.S. Citizen'} (Original ID verified in person within 3 business days of start)`);
  y -= 4;
  hr();

  line('3. AT-WILL EMPLOYMENT & ACKNOWLEDGMENT', { bold: true, size: 10.5, dy: 15 });
  for (const l of wrapPdfLines('Employment with DP Productions Incorporated DBA Price Point Outlet is at-will under Virginia law. Either you or the Company may end the employment relationship at any time, with or without cause or advance notice. This letter sets forth the complete terms of our offer and supersedes prior verbal discussions.', 86)) {
    line(l, { size: 9, dy: 12.5 });
  }

  // Employer pre-authorization & Employee acceptance signature block (fixed coordinates at bottom)
  ops.push('0.82 0.86 0.90 RG 0.75 w 54 152 m 558 152 l S');
  ops.push(`BT /F2 9.5 Tf 0.04 0.15 0.25 rg 1 0 0 1 54 136 Tm (EMPLOYER AUTHORIZATION (PRE-APPROVED):) Tj ET`);
  ops.push(`BT /F1 9.5 Tf 0.12 0.16 0.23 rg 1 0 0 1 54 122 Tm (Amanda Fekete, Owner & Founder - DP Productions Inc. DBA Price Point Outlet   |   Date: ${pdfSafeText(offerDate)}) Tj ET`);
  ops.push(`BT /F2 9.5 Tf 0.04 0.15 0.25 rg 1 0 0 1 54 96 Tm (EMPLOYEE ACCEPTANCE (SIGN & DATE BELOW):) Tj ET`);
  ops.push('0.30 0.35 0.42 RG 0.8 w 54 64 m 360 64 l S');
  ops.push('0.30 0.35 0.42 RG 0.8 w 400 64 m 558 64 l S');
  ops.push(`BT /F1 8.5 Tf 0.40 0.45 0.52 rg 1 0 0 1 54 52 Tm (Employee Signature - ${pdfSafeText(fullName)}) Tj ET`);
  ops.push(`BT /F1 8.5 Tf 0.40 0.45 0.52 rg 1 0 0 1 400 52 Tm (Date Signed) Tj ET`);

  const stream = ops.join('\n');
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  return btoa(pdf);
}

async function createSignWellPacket(env, hire, intake) {
  const apiKey = String(env.SIGNWELL_API_KEY || '').trim();
  if (!apiKey) return { ok: false, error: 'SIGNWELL_API_KEY not configured' };
  const hdrs = { 'X-Api-Key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' };

  const firstAndMi = [intake.first_name, intake.middle_initial].filter(Boolean).join(' ') || String(intake.full_name || hire.full_name || '').split(/\s+/)[0] || '';
  const lastName = intake.last_name || String(intake.full_name || hire.full_name || '').split(/\s+/).slice(1).join(' ') || '';
  const streetFull = [intake.street, intake.apt ? `Apt ${intake.apt}` : ''].filter(Boolean).join(', ');
  const cityStateZip = [intake.city, intake.state || 'VA', intake.zip].filter(Boolean).join(', ') || intake.city_state_zip || '';
  const startUs = fmtUsDate(hire.start_date || todayEastern());
  const va4Ex = String(intake.va4_exemptions ?? '1');
  const w4Status = String(intake.w4_status || '');
  const w4Dep = Number(intake.w4_dependents || 0);
  const w4Extra = Number(intake.w4_extra || 0);

  const safeSlug = String(intake.full_name || hire.full_name || 'Employee').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 40);
  const offerBase64 = buildOfferLetterPdfBase64(hire, intake);

  const files = [
    { name: `01_Offer_Letter_${safeSlug}.pdf`, file_base64: offerBase64 },
    { name: `03_IRS_Form_W4_${safeSlug}.pdf`, file_url: 'https://pricepointoutlet.us/assets/forms/03_IRS_Form_W4.pdf' },
    { name: `04_VA_Form_VA4_${safeSlug}.pdf`, file_url: 'https://pricepointoutlet.us/assets/forms/04_VA_Form_VA4.pdf' }
  ];

  // SignWell API v1 uses 96 DPI pixels (816x1056 for US Letter), while PDF AcroForms use 72 DPI points (612x792)
  const px = (pt) => Math.round((pt * 4) / 3);

  const offerFields = [
    { x: px(56), y: px(698), page: 1, recipient_id: '1', type: 'signature', required: true },
    { x: px(402), y: px(708), page: 1, recipient_id: '1', type: 'date', required: true, lock_sign_date: true }
  ];

  const w4Fields = [
    { x: px(96), y: px(95), page: 1, recipient_id: '1', type: 'text', required: false, value: firstAndMi },
    { x: px(276), y: px(95), page: 1, recipient_id: '1', type: 'text', required: false, value: lastName },
    { x: px(96), y: px(119), page: 1, recipient_id: '1', type: 'text', required: false, value: streetFull },
    { x: px(96), y: px(143), page: 1, recipient_id: '1', type: 'text', required: false, value: cityStateZip },
    { x: px(477), y: px(95), page: 1, recipient_id: '1', type: 'text', required: true, label: 'SSN', value: '' },
    { x: px(114), y: px(/married filing jointly/i.test(w4Status) ? 169 : (/head of household/i.test(w4Status) ? 181 : 157)), page: 1, recipient_id: '1', type: 'checkbox', required: false, value: true },
    ...(String(intake.w4_multiple_jobs || '').toUpperCase() === 'YES' ? [{ x: px(563), y: px(403), page: 1, recipient_id: '1', type: 'checkbox', required: false, value: true }] : []),
    ...(w4Dep > 0 ? [{ x: px(512), y: px(516), page: 1, recipient_id: '1', type: 'text', required: false, value: String(w4Dep) }] : []),
    ...(w4Extra > 0 ? [{ x: px(512), y: px(606), page: 1, recipient_id: '1', type: 'text', required: false, value: String(w4Extra) }] : []),
    { x: px(105), y: px(677), page: 1, recipient_id: '1', type: 'signature', required: true },
    { x: px(477), y: px(688), page: 1, recipient_id: '1', type: 'date', required: true, lock_sign_date: true },
    { x: px(96), y: px(726), page: 1, recipient_id: '1', type: 'text', required: false, value: 'DP Productions Inc. DBA Price Point Outlet' },
    { x: px(96), y: px(740), page: 1, recipient_id: '1', type: 'text', required: false, value: '7521-E Richmond Rd, Williamsburg, VA 23188' },
    { x: px(391), y: px(740), page: 1, recipient_id: '1', type: 'text', required: false, value: startUs },
    { x: px(470), y: px(740), page: 1, recipient_id: '1', type: 'text', required: false, value: '82-2440326' }
  ];

  const va4Fields = [
    { x: px(38), y: px(424), page: 1, recipient_id: '1', type: 'text', required: true, label: 'Social Security Number', value: '' },
    { x: px(174), y: px(424), page: 1, recipient_id: '1', type: 'text', required: false, value: intake.full_name || hire.full_name || '' },
    { x: px(38), y: px(453), page: 1, recipient_id: '1', type: 'text', required: false, value: streetFull },
    { x: px(38), y: px(482), page: 1, recipient_id: '1', type: 'text', required: false, value: intake.city || '' },
    { x: px(308), y: px(482), page: 1, recipient_id: '1', type: 'text', required: false, value: intake.state || 'VA' },
    { x: px(442), y: px(482), page: 1, recipient_id: '1', type: 'text', required: false, value: intake.zip || '' },
    { x: px(494), y: px(536), page: 1, recipient_id: '1', type: 'text', required: false, value: va4Ex },
    { x: px(494), y: px(581), page: 1, recipient_id: '1', type: 'text', required: false, value: va4Ex },
    { x: px(38), y: px(688), page: 1, recipient_id: '1', type: 'signature', required: true },
    { x: px(432), y: px(694), page: 1, recipient_id: '1', type: 'date', required: true, lock_sign_date: true }
  ];

  const res = await fetch('https://www.signwell.com/api/v1/documents/', {
    method: 'POST',
    headers: hdrs,
    body: JSON.stringify({
      name: `Price Point Outlet Onboarding — ${intake.full_name || hire.full_name} (${hire.position})`,
      subject: `Sign your Price Point Outlet onboarding packet (${intake.full_name || hire.full_name})`,
      message: 'Welcome to Price Point Outlet! Your Offer Letter, Federal W-4, and Virginia VA-4 are pre-filled. Enter your SSN securely inside SignWell and sign each page.',
      embedded_signing: true,
      draft: false,
      test_mode: String(env.SIGNWELL_TEST_MODE || '') === '1',
      recipients: [{ id: '1', name: intake.full_name || hire.full_name, email: hire.email, send_email: false }],
      files,
      fields: [offerFields, w4Fields, va4Fields]
    })
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: `SignWell HTTP ${res.status}: ${j.message || JSON.stringify(j.errors || j).slice(0, 220)}` };
  const rec = (j.recipients || []).find((r) => String(r.email || '').toLowerCase() === hire.email.toLowerCase()) || (j.recipients || [])[0] || {};
  return { ok: true, docId: String(j.id || ''), signUrl: String(rec.embedded_signing_url || rec.signing_url || '') };
}

async function checkSignWellCompleted(env, docId) {
  const apiKey = String(env.SIGNWELL_API_KEY || '').trim();
  if (!apiKey || !docId) return false;
  try {
    const r = await fetch(`https://www.signwell.com/api/v1/documents/${encodeURIComponent(docId)}/`, {
      headers: { 'X-Api-Key': apiKey, Accept: 'application/json' }
    });
    if (!r.ok) return false;
    const j = await r.json().catch(() => ({}));
    return /completed|signed/i.test(String(j.status || ''));
  } catch { return false; }
}

function escHtml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function onboardingEmailHtml({ heading, lead, body, ctaText, ctaUrl }) {
  return `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#0a2540;max-width:620px;margin:0 auto;padding:16px">
<div style="background:#0a2540;color:#fff;padding:18px 22px;border-radius:14px;border-bottom:4px solid #ff1fa9">
  <h1 style="margin:0;font-size:20px;color:#ffde59">${heading}</h1>
  <p style="margin:6px 0 0;font-size:13px;color:#e2e8f0">${lead}</p>
</div>
<div style="padding:18px 4px;font-size:14px;line-height:1.6">${body}</div>
<p style="margin:14px 0"><a href="${ctaUrl}" style="display:inline-block;background:#00d09c;color:#0a2540;font-weight:800;text-decoration:none;padding:12px 22px;border-radius:10px">${ctaText} ↗</a></p>
<p style="font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:10px">Price Point Outlet (DP Productions Inc.) · 7521-E Richmond Rd, Williamsburg, VA 23188</p>
</body></html>`;
}

export async function onRequest(context) {
  const { request, env, params, data } = context;
  const db = env.BRAIN_DB;
  const user = data.portalUser;
  const seg = Array.isArray(params.path) ? params.path : params.path ? [params.path] : [];
  const method = request.method;
  const route = seg.join('/');

  // ---------- Shared (staff + admin) ----------
  if (method === 'GET' && route === 'me') {
    return json({ ok: true, email: user.email, role: user.role, name: user.name || '' });
  }

  if (seg[0] === 'staff' && seg[1] === 'docs' && method === 'GET') {
    if (seg.length === 2) {
      const { results } = await db.prepare(
        "SELECT slug, title, updated_at FROM documents WHERE audience = 'staff' ORDER BY sort_order, title"
      ).all();
      return json({ ok: true, docs: results });
    }
    if (seg.length === 3) {
      const doc = await db.prepare(
        "SELECT slug, title, kind, content, updated_at FROM documents WHERE slug = ?1 AND audience = 'staff'"
      ).bind(seg[2]).first();
      if (!doc) return fail(404, 'not_found');
      return json({ ok: true, doc });
    }
  }

  // ---------- Shared: Employee Onboarding Portal Flow ----------
  if (route === 'onboarding' && method === 'GET') {
    let hire = await db.prepare("SELECT * FROM hires WHERE lower(email) = lower(?1) AND stage != 'PRE_OFFER'").bind(user.email).first();
    if (hire && hire.stage === 'READY_TO_SIGN' && hire.signwell_doc_id && env.SIGNWELL_API_KEY) {
      const done = await checkSignWellCompleted(env, hire.signwell_doc_id);
      if (done) {
        const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
        await db.prepare("UPDATE hires SET stage = 'COMPLETED', completed_at = ?1, updated_at = ?1 WHERE id = ?2").bind(nowIso, hire.id).run();
        await logEmployeeActivity(db, hire.email, hire.full_name, 'HIRE_COMPLETED', `Completed SignWell packet (${hire.signwell_doc_id})`);
        await ensureHireComplianceTasks(db, hire);
        await sendPortalEmail(env, {
          to: `${hire.email}, amanda@pricepointoutlet.us`,
          subject: `Onboarding Complete — Welcome to Price Point Outlet (${hire.full_name})`,
          html: onboardingEmailHtml({
            heading: 'Onboarding Complete!',
            lead: `${hire.full_name} · ${hire.position}`,
            body: `<p>All onboarding documents are signed and recorded in the Price Point Outlet Employee Portal. 20-day Virginia New-Hire and 28-day WOTC compliance reminders have been scheduled automatically.</p>`,
            ctaText: 'Open Employee Portal',
            ctaUrl: 'https://pricepointoutlet.us/portal/'
          })
        });
        hire = await db.prepare('SELECT * FROM hires WHERE id = ?1').bind(hire.id).first();
      }
    }
    return json({ ok: true, hire: hire || null, signwellConfigured: Boolean(env.SIGNWELL_API_KEY) });
  }

  if (route === 'onboarding/upload' && method === 'POST') {
    const hire = await db.prepare('SELECT * FROM hires WHERE lower(email) = lower(?1)').bind(user.email).first();
    if (!hire) return fail(404, 'no_active_onboarding');
    const fd = await request.formData().catch(() => null);
    const file = fd?.get('file');
    const docType = String(fd?.get('doc_type') || 'PRE_OFFER_DOC').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'PRE_OFFER_DOC';
    if (!file || typeof file.arrayBuffer !== 'function') return fail(400, 'file_required');
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    const mime = String(file.type || 'application/octet-stream');
    if (!allowed.includes(mime)) return fail(400, 'only_pdf_jpg_png_allowed');
    const ab = await file.arrayBuffer();
    if (ab.byteLength === 0 || ab.byteLength > 8 * 1024 * 1024) return fail(400, 'file_size_max_8mb');
    const safeOrig = String(file.name || 'document').replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 80);
    const safeName = `${hire.id}_${docType}_${todayEastern()}_${safeOrig}`;
    const up = await uploadOnboardingDocToDrive(env, { fileName: safeName, mimeType: mime, bytes: new Uint8Array(ab) });
    if (!up.ok) return fail(502, up.error || 'drive_upload_failed');
    let prev = {};
    try { prev = JSON.parse(hire.intake_json || '{}'); } catch { prev = {}; }
    const docsList = Array.isArray(prev.uploaded_docs) ? prev.uploaded_docs : [];
    const entry = { doc_type: docType, file_name: up.name, webViewLink: up.webViewLink, uploaded_at: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z') };
    docsList.push(entry);
    prev.uploaded_docs = docsList;
    const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    await db.prepare('UPDATE hires SET intake_json = ?1, updated_at = ?2 WHERE id = ?3').bind(JSON.stringify(prev), nowIso, hire.id).run();
    await logEmployeeActivity(db, hire.email, hire.full_name, 'PRE_OFFER_DOC_UPLOADED', `${docType}: ${up.name} (${up.webViewLink})`);
    return json({ ok: true, uploaded: entry, uploaded_docs: docsList });
  }

  if (route === 'onboarding/intake' && method === 'POST') {
    const hire = await db.prepare('SELECT * FROM hires WHERE lower(email) = lower(?1)').bind(user.email).first();
    if (!hire) return fail(404, 'no_active_onboarding');
    const body = await request.json().catch(() => null);
    const firstName = String(body?.first_name || '').trim().slice(0, 80);
    const middleInitial = String(body?.middle_initial || '').trim().slice(0, 10);
    const lastName = String(body?.last_name || '').trim().slice(0, 80);
    const composedName = [firstName, middleInitial, lastName].filter(Boolean).join(' ') || String(body?.full_name || hire.full_name || '').trim().slice(0, 160);
    if (!body || !composedName) return fail(400, 'full_name_required');
    let prev = {};
    try { prev = JSON.parse(hire.intake_json || '{}'); } catch { prev = {}; }
    const city = String(body.city || '').trim().slice(0, 80);
    const stateCode = String(body.state || 'VA').trim().toUpperCase().slice(0, 4);
    const zip = String(body.zip || '').trim().slice(0, 16);
    const intake = {
      ...prev,
      first_name: firstName,
      middle_initial: middleInitial,
      last_name: lastName,
      full_name: composedName,
      dob: String(body.dob || '').trim().slice(0, 30),
      phone: String(body.phone || '').trim().slice(0, 40),
      street: String(body.street || '').trim().slice(0, 200),
      apt: String(body.apt || '').trim().slice(0, 40),
      city,
      state: stateCode,
      zip,
      city_state_zip: [city, stateCode, zip].filter(Boolean).join(', ') || String(body.city_state_zip || '').trim().slice(0, 140),
      emergency_name: String(body.emergency_name || '').trim().slice(0, 140),
      emergency_phone: String(body.emergency_phone || '').trim().slice(0, 40),
      w4_status: String(body.w4_status || 'Single or Married filing separately').trim().slice(0, 80),
      w4_multiple_jobs: String(body.w4_multiple_jobs || 'No').trim().slice(0, 10),
      w4_dependents: String(body.w4_dependents || '0').replace(/[^0-9.]/g, '').slice(0, 12) || '0',
      w4_extra: String(body.w4_extra || '0').replace(/[^0-9.]/g, '').slice(0, 12) || '0',
      va4_exemptions: String(body.va4_exemptions || '1').replace(/[^0-9]/g, '').slice(0, 2) || '1',
      i9_status: String(body.i9_status || 'U.S. Citizen').trim().slice(0, 80),
      submitted_at: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
    };
    const hit = scanForbidden(JSON.stringify(intake));
    if (hit) return fail(422, `blocked_sensitive_data: ${hit}`);

    await db.prepare(
      "UPDATE hires SET full_name = ?1, intake_json = ?2, stage = 'INTAKE_SUBMITTED', updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?3"
    ).bind(intake.full_name, JSON.stringify(intake), hire.id).run();
    await logEmployeeActivity(db, user.email, intake.full_name, 'INTAKE_SUBMITTED', `Submitted onboarding intake via Employee Portal (${hire.position})`);

    const updatedHire = { ...hire, full_name: intake.full_name };
    let signwellError = '';
    const sw = await createSignWellPacket(env, updatedHire, intake);
    if (sw.ok) {
      await db.prepare(
        "UPDATE hires SET stage = 'READY_TO_SIGN', signwell_doc_id = ?1, signwell_url = ?2, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?3"
      ).bind(sw.docId, sw.signUrl, hire.id).run();
      await logEmployeeActivity(db, user.email, intake.full_name, 'SIGNWELL_READY', `SignWell packet generated (${sw.docId}) — ready to sign in portal`);
      await sendPortalEmail(env, {
        to: hire.email,
        subject: 'Action Required: Sign Your Price Point Outlet Onboarding Packet',
        html: onboardingEmailHtml({
          heading: 'Your Onboarding Packet Is Ready to Sign',
          lead: `Price Point Outlet · ${hire.position}`,
          body: `<p>Hi ${intake.full_name},</p><p>Thank you for submitting your onboarding details. Your Offer Letter, Form I-9, Form W-4, and Virginia Form VA-4 are ready for encrypted e-signature. Log back into the Employee Portal to complete signing.</p>`,
          ctaText: 'Sign Documents in Portal',
          ctaUrl: 'https://pricepointoutlet.us/portal/'
        })
      });
    } else {
      signwellError = sw.error || 'signwell_failed';
    }
    await sendPortalEmail(env, {
      to: 'amanda@pricepointoutlet.us',
      subject: `[PPO Portal] ${intake.full_name} Submitted Onboarding Intake`,
      html: onboardingEmailHtml({
        heading: 'New Hire Intake Submitted',
        lead: `${intake.full_name} · ${hire.position}`,
        body: `<p><strong>${intake.full_name}</strong> (${hire.email}) submitted their onboarding intake through the Employee Portal.</p><p><strong>SignWell Status:</strong> ${sw.ok ? `Ready to sign (${sw.docId})` : `Pending (${signwellError})`}</p>`,
        ctaText: 'View Employee Activity in Corporate Brain',
        ctaUrl: 'https://pricepointoutlet.us/portal/brain/#tool=hires'
      })
    });
    const fresh = await db.prepare('SELECT * FROM hires WHERE id = ?1').bind(hire.id).first();
    return json({ ok: true, hire: fresh, signwellError });
  }

  if (seg[0] !== 'brain') return fail(404, 'not_found');
  if (user.role !== 'admin') return fail(403, 'admin_only');

  // ---------- Admin: compact LLM context briefing (zero AI, <15ms from D1) ----------
  if (route === 'brain/context' && method === 'GET') {
    const url = new URL(request.url);
    const { results: docs } = await db.prepare(
      'SELECT slug, title, kind, audience, content, revision, updated_at FROM documents ORDER BY audience, sort_order, title'
    ).all();
    let todos = [];
    let decisions = [];
    let contacts = [];
    let metrics = [];
    let inbox = [];
    try { todos = (await db.prepare('SELECT * FROM todos ORDER BY id').all()).results || []; } catch { /* optional */ }
    try { decisions = (await db.prepare('SELECT * FROM decisions ORDER BY date DESC, id DESC').all()).results || []; } catch { /* optional */ }
    try { contacts = (await db.prepare('SELECT * FROM contacts ORDER BY status, category, name').all()).results || []; } catch { /* optional */ }
    try { metrics = (await db.prepare('SELECT * FROM monthly_metrics ORDER BY month ASC').all()).results || []; } catch { /* optional */ }
    try { inbox = (await db.prepare("SELECT * FROM inbox_queue WHERE status = 'PENDING' ORDER BY received_at DESC LIMIT 20").all()).results || []; } catch { /* optional */ }

    const brief = buildContextBrief({ docs, todos, decisions, contacts, metrics, inbox });
    if (url.searchParams.get('format') === 'json') {
      return json({ ok: true, ...brief });
    }
    return new Response(brief.markdown, {
      status: 200,
      headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
    });
  }

  // ---------- Admin: full export (search index, local pull, backup parity) ----------
  if (route === 'brain/export' && method === 'GET') {
    const { results: docs } = await db.prepare(
      'SELECT slug, title, kind, audience, sort_order, content, revision, updated_at, updated_by FROM documents ORDER BY audience, sort_order, title'
    ).all();
    let todos = [];
    let decisions = [];
    let contacts = [];
    let accounts = [];
    try { todos = (await db.prepare('SELECT * FROM todos ORDER BY id').all()).results || []; } catch { /* pre-migration */ }
    try { decisions = (await db.prepare('SELECT * FROM decisions ORDER BY date DESC, id DESC').all()).results || []; } catch { /* pre-migration */ }
    try { contacts = (await db.prepare('SELECT * FROM contacts ORDER BY status, category, name').all()).results || []; } catch { /* pre-migration */ }
    try { accounts = (await db.prepare('SELECT * FROM accounts_map ORDER BY category, service').all()).results || []; } catch { /* pre-migration */ }
    return json({ ok: true, docs, todos, decisions, contacts, accounts });
  }

  // ---------- Admin: documents ----------
  if (seg[1] === 'docs') {
    if (seg.length === 2 && method === 'GET') {
      const { results } = await db.prepare(
        'SELECT slug, title, kind, audience, sort_order, revision, updated_at, updated_by, length(content) AS size FROM documents ORDER BY audience, sort_order, title'
      ).all();
      return json({ ok: true, docs: results });
    }

    if (seg.length === 2 && method === 'POST') {
      const body = await readJson(request);
      const slug = String(body?.slug || '').trim();
      const title = String(body?.title || '').trim();
      const audience = body?.audience === 'staff' ? 'staff' : 'brain';
      const kind = body?.kind === 'json' ? 'json' : 'markdown';
      if (!/^[A-Za-z0-9][A-Za-z0-9_-]{1,80}$/.test(slug)) return fail(400, 'invalid_slug');
      if (!title) return fail(400, 'title_required');
      const content = kind === 'json' ? '{}' : `# ${title}\n`;
      try {
        await db.prepare('INSERT INTO documents (slug, title, kind, audience, sort_order, content, updated_by) VALUES (?1, ?2, ?3, ?4, 200, ?5, ?6)')
          .bind(slug, title, kind, audience, content, user.email).run();
      } catch {
        return fail(409, 'slug_exists');
      }
      await audit(db, user.email, 'doc.create', slug);
      return json({ ok: true, slug });
    }

    const slug = seg[2];
    if (seg.length === 3 && method === 'GET') {
      const doc = await getDoc(db, slug);
      if (!doc) return fail(404, 'not_found');
      return json({ ok: true, doc });
    }

    if (seg.length === 3 && method === 'PUT') {
      const body = await readJson(request);
      const doc = await getDoc(db, slug);
      if (!doc) return fail(404, 'not_found');
      if (Number(body?.revision) !== doc.revision) {
        return fail(409, 'stale_revision', { currentRevision: doc.revision, updated_by: doc.updated_by, updated_at: doc.updated_at });
      }
      const check = await validateContent(db, doc, body?.content);
      if (check.error) return fail(422, check.error, { lint: check.lint });
      const title = typeof body?.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 200) : doc.title;
      if (body.content === doc.content && title === doc.title) return json({ ok: true, unchanged: true, revision: doc.revision });
      const saved = await saveDocument(db, doc, body.content, user.email, title);
      if (!saved) return fail(409, 'stale_revision');
      await audit(db, user.email, 'doc.save', `${slug}@r${saved.revision}`);
      return json({ ok: true, ...saved, warnings: check.lint.warnings });
    }

    if (seg.length === 4 && seg[3] === 'revisions' && method === 'GET') {
      const { results } = await db.prepare(
        'SELECT id, revision, updated_at, updated_by, length(content) AS size FROM document_revisions WHERE slug = ?1 ORDER BY revision DESC LIMIT 100'
      ).bind(slug).all();
      return json({ ok: true, revisions: results });
    }
  }

  if (seg[1] === 'revisions' && seg.length === 3 && method === 'GET') {
    const rev = await db.prepare('SELECT * FROM document_revisions WHERE id = ?1').bind(Number(seg[2]) || 0).first();
    if (!rev) return fail(404, 'not_found');
    return json({ ok: true, revision: rev });
  }

  // ---------- Admin: Chapter 07 activity log ----------
  if (route === 'brain/log' && method === 'POST') {
    const body = await readJson(request);
    const out = await appendChapter07Row(db, user, body || {});
    if (out.error) return fail(out.status || 400, out.error, out.extra || {});
    return json(out);
  }

  // ---------- Admin: Structured Task Board (todos) ----------
  if (seg[1] === 'todos') {
    if (seg.length === 2 && method === 'GET') {
      const { results } = await db.prepare(
        "SELECT * FROM todos ORDER BY CASE status WHEN 'OPEN' THEN 1 WHEN 'IN_PROGRESS' THEN 2 WHEN 'TRIGGERED' THEN 3 WHEN 'SHELVED' THEN 4 ELSE 5 END, CASE priority WHEN 'HIGH' THEN 1 WHEN 'MEDIUM' THEN 2 ELSE 3 END, id"
      ).all();
      return json({ ok: true, todos: results });
    }
    if (seg.length === 2 && method === 'POST') {
      const body = await readJson(request);
      const title = String(body?.title || '').trim().slice(0, 260);
      if (!title) return fail(400, 'title_required');
      const priority = TODO_PRIORITIES.has(body?.priority) ? body.priority : 'MEDIUM';
      const status = TODO_STATUSES.has(body?.status) ? body.status : 'OPEN';
      const domain = String(body?.domain || '').trim().slice(0, 160);
      const owner = String(body?.owner || 'Amanda Fekete').trim().slice(0, 120);
      const dueDate = String(body?.due_date || '').trim();
      if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return fail(400, 'invalid_due_date');
      const decisionId = String(body?.decision_id || '').trim().slice(0, 40);
      const evidence = String(body?.evidence || '').trim().slice(0, 400);
      const notes = String(body?.notes || '').trim().slice(0, 4000);
      const hit = scanForbidden(`${title} ${domain} ${owner} ${evidence} ${notes}`);
      if (hit) return fail(422, `blocked_sensitive_data: ${hit}`);

      let id = String(body?.id || '').trim().toUpperCase();
      if (id && !/^[A-Z0-9][A-Z0-9_-]{1,30}$/.test(id)) return fail(400, 'invalid_id');
      if (!id) id = await nextSequenceId(db, 'todos', 'TODO', 2);
      const completedAt = status === 'DONE' ? todayEastern() : '';
      try {
        await db.prepare(
          'INSERT INTO todos (id, title, domain, priority, status, owner, due_date, decision_id, evidence, notes, completed_at, updated_by) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)'
        ).bind(id, title, domain, priority, status, owner, dueDate, decisionId, evidence, notes, completedAt, user.email).run();
      } catch {
        return fail(409, 'todo_id_exists');
      }
      await audit(db, user.email, 'todo.create', `${id} ${title.slice(0, 80)}`);
      const row = await db.prepare('SELECT * FROM todos WHERE id = ?1').bind(id).first();
      return json({ ok: true, todo: row });
    }
    const id = decodeURIComponent(seg[2] || '');
    if (seg.length === 3 && method === 'PUT') {
      const existing = await db.prepare('SELECT * FROM todos WHERE id = ?1').bind(id).first();
      if (!existing) return fail(404, 'not_found');
      const body = await readJson(request);
      const title = body?.title !== undefined ? String(body.title).trim().slice(0, 260) : existing.title;
      if (!title) return fail(400, 'title_required');
      const priority = TODO_PRIORITIES.has(body?.priority) ? body.priority : existing.priority;
      const status = TODO_STATUSES.has(body?.status) ? body.status : existing.status;
      const domain = body?.domain !== undefined ? String(body.domain).trim().slice(0, 160) : existing.domain;
      const owner = body?.owner !== undefined ? String(body.owner).trim().slice(0, 120) : existing.owner;
      const dueDate = body?.due_date !== undefined ? String(body.due_date).trim() : existing.due_date;
      if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return fail(400, 'invalid_due_date');
      const decisionId = body?.decision_id !== undefined ? String(body.decision_id).trim().slice(0, 40) : existing.decision_id;
      const evidence = body?.evidence !== undefined ? String(body.evidence).trim().slice(0, 400) : existing.evidence;
      const notes = body?.notes !== undefined ? String(body.notes).trim().slice(0, 4000) : existing.notes;
      const hit = scanForbidden(`${title} ${domain} ${owner} ${evidence} ${notes}`);
      if (hit) return fail(422, `blocked_sensitive_data: ${hit}`);

      const completedAt = status === 'DONE' ? (existing.completed_at || todayEastern()) : '';
      const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
      await db.prepare(
        'UPDATE todos SET title=?1, domain=?2, priority=?3, status=?4, owner=?5, due_date=?6, decision_id=?7, evidence=?8, notes=?9, completed_at=?10, updated_at=?11, updated_by=?12 WHERE id=?13'
      ).bind(title, domain, priority, status, owner, dueDate, decisionId, evidence, notes, completedAt, now, user.email, id).run();
      await audit(db, user.email, 'todo.update', `${id} -> ${status}`);

      let logged = null;
      if (body?.logToCh07 && status === 'DONE') {
        logged = await appendChapter07Row(db, user, {
          date: todayEastern(),
          category: domain || 'Compliance & Operations',
          event: `Completed ${id}: ${title}${notes ? ` (${notes.slice(0, 180)})` : ''}`,
          evidence: evidence || id
        });
      }
      const row = await db.prepare('SELECT * FROM todos WHERE id = ?1').bind(id).first();
      return json({ ok: true, todo: row, logged: logged && logged.ok ? logged.row : null });
    }
    if (seg.length === 3 && method === 'DELETE') {
      await db.prepare('DELETE FROM todos WHERE id = ?1').bind(id).run();
      await audit(db, user.email, 'todo.delete', id);
      return json({ ok: true });
    }
  }

  // ---------- Admin: Corporate Decision Register (decisions) ----------
  if (seg[1] === 'decisions') {
    if (seg.length === 2 && method === 'GET') {
      const { results } = await db.prepare('SELECT * FROM decisions ORDER BY date DESC, id DESC').all();
      return json({ ok: true, decisions: results });
    }
    if (seg.length === 2 && method === 'POST') {
      const body = await readJson(request);
      const date = String(body?.date || todayEastern()).trim();
      const title = String(body?.title || '').trim().slice(0, 260);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(400, 'invalid_date');
      if (!title) return fail(400, 'title_required');
      const status = DECISION_STATUSES.has(body?.status) ? body.status : 'ACTIVE';
      const decidedBy = String(body?.decided_by || 'Amanda Fekete').trim().slice(0, 120);
      const options = String(body?.options_considered || '').trim().slice(0, 3000);
      const rationale = String(body?.rationale || '').trim().slice(0, 4000);
      const reviewDate = String(body?.review_date || '').trim();
      if (reviewDate && !/^\d{4}-\d{2}-\d{2}$/.test(reviewDate)) return fail(400, 'invalid_review_date');
      const evidence = String(body?.evidence || '').trim().slice(0, 400);
      const hit = scanForbidden(`${title} ${decidedBy} ${options} ${rationale} ${evidence}`);
      if (hit) return fail(422, `blocked_sensitive_data: ${hit}`);

      let id = String(body?.id || '').trim().toUpperCase();
      if (id && !/^[A-Z0-9][A-Z0-9_-]{1,30}$/.test(id)) return fail(400, 'invalid_id');
      if (!id) id = await nextSequenceId(db, 'decisions', 'DEC', 3);
      try {
        await db.prepare(
          'INSERT INTO decisions (id, date, title, status, decided_by, options_considered, rationale, review_date, evidence, updated_by) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)'
        ).bind(id, date, title, status, decidedBy, options, rationale, reviewDate, evidence, user.email).run();
      } catch {
        return fail(409, 'decision_id_exists');
      }
      await audit(db, user.email, 'decision.create', `${id} ${title.slice(0, 80)}`);
      let logged = null;
      if (body?.logToCh07) {
        logged = await appendChapter07Row(db, user, {
          date,
          category: 'Corporate Decision',
          event: `${id}: ${title}${rationale ? ` — ${rationale.slice(0, 200)}` : ''}`,
          evidence: evidence || id
        });
      }
      const row = await db.prepare('SELECT * FROM decisions WHERE id = ?1').bind(id).first();
      return json({ ok: true, decision: row, logged: logged && logged.ok ? logged.row : null });
    }
    const id = decodeURIComponent(seg[2] || '');
    if (seg.length === 3 && method === 'PUT') {
      const existing = await db.prepare('SELECT * FROM decisions WHERE id = ?1').bind(id).first();
      if (!existing) return fail(404, 'not_found');
      const body = await readJson(request);
      const date = body?.date !== undefined ? String(body.date).trim() : existing.date;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(400, 'invalid_date');
      const title = body?.title !== undefined ? String(body.title).trim().slice(0, 260) : existing.title;
      if (!title) return fail(400, 'title_required');
      const status = DECISION_STATUSES.has(body?.status) ? body.status : existing.status;
      const decidedBy = body?.decided_by !== undefined ? String(body.decided_by).trim().slice(0, 120) : existing.decided_by;
      const options = body?.options_considered !== undefined ? String(body.options_considered).trim().slice(0, 3000) : existing.options_considered;
      const rationale = body?.rationale !== undefined ? String(body.rationale).trim().slice(0, 4000) : existing.rationale;
      const reviewDate = body?.review_date !== undefined ? String(body.review_date).trim() : existing.review_date;
      if (reviewDate && !/^\d{4}-\d{2}-\d{2}$/.test(reviewDate)) return fail(400, 'invalid_review_date');
      const evidence = body?.evidence !== undefined ? String(body.evidence).trim().slice(0, 400) : existing.evidence;
      const hit = scanForbidden(`${title} ${decidedBy} ${options} ${rationale} ${evidence}`);
      if (hit) return fail(422, `blocked_sensitive_data: ${hit}`);

      const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
      await db.prepare(
        'UPDATE decisions SET date=?1, title=?2, status=?3, decided_by=?4, options_considered=?5, rationale=?6, review_date=?7, evidence=?8, updated_at=?9, updated_by=?10 WHERE id=?11'
      ).bind(date, title, status, decidedBy, options, rationale, reviewDate, evidence, now, user.email, id).run();
      await audit(db, user.email, 'decision.update', `${id} -> ${status}`);
      const row = await db.prepare('SELECT * FROM decisions WHERE id = ?1').bind(id).first();
      return json({ ok: true, decision: row });
    }
  }

  // ---------- Admin: Contacts & Relationship Directory (contacts) ----------
  if (seg[1] === 'contacts') {
    if (seg.length === 2 && method === 'GET') {
      const { results } = await db.prepare('SELECT * FROM contacts ORDER BY status, category, name').all();
      return json({ ok: true, contacts: results });
    }
    if (seg.length === 2 && method === 'POST') {
      const body = await readJson(request);
      const name = String(body?.name || '').trim().slice(0, 160);
      if (!name) return fail(400, 'name_required');
      const organization = String(body?.organization || '').trim().slice(0, 180);
      const category = String(body?.category || 'Other').trim().slice(0, 60);
      const email = String(body?.email || '').trim().slice(0, 160);
      const phone = String(body?.phone || '').trim().slice(0, 60);
      const address = String(body?.address || '').trim().slice(0, 260);
      const status = body?.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';
      const lastContact = String(body?.last_contact || '').trim();
      if (lastContact && !/^\d{4}-\d{2}-\d{2}$/.test(lastContact)) return fail(400, 'invalid_last_contact');
      const notes = String(body?.notes || '').trim().slice(0, 2000);
      const hit = scanForbidden(`${name} ${organization} ${email} ${phone} ${address} ${notes}`);
      if (hit) return fail(422, `blocked_sensitive_data: ${hit}`);
      const id = await nextSequenceId(db, 'contacts', 'CON', 3);
      await db.prepare(
        'INSERT INTO contacts (id, name, organization, category, email, phone, address, status, last_contact, notes, updated_by) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)'
      ).bind(id, name, organization, category, email, phone, address, status, lastContact, notes, user.email).run();
      await audit(db, user.email, 'contact.create', `${id} ${name}`);
      const row = await db.prepare('SELECT * FROM contacts WHERE id = ?1').bind(id).first();
      return json({ ok: true, contact: row });
    }
    const id = decodeURIComponent(seg[2] || '');
    if (seg.length === 3 && method === 'PUT') {
      const existing = await db.prepare('SELECT * FROM contacts WHERE id = ?1').bind(id).first();
      if (!existing) return fail(404, 'not_found');
      const body = await readJson(request);
      const name = body?.name !== undefined ? String(body.name).trim().slice(0, 160) : existing.name;
      if (!name) return fail(400, 'name_required');
      const organization = body?.organization !== undefined ? String(body.organization).trim().slice(0, 180) : existing.organization;
      const category = body?.category !== undefined ? String(body.category).trim().slice(0, 60) : existing.category;
      const email = body?.email !== undefined ? String(body.email).trim().slice(0, 160) : existing.email;
      const phone = body?.phone !== undefined ? String(body.phone).trim().slice(0, 60) : existing.phone;
      const address = body?.address !== undefined ? String(body.address).trim().slice(0, 260) : existing.address;
      const status = body?.status === 'INACTIVE' ? 'INACTIVE' : body?.status === 'ACTIVE' ? 'ACTIVE' : existing.status;
      const lastContact = body?.last_contact !== undefined ? String(body.last_contact).trim() : existing.last_contact;
      if (lastContact && !/^\d{4}-\d{2}-\d{2}$/.test(lastContact)) return fail(400, 'invalid_last_contact');
      const notes = body?.notes !== undefined ? String(body.notes).trim().slice(0, 2000) : existing.notes;
      const hit = scanForbidden(`${name} ${organization} ${email} ${phone} ${address} ${notes}`);
      if (hit) return fail(422, `blocked_sensitive_data: ${hit}`);
      const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
      await db.prepare(
        'UPDATE contacts SET name=?1, organization=?2, category=?3, email=?4, phone=?5, address=?6, status=?7, last_contact=?8, notes=?9, updated_at=?10, updated_by=?11 WHERE id=?12'
      ).bind(name, organization, category, email, phone, address, status, lastContact, notes, now, user.email, id).run();
      await audit(db, user.email, 'contact.update', `${id} ${name}`);
      const row = await db.prepare('SELECT * FROM contacts WHERE id = ?1').bind(id).first();
      return json({ ok: true, contact: row });
    }
    if (seg.length === 3 && method === 'DELETE') {
      await db.prepare('DELETE FROM contacts WHERE id = ?1').bind(id).run();
      await audit(db, user.email, 'contact.delete', id);
      return json({ ok: true });
    }
  }

  // ---------- Admin: Accounts, Access & Continuity Map (accounts_map — NO PASSWORDS) ----------
  if (seg[1] === 'accounts') {
    if (seg.length === 2 && method === 'GET') {
      const { results } = await db.prepare('SELECT * FROM accounts_map ORDER BY category, service').all();
      return json({ ok: true, accounts: results });
    }
    if (seg.length === 2 && method === 'POST') {
      const body = await readJson(request);
      const service = String(body?.service || '').trim().slice(0, 160);
      if (!service) return fail(400, 'service_required');
      const category = String(body?.category || 'Other').trim().slice(0, 60);
      const loginId = String(body?.login_identifier || '').trim().slice(0, 180);
      const mfaHolder = String(body?.mfa_holder || 'Amanda Fekete').trim().slice(0, 120);
      const recovery = String(body?.recovery_method || '').trim().slice(0, 260);
      const urlVal = String(body?.url || '').trim().slice(0, 300);
      if (urlVal && !/^https?:\/\//i.test(urlVal)) return fail(400, 'invalid_url');
      const notes = String(body?.notes || '').trim().slice(0, 2000);
      const blob = `${service} ${loginId} ${mfaHolder} ${recovery} ${notes}`;
      const hit = scanForbidden(blob);
      if (hit) return fail(422, `blocked_sensitive_data: ${hit}`);
      if (/\b(?:password|passwd|passcode|pin)\s*[:=]\s*\S+/i.test(blob)) return fail(422, 'blocked_password_in_continuity_map');
      const id = await nextSequenceId(db, 'accounts_map', 'ACC', 3);
      await db.prepare(
        'INSERT INTO accounts_map (id, service, category, login_identifier, mfa_holder, recovery_method, url, notes, updated_by) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)'
      ).bind(id, service, category, loginId, mfaHolder, recovery, urlVal, notes, user.email).run();
      await audit(db, user.email, 'account.create', `${id} ${service}`);
      const row = await db.prepare('SELECT * FROM accounts_map WHERE id = ?1').bind(id).first();
      return json({ ok: true, account: row });
    }
    const id = decodeURIComponent(seg[2] || '');
    if (seg.length === 3 && method === 'PUT') {
      const existing = await db.prepare('SELECT * FROM accounts_map WHERE id = ?1').bind(id).first();
      if (!existing) return fail(404, 'not_found');
      const body = await readJson(request);
      const service = body?.service !== undefined ? String(body.service).trim().slice(0, 160) : existing.service;
      if (!service) return fail(400, 'service_required');
      const category = body?.category !== undefined ? String(body.category).trim().slice(0, 60) : existing.category;
      const loginId = body?.login_identifier !== undefined ? String(body.login_identifier).trim().slice(0, 180) : existing.login_identifier;
      const mfaHolder = body?.mfa_holder !== undefined ? String(body.mfa_holder).trim().slice(0, 120) : existing.mfa_holder;
      const recovery = body?.recovery_method !== undefined ? String(body.recovery_method).trim().slice(0, 260) : existing.recovery_method;
      const urlVal = body?.url !== undefined ? String(body.url).trim().slice(0, 300) : existing.url;
      if (urlVal && !/^https?:\/\//i.test(urlVal)) return fail(400, 'invalid_url');
      const notes = body?.notes !== undefined ? String(body.notes).trim().slice(0, 2000) : existing.notes;
      const blob = `${service} ${loginId} ${mfaHolder} ${recovery} ${notes}`;
      const hit = scanForbidden(blob);
      if (hit) return fail(422, `blocked_sensitive_data: ${hit}`);
      if (/\b(?:password|passwd|passcode|pin)\s*[:=]\s*\S+/i.test(blob)) return fail(422, 'blocked_password_in_continuity_map');
      const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
      await db.prepare(
        'UPDATE accounts_map SET service=?1, category=?2, login_identifier=?3, mfa_holder=?4, recovery_method=?5, url=?6, notes=?7, updated_at=?8, updated_by=?9 WHERE id=?10'
      ).bind(service, category, loginId, mfaHolder, recovery, urlVal, notes, now, user.email, id).run();
      await audit(db, user.email, 'account.update', `${id} ${service}`);
      const row = await db.prepare('SELECT * FROM accounts_map WHERE id = ?1').bind(id).first();
      return json({ ok: true, account: row });
    }
    if (seg.length === 3 && method === 'DELETE') {
      await db.prepare('DELETE FROM accounts_map WHERE id = ?1').bind(id).run();
      await audit(db, user.email, 'account.delete', id);
      return json({ ok: true });
    }
  }

  // ---------- Admin: staff roster ----------
  if (seg[1] === 'staff') {
    if (seg.length === 2 && method === 'GET') {
      const { results } = await db.prepare('SELECT email, name, active, added_at, added_by FROM staff ORDER BY active DESC, name, email').all();
      return json({ ok: true, staff: results, admins: parseEmailList(env.ADMIN_EMAILS).length });
    }
    if (seg.length === 2 && method === 'POST') {
      const body = await readJson(request);
      const email = String(body?.email || '').trim().toLowerCase();
      const name = String(body?.name || '').trim().slice(0, 120);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(400, 'invalid_email');
      await db.prepare(
        'INSERT INTO staff (email, name, active, added_by) VALUES (?1, ?2, 1, ?3) ON CONFLICT(email) DO UPDATE SET name = excluded.name, active = 1'
      ).bind(email, name, user.email).run();
      await audit(db, user.email, 'staff.grant', email);
      return json({ ok: true });
    }
    if (seg.length === 3 && method === 'DELETE') {
      const email = decodeURIComponent(seg[2]).toLowerCase();
      await db.prepare('UPDATE staff SET active = 0 WHERE email = ?1').bind(email).run();
      await audit(db, user.email, 'staff.revoke', email);
      return json({ ok: true });
    }
  }

  // ---------- Admin: Hourly Gmail Inbox Intake Queue (inbox_queue) ----------
  if (seg[1] === 'inbox') {
    if (seg.length === 2 && method === 'GET') {
      const { results } = await db.prepare(
        "SELECT * FROM inbox_queue ORDER BY CASE status WHEN 'PENDING' THEN 1 ELSE 2 END, received_at DESC, created_at DESC LIMIT 100"
      ).all();
      return json({ ok: true, items: results });
    }
    const gid = decodeURIComponent(seg[2] || '');
    if (seg.length === 4 && seg[3] === 'approve' && method === 'POST') {
      const item = await db.prepare('SELECT * FROM inbox_queue WHERE gmail_id = ?1').bind(gid).first();
      if (!item) return fail(404, 'not_found');
      const body = await readJson(request);
      const category = String(body?.category || item.suggested_category || 'Inbox Intake').trim();
      const event = String(body?.event || `${item.subject} (from ${item.sender})${item.snippet ? ` — ${item.snippet.slice(0, 180)}` : ''}`).trim();
      const evidence = String(body?.evidence || `Gmail [${gid}]`).trim();
      const logRes = await appendChapter07Row(db, user, { date: todayEastern(), category, event, evidence });
      if (logRes.error) return fail(logRes.status || 400, logRes.error, logRes.extra || {});
      const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
      await db.prepare("UPDATE inbox_queue SET status='APPROVED', resolved_at=?1, resolved_by=?2 WHERE gmail_id=?3")
        .bind(now, user.email, gid).run();
      await audit(db, user.email, 'inbox.approve', gid);
      return json({ ok: true, row: logRes.row });
    }
    if (seg.length === 4 && seg[3] === 'dismiss' && method === 'POST') {
      const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
      await db.prepare("UPDATE inbox_queue SET status='DISMISSED', resolved_at=?1, resolved_by=?2 WHERE gmail_id=?3")
        .bind(now, user.email, gid).run();
      await audit(db, user.email, 'inbox.dismiss', gid);
      return json({ ok: true });
    }
  }

  // ---------- Admin: Monthly Numbers & Traction Dashboard (monthly_metrics) ----------
  if (seg[1] === 'metrics') {
    if (seg.length === 2 && method === 'GET') {
      const { results } = await db.prepare('SELECT * FROM monthly_metrics ORDER BY month ASC').all();
      return json({ ok: true, metrics: results });
    }
    if (seg.length === 2 && method === 'POST') {
      const body = await readJson(request);
      const month = String(body?.month || '').trim();
      if (!/^\d{4}-\d{2}$/.test(month)) return fail(400, 'invalid_month_YYYY_MM');
      const num = (v) => { const n = Number(v || 0); return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0; };
      const netSales = num(body?.net_store_sales);
      const otherRev = num(body?.other_revenue);
      const cogs = num(body?.cogs);
      const opex = num(body?.opex);
      const truckloads = Math.max(0, Math.round(Number(body?.truckloads || 0) || 0));
      const cash = num(body?.cash_eoy);
      const heloc = num(body?.heloc_balance);
      const notes = String(body?.notes || '').trim().slice(0, 1000);
      const hit = scanForbidden(notes);
      if (hit) return fail(422, `blocked_sensitive_data: ${hit}`);
      const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
      await db.prepare(
        `INSERT INTO monthly_metrics (month, net_store_sales, other_revenue, cogs, opex, truckloads, cash_eoy, heloc_balance, notes, updated_at, updated_by)
         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)
         ON CONFLICT(month) DO UPDATE SET
           net_store_sales=excluded.net_store_sales, other_revenue=excluded.other_revenue, cogs=excluded.cogs,
           opex=excluded.opex, truckloads=excluded.truckloads, cash_eoy=excluded.cash_eoy,
           heloc_balance=excluded.heloc_balance, notes=excluded.notes, updated_at=excluded.updated_at, updated_by=excluded.updated_by`
      ).bind(month, netSales, otherRev, cogs, opex, truckloads, cash, heloc, notes, now, user.email).run();
      await audit(db, user.email, 'metrics.upsert', month);
      const row = await db.prepare('SELECT * FROM monthly_metrics WHERE month = ?1').bind(month).first();
      return json({ ok: true, metric: row });
    }
    if (seg.length === 3 && method === 'DELETE') {
      const month = decodeURIComponent(seg[2] || '');
      await db.prepare('DELETE FROM monthly_metrics WHERE month = ?1').bind(month).run();
      await audit(db, user.email, 'metrics.delete', month);
      return json({ ok: true });
    }
  }

  if (route === 'brain/calendar' && method === 'GET') {
    const refresh = String(env.GCAL_REFRESH_TOKEN || '').trim();
    const clientId = String(env.GBP_CLIENT_ID || '').trim();
    const clientSecret = String(env.GBP_CLIENT_SECRET || '').trim();
    if (!refresh || !clientId || !clientSecret) {
      return json({ ok: true, configured: false, events: [] });
    }
    const tokRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refresh, grant_type: 'refresh_token' })
    });
    const tok = await tokRes.json().catch(() => ({}));
    if (!tokRes.ok || !tok.access_token) return json({ ok: false, error: 'calendar_token_failed', events: [] });

    let cals = [{ id: 'primary', name: 'PricePointOutlet', primary: true }];
    try {
      const parsed = JSON.parse(env.GCAL_CALENDAR_IDS || '[]');
      if (Array.isArray(parsed) && parsed.length) cals = parsed;
    } catch { /* fallback to primary */ }

    const url = new URL(request.url);
    const monthParam = String(url.searchParams.get('month') || '').trim();
    const now = new Date();
    let year = now.getUTCFullYear();
    let monthIdx = now.getUTCMonth();
    if (/^\d{4}-\d{2}$/.test(monthParam)) {
      year = Number(monthParam.slice(0, 4));
      monthIdx = Number(monthParam.slice(5, 7)) - 1;
    }
    const startWindow = new Date(Date.UTC(year, monthIdx, 1 - 7));
    const endWindow = new Date(Date.UTC(year, monthIdx + 1, 8));
    const allEvents = [];
    await Promise.all(cals.map(async (cal) => {
      const u = new URL(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cal.id)}/events`);
      u.searchParams.set('timeMin', startWindow.toISOString());
      u.searchParams.set('timeMax', endWindow.toISOString());
      u.searchParams.set('singleEvents', 'true');
      u.searchParams.set('orderBy', 'startTime');
      u.searchParams.set('maxResults', '120');
      const r = await fetch(u.toString(), { headers: { Authorization: `Bearer ${tok.access_token}` } });
      if (!r.ok) return;
      const j = await r.json().catch(() => ({}));
      for (const ev of (j.items || [])) {
        if (ev.status === 'cancelled') continue;
        const start = ev.start?.dateTime || ev.start?.date || '';
        const endVal = ev.end?.dateTime || ev.end?.date || '';
        allEvents.push({
          id: ev.id,
          calendar: cal.name || 'Calendar',
          primary: Boolean(cal.primary),
          title: ev.summary || '(Untitled event)',
          start,
          end: endVal,
          allDay: Boolean(ev.start?.date && !ev.start?.dateTime),
          location: ev.location || '',
          htmlLink: ev.htmlLink || ''
        });
      }
    }));
    allEvents.sort((a, b) => String(a.start).localeCompare(String(b.start)));
    const ym = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
    return json({ ok: true, configured: true, month: ym, calendars: cals.map((c) => c.name), events: allEvents });
  }

  if (route === 'brain/hires/pre-offer-email' && method === 'POST') {
    const body = await request.json().catch(() => null);
    const candEmail = String(body?.candidate_email || '').trim().toLowerCase();
    const candName = String(body?.candidate_name || 'Candidate').trim().slice(0, 140);
    const candPhone = String(body?.candidate_phone || '').trim().slice(0, 40);
    const position = String(body?.position || 'Warehouse & Inventory Operations Associate').trim().slice(0, 160);
    const hourlyRate = String(body?.hourly_rate || '').replace(/[^0-9.]/g, '').slice(0, 12);
    const startDate = String(body?.start_date || '').trim().slice(0, 20);
    const useOjt = Boolean(body?.ojt);
    const useWotc = Boolean(body?.wotc);
    const sendToHrwc = Boolean(body?.send_to_hrwc) && useOjt;
    if (!candEmail || !candEmail.includes('@')) return fail(400, 'valid_candidate_email_required');
    if (!useOjt && !useWotc) return fail(400, 'select_at_least_one_program');

    const rateNum = Number(hourlyRate);
    const ojtHours = (Number.isFinite(rateNum) && rateNum >= 15.5) ? Math.round(5000 / (0.5 * rateNum)) : null;

    const blocks = [];
    if (useOjt) {
      blocks.push(`<div style="padding:12px 14px;border:1px solid #d1fae5;background:#f0fdf4;border-radius:10px;margin:12px 0">
        <h3 style="margin:0 0 6px;color:#0a2540;font-size:15px">1. Paid On-the-Job Training (OJT) — Virginia Career Works</h3>
        <p style="margin:0 0 8px;font-size:13.5px;color:#1e293b"><strong>Why we do this:</strong> Price Point Outlet partners with Virginia Career Works (Hampton Roads Workforce Council) to offer a structured, paid hands-on training program for new team members. Completing this quick, free eligibility check before your start date lets us set up your official training plan and gives you access to free local career support.</p>
        <ol style="margin:0;padding-left:18px;line-height:1.6">
          <li><strong>Create your free job-seeker profile:</strong> Go to <a href="https://www.vawc.virginia.gov">vawc.virginia.gov</a> and register as a job seeker (skip this if you already have an account).</li>
          <li><strong>Complete your quick eligibility session:</strong> Watch for a call or email from a <strong>Virginia Career Works — Williamsburg</strong> career navigator to schedule your short session (or call them directly at <strong>(757) 920-5344</strong>, 4601 Opportunity Way, Room 221, and mention <strong>Price Point Outlet On-the-Job Training</strong>).</li>
          <li><strong>Bring your required documents to the session:</strong> Bring your <strong>photo ID</strong>, <strong>Social Security card</strong> (or work authorization), and proof of recent income or unemployment if applicable.</li>
          <li><strong>Confirm with Amanda after your session:</strong> Once the career navigator confirms your eligibility, <strong>reply to this email</strong> (attach any confirmation sheet they give you). Amanda will finalize your training plan and send your official job offer through the Employee Portal.</li>
        </ol>
      </div>`);
    }
    if (useWotc) {
      blocks.push(`<div style="padding:12px 14px;border:1px solid #fef3c7;background:#fffbeb;border-radius:10px;margin:12px 0">
        <h3 style="margin:0 0 6px;color:#0a2540;font-size:15px">2. Quick 1-Page Federal Workforce Pre-Screening (IRS Form 8850)</h3>
        <p style="margin:0 0 8px;font-size:13.5px;color:#1e293b"><strong>Why we do this:</strong> As a growing local Virginia small business, we participate in a federal workforce program that supports local hiring. This 1-page form is completely voluntary, confidential, and takes about 2 minutes — federal rules just require it to be signed before we issue your official job offer.</p>
        <ol style="margin:0;padding-left:18px;line-height:1.6">
          <li>Download <a href="https://www.irs.gov/pub/irs-pdf/f8850.pdf">IRS Form 8850 (PDF)</a>.</li>
          <li>Complete <strong>Page 1 only</strong> (name, address, SSN, and check any statements 1–7 that apply). Your answers stay confidential and do not affect your hiring decision.</li>
          <li>Sign and date Page 1 <strong>today (on or before your job offer date)</strong>.</li>
          <li><strong>After you sign Page 1:</strong> Reply to this email with a photo or scan attached (or bring it to Price Point Outlet). You can also upload it inside the Employee Portal once your offer is issued.</li>
        </ol>
      </div>`);
    }
    const progLabel = [useOjt ? 'Virginia Career Works OJT' : '', useWotc ? 'Form 8850' : ''].filter(Boolean).join(' & ');
    const emailRes = await sendPortalEmail(env, {
      to: candEmail,
      subject: `Price Point Outlet — Quick Pre-Offer Step (${progLabel})`,
      html: onboardingEmailHtml({
        heading: `Welcome to Your Next Step, ${escHtml(candName)}!`,
        lead: `Price Point Outlet · Williamsburg, VA (${progLabel})`,
        body: `<p>Hi ${escHtml(candName)},</p><p>We are excited about moving forward with you at Price Point Outlet! Before we send your official job offer and Employee Portal invite, please complete the quick pre-offer step(s) below. Reply to this email once done so Amanda can send your offer right away.</p>${blocks.join('')}`,
        ctaText: 'Visit Price Point Outlet',
        ctaUrl: 'https://pricepointoutlet.us'
      })
    });

    let hrwcSent = false;
    if (sendToHrwc) {
      const hrwcRes = await sendPortalEmail(env, {
        to: 'lfogarty@theworkforcecouncil.org, amanda@pricepointoutlet.us',
        subject: `OJT Enrollment Request — DP Productions Inc. DBA Price Point Outlet (${candName})`,
        html: onboardingEmailHtml({
          heading: 'HRWC Policy 412 — OJT Enrollment Request',
          lead: 'DP Productions Incorporated DBA Price Point Outlet · Williamsburg, VA',
          body: `<p>Hi LJ,</p><p>We would like to initiate WIOA OJT eligibility screening and enrollment for the following full-time candidate. We will refrain from starting payroll until HRWC confirms eligibility and signs the OJT Agreement.</p>
            <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin:12px 0">
              <tr><td style="padding:6px;border:1px solid #e2e8f0;font-weight:700">Organization Name</td><td style="padding:6px;border:1px solid #e2e8f0">DP Productions Inc. DBA Price Point Outlet (FEIN 82-2440326 · JCC BPOL #908277 · VAWC: PricePointOutlet)</td></tr>
              <tr><td style="padding:6px;border:1px solid #e2e8f0;font-weight:700">New Hire Name</td><td style="padding:6px;border:1px solid #e2e8f0">${escHtml(candName)}</td></tr>
              <tr><td style="padding:6px;border:1px solid #e2e8f0;font-weight:700">New Hire Contact #</td><td style="padding:6px;border:1px solid #e2e8f0">${escHtml(candPhone || 'To be confirmed')}</td></tr>
              <tr><td style="padding:6px;border:1px solid #e2e8f0;font-weight:700">New Hire Email</td><td style="padding:6px;border:1px solid #e2e8f0">${escHtml(candEmail)}</td></tr>
              <tr><td style="padding:6px;border:1px solid #e2e8f0;font-weight:700">New Hire Position</td><td style="padding:6px;border:1px solid #e2e8f0">${escHtml(position)} (Full-Time)</td></tr>
              <tr><td style="padding:6px;border:1px solid #e2e8f0;font-weight:700">New Hire Pay Rate</td><td style="padding:6px;border:1px solid #e2e8f0">${hourlyRate ? `$${escHtml(hourlyRate)}/hr` : 'TBD ($15.50+/hr)'}${ojtHours ? ` (Est. ${ojtHours} OJT training hours for $5,000 cap)` : ''}</td></tr>
              <tr><td style="padding:6px;border:1px solid #e2e8f0;font-weight:700">Target Start Date</td><td style="padding:6px;border:1px solid #e2e8f0">${escHtml(startDate || 'Pending HRWC enrollment approval')}</td></tr>
            </table>
            <p>Thank you!<br/><strong>Amanda Fekete</strong> · Owner &amp; Founder, Price Point Outlet · (757) 808-8087</p>`,
          ctaText: 'Open Pre-Filled OJT PDF (Drive)',
          ctaUrl: 'https://drive.google.com/file/d/1f2cX3lRCBe_DEdrHDR_5hzqy-gjlMCqs/view'
        })
      });
      hrwcSent = hrwcRes.sent;
    }

    const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    const preMeta = JSON.stringify({ phone: candPhone, ojt: useOjt, wotc: useWotc, pre_offer_sent_at: nowIso });
    const existingHire = await db.prepare('SELECT id, stage FROM hires WHERE lower(email) = lower(?1)').bind(candEmail).first();
    if (!existingHire) {
      const preId = await nextSequenceId(db, 'hires', 'HIRE', 3);
      await db.prepare(
        `INSERT INTO hires (id, email, full_name, position, employment_status, hourly_rate, start_date, schedule, duties, stage, intake_json, created_by, created_at, updated_at)
         VALUES (?1,?2,?3,?4,'Full-Time',?5,?6,'','', 'PRE_OFFER', ?7, ?8, ?9, ?9)`
      ).bind(preId, candEmail, candName, position, hourlyRate, startDate, preMeta, user.email, nowIso).run();
    } else if (existingHire.stage === 'PRE_OFFER') {
      await db.prepare('UPDATE hires SET full_name=?1, position=?2, hourly_rate=?3, start_date=?4, intake_json=?5, updated_at=?6 WHERE id=?7')
        .bind(candName, position, hourlyRate, startDate, preMeta, nowIso, existingHire.id).run();
    }

    await logEmployeeActivity(db, candEmail, `${candName} <${candEmail}>`, 'PRE_OFFER_EMAIL_SENT', `Sent ${progLabel} instructions to ${candName} <${candEmail}> (candSent=${emailRes.sent}, hrwcSent=${hrwcSent})`);
    return json({ ok: true, emailSent: emailRes.sent, hrwcSent, ojtHours, reason: emailRes.reason || '', programs: progLabel });
  }

  if (route === 'brain/hires' && method === 'GET') {
    const { results: hires } = await db.prepare('SELECT * FROM hires ORDER BY created_at DESC LIMIT 50').all();
    const { results: activity } = await db.prepare('SELECT * FROM employee_activity ORDER BY id DESC LIMIT 30').all();
    return json({ ok: true, hires, activity, signwellConfigured: Boolean(env.SIGNWELL_API_KEY) });
  }

  if (route === 'brain/hires' && method === 'POST') {
    const body = await request.json().catch(() => null);
    const email = String(body?.email || '').trim().toLowerCase();
    const fullName = String(body?.full_name || '').trim().slice(0, 160);
    const position = String(body?.position || 'Warehouse & Inventory Operations Associate').trim().slice(0, 160);
    if (!email || !email.includes('@') || !fullName) return fail(400, 'name_and_email_required');

    const id = await nextSequenceId(db, 'hires', 'HIRE', 3);
    const employmentStatus = String(body?.employment_status || 'Full-Time').trim().slice(0, 40);
    const hourlyRate = String(body?.hourly_rate || '').replace(/[^0-9.]/g, '').slice(0, 20);
    const startDate = String(body?.start_date || '').trim().slice(0, 20);
    const schedule = String(body?.schedule || '').trim().slice(0, 200);
    const duties = String(body?.duties || '').trim().slice(0, 600);
    const phone = String(body?.phone || '').trim().slice(0, 40);
    const initIntake = phone ? JSON.stringify({ phone }) : '{}';

    const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    await db.prepare(
      `INSERT INTO hires (id, email, full_name, position, employment_status, hourly_rate, start_date, schedule, duties, stage, intake_json, created_by, created_at, updated_at)
       VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,'INVITED',?10,?11,?12,?12)
       ON CONFLICT(email) DO UPDATE SET full_name=excluded.full_name, position=excluded.position, employment_status=excluded.employment_status,
         hourly_rate=excluded.hourly_rate, start_date=excluded.start_date, schedule=excluded.schedule, duties=excluded.duties,
         intake_json=CASE WHEN excluded.intake_json != '{}' THEN excluded.intake_json ELSE hires.intake_json END,
         stage='INVITED', signwell_doc_id='', signwell_url='', completed_at='', updated_at=excluded.updated_at`
    ).bind(id, email, fullName, position, employmentStatus, hourlyRate, startDate, schedule, duties, initIntake, user.email, nowIso).run();

    // Auto-grant immediate Staff access to /portal/
    await db.prepare(
      'INSERT INTO staff (email, name, active, added_by) VALUES (?1, ?2, 1, ?3) ON CONFLICT(email) DO UPDATE SET name=excluded.name, active=1, added_by=excluded.added_by'
    ).bind(email, fullName, user.email).run();

    await logEmployeeActivity(db, email, fullName, 'HIRE_CREATED', `Offer created for ${position} ($${hourlyRate || 'TBD'}/hr, ${employmentStatus}) — Staff portal access granted`);
    await audit(db, user.email, 'hire.create', `${email} (${position})`);

    const emailRes = await sendPortalEmail(env, {
      to: email,
      subject: `Welcome to Price Point Outlet — Complete Your Onboarding in the Employee Portal`,
      html: onboardingEmailHtml({
        heading: 'Welcome to Price Point Outlet!',
        lead: `${escHtml(position)} · ${escHtml(employmentStatus)}${hourlyRate ? ` · $${escHtml(hourlyRate)}/hr` : ''}`,
        body: `<p>Hi ${escHtml(fullName)},</p>
          <p>Your Price Point Outlet Employee Portal account is now active. Complete your onboarding in 4 quick steps:</p>
          <ol style="margin:8px 0 12px;padding-left:20px;line-height:1.65">
            <li><strong>Sign in to the Employee Portal:</strong> Click the green button below and sign in with this Google account (<code>${escHtml(email)}</code>).</li>
            <li><strong>Complete Step 1 (Personal &amp; Contact):</strong> Enter your legal name, birth date, address, phone, and emergency contact. <em>Do not enter your SSN in the portal.</em></li>
            <li><strong>Complete Step 2 (Tax &amp; Work Authorization):</strong> Enter your Federal W-4, Virginia VA-4, and Form I-9 selections, then click <strong>Save &amp; Generate SignWell Packet</strong>.</li>
            <li><strong>Complete Step 3 (Encrypted E-Signature):</strong> Click the SignWell link inside your portal to enter your SSN securely and sign your Offer Letter, W-4, and VA-4.</li>
          </ol>
          ${startDate ? `<p><strong>Target Start Date:</strong> ${escHtml(startDate)}</p>` : ''}
          ${schedule ? `<p><strong>Expected Schedule:</strong> ${escHtml(schedule)}</p>` : ''}`,
        ctaText: 'Open Employee Portal',
        ctaUrl: 'https://pricepointoutlet.us/portal/'
      })
    });
    const saved = await db.prepare('SELECT * FROM hires WHERE lower(email) = lower(?1)').bind(email).first();
    return json({ ok: true, hire: saved, emailSent: Boolean(emailRes.sent) }, 201);
  }

  if (seg[0] === 'brain' && seg[1] === 'hires' && seg.length === 4 && seg[3] === 'complete' && method === 'POST') {
    const hire = await db.prepare('SELECT * FROM hires WHERE id = ?1').bind(seg[2]).first();
    if (!hire) return fail(404, 'not_found');
    const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    await db.prepare("UPDATE hires SET stage = 'COMPLETED', completed_at = ?1, updated_at = ?1 WHERE id = ?2").bind(nowIso, hire.id).run();
    await logEmployeeActivity(db, hire.email, hire.full_name, 'HIRE_COMPLETED', `Marked onboarding complete by ${user.email}`);
    await ensureHireComplianceTasks(db, hire);
    await sendPortalEmail(env, {
      to: `${hire.email}, amanda@pricepointoutlet.us`,
      subject: `Onboarding Confirmed — Welcome to Price Point Outlet (${hire.full_name})`,
      html: onboardingEmailHtml({
        heading: 'Onboarding Confirmed',
        lead: `${hire.full_name} · ${hire.position}`,
        body: `<p>Your onboarding at Price Point Outlet is confirmed complete. You can log into the Employee Portal anytime to view your First Day Checklist and Store Playbook.</p>`,
        ctaText: 'Open Employee Portal',
        ctaUrl: 'https://pricepointoutlet.us/portal/'
      })
    });
    return json({ ok: true });
  }

  if (seg[0] === 'brain' && seg[1] === 'hires' && seg.length === 3 && method === 'DELETE') {
    await db.prepare('DELETE FROM hires WHERE id = ?1').bind(seg[2]).run();
    return json({ ok: true });
  }

  if (route === 'brain/audit' && method === 'GET') {
    const { results } = await db.prepare('SELECT at, email, action, target FROM audit_log ORDER BY id DESC LIMIT 100').all();
    return json({ ok: true, entries: results });
  }

  if (route === 'brain/lint' && method === 'GET') {
    const { results } = await db.prepare('SELECT slug, kind, content, updated_at FROM documents').all();
    return json({ ok: true, report: lintCorpus(results) });
  }

  if (route === 'brain/backups' && method === 'GET') {
    const { results } = await db.prepare('SELECT at, ok, summary, lint_errors, lint_warnings, report FROM backup_runs ORDER BY id DESC LIMIT 20').all();
    return json({ ok: true, runs: results });
  }

  return fail(404, 'not_found');
}
