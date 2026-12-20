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

function gbpDateIso(d) {
  if (!d || !d.year || !d.month || !d.day) return '';
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

/**
 * Split a 14-day GBP Performance multiDailyMetricTimeSeries into current 7d vs prior 7d totals.
 */
export function summarizeGbpTraffic({ perfJson, curStartIso }) {
  const cur = { searchImp: 0, mapsImp: 0, mobileImp: 0, desktopImp: 0, websiteClicks: 0, directions: 0, calls: 0 };
  const prev = { searchImp: 0, mapsImp: 0, mobileImp: 0, desktopImp: 0, websiteClicks: 0, directions: 0, calls: 0 };
  for (const group of (perfJson?.multiDailyMetricTimeSeries || [])) {
    for (const series of (group?.dailyMetricTimeSeries || [])) {
      const m = series?.dailyMetric;
      if (!m) continue;
      for (const dv of (series?.timeSeries?.datedValues || [])) {
        const iso = gbpDateIso(dv?.date);
        const val = Number(dv?.value || 0);
        if (!iso || Number.isNaN(val)) continue;
        const t = iso >= curStartIso ? cur : prev;
        if (m === 'BUSINESS_IMPRESSIONS_MOBILE_SEARCH') { t.searchImp += val; t.mobileImp += val; }
        else if (m === 'BUSINESS_IMPRESSIONS_DESKTOP_SEARCH') { t.searchImp += val; t.desktopImp += val; }
        else if (m === 'BUSINESS_IMPRESSIONS_MOBILE_MAPS') { t.mapsImp += val; t.mobileImp += val; }
        else if (m === 'BUSINESS_IMPRESSIONS_DESKTOP_MAPS') { t.mapsImp += val; t.desktopImp += val; }
        else if (m === 'WEBSITE_CLICKS') t.websiteClicks += val;
        else if (m === 'BUSINESS_DIRECTION_REQUESTS') t.directions += val;
        else if (m === 'CALL_CLICKS') t.calls += val;
      }
    }
  }
  cur.totalImp = cur.searchImp + cur.mapsImp;
  prev.totalImp = prev.searchImp + prev.mapsImp;
  return { cur, prev };
}

function fmtDelta(cur, prev) {
  if (!prev) return cur > 0 ? '+100%' : '—';
  const pct = Math.round(((cur - prev) / prev) * 100);
  return `${pct >= 0 ? '+' : ''}${pct}%`;
}

export function renderWeeklyTrafficHtml(traffic) {
  if (!traffic) return '';
  const row = (cols) => `<tr>${cols.map((c) => `<td style="border:1px solid #e2e8f0;padding:6px 8px;vertical-align:top">${c}</td>`).join('')}</tr>`;
  const table = (heads, rows) => rows.length
    ? `<table style="border-collapse:collapse;width:100%;font-size:13px;margin:8px 0 14px"><thead><tr>${heads.map((h) => `<th style="background:#0a2540;color:#fff;text-align:left;padding:6px 8px">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
    : `<p style="color:#475569;font-size:13px;margin:4px 0 12px">No data in window.</p>`;

  const parts = [`<h2 style="font-size:15px;color:#ff1fa9;margin:18px 0 6px">4. Weekly Google Business Profile &amp; Website Traffic (${esc(traffic.windowLabel || 'Last 7d')})</h2>`];
  if (traffic.gbp) {
    const { cur, prev } = traffic.gbp;
    const mobPct = cur.totalImp ? Math.round((cur.mobileImp / cur.totalImp) * 100) : 0;
    const deskPct = cur.totalImp ? 100 - mobPct : 0;
    parts.push(table(['Google Business Profile Metric', 'This Week (7d)', 'Prior 7d', 'WoW'], [
      row(['<strong>Total Google Views (Search + Maps)</strong>', cur.totalImp.toLocaleString('en-US'), prev.totalImp.toLocaleString('en-US'), fmtDelta(cur.totalImp, prev.totalImp)]),
      row(['&nbsp;&nbsp;↳ Mobile / Desktop Views', `${cur.mobileImp.toLocaleString('en-US')} (${mobPct}%) / ${cur.desktopImp.toLocaleString('en-US')} (${deskPct}%)`, `${prev.mobileImp.toLocaleString('en-US')} / ${prev.desktopImp.toLocaleString('en-US')}`, '—']),
      row(['&nbsp;&nbsp;↳ Google Search / Google Maps', `${cur.searchImp.toLocaleString('en-US')} / ${cur.mapsImp.toLocaleString('en-US')}`, `${prev.searchImp.toLocaleString('en-US')} / ${prev.mapsImp.toLocaleString('en-US')}`, '—']),
      row(['<strong>Website Clicks (from Google)</strong>', cur.websiteClicks.toLocaleString('en-US'), prev.websiteClicks.toLocaleString('en-US'), fmtDelta(cur.websiteClicks, prev.websiteClicks)]),
      row(['<strong>Driving Direction Requests</strong>', cur.directions.toLocaleString('en-US'), prev.directions.toLocaleString('en-US'), fmtDelta(cur.directions, prev.directions)]),
      row(['<strong>Phone Call Clicks</strong>', cur.calls.toLocaleString('en-US'), prev.calls.toLocaleString('en-US'), fmtDelta(cur.calls, prev.calls)])
    ]));
  }
  if (traffic.gsc) {
    const g = traffic.gsc;
    const ctr = g.impressions ? `${((g.clicks / g.impressions) * 100).toFixed(1)}%` : '0.0%';
    const devText = g.devices?.length
      ? ` · Devices: ${g.devices.map((d) => `${d.device} ${d.clicks} clicks / ${d.impressions} imp`).join(', ')}`
      : '';
    parts.push(`<p style="font-size:13px;margin:6px 0"><strong>Website Organic Search (pricepointoutlet.us):</strong> ${g.clicks.toLocaleString('en-US')} clicks (${fmtDelta(g.clicks, g.prevClicks)} WoW) · ${g.impressions.toLocaleString('en-US')} impressions · ${ctr} CTR${esc(devText)}</p>`);
    if (g.topPages?.length) {
      parts.push(table(['Top Website Pages (7d)', 'Clicks', 'Impressions'], g.topPages.slice(0, 6).map((p) => row([esc(p.page.replace(/^https?:\/\/[^/]+/, '') || '/'), String(p.clicks), String(p.impressions)]))));
    }
    if (g.topQueries?.length) {
      parts.push(table(['Top Google Search Queries (7d)', 'Clicks', 'Impressions', 'Avg Pos'], g.topQueries.slice(0, 6).map((q) => row([esc(q.query), String(q.clicks), String(q.impressions), q.position.toFixed(1)]))));
    }
  }
  return parts.join('\n');
}

export { addDaysIso };
