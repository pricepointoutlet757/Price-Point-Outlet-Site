/**
 * Pure, deterministic helpers for zero-AI Cloudflare Worker automations:
 *   1. Tier-1 instant inbox push alerts (SWaM, SAM/CAGE, SBA, eVA, Grants, Workforce/JCC)
 *   2. Compliance Radar + D1 Task Due Dates -> Google Calendar event builder
 *   3. PPO Books Master CSV -> D1 monthly_metrics parser
 *   4. 24/7 New-Hire Onboarding Google Sheets -> compliance tasks & alert parser
 */

const TIER1_RULE_IDS = new Set([
  'VA_SWAM',
  'FED_SAM_CAGE',
  'FED_SBA_WOSB',
  'VA_EVA',
  'GRANTS',
  'WORKFORCE_JCC'
]);

export function isTier1InboxAlert(rule) {
  return Boolean(rule && TIER1_RULE_IDS.has(rule.id));
}

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function buildTier1AlertHtml(items) {
  const rows = (items || []).map((m) => {
    const gmailUrl = `https://mail.google.com/mail/u/0/#all/${encodeURIComponent(m.threadId || m.gmailId || '')}`;
    return `<tr>
      <td style="border:1px solid #e2e8f0;padding:8px"><strong>${esc(m.category)}</strong></td>
      <td style="border:1px solid #e2e8f0;padding:8px">${esc(m.sender)}</td>
      <td style="border:1px solid #e2e8f0;padding:8px"><strong>${esc(m.subject)}</strong><br><span style="color:#475569;font-size:12px">${esc(m.snippet)}</span></td>
      <td style="border:1px solid #e2e8f0;padding:8px;white-space:nowrap"><a href="${gmailUrl}" style="color:#ff1fa9;font-weight:700">Open Gmail ↗</a></td>
    </tr>`;
  }).join('');

  return `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#0a2540;max-width:760px;margin:0 auto;padding:16px">
<div style="background:#0a2540;color:#fff;padding:16px 20px;border-radius:14px;border-bottom:4px solid #ff1fa9">
  <h1 style="margin:0;font-size:19px;color:#ffde59">Price Point Outlet — Tier-1 Priority Inbox Alert</h1>
  <p style="margin:6px 0 0;font-size:13px;color:#e2e8f0">${items.length} new priority message(s) detected · Zero-AI instant alert · <a href="https://pricepointoutlet.us/portal/brain/#tool=inbox" style="color:#00d09c">Open Portal Inbox ↗</a></p>
</div>
<table style="border-collapse:collapse;width:100%;font-size:13px;margin:14px 0">
  <thead><tr>
    <th style="background:#0a2540;color:#fff;text-align:left;padding:8px">Category</th>
    <th style="background:#0a2540;color:#fff;text-align:left;padding:8px">From</th>
    <th style="background:#0a2540;color:#fff;text-align:left;padding:8px">Subject &amp; Preview</th>
    <th style="background:#0a2540;color:#fff;text-align:left;padding:8px">Action</th>
  </tr></thead>
  <tbody>${rows}</tbody>
</table>
<p style="font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:8px">Automated zero-AI alert from Cloudflare Worker <code>ppo-brain-backup</code>.</p>
</body></html>`;
}

function addDaysIso(isoDate, days) {
  const [y, m, d] = String(isoDate).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/**
 * Build deterministic all-day Google Calendar events from:
 *   - canonical-facts.json `deadlines` array
 *   - active D1 `todos` with valid `YYYY-MM-DD` due_date
 * Returns Map<key, { key, date, endDate, title, description }>
 */
export function buildDeadlineEvents({ factsJson, todos = [] }) {
  const out = new Map();
  let facts = {};
  try {
    facts = typeof factsJson === 'string' ? JSON.parse(factsJson) : (factsJson || {});
  } catch {
    facts = {};
  }

  const deadlines = Array.isArray(facts.expirationsAndDeadlines)
    ? facts.expirationsAndDeadlines
    : (Array.isArray(facts.deadlines) ? facts.deadlines : []);
  for (const dl of deadlines) {
    const date = String(dl?.expiresOn || dl?.dueDate || dl?.deadline || dl?.nextDueDate || dl?.targetDate || dl?.date || '').slice(0, 10).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const status = String(dl?.status || '').toUpperCase();
    if (status === 'DONE' || status === 'COMPLETED' || dl?.completed === true) continue;
    const label = String(dl.title || dl.label || dl.name || dl.id || 'Compliance Deadline').trim();
    const key = `radar:${dl.id || label || date}`.slice(0, 120);
    const title = `PPO Radar: ${label}`;
    const desc = [
      'Synced automatically from Price Point Outlet Corporate Brain (Compliance Radar).',
      dl.action ? `Action: ${dl.action}` : '',
      dl.warningDays || dl.warnDays || dl.warnDaysBefore ? `Warn Window: ${dl.warningDays || dl.warnDays || dl.warnDaysBefore} days` : '',
      'Portal: https://pricepointoutlet.us/portal/brain/'
    ].filter(Boolean).join('\n');
    out.set(key, { key, date, endDate: addDaysIso(date, 1), title, description: desc });
  }

  for (const t of (todos || [])) {
    if (String(t.status || '').toUpperCase() === 'DONE') continue;
    const date = String(t.due_date || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const key = `todo:${t.id}`;
    const shortTitle = String(t.title || '').split(':')[0].trim().slice(0, 90);
    const title = `PPO ${t.id} [${t.priority || 'MEDIUM'}]: ${shortTitle}`;
    const desc = [
      'Synced automatically from Price Point Outlet Corporate Brain Task Board.',
      `Task: ${t.title || ''}`,
      t.domain ? `Domain: ${t.domain}` : '',
      t.evidence ? `Ref: ${t.evidence}` : '',
      'Portal: https://pricepointoutlet.us/portal/brain/#tool=todos'
    ].filter(Boolean).join('\n');
    out.set(key, { key, date, endDate: addDaysIso(date, 1), title, description: desc });
  }

  return out;
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell);
        if (row.some((c) => c.trim() !== '')) rows.push(row);
        row = [];
        cell = '';
      } else cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((c) => c.trim() !== '')) rows.push(row);
  }
  return rows;
}

