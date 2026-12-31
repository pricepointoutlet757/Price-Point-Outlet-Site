/**
 * ppo-brain-backup — Nightly Corporate Brain backup to Google Drive (zero AI, script-only).
 *
 * Schedule: 07:00 UTC daily (2:00 AM EST / 3:00 AM EDT).
 * Target:   Google Drive "S-CORP Repository" (DRIVE_ROOT_FOLDER_ID) / 00_CORPORATE_WIKI
 *   - Each brain Markdown document  -> its own Google Doc (same titles as scripts/wiki-lint-and-sync.mjs, upserted in place)
 *   - Each staff document           -> Google Doc in 00_CORPORATE_WIKI/_Staff_Resources
 *   - Each JSON document            -> <slug>.json (canonical-facts.json, etc.)
 *   - Full restore snapshot         -> 00_CORPORATE_WIKI/_Portal_Snapshots/brain-snapshot-YYYY-MM-DD.json (keeps 30)
 * Result is written to D1 table backup_runs and shown in the portal (Audit & backups).
 *
 * Secrets: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GDRIVE_REFRESH_TOKEN (corporate Drive scope).
 */
import { renderMarkdown, escapeHtml } from '../../../portal/assets/markdown.js';
import { lintCorpus, scanSecrets } from '../../../portal/assets/brain-lint.js';
import { buildGmailQuery, matchInboxRule, parseEmailDate } from '../../../portal/assets/inbox-rules.js';
import { DRIVE_INDEX_SLUG, buildDriveLinkIndex, autoLinkDriveHtml } from '../../../portal/assets/drive-links.js';
import { buildGbpCalendarDays } from '../../../portal/assets/gbp-hours.js';
import {
  isTier1InboxAlert,
  buildTier1AlertHtml,
  buildDeadlineEvents,
  parsePpoBooksCsv,
  parseOnboardingSheets,
  normalizeStartDateIso,
  addDaysIso,
  summarizeGbpTraffic,
  renderWeeklyTrafficHtml
} from '../../../portal/assets/brain-automations.js';

const WIKI_FOLDER = '00_CORPORATE_WIKI';
const STAFF_FOLDER = '_Staff_Resources';
const SNAPSHOT_FOLDER = '_Portal_Snapshots';
const SNAPSHOT_KEEP = 30;
const DRIVE = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const DOC_MIME = 'application/vnd.google-apps.document';

function redact(msg) {
  return String(msg || '')
    .replace(/(access_token|refresh_token|client_secret)=[^&\s"']+/gi, '$1=[REDACTED]')
    .replace(/ya29\.[A-Za-z0-9_-]+/g, 'ya29.[REDACTED]')
    .slice(0, 400);
}

async function getAccessToken(env, refreshToken = env.GDRIVE_REFRESH_TOKEN) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) throw new Error(`Google token refresh failed (HTTP ${res.status}): ${redact(json.error_description || json.error)}`);
  return json.access_token;
}

function driveClient(token) {
  const auth = { Authorization: `Bearer ${token}` };
  const childrenCache = new Map();

  async function call(url, init = {}) {
    const res = await fetch(url, { ...init, headers: { ...auth, ...(init.headers || {}) } });
    if (res.status === 204) return {};
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Drive HTTP ${res.status}: ${redact(json.error?.message)}`);
    return json;
  }

  async function listChildren(parentId, force = false) {
    if (!force && childrenCache.has(parentId)) return childrenCache.get(parentId);
    const url = `${DRIVE}/files?q=${encodeURIComponent(`'${parentId}' in parents and trashed = false`)}&fields=files(id,name,mimeType)&orderBy=name&pageSize=200&supportsAllDrives=true&includeItemsFromAllDrives=true`;
    const files = (await call(url)).files || [];
    childrenCache.set(parentId, files);
    return files;
  }

  async function find(parentId, name, mimeType) {
    const files = await listChildren(parentId);
    return files.filter((f) => f.name === name && (!mimeType || f.mimeType === mimeType));
  }

  async function ensureFolder(parentId, name) {
    const hit = (await find(parentId, name, FOLDER_MIME))[0];
    if (hit) return hit.id;
    const made = await call(`${DRIVE}/files?fields=id&supportsAllDrives=true`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mimeType: FOLDER_MIME, parents: [parentId] })
    });
    const list = childrenCache.get(parentId);
    if (list) list.push({ id: made.id, name, mimeType: FOLDER_MIME });
    return made.id;
  }

  async function upsert(parentId, name, targetMime, bodyMime, body) {
    const existing = (await find(parentId, name, targetMime === DOC_MIME ? DOC_MIME : null))[0];
    const boundary = `ppo_brain_${crypto.randomUUID()}`;
    const meta = existing ? { name, mimeType: targetMime } : { name, mimeType: targetMime, parents: [parentId] };
    const payload = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n` +
      `--${boundary}\r\nContent-Type: ${bodyMime}; charset=UTF-8\r\n\r\n${body}\r\n--${boundary}--`;
    const url = existing
      ? `${UPLOAD}/files/${encodeURIComponent(existing.id)}?uploadType=multipart&fields=id&supportsAllDrives=true`
      : `${UPLOAD}/files?uploadType=multipart&fields=id&supportsAllDrives=true`;
    const saved = await call(url, {
      method: existing ? 'PATCH' : 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body: payload
    });
    if (!existing && saved?.id) {
      const list = childrenCache.get(parentId);
      if (list) list.push({ id: saved.id, name, mimeType: targetMime });
    }
    return existing ? 'updated' : 'created';
  }

  async function trash(id) {
    await call(`${DRIVE}/files/${encodeURIComponent(id)}?supportsAllDrives=true`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trashed: true })
    });
  }

  return { ensureFolder, upsert, listChildren, trash };
}

