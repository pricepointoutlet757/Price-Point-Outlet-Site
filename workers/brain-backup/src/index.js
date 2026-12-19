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
import { renderMarkdown } from '../../../portal/assets/markdown.js';
import { lintCorpus } from '../../../portal/assets/brain-lint.js';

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

async function getAccessToken(env) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: env.GDRIVE_REFRESH_TOKEN,
      grant_type: 'refresh_token'
    })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) throw new Error(`Google token refresh failed (HTTP ${res.status}): ${redact(json.error_description || json.error)}`);
  return json.access_token;
}

function driveClient(token) {
  const auth = { Authorization: `Bearer ${token}` };
  const q = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

  async function call(url, init = {}) {
    const res = await fetch(url, { ...init, headers: { ...auth, ...(init.headers || {}) } });
    if (res.status === 204) return {};
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Drive HTTP ${res.status}: ${redact(json.error?.message)}`);
    return json;
  }

  async function find(parentId, name, mimeType) {
    const clauses = [`'${parentId}' in parents`, `name = '${q(name)}'`, 'trashed = false'];
    if (mimeType) clauses.push(`mimeType = '${mimeType}'`);
    const url = `${DRIVE}/files?q=${encodeURIComponent(clauses.join(' and '))}&fields=files(id,name,modifiedTime)&supportsAllDrives=true&includeItemsFromAllDrives=true`;
    return (await call(url)).files || [];
  }

  async function ensureFolder(parentId, name) {
    const hit = (await find(parentId, name, FOLDER_MIME))[0];
    if (hit) return hit.id;
    const made = await call(`${DRIVE}/files?fields=id&supportsAllDrives=true`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mimeType: FOLDER_MIME, parents: [parentId] })
    });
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
    await call(url, {
      method: existing ? 'PATCH' : 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body: payload
    });
    return existing ? 'updated' : 'created';
  }

  async function listChildren(parentId) {
    const url = `${DRIVE}/files?q=${encodeURIComponent(`'${parentId}' in parents and trashed = false`)}&fields=files(id,name)&orderBy=name&pageSize=200&supportsAllDrives=true&includeItemsFromAllDrives=true`;
    return (await call(url)).files || [];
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

function docHtml(title, markdown, footer) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title.replace(/[<>&]/g, '')}</title>
<style>body{font-family:Arial,sans-serif;font-size:10.5pt;color:#0a2540}h1{color:#0a2540}h2{color:#ff1fa9}
table{border-collapse:collapse;width:100%}th{background:#0a2540;color:#fff}th,td{border:1px solid #cbd5e1;padding:4px 6px;vertical-align:top}
code{font-family:'Courier New',monospace;background:#f1f5f9}blockquote{border-left:4px solid #00d09c;margin:8px 0;padding:4px 10px;background:#f0fdf9}</style>
</head><body>${renderMarkdown(markdown)}<hr><p style="color:#64748b;font-size:8pt">${footer}</p></body></html>`;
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

  // Tier 3 lint: full-corpus integrity + deadline radar. Backup always runs (safety first); lint is reported.
  const lint = lintCorpus(docs);

  const drive = driveClient(await getAccessToken(env));
  const wikiId = await drive.ensureFolder(rootId, WIKI_FOLDER);
  if (wikiId === rootId) throw new Error('Safety violation: wiki folder resolved to S-CORP root');
  let staffId = null;

  const stamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const counts = { created: 0, updated: 0 };
  for (const d of docs) {
    let parent = wikiId;
    if (d.audience === 'staff') {
      staffId = staffId || (await drive.ensureFolder(wikiId, STAFF_FOLDER));
      parent = staffId;
    }
    const footer = `Nightly backup from the Price Point Outlet Corporate Brain (Cloudflare D1) · ${d.slug} · revision ${d.revision} · last edited ${d.updated_at} by ${d.updated_by} · backed up ${stamp}`;
    const action = d.kind === 'json'
      ? await drive.upsert(parent, `${d.slug}.json`, 'application/json', 'application/json', d.content)
      : await drive.upsert(parent, d.title, DOC_MIME, 'text/html', docHtml(d.title, d.content, footer));
    counts[action]++;
  }

  // Full restore snapshot (documents + staff roster), rotated.
  const snapId = await drive.ensureFolder(wikiId, SNAPSHOT_FOLDER);
  const day = stamp.slice(0, 10);
  const snapshot = JSON.stringify({ exportedAt: stamp, source: 'ppo-corporate-brain', documents: docs, staff }, null, 1);
  await drive.upsert(snapId, `brain-snapshot-${day}.json`, 'application/json', 'application/json', snapshot);
  const snaps = (await drive.listChildren(snapId)).filter((f) => /^brain-snapshot-\d{4}-\d{2}-\d{2}\.json$/.test(f.name)).sort((a, b) => a.name.localeCompare(b.name));
  let rotated = 0;
  while (snaps.length > SNAPSHOT_KEEP) { await drive.trash(snaps.shift().id); rotated++; }

  const summary = `lint ${lint.errors.length} errors / ${lint.warnings.length} warnings · ${docs.length} docs (${counts.created} created, ${counts.updated} updated) · snapshot ${day} (${Math.round(snapshot.length / 1024)} KB, ${rotated} rotated) · ${Math.round((Date.now() - started) / 1000)}s`;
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
        const { summary, lint } = await runBackup(env);
        await record(env, true, summary, lint);
      } catch (err) {
        await record(env, false, `FAILED: ${err.message}`);
        throw err;
      }
    })());
  }
};