function parseUsd(val) {
  const cleaned = String(val || '').replace(/[$,\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

/**
 * Parse PPO Books Master CSV export into per-month financial rows.
 * Returns Array<{ month, status, grossReceipts, netStoreSales, cardFees, unexplained, openItems, salesTaxDue }>
 */
export function parsePpoBooksCsv(csvText) {
  const rows = parseCsv(String(csvText || ''));
  const hdrIdx = rows.findIndex((r) => r.some((c) => /^month$/i.test(c.trim())) && r.some((c) => /sales before tax/i.test(c.trim())));
  if (hdrIdx === -1) return [];
  const headers = rows[hdrIdx].map((h) => h.trim().toLowerCase());
  const col = (re) => headers.findIndex((h) => re.test(h));
  const iMonth = col(/^month$/);
  const iStatus = col(/^status$/);
  const iGross = col(/^gross receipts$/);
  const iNet = col(/^sales before tax$/);
  const iFees = col(/^card fees$/);
  const iUnexp = col(/^unexplained$/);
  const iOpen = col(/^open items$/);
  const iTaxDue = col(/^sales tax return due$/);

  const out = [];
  for (const r of rows.slice(hdrIdx + 1)) {
    const month = String(r[iMonth] || '').trim();
    if (!/^\d{4}-\d{2}$/.test(month)) continue;
    const netStoreSales = parseUsd(r[iNet]);
    const grossReceipts = parseUsd(r[iGross]);
    if (netStoreSales <= 0 && grossReceipts <= 0) continue;
    out.push({
      month,
      status: String(r[iStatus] || '').trim() || 'OPEN',
      grossReceipts,
      netStoreSales,
      cardFees: parseUsd(r[iFees]),
      unexplained: Number(r[iUnexp] || 0) || 0,
      openItems: Number(r[iOpen] || 0) || 0,
      salesTaxDue: String(r[iTaxDue] || '').trim()
    });
  }
  return out;
}

/**
 * Parse Employee Intake + Owner Offer Google Sheets CSV exports into structured candidate submissions.
 */
export function parseOnboardingSheets({ intakeCsv = '', offerCsv = '' }) {
  const intakeRows = parseCsv(intakeCsv);
  if (intakeRows.length < 2) return [];
  const ih = intakeRows[0].map((h) => h.trim().toLowerCase());
  const iCol = (re) => ih.findIndex((h) => re.test(h));
  const iTs = iCol(/timestamp/);
  const iName = iCol(/full.*name|legal name|^name$/);
  const iEmail = iCol(/email/);
  const iPhone = iCol(/phone|mobile/);

  const offersByEmail = new Map();
  const offerRows = parseCsv(offerCsv);
  if (offerRows.length >= 2) {
    const oh = offerRows[0].map((h) => h.trim().toLowerCase());
    const oCol = (re) => oh.findIndex((h) => re.test(h));
    const oEmail = oCol(/candidate email|email/);
    const oPos = oCol(/position title/);
    const oStatus = oCol(/employment status/);
    const oRate = oCol(/hourly pay rate/);
    const oStart = oCol(/target start date|start date/);
    for (const r of offerRows.slice(1)) {
      const em = String(r[oEmail] || '').trim().toLowerCase();
      if (!em) continue;
      offersByEmail.set(em, {
        position: oPos >= 0 ? String(r[oPos] || '').trim() : '',
        status: oStatus >= 0 ? String(r[oStatus] || '').trim() : '',
        rate: oRate >= 0 ? String(r[oRate] || '').replace(/[^0-9.]/g, '') : '',
        startDate: oStart >= 0 ? String(r[oStart] || '').trim() : ''
      });
    }
  }

  const out = [];
  for (const r of intakeRows.slice(1)) {
    const email = String(r[iEmail] || '').trim().toLowerCase();
    const fullName = String(r[iName] || '').trim();
    if (!email || !fullName) continue;
    const offer = offersByEmail.get(email) || {};
    out.push({
      timestamp: iTs >= 0 ? String(r[iTs] || '').trim() : '',
      fullName,
      email,
      phone: iPhone >= 0 ? String(r[iPhone] || '').trim() : '',
      position: offer.position || 'Warehouse & Inventory Operations Associate',
      employmentStatus: offer.status || 'Full-Time',
      rate: offer.rate || '',
      startDate: offer.startDate || ''
    });
  }
  return out;
}

export function normalizeStartDateIso(rawDate, fallbackIso) {
  const s = String(rawDate || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  return fallbackIso;
}

export { addDaysIso };