function docHtml(title, markdown, footer, driveIndex = null) {
  const body = driveIndex ? autoLinkDriveHtml(renderMarkdown(markdown), driveIndex) : renderMarkdown(markdown);
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title.replace(/[<>&]/g, '')}</title>
<style>body{font-family:Arial,sans-serif;font-size:10.5pt;color:#0a2540}h1{color:#0a2540}h2{color:#ff1fa9}
table{border-collapse:collapse;width:100%}th{background:#0a2540;color:#fff}th,td{border:1px solid #cbd5e1;padding:4px 6px;vertical-align:top}
code{font-family:'Courier New',monospace;background:#f1f5f9}blockquote{border-left:4px solid #00d09c;margin:8px 0;padding:4px 10px;background:#f0fdf9}</style>
</head><body>${body}<hr><p style="color:#64748b;font-size:8pt">${footer}</p></body></html>`;
}

export function renderTodosMarkdown(todos) {
  const rows = (todos || []).map((t) =>
    `| \`${t.id}\` | **${t.priority}** | \`${t.status}\` | ${t.title} | ${t.due_date || '—'} | ${t.decision_id || '—'} | ${t.owner || '—'} |`
  ).join('\n');
  return `# 08 — Active Compliance & Operations Task Board\n\nAuto-exported from Cloudflare D1 (\`ppo-corporate-brain\`). Edit live at \`https://pricepointoutlet.us/portal/brain/#tool=tasks\`.\n\n| ID | Priority | Status | Task | Due / Trigger | Decision | Owner |\n| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n${rows || '| — | — | — | No tasks recorded | — | — | — |'}\n`;
}

export function renderDecisionsMarkdown(decisions) {
  const sections = (decisions || []).map((d) =>
    `## ${d.id} — ${d.title}\n\n- **Date:** \`${d.date}\` · **Status:** \`${d.status}\` · **Decided By:** ${d.decided_by || 'Amanda Fekete'}${d.review_date ? ` · **Review Date:** \`${d.review_date}\`` : ''}\n${d.options_considered ? `- **Options Considered:** ${d.options_considered}\n` : ''}${d.rationale ? `- **Rationale:** ${d.rationale}\n` : ''}${d.evidence ? `- **Evidence:** ${d.evidence}\n` : ''}`
  ).join('\n---\n\n');
  return `# 09 — Corporate Decision Register\n\nAuto-exported from Cloudflare D1 (\`ppo-corporate-brain\`). Edit live at \`https://pricepointoutlet.us/portal/brain/#tool=decisions\`.\n\n${sections || 'No decisions recorded yet.'}\n`;
}

export function renderContactsMarkdown(contacts) {
  const rows = (contacts || []).map((c) =>
    `| \`${c.id}\` | ${c.category} | **${c.name}** | ${c.organization || '—'} | ${c.email || '—'} | ${c.phone || '—'} | ${c.last_contact || '—'} |`
  ).join('\n');
  return `# 10 — Contacts & Relationship Directory\n\nAuto-exported from Cloudflare D1 (\`ppo-corporate-brain\`). Edit live at \`https://pricepointoutlet.us/portal/brain/#tool=contacts\`.\n\n| ID | Category | Name | Organization | Email | Phone | Last Contact |\n| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n${rows || '| — | — | No contacts recorded | — | — | — | — |'}\n`;
}

export function renderAccountsMarkdown(accounts) {
  const rows = (accounts || []).map((a) =>
    `| \`${a.id}\` | ${a.category} | **${a.service}** | \`${a.login_identifier || '—'}\` | ${a.mfa_holder || '—'} | ${a.recovery_method || '—'} |`
  ).join('\n');
  return `# 11 — Accounts, Access & Continuity Map\n\nAuto-exported from Cloudflare D1 (\`ppo-corporate-brain\`). **No passwords or secrets stored.** Edit live at \`https://pricepointoutlet.us/portal/brain/#tool=accounts\`.\n\n| ID | Category | Service | Login Identifier | 2FA Holder | Recovery Method |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n${rows || '| — | — | No accounts recorded | — | — | — |'}\n`;
}

export function renderMetricsMarkdown(metrics) {
  const usd = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const rows = (metrics || []).map((m) =>
    `| \`${m.month}\` | ${usd(m.net_store_sales)} | ${usd(m.other_revenue)} | ${m.truckloads} | ${m.cash_eoy ? usd(m.cash_eoy) : '—'} | ${m.heloc_balance ? usd(m.heloc_balance) : '—'} | ${m.notes || '—'} |`
  ).join('\n');
  return `# 12 — Monthly Financial & Operations Dashboard\n\nAuto-exported from Cloudflare D1 (\`ppo-corporate-brain\`). Edit live at \`https://pricepointoutlet.us/portal/brain/#tool=metrics\`.\n\n| Month | Net Store Sales | Other Rev | Truckloads | Ending Cash | HELOC Balance | Notes |\n| :--- | ---: | ---: | ---: | ---: | ---: | :--- |\n${rows || '| — | — | — | — | — | — | No monthly metrics yet |'}\n`;
}

export async function runGbpCalendarSync(env) {
  const gbpRefresh = String(env.GBP_REFRESH_TOKEN || '').trim();
  const gbpLoc = String(env.GBP_LOCATION_NAME || '').trim();
  const calRefresh = String(env.GCAL_REFRESH_TOKEN || '').trim();
  if (!gbpRefresh || !gbpLoc || !calRefresh || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return 'GBP->CAL SKIPPED: GBP or Calendar secrets not configured';
  }

  let cals = [];
  try { cals = JSON.parse(env.GCAL_CALENDAR_IDS || '[]'); } catch { /* ignore */ }
  const targetCal = cals.find((c) => /ppo\s*store/i.test(c.name || '')) || cals[0] || { id: 'primary', name: 'Primary' };

  const [gbpToken, calToken] = await Promise.all([
    getAccessToken(env, gbpRefresh),
    getAccessToken(env, calRefresh)
  ]);

  const locMatch = gbpLoc.match(/(locations\/[^/]+)/);
  const locPath = locMatch ? locMatch[1] : `locations/${gbpLoc}`;
  const gbpRes = await fetch(`https://mybusinessbusinessinformation.googleapis.com/v1/${locPath}?readMask=regularHours,specialHours`, {
    headers: { Authorization: `Bearer ${gbpToken}` }
  });
  const gbpJson = await gbpRes.json().catch(() => ({}));
  if (!gbpRes.ok) throw new Error(`GBP read failed (HTTP ${gbpRes.status}): ${redact(gbpJson.error?.message)}`);

  const todayIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const desired = buildGbpCalendarDays({
    regularPeriods: gbpJson.regularHours?.periods || [],
    specialPeriods: gbpJson.specialHours?.specialHourPeriods || [],
    startIso: todayIso,
    days: 60
  });

  const endDate = new Date(`${todayIso}T00:00:00Z`);
  endDate.setUTCDate(endDate.getUTCDate() + 61);
  const calBase = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(targetCal.id)}/events`;
  const listUrl = new URL(calBase);
  listUrl.searchParams.set('timeMin', `${todayIso}T00:00:00Z`);
  listUrl.searchParams.set('timeMax', endDate.toISOString());
  listUrl.searchParams.set('singleEvents', 'true');
  listUrl.searchParams.set('maxResults', '250');

  const calAuth = { Authorization: `Bearer ${calToken}` };
  const existingRes = await fetch(listUrl.toString(), { headers: calAuth });
  const existingJson = await existingRes.json().catch(() => ({}));
  if (!existingRes.ok) throw new Error(`Calendar list failed (HTTP ${existingRes.status}): ${redact(existingJson.error?.message)}`);

  const managedByDate = new Map();
  const legacyStoreOpen = [];
  for (const ev of (existingJson.items || [])) {
    if (ev.status === 'cancelled') continue;
    const d = ev.start?.date || '';
    if (!d) continue;
    if (ev.extendedProperties?.private?.ppoGbpHours === '1') {
      managedByDate.set(d, ev);
    } else if (/^store open$/i.test(String(ev.summary || '').trim())) {
      legacyStoreOpen.push(ev);
    }
  }

  let created = 0;
  let updated = 0;
  let deleted = 0;

  // Upsert desired open / special-closed days
  for (const [iso, spec] of desired.entries()) {
    const cur = managedByDate.get(iso);
    const body = {
      summary: spec.title,
      description: spec.description,
      start: { date: spec.date },
      end: { date: spec.endDate },
      transparency: 'transparent',
      extendedProperties: { private: { ppoGbpHours: '1', source: 'gbp' } }
    };
    if (cur) {
      managedByDate.delete(iso);
      if (cur.summary === spec.title && cur.start?.date === spec.date && cur.end?.date === spec.endDate) continue;
      const r = await fetch(`${calBase}/${encodeURIComponent(cur.id)}`, {
        method: 'PATCH',
        headers: { ...calAuth, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (r.ok) updated++;
    } else {
      const r = await fetch(calBase, {
        method: 'POST',
        headers: { ...calAuth, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (r.ok) created++;
    }
  }

  // Delete stale managed events (days no longer open/special) + legacy duplicate "Store open" events
  for (const stale of [...managedByDate.values(), ...legacyStoreOpen]) {
    const r = await fetch(`${calBase}/${encodeURIComponent(stale.id)}`, { method: 'DELETE', headers: calAuth });
    if (r.ok || r.status === 410) deleted++;
  }

  return `GBP->CAL (${targetCal.name}): ${desired.size} days synced (${created} created, ${updated} updated, ${deleted} cleaned)`;
}

export async function runInboxIntake(env) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GDRIVE_REFRESH_TOKEN) {
    return 'INBOX SKIPPED: Google OAuth secrets not configured';
  }
  const token = await getAccessToken(env, env.GDRIVE_REFRESH_TOKEN);
  const auth = { Authorization: `Bearer ${token}` };
  const q = buildGmailQuery(7);
  const listRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(q)}&maxResults=25`, { headers: auth });
  const listJson = await listRes.json().catch(() => ({}));
  if (!listRes.ok) throw new Error(`Gmail list failed (HTTP ${listRes.status}): ${redact(listJson.error?.message)}`);

  const msgs = listJson.messages || [];
  let added = 0;
  const urgentNew = [];
  for (const m of msgs) {
    const exists = await env.BRAIN_DB.prepare('SELECT 1 FROM inbox_queue WHERE gmail_id = ?1').bind(m.id).first();
    if (exists) continue;
    const msgRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(m.id)}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
      { headers: auth }
    );
    if (!msgRes.ok) continue;
    const msg = await msgRes.json();
    const hdr = (name) => ((msg.payload?.headers || []).find((h) => String(h.name).toLowerCase() === name) || {}).value || '';
    const from = hdr('from');
    const rule = matchInboxRule(from);
    if (!rule) continue;
    const receivedAt = parseEmailDate(hdr('date'));
    const subject = String(hdr('subject') || '(No subject)').slice(0, 300);
    const snippet = String(msg.snippet || '').slice(0, 500);
    await env.BRAIN_DB.prepare(
      'INSERT OR IGNORE INTO inbox_queue (gmail_id, thread_id, received_at, sender, subject, snippet, matched_rule, suggested_category) VALUES (?1,?2,?3,?4,?5,?6,?7,?8)'
    ).bind(m.id, msg.threadId || '', receivedAt, from.slice(0, 220), subject, snippet, rule.id, rule.category).run();
    added++;
    if (isTier1InboxAlert(rule)) {
      urgentNew.push({ gmailId: m.id, threadId: msg.threadId || m.id, sender: from.slice(0, 140), subject, snippet, category: rule.category });
    }
  }
  let alertNote = '';
  if (urgentNew.length > 0) {
    try {
      const sent = await sendGmailHtml(env, {
        subject: `[PPO URGENT] ${urgentNew.length} Tier-1 alert(s): ${urgentNew[0].category} — ${urgentNew[0].subject.slice(0, 80)}`,
        html: buildTier1AlertHtml(urgentNew)
      });
      alertNote = sent ? ` · ${urgentNew.length} Tier-1 alert emailed` : '';
    } catch (e) {
      alertNote = ` · alert failed: ${redact(e.message)}`;
    }
  }
  return `INBOX SCAN: ${msgs.length} matched recent message(s), ${added} new queued${alertNote}`;
}

