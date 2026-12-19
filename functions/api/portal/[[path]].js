/**
 * Employee Portal & Corporate Brain API (/api/portal/*)
 * Auth is enforced by ./_middleware.js (context.data.portalUser).
 *
 * Staff + admin:
 *   GET  /api/portal/me
 *   GET  /api/portal/staff/docs
 *   GET  /api/portal/staff/docs/:slug
 * Admin only (/api/portal/brain/*):
 *   GET  /brain/export                    all documents with content (search index)
 *   GET  /brain/docs                      list all documents (metadata)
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

  if (seg[0] !== 'brain') return fail(404, 'not_found');
  if (user.role !== 'admin') return fail(403, 'admin_only');

  // ---------- Admin: full export (search index, local pull, backup parity) ----------
  if (route === 'brain/export' && method === 'GET') {
    const { results } = await db.prepare(
      'SELECT slug, title, kind, audience, sort_order, content, revision, updated_at, updated_by FROM documents ORDER BY audience, sort_order, title'
    ).all();
    return json({ ok: true, docs: results });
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
    const date = String(body?.date || todayEastern()).trim();
    const category = cell(body?.category);
    const event = cell(body?.event);
    const evidence = cell(body?.evidence) || 'Internal Operational Record';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(400, 'invalid_date');
    if (!category || !event) return fail(400, 'category_and_event_required');
    const hit = scanForbidden(`${category} ${event} ${evidence}`);
    if (hit) return fail(422, `blocked_sensitive_data: ${hit}`);

    const logDoc = await getDoc(db, ACTIVITY_DOC);
    if (!logDoc) return fail(404, 'activity_log_missing');
    const endIdx = logDoc.content.indexOf(END_MARKER);
    if (endIdx < 0) return fail(422, 'activity_log_marker_missing');

    const newest = parseActivityLog(logDoc.content).newest;
    if (newest && date < newest) return fail(422, 'chronological_guard', { newest });

    const row = `| **\`${date}\`** | ${category} | ${event} | ${evidence} |`;
    const before = logDoc.content.slice(0, endIdx).replace(/[ \t]*$/, '');
    const updated = `${before.endsWith('\n') ? before : `${before}\n`}${row}\n${logDoc.content.slice(endIdx)}`;
    const saved = await saveDocument(db, logDoc, updated, user.email);
    if (!saved) return fail(409, 'stale_revision_retry');

    const facts = await getDoc(db, FACTS_DOC);
    if (facts) {
      try {
        const obj = JSON.parse(facts.content);
        const prev = String(obj.lastVerified || '').slice(0, 10);
        if (!prev || prev < date) {
          obj.lastVerified = date;
          await saveDocument(db, facts, `${JSON.stringify(obj, null, 2)}\n`, user.email);
        }
      } catch { /* facts JSON invalid: leave untouched */ }
    }
    await audit(db, user.email, 'log.append', `${date} ${category}`);
    return json({ ok: true, row, revision: saved.revision });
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

  if (route === 'brain/audit' && method === 'GET') {
    const { results } = await db.prepare('SELECT at, email, action, target FROM audit_log ORDER BY id DESC LIMIT 100').all();
    return json({ ok: true, entries: results });
  }

  if (route === 'brain/lint' && method === 'GET') {
    const { results } = await db.prepare('SELECT slug, kind, content FROM documents').all();
    return json({ ok: true, report: lintCorpus(results) });
  }

  if (route === 'brain/backups' && method === 'GET') {
    const { results } = await db.prepare('SELECT at, ok, summary, lint_errors, lint_warnings, report FROM backup_runs ORDER BY id DESC LIMIT 20').all();
    return json({ ok: true, runs: results });
  }

  return fail(404, 'not_found');
}
