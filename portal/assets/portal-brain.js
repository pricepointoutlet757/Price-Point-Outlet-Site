import { api, t, applyI18n, toggleLang, esc, fmtDate, toast } from './portal-common.js';
import { renderMarkdown } from './markdown.js';
import { lintDocument } from './brain-lint.js';

const $ = (id) => document.getElementById(id);
const PANES = ['docPane', 'logPane', 'staffPane', 'auditPane', 'newPane'];

const state = {
  me: null,
  docs: [],          // metadata list
  full: new Map(),   // slug -> full doc (search index + cache)
  current: null,     // open doc
  editing: false,
  dirty: false,
  pendingTerm: ''
};

/* ---------------- Utilities ---------------- */
function showPane(id) {
  PANES.forEach((p) => $(p).classList.toggle('hidden', p !== id));
}
function setActiveNav(key) {
  document.querySelectorAll('.side .navbtn').forEach((b) => {
    b.setAttribute('aria-current', String(b.dataset.slug === key || b.dataset.tool === key));
  });
}
function status(msg, cls = '') {
  const el = $('docStatus');
  el.className = `status ${cls}`;
  el.textContent = msg;
}
function slugToHref(slug) { return `#doc=${encodeURIComponent(slug)}`; }
function linkBase(url) {
  // Turn wiki-relative links like "04_FINANCIALS....md#section" into in-app links.
  const m = url.match(/^(?:\.\/)?([A-Za-z0-9_-]+)\.md(#.*)?$/);
  return m ? slugToHref(m[1]) : url;
}
function render(doc) {
  if (doc.kind === 'json') {
    let pretty = doc.content;
    try { pretty = JSON.stringify(JSON.parse(doc.content), null, 2); } catch { /* show raw */ }
    return `<pre><code>${esc(pretty)}</code></pre>`;
  }
  return renderMarkdown(doc.content, { linkBase });
}
function plain(doc) {
  if (!doc._plain) {
    const div = document.createElement('div');
    div.innerHTML = render(doc);
    doc._plain = div.textContent.replace(/\s+/g, ' ');
  }
  return doc._plain;
}
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* ---------------- Navigation ---------------- */
function renderNav() {
  const btn = (d) => {
    const num = /^\d{2}_/.test(d.slug) ? d.slug.slice(0, 2) : d.kind === 'json' ? '{ }' : '•';
    return `<button class="navbtn" type="button" data-slug="${esc(d.slug)}"><span class="num">${esc(num)}</span><span>${esc(d.title)}</span></button>`;
  };
  $('navBrain').innerHTML = state.docs.filter((d) => d.audience === 'brain').map(btn).join('');
  $('navStaff').innerHTML = state.docs.filter((d) => d.audience === 'staff').map(btn).join('') ||
    `<p class="muted small" style="margin:4px 8px">${esc(t('hub_no_docs'))}</p>`;
  document.querySelectorAll('#navBrain .navbtn, #navStaff .navbtn').forEach((b) => {
    b.addEventListener('click', () => go(`doc=${encodeURIComponent(b.dataset.slug)}`));
  });
}

function go(hash) {
  if (state.dirty && !confirm(t('unsaved') + ' — OK?')) return;
  location.hash = hash;
}

async function route() {
  const h = new URLSearchParams(location.hash.slice(1));
  const tool = h.get('tool');
  const slug = h.get('doc');
  state.dirty = false;
  if (tool) return openTool(tool);
  const target = slug || (state.docs.find((d) => d.audience === 'brain') || state.docs[0] || {}).slug;
  if (target) await openDoc(target);
}

/* ---------------- Documents ---------------- */
async function loadFull(slug, force = false) {
  if (!force && state.full.has(slug)) return state.full.get(slug);
  const { doc } = await api(`brain/docs/${encodeURIComponent(slug)}`);
  state.full.set(slug, doc);
  return doc;
}

async function openDoc(slug, term = state.pendingTerm) {
  state.pendingTerm = '';
  showPane('docPane');
  setActiveNav(slug);
  try {
    const doc = await loadFull(slug);
    state.current = doc;
    setEditing(false);
    $('docTitle').textContent = doc.title;
    $('docView').innerHTML = render(doc);
    $('histPane').classList.add('hidden');
    status(`${t('revision')} ${doc.revision} · ${fmtDate(doc.updated_at)} · ${t('by')} ${doc.updated_by}`);
    if (term) highlight(term);
    else window.scrollTo({ top: 0 });
  } catch (e) {
    status(e.status === 404 ? 'Not found' : t('err_generic'), 'err');
  }
}

function setEditing(on) {
  state.editing = on;
  $('docView').classList.toggle('hidden', on);
  $('editor').classList.toggle('hidden', !on);
  $('saveBtn').classList.toggle('hidden', !on);
  $('cancelBtn').classList.toggle('hidden', !on);
  $('editBtn').classList.toggle('hidden', on);
  $('viewBtn').className = on ? 'pill outline' : 'pill';
  $('viewBtn').style.background = on ? '' : 'var(--navy)';
  $('viewBtn').style.color = on ? '' : '#fff';
  if (on) {
    $('editor').value = state.current.content;
    $('editor').focus();
  }
}

async function save() {
  const doc = state.current;
  const content = $('editor').value;
  // Tier 1 lint: instant local feedback (the server re-checks on save).
  const local = lintDocument({ slug: doc.slug, kind: doc.kind, content }, { knownSlugs: new Set(state.docs.map((d) => d.slug)) });
  if (local.errors.length) {
    const msg = local.errors.map((e) => e.msg).join(' · ');
    status(msg, 'err');
    toast(msg, true);
    return;
  }
  status(t('saving'));
  $('saveBtn').disabled = true;
  try {
    const res = await api(`brain/docs/${encodeURIComponent(doc.slug)}`, {
      method: 'PUT',
      body: { content, revision: doc.revision }
    });
    if (!res.unchanged) {
      Object.assign(doc, { content, revision: res.revision, updated_at: res.updated_at, updated_by: res.updated_by });
      delete doc._plain;
    }
    state.dirty = false;
    $('docView').innerHTML = render(doc);
    setEditing(false);
    const warns = (res.warnings || []).map((w) => w.msg);
    status(`${t('saved')} · ${t('revision')} ${doc.revision}${warns.length ? ` · ⚠ ${warns.join(' · ')}` : ''}`, 'ok');
    toast(t('saved'));
    refreshMeta();
  } catch (e) {
    if (e.status === 409) {
      status(t('conflict'), 'err');
      toast(t('conflict'), true);
    } else if (e.status === 422) {
      const lintErrs = e.data && e.data.lint ? e.data.lint.errors.map((x) => x.msg).join(' · ') : '';
      const msg = lintErrs || String(e.message).replace(/_/g, ' ');
      status(msg, 'err');
      toast(msg, true);
    } else {
      status(t('err_generic'), 'err');
    }
  } finally {
    $('saveBtn').disabled = false;
  }
}

async function showHistory() {
  const pane = $('histPane');
  if (!pane.classList.contains('hidden')) { pane.classList.add('hidden'); return; }
  const { revisions } = await api(`brain/docs/${encodeURIComponent(state.current.slug)}/revisions`);
  $('histTable').innerHTML = `<thead><tr><th>${esc(t('revision'))}</th><th>${esc(t('updated'))}</th><th>${esc(t('by'))}</th><th></th></tr></thead><tbody>${
    revisions.length ? revisions.map((r) => `<tr><td>${r.revision}</td><td>${esc(fmtDate(r.updated_at))}</td><td>${esc(r.updated_by)}</td>
      <td><button class="pill outline" type="button" data-rev="${r.id}">${esc(t('restore'))}</button></td></tr>`).join('')
      : `<tr><td colspan="4" class="muted">—</td></tr>`
  }</tbody>`;
  pane.classList.remove('hidden');
  pane.querySelectorAll('[data-rev]').forEach((b) => b.addEventListener('click', async () => {
    const { revision } = await api(`brain/revisions/${b.dataset.rev}`);
    setEditing(true);
    $('editor').value = revision.content;
    state.dirty = true;
    status(`${t('unsaved')} (${t('revision')} ${revision.revision})`, 'err');
  }));
}

/* ---------------- Search ---------------- */
async function buildIndex() {
  const { docs } = await api('brain/export');
  docs.forEach((d) => state.full.set(d.slug, d));
}

function search(term) {
  const out = $('searchResults');
  if (term.length < 2) { out.innerHTML = ''; return; }
  const lc = term.toLowerCase();
  const re = new RegExp(reEsc(term), 'gi');
  const hits = [];
  for (const d of state.full.values()) {
    const text = plain(d);
    const low = text.toLowerCase();
    let i = low.indexOf(lc);
    if (i < 0 && !d.title.toLowerCase().includes(lc)) continue;
    let n = 0;
    const first = i;
    while (i >= 0) { n++; i = low.indexOf(lc, i + 1); }
    const snip = first >= 0 ? text.slice(Math.max(0, first - 50), first + term.length + 70) : d.title;
    hits.push({ d, n: Math.max(n, 1), snip });
  }
  hits.sort((a, b) => b.n - a.n);
  const total = hits.reduce((a, h) => a + h.n, 0);
  out.innerHTML = hits.length
    ? `<div class="small muted" style="margin:4px 6px">${esc(t('search_count').replace('{n}', total).replace('{d}', hits.length))}</div>` +
      hits.map((h) => `<button class="res" type="button" data-slug="${esc(h.d.slug)}"><b>${esc(h.d.title)} (${h.n})</b>…${esc(h.snip).replace(re, (m) => `<mark>${m}</mark>`)}…</button>`).join('')
    : `<div class="small muted" style="margin:4px 6px">${esc(t('search_none'))}</div>`;
  out.querySelectorAll('.res').forEach((b) => b.addEventListener('click', () => {
    state.pendingTerm = term;
    const target = `doc=${encodeURIComponent(b.dataset.slug)}`;
    if (location.hash.slice(1) === target) openDoc(b.dataset.slug, term);
    else go(target);
  }));
}

function highlight(term) {
  const view = $('docView');
  const re = new RegExp(reEsc(term), 'gi');
  const walker = document.createTreeWalker(view, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) { re.lastIndex = 0; if (re.test(walker.currentNode.nodeValue)) nodes.push(walker.currentNode); }
  nodes.forEach((n) => {
    const span = document.createElement('span');
    span.innerHTML = esc(n.nodeValue).replace(new RegExp(reEsc(esc(term)), 'gi'), (m) => `<mark>${m}</mark>`);
    n.replaceWith(span);
  });
  const first = view.querySelector('mark');
  if (first) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

/* ---------------- Tools ---------------- */
async function openTool(tool) {
  setActiveNav(tool);
  if (tool === 'log') {
    showPane('logPane');
    const f = $('logForm');
    if (!f.date.value) f.date.value = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
    try {
      const log = await loadFull('07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG');
      const cats = [...new Set([...log.content.matchAll(/^\|\s*\*\*`\d{4}-\d{2}-\d{2}`[^|]*\|\s*([^|]+?)\s*\|/gm)].map((m) => m[1]))];
      $('catList').innerHTML = cats.map((c) => `<option value="${esc(c)}"></option>`).join('');
    } catch { /* optional */ }
  } else if (tool === 'staff') {
    showPane('staffPane');
    await loadStaff();
  } else if (tool === 'audit') {
    showPane('auditPane');
    const [{ runs }, { entries }, { report }] = await Promise.all([api('brain/backups'), api('brain/audit'), api('brain/lint')]);
    $('lintSummary').textContent = `${report.errors.length} ${t('lint_errors')} · ${report.warnings.length} ${t('lint_warnings')}`;
    $('lintSummary').className = `status ${report.errors.length ? 'err' : 'ok'}`;
    const badge = (st) => ({ OVERDUE: '❌', WARN: '⚠️', DONE: '✅', OK: '🟢' }[st] || st);
    $('radarTable').innerHTML = `<thead><tr><th>${esc(t('radar_item'))}</th><th>${esc(t('radar_due'))}</th><th>${esc(t('radar_left'))}</th><th></th></tr></thead><tbody>${
      report.radar.map((r) => `<tr><td>${esc(r.title)}</td><td>${esc(r.due)}</td><td>${r.state === 'DONE' ? '—' : r.left}</td><td>${badge(r.state)}</td></tr>`).join('')}</tbody>`;
    const issues = [...report.errors.map((x) => ({ ...x, sev: '❌' })), ...report.warnings.map((x) => ({ ...x, sev: '⚠️' }))];
    $('lintTable').innerHTML = issues.length ? `<thead><tr><th></th><th>Doc</th><th>Rule</th><th>Detail</th></tr></thead><tbody>${
      issues.map((x) => `<tr><td>${x.sev}</td><td class="small">${esc(x.slug)}</td><td class="small">${esc(x.rule)}</td><td class="small">${esc(x.msg)}</td></tr>`).join('')}</tbody>` : '';
    $('backupTable').innerHTML = `<thead><tr><th>${esc(t('updated'))}</th><th>OK</th><th>Summary</th></tr></thead><tbody>${
      runs.length ? runs.map((r) => `<tr><td>${esc(fmtDate(r.at))}</td><td>${r.ok ? (r.lint_errors ? '⚠️' : '✅') : '❌'}</td><td class="small">${esc(r.summary)}</td></tr>`).join('')
        : `<tr><td colspan="3" class="muted">${esc(t('backup_none'))}</td></tr>`}</tbody>`;
    $('auditTable').innerHTML = `<thead><tr><th>${esc(t('updated'))}</th><th>${esc(t('by'))}</th><th>Action</th><th>Target</th></tr></thead><tbody>${
      entries.map((r) => `<tr><td>${esc(fmtDate(r.at))}</td><td class="small">${esc(r.email)}</td><td>${esc(r.action)}</td><td class="small">${esc(r.target)}</td></tr>`).join('') ||
      '<tr><td colspan="4" class="muted">—</td></tr>'}</tbody>`;
  } else if (tool === 'new') {
    showPane('newPane');
  }
}

async function loadStaff() {
  const { staff } = await api('brain/staff');
  $('staffTable').innerHTML = `<thead><tr><th>${esc(t('staff_email'))}</th><th>${esc(t('staff_name'))}</th><th></th><th></th></tr></thead><tbody>${
    staff.length ? staff.map((s) => `<tr><td>${esc(s.email)}</td><td>${esc(s.name)}</td>
      <td>${s.active ? `<span class="badge staff">${esc(t('staff_active'))}</span>` : `<span class="muted small">${esc(t('staff_revoked'))}</span>`}</td>
      <td>${s.active ? `<button class="pill outline" type="button" data-revoke="${esc(s.email)}">${esc(t('staff_revoke'))}</button>` : ''}</td></tr>`).join('')
      : `<tr><td colspan="4" class="muted">${esc(t('staff_none'))}</td></tr>`}</tbody>`;
  $('staffTable').querySelectorAll('[data-revoke]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(`${t('staff_revoke')}: ${b.dataset.revoke}?`)) return;
    await api(`brain/staff/${encodeURIComponent(b.dataset.revoke)}`, { method: 'DELETE' });
    loadStaff();
  }));
}

async function refreshMeta() {
  state.docs = (await api('brain/docs')).docs || [];
  renderNav();
  setActiveNav(state.current ? state.current.slug : '');
}

function renderWho() {
  if (!state.me) return;
  $('who').innerHTML = `${esc(state.me.email)} · <span class="badge admin">${esc(t('role_admin'))}</span>`;
}

/* ---------------- Init ---------------- */
async function init() {
  applyI18n();
  $('langBtn').addEventListener('click', () => toggleLang(() => { renderWho(); renderNav(); route(); }));
  $('editBtn').addEventListener('click', () => setEditing(true));
  $('viewBtn').addEventListener('click', () => {
    if (state.editing && state.dirty && !confirm(t('unsaved') + ' — OK?')) return;
    state.dirty = false;
    setEditing(false);
  });
  $('cancelBtn').addEventListener('click', () => { state.dirty = false; setEditing(false); status(''); });
  $('saveBtn').addEventListener('click', save);
  $('histBtn').addEventListener('click', showHistory);
  $('editor').addEventListener('input', () => { state.dirty = true; status(t('unsaved'), 'err'); });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && state.editing) { e.preventDefault(); save(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('searchBox').focus(); }
  });
  window.addEventListener('beforeunload', (e) => { if (state.dirty) { e.preventDefault(); e.returnValue = ''; } });
  document.querySelectorAll('#navTools .navbtn').forEach((b) => b.addEventListener('click', () => go(`tool=${b.dataset.tool}`)));
  let timer;
  $('searchBox').addEventListener('input', (e) => { clearTimeout(timer); timer = setTimeout(() => search(e.target.value.trim()), 120); });

  $('logForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      await api('brain/log', { method: 'POST', body: { date: f.date.value, category: f.category.value, event: f.event.value, evidence: f.evidence.value } });
      state.full.delete('07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG');
      state.full.delete('canonical-facts');
      f.event.value = '';
      f.evidence.value = '';
      toast(t('log_done'));
      refreshMeta();
    } catch (err) {
      toast(String(err.message).replace(/_/g, ' '), true);
    }
  });

  $('staffForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      await api('brain/staff', { method: 'POST', body: { email: f.email.value, name: f.name.value } });
      f.reset();
      loadStaff();
    } catch (err) { toast(String(err.message).replace(/_/g, ' '), true); }
  });

  $('newForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      const { slug } = await api('brain/docs', { method: 'POST', body: { slug: f.slug.value, title: f.title.value, audience: f.audience.value, kind: f.kind.value } });
      f.reset();
      await refreshMeta();
      go(`doc=${encodeURIComponent(slug)}`);
    } catch (err) { toast(String(err.message).replace(/_/g, ' '), true); }
  });

  try {
    state.me = await api('me');
    renderWho();
    await refreshMeta();
    await buildIndex();
    window.addEventListener('hashchange', route);
    await route();
  } catch {
    $('main').innerHTML = `<p class="status err">${esc(t('err_generic'))}</p>`;
  }
}

init();