export async function runDeadlineCalendarSync(env) {
  const calRefresh = String(env.GCAL_REFRESH_TOKEN || '').trim();
  if (!calRefresh || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return 'DEADLINE->CAL SKIPPED: Calendar secrets not configured';
  }
  let cals = [];
  try { cals = JSON.parse(env.GCAL_CALENDAR_IDS || '[]'); } catch { /* ignore */ }
  const targetCal = cals.find((c) => c.primary || /^pricepointoutlet$/i.test(String(c.name || '').trim())) || { id: 'primary', name: 'PricePointOutlet' };

  const factsRow = await env.BRAIN_DB.prepare("SELECT content FROM documents WHERE slug = 'canonical-facts'").first();
  let todos = [];
  try { todos = (await env.BRAIN_DB.prepare('SELECT id, title, domain, priority, status, due_date, evidence FROM todos ORDER BY id').all()).results || []; } catch { /* ignore */ }

  const desired = buildDeadlineEvents({ factsJson: factsRow?.content || '{}', todos });
  const calToken = await getAccessToken(env, calRefresh);
  const calAuth = { Authorization: `Bearer ${calToken}` };
  const calBase = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(targetCal.id)}/events`;

  const listUrl = new URL(calBase);
  listUrl.searchParams.set('privateExtendedProperty', 'ppoDeadline=1');
  listUrl.searchParams.set('maxResults', '250');
  const existingRes = await fetch(listUrl.toString(), { headers: calAuth });
  const existingJson = await existingRes.json().catch(() => ({}));
  if (!existingRes.ok) throw new Error(`Deadline calendar list failed (HTTP ${existingRes.status}): ${redact(existingJson.error?.message)}`);

  const existingByKey = new Map();
  for (const ev of (existingJson.items || [])) {
    if (ev.status === 'cancelled') continue;
    const k = ev.extendedProperties?.private?.key;
    if (k) existingByKey.set(k, ev);
  }

  let created = 0;
  let updated = 0;
  let deleted = 0;

  for (const [key, spec] of desired.entries()) {
    const cur = existingByKey.get(key);
    const body = {
      summary: spec.title,
      description: spec.description,
      start: { date: spec.date },
      end: { date: spec.endDate },
      transparency: 'transparent',
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 10080 }, // 7 days before
          { method: 'email', minutes: 43200 }  // 30 days before
        ]
      },
      extendedProperties: { private: { ppoDeadline: '1', key } }
    };
    if (cur) {
      existingByKey.delete(key);
      if (cur.summary === spec.title && cur.start?.date === spec.date && cur.end?.date === spec.endDate) continue;
      const r = await fetch(`${calBase}/${encodeURIComponent(cur.id)}`, {
        method: 'PATCH',
        headers: { ...calAuth, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (r.ok) updated++;
    } else {
      const r = await fetch(calBase, {
        method: 'POST',
        headers: { ...calAuth, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (r.ok) created++;
    }
  }

  for (const stale of existingByKey.values()) {
    const r = await fetch(`${calBase}/${encodeURIComponent(stale.id)}`, { method: 'DELETE', headers: calAuth });
    if (r.ok || r.status === 410) deleted++;
  }

  return `DEADLINE->CAL (${targetCal.name}): ${desired.size} synced (${created} created, ${updated} updated, ${deleted} cleaned)`;
}

export async function runPpoBooksSync(env) {
  const sheetId = String(env.PPO_BOOKS_SHEET_ID || '').trim();
  if (!sheetId || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GDRIVE_REFRESH_TOKEN) {
    return 'PPO_BOOKS SKIPPED: sheet or Drive OAuth not configured';
  }
  const token = await getAccessToken(env, env.GDRIVE_REFRESH_TOKEN);
  const csvRes = await fetch(`${DRIVE}/files/${encodeURIComponent(sheetId)}/export?mimeType=text/csv`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!csvRes.ok) throw new Error(`PPO Books CSV export failed (HTTP ${csvRes.status})`);
  const parsed = parsePpoBooksCsv(await csvRes.text());
  if (!parsed.length) return 'PPO_BOOKS: 0 monthly rows parsed';

  let synced = 0;
  for (const m of parsed) {
    const cur = await env.BRAIN_DB.prepare('SELECT * FROM monthly_metrics WHERE month = ?1').bind(m.month).first();
    const note = `PPO Books (${m.status}): Gross $${m.grossReceipts.toLocaleString('en-US', { minimumFractionDigits: 2 })} · Card fees $${m.cardFees.toLocaleString('en-US', { minimumFractionDigits: 2 })} · Unexplained: ${m.unexplained}`;
    if (cur) {
      await env.BRAIN_DB.prepare(
        `UPDATE monthly_metrics SET net_store_sales = ?1, notes = ?2, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now'), updated_by = 'worker:ppo-books' WHERE month = ?3`
      ).bind(m.netStoreSales, note, m.month).run();
    } else {
      await env.BRAIN_DB.prepare(
        `INSERT INTO monthly_metrics (month, net_store_sales, other_revenue, cogs, opex, truckloads, cash_eoy, heloc_balance, notes, updated_by) VALUES (?1,?2,0,0,0,0,0,0,?3,'worker:ppo-books')`
      ).bind(m.month, m.netStoreSales, note).run();
    }
    synced++;
  }
  const latest = parsed[parsed.length - 1];
  return `PPO_BOOKS SYNC: ${synced} month(s) updated (latest ${latest.month}: $${latest.netStoreSales.toLocaleString('en-US', { minimumFractionDigits: 2 })} net store sales)`;
}

