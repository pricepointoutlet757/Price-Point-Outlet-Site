/**
 * Employee Portal & Corporate Brain API (/api/portal/*)
 * Auth is enforced by ./_middleware.js (context.data.portalUser).
 *
 * Staff + admin:
 *   GET  /api/portal/me
 *   GET  /api/portal/staff/docs
 *   GET  /api/portal/staff/docs/:slug
 * Admin only (/api/portal/brain/*):
 *   GET  /brain/export                    all documents, todos, and decisions (search index)
 *   GET  /brain/docs                      list all documents (metadata)
 *   GET  /brain/todos | POST /brain/todos | PUT /brain/todos/:id | DELETE /brain/todos/:id
 *   GET  /brain/decisions | POST /brain/decisions | PUT /brain/decisions/:id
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
    const { results: docs } = await db.prepare(
      'SELECT slug, title, kind, audience, sort_order, content, revision, updated_at, updated_by FROM documents ORDER BY audience, sort_order, title'
    ).all();
    let todos = [];
    let decisions = [];
    try { todos = (await db.prepare('SELECT * FROM todos ORDER BY id').all()).results || []; } catch { /* pre-migration */ }
    try { decisions = (await db.prepare('SELECT * FROM decisions ORDER BY date DESC, id DESC').all()).results || []; } catch { /* pre-migration */ }
    return json({ ok: true, docs, todos, decisions });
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