export async function runOnboardingWatcher(env) {
  const intakeId = String(env.ONBOARDING_INTAKE_SHEET_ID || '').trim();
  const offerId = String(env.ONBOARDING_OFFER_SHEET_ID || '').trim();
  if (!intakeId || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GDRIVE_REFRESH_TOKEN) {
    return 'ONBOARDING SKIPPED: sheet or Drive OAuth not configured';
  }
  const token = await getAccessToken(env, env.GDRIVE_REFRESH_TOKEN);
  const auth = { Authorization: `Bearer ${token}` };
  const intakeRes = await fetch(`${DRIVE}/files/${encodeURIComponent(intakeId)}/export?mimeType=text/csv`, { headers: auth });
  if (!intakeRes.ok) throw new Error(`Onboarding intake CSV failed (HTTP ${intakeRes.status})`);
  const intakeCsv = await intakeRes.text();
  let offerCsv = '';
  if (offerId) {
    const oRes = await fetch(`${DRIVE}/files/${encodeURIComponent(offerId)}/export?mimeType=text/csv`, { headers: auth });
    if (oRes.ok) offerCsv = await oRes.text();
  }

  const candidates = parseOnboardingSheets({ intakeCsv, offerCsv });
  const todayIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
  let newHires = 0;

  for (const c of candidates) {
    const markerId = `hire:${c.email}`;
    const seen = await env.BRAIN_DB.prepare('SELECT 1 FROM inbox_queue WHERE gmail_id = ?1').bind(markerId).first();
    if (seen) continue;
    // Skip configured internal test emails (set via ONBOARDING_TEST_EMAILS secret)
    const testEmails = new Set(String(env.ONBOARDING_TEST_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
    if (testEmails.has(String(c.email || '').toLowerCase())) {
      await env.BRAIN_DB.prepare(
        "INSERT OR IGNORE INTO inbox_queue (gmail_id, thread_id, received_at, sender, subject, snippet, matched_rule, suggested_category, status) VALUES (?1,'',?2,?3,?4,?5,'ONBOARDING','HR & Governance','DISMISSED')"
      ).bind(markerId, todayIso, c.email, `Test intake: ${c.fullName}`, 'Initial setup test submission').run();
      continue;
    }

    const startIso = normalizeStartDateIso(c.startDate, todayIso);
    const due20 = addDaysIso(startIso, 20);
    const due28 = addDaysIso(startIso, 28);
    const tag = c.fullName.replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase() || 'NEW';

    await env.BRAIN_DB.prepare(
      "INSERT OR IGNORE INTO inbox_queue (gmail_id, thread_id, received_at, sender, subject, snippet, matched_rule, suggested_category) VALUES (?1,'',?2,?3,?4,?5,'ONBOARDING','HR & Governance')"
    ).bind(markerId, todayIso, `${c.fullName} <${c.email}>`, `New-Hire Intake Submitted: ${c.fullName} (${c.position})`, `Start: ${startIso} · Rate: $${c.rate || 'TBD'}/hr · Status: ${c.employmentStatus}`).run();

    await env.BRAIN_DB.prepare(
      "INSERT OR IGNORE INTO todos (id, title, domain, priority, status, owner, due_date, decision_id, evidence, notes, updated_by) VALUES (?1,?2,'HR & Governance','HIGH','OPEN','Amanda Fekete',?3,'DEC-003','va-newhire.com',?4,'worker:onboarding')"
    ).bind(`HIRE-VA-${tag}`, `File 20-Day Virginia New-Hire Report for ${c.fullName} (Start ${startIso})`, due20, `Mandatory va-newhire.com report within 20 days of hire. Candidate: ${c.email}`).run();

    await env.BRAIN_DB.prepare(
      "INSERT OR IGNORE INTO todos (id, title, domain, priority, status, owner, due_date, decision_id, evidence, notes, updated_by) VALUES (?1,?2,'HR & Governance','HIGH','OPEN','Amanda Fekete',?3,'DEC-003','virginiaworks.gov (WOTC)',?4,'worker:onboarding')"
    ).bind(`HIRE-WOTC-${tag}`, `Submit 28-Day Federal WOTC (Form 8850 + ETA 9061) for ${c.fullName}`, due28, `Ensure IRS Form 8850 Page 1 signed on/before offer date. Submit to Virginia Works within 28 days of ${startIso}.`).run();

    try {
      await sendGmailHtml(env, {
        subject: `[PPO NEW HIRE] Onboarding Intake Received: ${c.fullName} (${c.position})`,
        html: buildTier1AlertHtml([{
          category: 'HR & New-Hire Onboarding',
          sender: `${c.fullName} <${c.email}>`,
          subject: `${c.position} · ${c.employmentStatus} · Start ${startIso} · $${c.rate || 'TBD'}/hr`,
          snippet: `Auto-created D1 compliance tasks HIRE-VA-${tag} (due ${due20}) & HIRE-WOTC-${tag} (due ${due28}). Run SignWell Template #457345 or generate-hire-packet.mjs --email ${c.email}.`
        }])
      });
    } catch { /* non-fatal */ }
    newHires++;
  }
  return `ONBOARDING WATCH: ${candidates.length} intake row(s) checked, ${newHires} new hire(s) processed`;
}

export function buildWeeklyReviewHtml({ date, lint, todos, decisions, traffic = null }) {
  const activeTodos = (todos || []).filter((t) => t.status !== 'DONE');
  const highTodos = activeTodos.filter((t) => t.priority === 'HIGH');
  const dueSoonTodos = activeTodos.filter((t) => t.due_date && t.due_date <= addDays(date, 14));
  const radarAlerts = (lint.radar || []).filter((r) => r.state === 'OVERDUE' || r.state === 'WARN');
  const revisitDecs = (decisions || []).filter((d) => d.status === 'REVISIT' || (d.review_date && d.review_date <= addDays(date, 14)));

  const row = (cols) => `<tr>${cols.map((c) => `<td style="border:1px solid #e2e8f0;padding:6px 8px;vertical-align:top">${c}</td>`).join('')}</tr>`;
  const table = (heads, rows) => rows.length
    ? `<table style="border-collapse:collapse;width:100%;font-size:13px;margin:8px 0 18px"><thead><tr>${heads.map((h) => `<th style="background:#0a2540;color:#fff;text-align:left;padding:6px 8px">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
    : `<p style="color:#475569;font-size:13px;margin:4px 0 16px">None.</p>`;

  return `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#0a2540;max-width:720px;margin:0 auto;padding:16px">
<div style="background:#0a2540;color:#fff;padding:16px 20px;border-radius:14px;border-bottom:4px solid #ff1fa9">
  <h1 style="margin:0;font-size:20px;color:#ffde59">Price Point Outlet — Monday Corporate Brain Review</h1>
  <p style="margin:6px 0 0;font-size:13px;color:#e2e8f0">${escapeHtml(date)} · Zero-AI automated compliance &amp; traffic digest · <a href="https://pricepointoutlet.us/portal/brain/" style="color:#00d09c">Open Corporate Brain ↗</a></p>
</div>
<p style="font-size:13px;margin:14px 0"><strong>Health:</strong> ${lint.errors.length} lint error(s), ${lint.warnings.length} warning(s) · <strong>Active tasks:</strong> ${activeTodos.length} (${highTodos.length} HIGH) · <strong>Decisions to review:</strong> ${revisitDecs.length}</p>
<h2 style="font-size:15px;color:#ff1fa9;margin:16px 0 6px">1. Deadline &amp; Credential Radar Alerts</h2>
${table(['Milestone', 'Due', 'Days Left', 'Status'], radarAlerts.map((r) => row([escapeHtml(r.title), escapeHtml(r.due), String(r.left), `<strong>${escapeHtml(r.state)}</strong>`])))}
<h2 style="font-size:15px;color:#ff1fa9;margin:16px 0 6px">2. High-Priority &amp; Due-Soon Tasks</h2>
${table(['ID', 'Priority', 'Status', 'Task', 'Due'], [...new Map([...dueSoonTodos, ...highTodos].map((t) => [t.id, t])).values()].map((t) => row([escapeHtml(t.id), escapeHtml(t.priority), escapeHtml(t.status), escapeHtml(t.title), escapeHtml(t.due_date || '—')])))}
<h2 style="font-size:15px;color:#ff1fa9;margin:16px 0 6px">3. Decisions Due for Review</h2>
${table(['ID', 'Status', 'Decision', 'Review Date'], revisitDecs.map((d) => row([escapeHtml(d.id), escapeHtml(d.status), escapeHtml(d.title), escapeHtml(d.review_date || '—')])))}
${renderWeeklyTrafficHtml(traffic)}
<p style="font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:10px">Automated weekly digest from Cloudflare Worker <code>ppo-brain-backup</code>. Zero AI tokens used.</p>
</body></html>`;
}

export async function fetchWeeklyTraffic(env) {
  const gbpRefresh = String(env.GBP_REFRESH_TOKEN || '').trim();
  const gbpLoc = String(env.GBP_LOCATION_NAME || '').trim();
  if (!gbpRefresh || !gbpLoc || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return null;

  const token = await getAccessToken(env, gbpRefresh);
  const auth = { Accept: 'application/json', Authorization: `Bearer ${token}` };
  const locMatch = gbpLoc.match(/(locations\/[^/]+)/);
  const locPath = locMatch ? locMatch[1] : `locations/${gbpLoc}`;

  // 3-day reporting lag for Google Business Profile & Search Console
  const end = new Date(Date.now() - 3 * 86400000);
  const curStart = new Date(end.getTime() - 6 * 86400000);
  const prevStart = new Date(end.getTime() - 13 * 86400000);
  const prevEnd = new Date(end.getTime() - 7 * 86400000);
  const iso = (d) => d.toISOString().slice(0, 10);
  const curStartIso = iso(curStart);
  const endIso = iso(end);

  const perfUrl = new URL(`https://businessprofileperformance.googleapis.com/v1/${locPath}:fetchMultiDailyMetricsTimeSeries`);
  for (const m of [
    'BUSINESS_DIRECTION_REQUESTS', 'CALL_CLICKS', 'WEBSITE_CLICKS',
    'BUSINESS_IMPRESSIONS_DESKTOP_MAPS', 'BUSINESS_IMPRESSIONS_MOBILE_MAPS',
    'BUSINESS_IMPRESSIONS_DESKTOP_SEARCH', 'BUSINESS_IMPRESSIONS_MOBILE_SEARCH'
  ]) perfUrl.searchParams.append('dailyMetrics', m);
  perfUrl.searchParams.set('dailyRange.start_date.year', String(prevStart.getUTCFullYear()));
  perfUrl.searchParams.set('dailyRange.start_date.month', String(prevStart.getUTCMonth() + 1));
  perfUrl.searchParams.set('dailyRange.start_date.day', String(prevStart.getUTCDate()));
  perfUrl.searchParams.set('dailyRange.end_date.year', String(end.getUTCFullYear()));
  perfUrl.searchParams.set('dailyRange.end_date.month', String(end.getUTCMonth() + 1));
  perfUrl.searchParams.set('dailyRange.end_date.day', String(end.getUTCDate()));

  const gscUrl = 'https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Apricepointoutlet.us/searchAnalytics/query';
  const gscPost = (body) => fetch(gscUrl, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  const [perfRes, pageRes, prevPageRes, queryRes, devRes] = await Promise.all([
    fetch(perfUrl.toString(), { headers: auth }).catch(() => null),
    gscPost({ startDate: curStartIso, endDate: endIso, dimensions: ['page'], rowLimit: 25 }).catch(() => null),
    gscPost({ startDate: iso(prevStart), endDate: iso(prevEnd), dimensions: ['page'], rowLimit: 25 }).catch(() => null),
    gscPost({ startDate: curStartIso, endDate: endIso, dimensions: ['query'], rowLimit: 10 }).catch(() => null),
    gscPost({ startDate: curStartIso, endDate: endIso, dimensions: ['device'], rowLimit: 5 }).catch(() => null)
  ]);

  let gbp = null;
  if (perfRes && perfRes.ok) {
    gbp = summarizeGbpTraffic({ perfJson: await perfRes.json().catch(() => ({})), curStartIso });
  }

  let gsc = null;
  if (pageRes && pageRes.ok) {
    const pJson = await pageRes.json().catch(() => ({}));
    const ppJson = prevPageRes && prevPageRes.ok ? await prevPageRes.json().catch(() => ({})) : {};
    const qJson = queryRes && queryRes.ok ? await queryRes.json().catch(() => ({})) : {};
    const dJson = devRes && devRes.ok ? await devRes.json().catch(() => ({})) : {};
    const rows = pJson.rows || [];
    const prevRows = ppJson.rows || [];
    gsc = {
      clicks: rows.reduce((a, r) => a + (r.clicks || 0), 0),
      impressions: rows.reduce((a, r) => a + (r.impressions || 0), 0),
      prevClicks: prevRows.reduce((a, r) => a + (r.clicks || 0), 0),
      devices: (dJson.rows || []).map((r) => ({ device: String(r.keys?.[0] || '').toLowerCase(), clicks: r.clicks || 0, impressions: r.impressions || 0 })),
      topPages: rows.map((r) => ({ page: r.keys?.[0] || '/', clicks: r.clicks || 0, impressions: r.impressions || 0 })),
      topQueries: (qJson.rows || []).map((r) => ({ query: r.keys?.[0] || '', clicks: r.clicks || 0, impressions: r.impressions || 0, position: Number(r.position || 0) }))
    };
  }
  return (gbp || gsc) ? { windowLabel: `${curStartIso} to ${endIso}`, gbp, gsc } : null;
}

function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sendGmailHtml(env, { to, subject, html }) {
  const recipient = String(to || env.REVIEW_EMAIL_TO || '').trim();
  const refresh = String(env.GMAIL_REFRESH_TOKEN || '').trim();
  if (!recipient || !refresh || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return null;
  const mime = [
    `To: ${recipient}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    '',
    html
  ].join('\r\n');
  const accessToken = await getAccessToken(env, refresh);
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: toBase64Url(mime) })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Gmail send failed (HTTP ${res.status}): ${redact(json.error?.message)}`);
  return json;
}

export async function sendWeeklyReview(env) {
  const to = String(env.REVIEW_EMAIL_TO || '').trim();
  const refresh = String(env.GMAIL_REFRESH_TOKEN || '').trim();
  if (!to || !refresh || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return 'SKIPPED: GMAIL_REFRESH_TOKEN or REVIEW_EMAIL_TO secret not configured';
  }
  const db = env.BRAIN_DB;
  const { results: docs } = await db.prepare('SELECT slug, kind, content, updated_at FROM documents').all();
  let todos = [];
  let decisions = [];
  let contacts = [];
  let accounts = [];
  let metrics = [];
  let inbox = [];
  try { todos = (await db.prepare('SELECT * FROM todos ORDER BY id').all()).results || []; } catch { /* optional */ }
  try { decisions = (await db.prepare('SELECT * FROM decisions ORDER BY date DESC, id DESC').all()).results || []; } catch { /* optional */ }
  try { contacts = (await db.prepare('SELECT * FROM contacts ORDER BY status, category, name').all()).results || []; } catch { /* optional */ }
  try { accounts = (await db.prepare('SELECT * FROM accounts_map ORDER BY category, service').all()).results || []; } catch { /* optional */ }
  try { metrics = (await db.prepare('SELECT * FROM monthly_metrics ORDER BY month ASC').all()).results || []; } catch { /* optional */ }
  try { inbox = (await db.prepare('SELECT * FROM inbox_queue ORDER BY received_at DESC LIMIT 200').all()).results || []; } catch { /* optional */ }

  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
  const lint = lintCorpus(docs);
  const traffic = await fetchWeeklyTraffic(env).catch(() => null);
  const html = buildWeeklyReviewHtml({ date, lint, todos, decisions, traffic });
  const subject = `PPO Corporate Brain Weekly Review (${date}) — ${lint.errors.length} err, ${todos.filter((t) => t.status !== 'DONE').length} active tasks`;
  const json = await sendGmailHtml(env, { to, subject, html });
  return `WEEKLY EMAIL SENT (${date}) · msg ${json?.id || 'ok'} · ${todos.filter((t) => t.status !== 'DONE').length} active tasks`;
}

export async function runBackup(env) {
  const started = Date.now();
  const db = env.BRAIN_DB;
  const rootId = String(env.DRIVE_ROOT_FOLDER_ID || '').trim();
  if (!rootId) throw new Error('DRIVE_ROOT_FOLDER_ID not set');
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GDRIVE_REFRESH_TOKEN) throw new Error('Google OAuth secrets not set');

  const { results: docs } = await db.prepare(
    'SELECT slug, title, kind, audience, sort_order, content, revision, updated_at, updated_by FROM documents ORDER BY audience, sort_order, title'
  ).all();
  const { results: staff } = await db.prepare('SELECT email, name, active, added_at, added_by FROM staff ORDER BY email').all();
  let todos = [];
  let decisions = [];
  let contacts = [];
  let accounts = [];
  let metrics = [];
  let inbox = [];
  try { todos = (await db.prepare('SELECT * FROM todos ORDER BY id').all()).results || []; } catch { /* optional */ }
  try { decisions = (await db.prepare('SELECT * FROM decisions ORDER BY date DESC, id DESC').all()).results || []; } catch { /* optional */ }
  try { contacts = (await db.prepare('SELECT * FROM contacts ORDER BY status, category, name').all()).results || []; } catch { /* optional */ }
  try { accounts = (await db.prepare('SELECT * FROM accounts_map ORDER BY category, service').all()).results || []; } catch { /* optional */ }
  try { metrics = (await db.prepare('SELECT * FROM monthly_metrics ORDER BY month ASC').all()).results || []; } catch { /* optional */ }
  try { inbox = (await db.prepare('SELECT * FROM inbox_queue ORDER BY received_at DESC LIMIT 200').all()).results || []; } catch { /* optional */ }

  // Tier 3 lint: full-corpus integrity + deadline radar + Drive auto-link index from Chapter 06.
  const lint = lintCorpus(docs);
  const ch06 = docs.find((d) => d.slug === DRIVE_INDEX_SLUG);
  const driveIndex = ch06 ? buildDriveLinkIndex(ch06.content) : null;

  const drive = driveClient(await getAccessToken(env));
  const wikiId = await drive.ensureFolder(rootId, WIKI_FOLDER);
  if (wikiId === rootId) throw new Error('Safety violation: wiki folder resolved to S-CORP root');
  let staffId = null;

  const stamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const counts = { created: 0, updated: 0, quarantined: 0 };
  const safeDocs = [];
  for (const d of docs) {
    // Secret quarantine gate: never propagate a doc containing SSN/token patterns to Google Drive.
    if (scanSecrets(d.content).length > 0) {
      counts.quarantined++;
      continue;
    }
    safeDocs.push(d);
    let parent = wikiId;
    if (d.audience === 'staff') {
      staffId = staffId || (await drive.ensureFolder(wikiId, STAFF_FOLDER));
      parent = staffId;
    }
    const footer = `Nightly backup from the Price Point Outlet Corporate Brain (Cloudflare D1) · ${d.slug} · revision ${d.revision} · last edited ${d.updated_at} by ${d.updated_by} · backed up ${stamp}`;
    const action = d.kind === 'json'
      ? await drive.upsert(parent, `${d.slug}.json`, 'application/json', 'application/json', d.content)
      : await drive.upsert(parent, d.title, DOC_MIME, 'text/html', docHtml(d.title, d.content, footer, driveIndex));
    counts[action]++;
  }

  // Export structured Task Board, Decision Register, Contacts, Accounts Map, and Monthly Dashboard as Google Docs in 00_CORPORATE_WIKI.
  const todoFooter = `Nightly backup from the Price Point Outlet Corporate Brain (Cloudflare D1) · ${todos.length} task(s) · backed up ${stamp}`;
  counts[await drive.upsert(wikiId, '08 — Active Compliance & Operations Task Board', DOC_MIME, 'text/html', docHtml('08 — Active Compliance & Operations Task Board', renderTodosMarkdown(todos), todoFooter, driveIndex))]++;
  const decFooter = `Nightly backup from the Price Point Outlet Corporate Brain (Cloudflare D1) · ${decisions.length} decision(s) · backed up ${stamp}`;
  counts[await drive.upsert(wikiId, '09 — Corporate Decision Register', DOC_MIME, 'text/html', docHtml('09 — Corporate Decision Register', renderDecisionsMarkdown(decisions), decFooter, driveIndex))]++;
  const conFooter = `Nightly backup from the Price Point Outlet Corporate Brain (Cloudflare D1) · ${contacts.length} contact(s) · backed up ${stamp}`;
  counts[await drive.upsert(wikiId, '10 — Contacts & Relationship Directory', DOC_MIME, 'text/html', docHtml('10 — Contacts & Relationship Directory', renderContactsMarkdown(contacts), conFooter))]++;
  const accFooter = `Nightly backup from the Price Point Outlet Corporate Brain (Cloudflare D1) · ${accounts.length} service(s) · backed up ${stamp}`;
  counts[await drive.upsert(wikiId, '11 — Accounts, Access & Continuity Map', DOC_MIME, 'text/html', docHtml('11 — Accounts, Access & Continuity Map', renderAccountsMarkdown(accounts), accFooter))]++;
  const metFooter = `Nightly backup from the Price Point Outlet Corporate Brain (Cloudflare D1) · ${metrics.length} month(s) · backed up ${stamp}`;
  counts[await drive.upsert(wikiId, '12 — Monthly Financial & Operations Dashboard', DOC_MIME, 'text/html', docHtml('12 — Monthly Financial & Operations Dashboard', renderMetricsMarkdown(metrics), metFooter))]++;

  // Full restore snapshot (safe documents + staff + todos + decisions + contacts + accounts + metrics + inbox), rotated.
  const snapId = await drive.ensureFolder(wikiId, SNAPSHOT_FOLDER);
  const day = stamp.slice(0, 10);
  const snapshot = JSON.stringify({ exportedAt: stamp, source: 'ppo-corporate-brain', documents: safeDocs, staff, todos, decisions, contacts, accounts, metrics, inbox }, null, 1);
  await drive.upsert(snapId, `brain-snapshot-${day}.json`, 'application/json', 'application/json', snapshot);
  const snaps = (await drive.listChildren(snapId)).filter((f) => /^brain-snapshot-\d{4}-\d{2}-\d{2}\.json$/.test(f.name)).sort((a, b) => a.name.localeCompare(b.name));
  let rotated = 0;
  while (snaps.length > SNAPSHOT_KEEP) { await drive.trash(snaps.shift().id); rotated++; }

  const qNote = counts.quarantined ? ` · QUARANTINED ${counts.quarantined} doc(s)` : '';
  const summary = `lint ${lint.errors.length} errors / ${lint.warnings.length} warnings${qNote} · ${safeDocs.length} docs (${counts.created} created, ${counts.updated} updated) · snapshot ${day} (${Math.round(snapshot.length / 1024)} KB, ${rotated} rotated) · ${Math.round((Date.now() - started) / 1000)}s`;
  return { summary, lint };
}

async function record(env, ok, summary, lint) {
  try {
    await env.BRAIN_DB.prepare('INSERT INTO backup_runs (ok, summary, lint_errors, lint_warnings, report) VALUES (?1, ?2, ?3, ?4, ?5)')
      .bind(ok ? 1 : 0, redact(summary), lint ? lint.errors.length : 0, lint ? lint.warnings.length : 0, JSON.stringify(lint || {}).slice(0, 200_000)).run();
  } catch { /* never throw from logging */ }
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil((async () => {
      try {
        if (event.cron === '0 * * * *') {
          const [inboxSummary, hireSummary] = await Promise.all([
            runInboxIntake(env),
            runOnboardingWatcher(env).catch((e) => `ONBOARDING WARN: ${redact(e.message)}`)
          ]);
          if (!inboxSummary.includes('0 new queued') || !hireSummary.includes('0 new hire(s)')) {
            await record(env, true, `${inboxSummary} | ${hireSummary}`);
          }
          return;
        }
        if (event.cron === '0 11 * * *') {
          const [gbpSummary, dlSummary] = await Promise.all([
            runGbpCalendarSync(env),
            runDeadlineCalendarSync(env)
          ]);
          await record(env, true, `${gbpSummary} | ${dlSummary}`);
          return;
        }
        if (event.cron === '30 6 * * *') {
          const summary = await runPpoBooksSync(env);
          await record(env, true, summary);
          return;
        }
        if (event.cron === '0 0 * * MON' || event.cron === '0 13 * * MON') {
          const summary = await sendWeeklyReview(env);
          await record(env, true, summary);
          return;
        }
        const { summary, lint } = await runBackup(env);
        await record(env, true, summary, lint);
      } catch (err) {
        await record(env, false, `FAILED (${event.cron || 'manual'}): ${err.message}`);
        throw err;
      }
    })());
  }
};
