import { api, t, applyI18n, toggleLang, esc, fmtDate, toast } from './portal-common.js';
import { renderMarkdown } from './markdown.js';
import { lintDocument } from './brain-lint.js';
import { DRIVE_INDEX_SLUG, buildDriveLinkIndex, autoLinkDriveHtml, linkifyEvidenceText } from './drive-links.js';

const $ = (id) => document.getElementById(id);
const PANES = ['overviewPane', 'docPane', 'tasksPane', 'hiresPane', 'decisionsPane', 'contactsPane', 'accountsPane', 'inboxPane', 'metricsPane', 'logPane', 'staffPane', 'auditPane', 'newPane'];

const state = {
  me: null,
  docs: [],          // metadata list
  full: new Map(),   // slug -> full doc (search index + cache)
  todos: [],
  decisions: [],
  contacts: [],
  accounts: [],
  driveIndex: null,
  taskFilter: 'ACTIVE',
  conFilter: 'ALL',
  accFilter: 'ALL',
  inbFilter: 'PENDING',
  inboxItems: [],
  calMonth: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date()).slice(0, 7),
  calView: 'MONTH',
  calData: null,
  focusItemId: '',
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
  const html = renderMarkdown(doc.content, { linkBase });
  return state.driveIndex ? autoLinkDriveHtml(html, state.driveIndex) : html;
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
  const brainDocs = state.docs.filter((d) => d.audience === 'brain');
  const staffDocs = state.docs.filter((d) => d.audience === 'staff');
  $('wikiCount').textContent = String(brainDocs.length);
  $('staffCount').textContent = String(staffDocs.length);
  $('navBrain').innerHTML = brainDocs.map(btn).join('');
  $('navStaff').innerHTML = staffDocs.map(btn).join('') ||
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
  if (slug) return openDoc(slug);
  return openTool('overview');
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
    if (doc.audience === 'staff') $('staffGroup').open = true;
    else if (location.hash.includes('doc=')) $('wikiGroup').open = true;
    setEditing(false);
    $('docTitle').textContent = doc.title;
    $('docView').innerHTML = render(doc);
    if (doc.kind !== 'json') injectToc($('docView'));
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
    if (doc.kind !== 'json') injectToc($('docView'));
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
  const { docs, todos = [], decisions = [], contacts = [], accounts = [] } = await api('brain/export');
  docs.forEach((d) => state.full.set(d.slug, d));
  const ch06 = state.full.get(DRIVE_INDEX_SLUG);
  state.driveIndex = ch06 ? buildDriveLinkIndex(ch06.content) : null;
  state.todos = todos;
  state.decisions = decisions;
  state.contacts = contacts;
  state.accounts = accounts;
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
    hits.push({ kind: 'doc', slug: d.slug, title: d.title, n: Math.max(n, 1), snip });
  }
  for (const x of state.todos) {
    const blob = `${x.id} ${x.title} ${x.domain} ${x.status} ${x.notes} ${x.evidence} ${x.decision_id}`;
    const idx = blob.toLowerCase().indexOf(lc);
    if (idx < 0) continue;
    hits.push({ kind: 'todo', id: x.id, title: `✅ ${x.id}: ${x.title}`, n: 1, snip: blob.slice(Math.max(0, idx - 35), idx + term.length + 70) });
  }
  for (const x of state.decisions) {
    const blob = `${x.id} ${x.title} ${x.rationale} ${x.options_considered} ${x.evidence}`;
    const idx = blob.toLowerCase().indexOf(lc);
    if (idx < 0) continue;
    hits.push({ kind: 'decision', id: x.id, title: `🧭 ${x.id}: ${x.title}`, n: 1, snip: blob.slice(Math.max(0, idx - 35), idx + term.length + 70) });
  }
  for (const x of state.contacts) {
    const blob = `${x.id} ${x.name} ${x.organization} ${x.category} ${x.email} ${x.phone} ${x.notes}`;
    const idx = blob.toLowerCase().indexOf(lc);
    if (idx < 0) continue;
    hits.push({ kind: 'contact', id: x.id, title: `📇 ${x.name}${x.organization ? ` (${x.organization})` : ''}`, n: 1, snip: blob.slice(Math.max(0, idx - 35), idx + term.length + 70) });
  }
  for (const x of state.accounts) {
    const blob = `${x.id} ${x.service} ${x.category} ${x.login_identifier} ${x.mfa_holder} ${x.notes}`;
    const idx = blob.toLowerCase().indexOf(lc);
    if (idx < 0) continue;
    hits.push({ kind: 'account', id: x.id, title: `🔑 ${x.service}`, n: 1, snip: blob.slice(Math.max(0, idx - 35), idx + term.length + 70) });
  }
  hits.sort((a, b) => b.n - a.n);
  const total = hits.reduce((a, h) => a + h.n, 0);
  out.innerHTML = hits.length
    ? `<div class="small muted" style="margin:4px 6px">${esc(t('search_count').replace('{n}', total).replace('{d}', hits.length))}</div>` +
      hits.map((h) => `<button class="res" type="button" data-kind="${h.kind}" data-target="${esc(h.slug || h.id)}"><b>${esc(h.title)} (${h.n})</b>…${esc(h.snip).replace(re, (m) => `<mark>${m}</mark>`)}…</button>`).join('')
    : `<div class="small muted" style="margin:4px 6px">${esc(t('search_none'))}</div>`;
  out.querySelectorAll('.res').forEach((b) => b.addEventListener('click', () => {
    closeCmdPalette();
    const k = b.dataset.kind;
    if (k === 'todo' || k === 'decision' || k === 'contact' || k === 'account') {
      const toolMap = { todo: 'tasks', decision: 'decisions', contact: 'contacts', account: 'accounts' };
      const toolName = toolMap[k];
      if (k === 'todo') state.taskFilter = 'ALL';
      if (k === 'contact') state.conFilter = 'ALL';
      if (k === 'account') state.accFilter = 'ALL';
      state.focusItemId = b.dataset.target;
      const targetHash = `tool=${toolName}`;
      if (location.hash.slice(1) === targetHash) openTool(toolName);
      else go(targetHash);
      return;
    }
    state.pendingTerm = term;
    const target = `doc=${encodeURIComponent(b.dataset.target)}`;
    if (location.hash.slice(1) === target) openDoc(b.dataset.target, term);
    else go(target);
  }));
}

function focusCard() {
  if (!state.focusItemId) return;
  const id = state.focusItemId;
  state.focusItemId = '';
  const el = document.querySelector(`.item-card[data-item-id="${CSS.escape(id)}"]`);
  if (!el) return;
  if (el.tagName === 'DETAILS') el.open = true;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.add('item-focus');
  setTimeout(() => el.classList.remove('item-focus'), 2600);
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
async function loadTasks() {
  const { todos } = await api('brain/todos');
  state.todos = todos || [];
  renderTasks();
}

function renderTasks() {
  const f = state.taskFilter;
  document.querySelectorAll('#taskFilters .chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === f)));
  const activeCount = state.todos.filter((x) => x.status !== 'DONE').length;
  $('tasksSummary').textContent = `${activeCount} active · ${state.todos.length} total`;
  const list = state.todos.filter((x) => {
    if (f === 'ALL') return true;
    if (f === 'ACTIVE') return x.status !== 'DONE';
    if (f === 'HIGH') return x.priority === 'HIGH' && x.status !== 'DONE';
    return x.status === f;
  });
  const box = $('tasksList');
  if (!list.length) { box.innerHTML = `<p class="muted">${esc(t('tasks_empty'))}</p>`; return; }
  const chev = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
  box.innerHTML = list.map((x) => {
    const shortTitle = String(x.title || '').split(':')[0].trim() || x.title;
    return `<details class="item-card row-card" data-item-id="${esc(x.id)}">
    <summary>
      ${chev}
      <span class="status-dot p-${esc(x.priority)}" title="${esc(x.priority)} priority"></span>
      <span class="item-id">${esc(x.id)}</span>
      <span class="row-title" title="${esc(x.title)}">${esc(shortTitle)}</span>
      <span class="badge s-${esc(x.status)}">${esc(x.status)}</span>
      ${x.due_date ? `<span class="due-pill">${esc(x.due_date)}</span>` : ''}
    </summary>
    <div class="row-body">
      <div class="item-head">
        <span class="badge p-${esc(x.priority)}">${esc(x.priority)}</span>
        ${x.domain ? `<span class="badge brain">${esc(x.domain)}</span>` : ''}
        ${x.decision_id ? `<span class="badge brain">${esc(x.decision_id)}</span>` : ''}
        <span class="small muted" style="margin-left:auto">${esc(x.owner)}</span>
      </div>
      <div style="font-size:14px;font-weight:700;line-height:1.45">${esc(x.title)}</div>
      ${x.notes ? `<div class="small" style="color:var(--ink-soft);line-height:1.5">${esc(x.notes)}</div>` : ''}
      ${x.evidence ? `<div class="small muted">Ref: ${linkifyEvidenceText(x.evidence, state.driveIndex)}</div>` : ''}
      <div class="item-actions">
        <button class="pill outline" type="button" data-edit-task="${esc(x.id)}">${esc(t('tasks_edit'))}</button>
        ${x.status !== 'DONE'
          ? `<button class="pill mint" type="button" data-done-task="${esc(x.id)}">${esc(t('tasks_done_log'))}</button>`
          : `<button class="pill outline" type="button" data-reopen-task="${esc(x.id)}">${esc(t('tasks_reopen'))}</button>`}
      </div>
    </div>
  </details>`;
  }).join('');
  box.querySelectorAll('[data-edit-task]').forEach((b) => b.addEventListener('click', () => openTaskForm(state.todos.find((x) => x.id === b.dataset.editTask))));
  box.querySelectorAll('[data-done-task]').forEach((b) => b.addEventListener('click', async () => {
    const id = b.dataset.doneTask;
    b.disabled = true;
    try {
      await api(`brain/todos/${encodeURIComponent(id)}`, { method: 'PUT', body: { status: 'DONE', logToCh07: true } });
      state.full.delete('07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG');
      state.full.delete('canonical-facts');
      toast(t('tasks_logged'));
      await loadTasks();
    } catch (err) { toast(String(err.message).replace(/_/g, ' '), true); b.disabled = false; }
  }));
  box.querySelectorAll('[data-reopen-task]').forEach((b) => b.addEventListener('click', async () => {
    await api(`brain/todos/${encodeURIComponent(b.dataset.reopenTask)}`, { method: 'PUT', body: { status: 'OPEN' } });
    await loadTasks();
  }));
  focusCard();
}

function openTaskForm(item = null, prefillDecision = '') {
  const f = $('taskForm');
  f.reset();
  f.editId.value = item ? item.id : '';
  f.title.value = item ? item.title : '';
  f.domain.value = item ? item.domain : '';
  f.owner.value = item ? item.owner : 'Amanda Fekete';
  f.priority.value = item ? item.priority : 'MEDIUM';
  f.status.value = item ? item.status : 'OPEN';
  f.due_date.value = item ? item.due_date : '';
  f.decision_id.value = item ? item.decision_id : prefillDecision;
  f.evidence.value = item ? item.evidence : '';
  f.notes.value = item ? item.notes : '';
  f.classList.remove('hidden');
  f.title.focus();
}

async function loadDecisions() {
  const { decisions } = await api('brain/decisions');
  state.decisions = decisions || [];
  renderDecisions();
}

function renderDecisions() {
  $('decSummary').textContent = `${state.decisions.length} recorded`;
  const box = $('decList');
  if (!state.decisions.length) { box.innerHTML = `<p class="muted">${esc(t('dec_empty'))}</p>`; return; }
  const chev = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
  box.innerHTML = state.decisions.map((d) => {
    const linked = state.todos.filter((x) => x.decision_id === d.id);
    return `<details class="item-card row-card" data-item-id="${esc(d.id)}">
      <summary>
        ${chev}
        <span class="status-dot s-${esc(d.status)}"></span>
        <span class="item-id">${esc(d.id)}</span>
        <span class="row-title" title="${esc(d.title)}">${esc(d.title)}</span>
        <span class="badge s-${esc(d.status)}">${esc(d.status)}</span>
        <span class="due-pill">${esc(d.date)}</span>
      </summary>
      <div class="row-body">
        <div class="item-head">
          <span class="small muted">${esc(d.decided_by)}</span>
          ${d.review_date ? `<span class="due-pill" style="margin-left:auto">${esc(t('dec_review'))}: ${esc(d.review_date)}</span>` : ''}
        </div>
        <div style="font-size:14px;font-weight:700;line-height:1.45">${esc(d.title)}</div>
        ${d.options_considered ? `<div class="small"><b>${esc(t('dec_options'))}:</b> ${esc(d.options_considered)}</div>` : ''}
        ${d.rationale ? `<div class="small"><b>${esc(t('dec_rationale'))}:</b> ${esc(d.rationale)}</div>` : ''}
        ${d.evidence ? `<div class="small muted">Ref: ${linkifyEvidenceText(d.evidence, state.driveIndex)}</div>` : ''}
        ${linked.length ? `<div class="small muted">Tasks: ${linked.map((x) => `${x.id} (${x.status})`).join(' · ')}</div>` : ''}
        <div class="item-actions">
          <button class="pill outline" type="button" data-edit-dec="${esc(d.id)}">${esc(t('tasks_edit'))}</button>
          <button class="pill mint" type="button" data-link-task="${esc(d.id)}">${esc(t('dec_make_task'))}</button>
        </div>
      </div>
    </details>`;
  }).join('');
  box.querySelectorAll('[data-edit-dec]').forEach((b) => b.addEventListener('click', () => openDecForm(state.decisions.find((d) => d.id === b.dataset.editDec))));
  box.querySelectorAll('[data-link-task]').forEach((b) => b.addEventListener('click', async () => {
    const decId = b.dataset.linkTask;
    location.hash = 'tool=tasks';
    await openTool('tasks');
    openTaskForm(null, decId);
  }));
  focusCard();
}

function openDecForm(item = null) {
  const f = $('decForm');
  f.reset();
  f.editId.value = item ? item.id : '';
  f.title.value = item ? item.title : '';
  f.date.value = item ? item.date : new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
  f.status.value = item ? item.status : 'ACTIVE';
  f.decided_by.value = item ? item.decided_by : 'Amanda Fekete';
  f.review_date.value = item ? item.review_date : '';
  f.options_considered.value = item ? item.options_considered : '';
  f.rationale.value = item ? item.rationale : '';
  f.evidence.value = item ? item.evidence : '';
  $('decLogWrap').classList.toggle('hidden', Boolean(item));
  f.classList.remove('hidden');
  f.title.focus();
}

async function loadContacts() {
  const { contacts } = await api('brain/contacts');
  state.contacts = contacts || [];
  renderContacts();
}

function renderContacts() {
  const cats = ['ALL', ...new Set(state.contacts.map((c) => c.category).filter(Boolean))];
  $('conFilters').innerHTML = cats.map((c) =>
    `<button class="chip" type="button" data-con-filter="${esc(c)}" aria-pressed="${String(state.conFilter === c)}">${esc(c === 'ALL' ? t('tasks_all') : c)}</button>`
  ).join('');
  $('conFilters').querySelectorAll('[data-con-filter]').forEach((b) => b.addEventListener('click', () => { state.conFilter = b.dataset.conFilter; renderContacts(); }));
  $('conSummary').textContent = `${state.contacts.filter((c) => c.status === 'ACTIVE').length} active · ${state.contacts.length} total`;
  const list = state.contacts.filter((c) => state.conFilter === 'ALL' || c.category === state.conFilter);
  const box = $('conList');
  if (!list.length) { box.innerHTML = `<p class="muted">${esc(t('con_empty'))}</p>`; return; }
  box.innerHTML = list.map((c) => `<article class="item-card" data-item-id="${esc(c.id)}">
    <div class="item-head">
      <span class="item-id">${esc(c.id)}</span>
      <span class="badge brain">${esc(c.category)}</span>
      <span class="badge s-${esc(c.status === 'ACTIVE' ? 'ACTIVE' : 'SHELVED')}">${esc(c.status)}</span>
      ${c.last_contact ? `<span class="small muted" style="margin-left:auto">📅 ${esc(c.last_contact)}</span>` : ''}
    </div>
    <strong>${esc(c.name)}${c.organization ? ` — ${esc(c.organization)}` : ''}</strong>
    <div class="small">${[c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : '', c.phone ? esc(c.phone) : '', c.address ? esc(c.address) : ''].filter(Boolean).join(' · ')}</div>
    ${c.notes ? `<div class="small muted">${esc(c.notes)}</div>` : ''}
    <div class="item-actions"><button class="pill outline" type="button" data-edit-con="${esc(c.id)}">${esc(t('tasks_edit'))}</button></div>
  </article>`).join('');
  box.querySelectorAll('[data-edit-con]').forEach((b) => b.addEventListener('click', () => openConForm(state.contacts.find((c) => c.id === b.dataset.editCon))));
  focusCard();
}

function openConForm(item = null) {
  const f = $('conForm');
  f.reset();
  f.editId.value = item ? item.id : '';
  f.name.value = item ? item.name : '';
  f.organization.value = item ? item.organization : '';
  f.category.value = item ? item.category : 'Other';
  f.status.value = item ? item.status : 'ACTIVE';
  f.email.value = item ? item.email : '';
  f.phone.value = item ? item.phone : '';
  f.address.value = item ? item.address : '';
  f.last_contact.value = item ? item.last_contact : '';
  f.notes.value = item ? item.notes : '';
  f.classList.remove('hidden');
  f.name.focus();
}

async function loadAccounts() {
  const { accounts } = await api('brain/accounts');
  state.accounts = accounts || [];
  renderAccounts();
}

const ACC_ORDER = [
  ['Banking & Accounting', '🏦'],
  ['Facilities & Utilities', '🏢'],
  ['Insurance', '🛡️'],
  ['State & Local Compliance', '🏛️'],
  ['B2G & Federal Procurement', '🇺🇸'],
  ['Cloud, Web & Devices', '☁️'],
  ['Marketing & Social', '📣'],
  ['Other', '📁']
];

function renderAccounts() {
  const presentCats = new Set(state.accounts.map((a) => a.category || 'Other'));
  const orderedCats = [...ACC_ORDER.map(([c]) => c).filter((c) => presentCats.has(c)), ...[...presentCats].filter((c) => !ACC_ORDER.some(([k]) => k === c))];
  const chips = ['ALL', ...orderedCats];
  $('accFilters').innerHTML = chips.map((c) => {
    const count = c === 'ALL' ? state.accounts.length : state.accounts.filter((a) => (a.category || 'Other') === c).length;
    return `<button class="chip" type="button" data-acc-filter="${esc(c)}" aria-pressed="${String(state.accFilter === c)}">${esc(c === 'ALL' ? t('tasks_all') : c)} (${count})</button>`;
  }).join('');
  $('accFilters').querySelectorAll('[data-acc-filter]').forEach((b) => b.addEventListener('click', () => { state.accFilter = b.dataset.accFilter; renderAccounts(); }));

  $('accSummary').textContent = `${state.accounts.length} services · ${orderedCats.length} categories`;
  const box = $('accList');
  if (!state.accounts.length) { box.innerHTML = `<p class="muted">${esc(t('acc_empty'))}</p>`; return; }

  const catsToShow = state.accFilter === 'ALL' ? orderedCats : [state.accFilter];
  const card = (a) => `<article class="item-card" data-item-id="${esc(a.id)}">
    <div class="item-head">
      <span class="item-id">${esc(a.id)}</span>
      <strong>${a.url ? `<a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.service)} ↗</a>` : esc(a.service)}</strong>
      ${a.mfa_holder ? `<span class="badge admin" style="margin-left:auto">2FA: ${esc(a.mfa_holder)}</span>` : ''}
    </div>
    <div class="acc-meta">
      <div><span class="muted">Login / ID:</span> ${a.login_identifier ? `<code>${esc(a.login_identifier)}</code>` : '—'}</div>
      <div><span class="muted">Recovery:</span> ${esc(a.recovery_method || '—')}</div>
    </div>
    ${a.notes ? `<div class="small muted">${esc(a.notes)}</div>` : ''}
    <div class="item-actions"><button class="pill outline" type="button" data-edit-acc="${esc(a.id)}">${esc(t('tasks_edit'))}</button></div>
  </article>`;

  box.innerHTML = catsToShow.map((cat) => {
    const items = state.accounts.filter((a) => (a.category || 'Other') === cat);
    if (!items.length) return '';
    const icon = (ACC_ORDER.find(([k]) => k === cat) || [, '📁'])[1];
    return `<div class="acc-group"><div class="acc-group-head"><span>${icon}</span><span>${esc(cat)}</span><span class="badge brain">${items.length}</span></div>${items.map(card).join('')}</div>`;
  }).join('');
  box.querySelectorAll('[data-edit-acc]').forEach((b) => b.addEventListener('click', () => openAccForm(state.accounts.find((a) => a.id === b.dataset.editAcc))));
  focusCard();
}

function openAccForm(item = null) {
  const f = $('accForm');
  f.reset();
  f.editId.value = item ? item.id : '';
  f.service.value = item ? item.service : '';
  f.category.value = item ? item.category : 'Banking & Accounting';
  f.login_identifier.value = item ? item.login_identifier : '';
  f.mfa_holder.value = item ? item.mfa_holder : 'Amanda Fekete';
  f.recovery_method.value = item ? item.recovery_method : '';
  f.url.value = item ? item.url : '';
  f.notes.value = item ? item.notes : '';
  f.classList.remove('hidden');
  f.service.focus();
}

function decodeHtmlEntities(str) {
  const ta = document.createElement('textarea');
  ta.innerHTML = String(str || '');
  return ta.value;
}

function formatSender(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/^"?([^"<]+?)"?\s*<([^>]+)>$/);
  if (m) return `<strong>${esc(m[1].trim())}</strong> <span class="muted">&lt;${esc(m[2].trim())}&gt;</span>`;
  return `<strong>${esc(s)}</strong>`;
}

async function loadInbox() {
  const { items } = await api('brain/inbox');
  state.inboxItems = items || [];
  renderInbox();
  refreshBadges();
}

function renderInbox() {
  const items = state.inboxItems;
  const counts = {
    PENDING: items.filter((x) => x.status === 'PENDING').length,
    ALL: items.length,
    APPROVED: items.filter((x) => x.status === 'APPROVED').length,
    DISMISSED: items.filter((x) => x.status === 'DISMISSED').length
  };
  $('inbSummary').textContent = `${counts.PENDING} pending · ${counts.ALL} total`;
  const filters = [['PENDING', 'Pending'], ['ALL', t('tasks_all')], ['APPROVED', 'Approved'], ['DISMISSED', 'Dismissed']];
  $('inbFilters').innerHTML = filters.map(([k, label]) =>
    `<button class="chip" type="button" data-inb-filter="${k}" aria-pressed="${String(state.inbFilter === k)}">${esc(label)} (${counts[k]})</button>`
  ).join('');
  $('inbFilters').querySelectorAll('[data-inb-filter]').forEach((b) => b.addEventListener('click', () => { state.inbFilter = b.dataset.inbFilter; renderInbox(); }));

  const list = items.filter((x) => state.inbFilter === 'ALL' || x.status === state.inbFilter);
  const box = $('inbList');
  if (!list.length) { box.innerHTML = `<p class="muted">${esc(t('inb_empty'))}</p>`; return; }

  const authUser = state.me && state.me.email ? `?authuser=${encodeURIComponent(state.me.email)}` : '';
  box.innerHTML = list.map((x) => {
    const gmailUrl = `https://mail.google.com/mail/${authUser}#all/${encodeURIComponent(x.thread_id || x.gmail_id)}`;
    const cleanSnip = decodeHtmlEntities(x.snippet || '').replace(/\s+/g, ' ').trim();
    const resolved = x.status !== 'PENDING';
    return `<article class="item-card inb-card${resolved ? ' is-resolved' : ''}">
      <div class="item-head">
        <span class="badge brain">${esc(x.suggested_category || x.matched_rule)}</span>
        <span class="badge s-${x.status === 'PENDING' ? 'IN_PROGRESS' : x.status === 'APPROVED' ? 'DONE' : 'SHELVED'}">${esc(x.status)}</span>
        <span class="small muted">📅 ${esc(x.received_at)}</span>
        <a class="inb-gmail" href="${esc(gmailUrl)}" target="_blank" rel="noopener noreferrer">Open in Gmail ↗</a>
      </div>
      <div class="inb-subj">${esc(decodeHtmlEntities(x.subject || '(No subject)'))}</div>
      <div class="small">${formatSender(x.sender)}</div>
      ${cleanSnip ? `<div class="inb-snip">${esc(cleanSnip)}</div>` : ''}
      ${!resolved ? `<div class="item-actions">
        <button class="pill mint" type="button" data-inb-approve="${esc(x.gmail_id)}">${esc(t('inb_approve'))}</button>
        <button class="pill outline" type="button" data-inb-task="${esc(x.gmail_id)}">${esc(t('inb_task'))}</button>
        <button class="pill outline" type="button" data-inb-dismiss="${esc(x.gmail_id)}">${esc(t('inb_dismiss'))}</button>
      </div>` : ''}
    </article>`;
  }).join('');

  box.querySelectorAll('[data-inb-approve]').forEach((b) => b.addEventListener('click', async () => {
    b.disabled = true;
    try {
      await api(`brain/inbox/${encodeURIComponent(b.dataset.inbApprove)}/approve`, { method: 'POST', body: {} });
      state.full.delete('07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG');
      state.full.delete('canonical-facts');
      toast(t('inb_approved'));
      await loadInbox();
    } catch (err) { toast(String(err.message).replace(/_/g, ' '), true); b.disabled = false; }
  }));
  box.querySelectorAll('[data-inb-task]').forEach((b) => b.addEventListener('click', async () => {
    const item = items.find((x) => x.gmail_id === b.dataset.inbTask);
    location.hash = 'tool=tasks';
    await openTool('tasks');
    openTaskForm({
      id: '', title: item ? decodeHtmlEntities(item.subject) : '', domain: item ? item.suggested_category : '',
      owner: 'Amanda Fekete', priority: 'HIGH', status: 'OPEN', due_date: '', decision_id: '',
      evidence: item ? `Gmail [${item.gmail_id}]` : '', notes: item ? `${item.sender}: ${decodeHtmlEntities(item.snippet)}` : ''
    });
  }));
  box.querySelectorAll('[data-inb-dismiss]').forEach((b) => b.addEventListener('click', async () => {
    b.disabled = true;
    await api(`brain/inbox/${encodeURIComponent(b.dataset.inbDismiss)}/dismiss`, { method: 'POST', body: {} });
    await loadInbox();
  }));
}

const fmtUsd = (n) => Number(n || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

async function loadMetrics() {
  const { metrics } = await api('brain/metrics');
  const rows = metrics || [];
  const totalSales = rows.reduce((a, r) => a + Number(r.net_store_sales || 0), 0);
  const totalTrucks = rows.reduce((a, r) => a + Number(r.truckloads || 0), 0);
  const latestCash = [...rows].reverse().find((r) => Number(r.cash_eoy) > 0);
  const latestHeloc = [...rows].reverse().find((r) => Number(r.heloc_balance) > 0);
  $('metKpis').innerHTML = [
    [t('met_sales'), fmtUsd(totalSales)],
    [t('met_trucks'), String(totalTrucks)],
    [t('met_cash'), latestCash ? `${fmtUsd(latestCash.cash_eoy)} (${latestCash.month})` : '—'],
    [t('met_heloc'), latestHeloc ? `${fmtUsd(latestHeloc.heloc_balance)} (${latestHeloc.month})` : '—']
  ].map(([k, v]) => `<div class="kpi"><div class="label">${esc(k)}</div><div class="val">${esc(v)}</div></div>`).join('');

  const maxSales = Math.max(1, ...rows.map((r) => Number(r.net_store_sales || 0)));
  const chartW = Math.max(320, rows.length * 92);
  $('metChartWrap').innerHTML = rows.length
    ? `<div class="small muted" style="margin-bottom:8px;font-weight:700">${esc(t('met_sales'))}</div>
       <div class="scroll-x"><svg viewBox="0 0 ${chartW} 170" width="100%" style="max-width:${chartW}px;height:170px;display:block" role="img" aria-label="Monthly Net Store Sales">
       ${rows.map((r, i) => {
         const h = Math.max(6, Math.round((Number(r.net_store_sales || 0) / maxSales) * 115));
         const x = i * 92 + 16;
         const y = 135 - h;
         return `<rect x="${x}" y="${y}" width="58" height="${h}" rx="8" fill="#00d09c"/><text x="${x + 29}" y="${y - 5}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)">${esc(fmtUsd(r.net_store_sales))}</text><text x="${x + 29}" y="156" text-anchor="middle" font-size="11" fill="var(--muted)">${esc(r.month)}</text>`;
       }).join('')}</svg></div>`
    : `<p class="muted">${esc(t('met_empty'))}</p>`;

  $('metTable').innerHTML = `<thead><tr><th>${esc(t('met_month'))}</th><th>${esc(t('met_sales'))}</th><th>${esc(t('met_trucks'))}</th><th>${esc(t('met_cash'))}</th><th>${esc(t('met_heloc'))}</th><th>${esc(t('f_notes'))}</th><th></th></tr></thead><tbody>${
    rows.length ? [...rows].reverse().map((r) => `<tr><td><b>${esc(r.month)}</b></td><td>${esc(fmtUsd(r.net_store_sales))}</td><td>${r.truckloads}</td><td>${r.cash_eoy ? esc(fmtUsd(r.cash_eoy)) : '—'}</td><td>${r.heloc_balance ? esc(fmtUsd(r.heloc_balance)) : '—'}</td><td class="small muted">${esc(r.notes)}</td><td><button class="pill outline" type="button" data-edit-met="${esc(r.month)}">${esc(t('tasks_edit'))}</button></td></tr>`).join('')
      : `<tr><td colspan="7" class="muted">${esc(t('met_empty'))}</td></tr>`}</tbody>`;
  $('metTable').querySelectorAll('[data-edit-met]').forEach((b) => b.addEventListener('click', () => {
    const r = rows.find((x) => x.month === b.dataset.editMet);
    const f = $('metForm');
    if (!r) return;
    f.month.value = r.month;
    f.net_store_sales.value = r.net_store_sales;
    f.other_revenue.value = r.other_revenue;
    f.cogs.value = r.cogs;
    f.opex.value = r.opex;
    f.truckloads.value = r.truckloads;
    f.cash_eoy.value = r.cash_eoy;
    f.heloc_balance.value = r.heloc_balance;
    f.notes.value = r.notes || '';
    f.classList.remove('hidden');
    f.net_store_sales.focus();
  }));
}

/* ---------------- Wikipedia-style Chapter Table of Contents ---------------- */
function injectToc(view) {
  const headings = [...view.querySelectorAll('h2[id], h3[id]')];
  if (headings.length < 2) return;
  let h2n = 0;
  let h3n = 0;
  const items = headings.map((el) => {
    const isSub = el.tagName === 'H3';
    if (!isSub) { h2n++; h3n = 0; } else h3n++;
    const num = isSub ? `${h2n}.${h3n}` : `${h2n}`;
    return { el, isSub, num, label: el.textContent.trim() };
  });
  const toc = document.createElement('details');
  toc.className = 'toc';
  toc.open = headings.length <= 12;
  toc.innerHTML = `<summary>📑 ${esc(t('toc_title'))} <span class="cnt">${items.length}</span></summary>` +
    `<ol class="toc-list${items.length >= 6 ? ' multi' : ''}">${items.map((it, i) =>
      `<li class="${it.isSub ? 'sub' : ''}"><button type="button" class="toc-btn" data-toc-i="${i}"><span class="toc-num">${esc(it.num)}</span>${esc(it.label)}</button></li>`
    ).join('')}</ol>`;
  toc.querySelectorAll('[data-toc-i]').forEach((b) => b.addEventListener('click', () => {
    const target = items[Number(b.dataset.tocI)]?.el;
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    target.classList.add('heading-flash');
    setTimeout(() => target.classList.remove('heading-flash'), 1600);
  }));
  const firstH1 = view.querySelector('h1');
  if (firstH1 && firstH1.nextSibling) view.insertBefore(toc, firstH1.nextSibling);
  else view.prepend(toc);

  if (headings.length >= 4) {
    const topBtn = document.createElement('p');
    topBtn.style.marginTop = '24px';
    topBtn.innerHTML = `<button type="button" class="pill outline" style="min-height:38px;font-size:13px">${esc(t('toc_top'))}</button>`;
    topBtn.querySelector('button').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    view.appendChild(topBtn);
  }
}

/* ---------------- Sidebar Live Badges & Executive Overview ---------------- */
function setBadge(id, text, cls = '') {
  const el = $(id);
  if (!el) return;
  if (!text) { el.classList.add('hidden'); return; }
  el.textContent = text;
  el.className = `nav-pill${cls ? ` ${cls}` : ''}`;
}

async function refreshBadges() {
  try {
    const [{ items = [] }, { report }] = await Promise.all([api('brain/inbox'), api('brain/lint')]);
    const activeTasks = state.todos.filter((x) => x.status !== 'DONE').length;
    const pendingInbox = items.filter((x) => x.status === 'PENDING').length;
    setBadge('badgeTasks', activeTasks ? String(activeTasks) : '');
    setBadge('badgeInbox', pendingInbox ? String(pendingInbox) : '', pendingInbox ? 'alert' : '');
    const warnCount = (report?.errors?.length || 0) + (report?.warnings?.length || 0);
    setBadge('badgeAudit', report?.errors?.length ? `${report.errors.length} !` : warnCount ? `${warnCount} ⚠` : '', report?.errors?.length ? 'alert' : warnCount ? 'warn' : '');
    return { items, report };
  } catch { return { items: [], report: null }; }
}

let goHireWizStep = () => {};

function resumePreOfferCandidate({ name = '', email = '', phone = '', rate = '', start = '', position = '', ojt = false, wotc = false } = {}) {
  const f = $('hireForm');
  if (!f) return;
  f.reset();
  if (f.full_name) f.full_name.value = name;
  if (f.email) f.email.value = email;
  if (f.phone) f.phone.value = phone;
  if (f.hourly_rate) f.hourly_rate.value = rate;
  if (f.start_date) f.start_date.value = start;
  if (f.position && position) f.position.value = position;
  document.querySelectorAll('input[name="gate_ojt"]').forEach((el) => { el.checked = (el.value === (ojt ? 'YES' : 'NO')); });
  document.querySelectorAll('input[name="gate_wotc"]').forEach((el) => { el.checked = (el.value === (wotc ? 'YES' : 'NO')); });
  ['chkOjtEligible', 'chkOjtSigned', 'chkWotcSigned'].forEach((id) => { if ($(id)) $(id).checked = false; });
  f.classList.remove('hidden');
  goHireWizStep(3);
  f.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function loadHires() {
  const { hires = [], activity = [], signwellConfigured } = await api('brain/hires');
  $('hiresSummary').textContent = `${hires.length} hire(s) · SignWell API: ${signwellConfigured ? 'Connected' : 'Pending key'}`;
  const stageBadge = (st) => ({ PRE_OFFER: 's-TRIGGERED', INVITED: 's-TRIGGERED', INTAKE_SUBMITTED: 's-IN_PROGRESS', READY_TO_SIGN: 's-IN_PROGRESS', COMPLETED: 's-OPEN' }[st] || 'brain');
  const box = $('hiresList');
  box.innerHTML = hires.length ? hires.map((h) => `<article class="item-card">
    <div class="item-head">
      <span class="item-id">${esc(h.id)}</span>
      <span class="badge ${stageBadge(h.stage)}">${esc(h.stage)}</span>
      <strong>${esc(h.full_name)}</strong>
      <span class="small muted">${esc(h.email)}</span>
      ${h.start_date ? `<span class="due-pill" style="margin-left:auto">Start ${esc(h.start_date)}</span>` : ''}
    </div>
    <div class="small">${esc(h.position)} · ${esc(h.employment_status)}${h.hourly_rate ? ` · $${esc(h.hourly_rate)}/hr` : ''}${h.schedule ? ` · ${esc(h.schedule)}` : ''}</div>
    ${h.signwell_url ? `<div class="small"><a href="${esc(h.signwell_url)}" target="_blank" rel="noopener noreferrer">SignWell Signing Link ↗</a></div>` : ''}
    <div class="item-actions">
      ${h.stage === 'PRE_OFFER' ? `<button class="pill mint" type="button" data-continue-hire="${esc(h.id)}">Continue to Gate &amp; Offer &rarr;</button>` : ''}
      ${h.stage !== 'COMPLETED' && h.stage !== 'PRE_OFFER' ? `<button class="pill mint" type="button" data-complete-hire="${esc(h.id)}">Mark Completed &amp; Create Compliance Tasks</button>` : ''}
      <button class="pill outline" type="button" data-del-hire="${esc(h.id)}">Remove</button>
    </div>
  </article>`).join('') : '<p class="muted small">No hires started yet. Click "+ Start New Hire" to launch portal-first onboarding.</p>';

  box.querySelectorAll('[data-continue-hire]').forEach((b) => b.addEventListener('click', () => {
    const h = hires.find((x) => x.id === b.dataset.continueHire);
    if (!h) return;
    let meta = {};
    try { meta = JSON.parse(h.intake_json || '{}'); } catch { /* ignore */ }
    resumePreOfferCandidate({
      name: h.full_name, email: h.email, phone: meta.phone || '', rate: h.hourly_rate || '',
      start: h.start_date || '', position: h.position || '', ojt: Boolean(meta.ojt), wotc: Boolean(meta.wotc)
    });
  }));
  box.querySelectorAll('[data-complete-hire]').forEach((b) => b.addEventListener('click', async () => {
    b.disabled = true;
    try { await api(`brain/hires/${encodeURIComponent(b.dataset.completeHire)}/complete`, { method: 'POST', body: {} }); toast('Onboarding marked complete & compliance tasks created'); await loadHires(); }
    catch (err) { toast(String(err.message), true); b.disabled = false; }
  }));
  box.querySelectorAll('[data-del-hire]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(`Remove hire record ${b.dataset.delHire}?`)) return;
    await api(`brain/hires/${encodeURIComponent(b.dataset.delHire)}`, { method: 'DELETE' });
    await loadHires();
  }));

  $('empActivityTable').innerHTML = `<thead><tr><th>When</th><th>Candidate / Employee</th><th>Action</th><th>Details</th><th></th></tr></thead><tbody>${
    activity.length ? activity.map((a, idx) => `<tr>
      <td class="small">${esc(fmtDate(a.at))}</td>
      <td class="small">${esc(a.email && a.actor_name && !a.actor_name.includes('@') ? `${a.actor_name} (${a.email})` : (a.email || a.actor_name))}</td>
      <td><span class="badge brain">${esc(a.action)}</span></td>
      <td class="small">${esc(a.detail)}</td>
      <td>${a.action === 'PRE_OFFER_EMAIL_SENT' ? `<button class="pill outline" type="button" data-resume-act="${idx}" style="padding:3px 9px;font-size:11.5px;white-space:nowrap">Continue &rarr;</button>` : ''}</td>
    </tr>`).join('')
      : '<tr><td colspan="5" class="muted">No employee activity logged yet.</td></tr>'}</tbody>`;
  $('empActivityTable').querySelectorAll('[data-resume-act]').forEach((b) => b.addEventListener('click', () => {
    const a = activity[Number(b.dataset.resumeAct)];
    if (!a) return;
    const m = String(a.detail || '').match(/to\s+([^<]+?)\s*<([^>]+)>/i);
    const name = m ? m[1].trim() : '';
    const email = (m ? m[2].trim() : a.email) || '';
    const isOjt = /OJT/i.test(a.detail || '');
    const isWotc = /WOTC|8850/i.test(a.detail || '');
    const existing = hires.find((x) => String(x.email || '').toLowerCase() === email.toLowerCase());
    let meta = {};
    try { meta = JSON.parse(existing?.intake_json || '{}'); } catch { /* ignore */ }
    resumePreOfferCandidate({
      name: existing?.full_name || name, email, phone: meta.phone || '',
      rate: existing?.hourly_rate || '', start: existing?.start_date || '',
      position: existing?.position || '', ojt: existing ? Boolean(meta.ojt) : isOjt, wotc: existing ? Boolean(meta.wotc) : isWotc
    });
  }));
}

async function loadOverview() {
  const [{ items = [], report }, { metrics = [] }, { runs = [] }, calRes, hireRes] = await Promise.all([
    refreshBadges(),
    api('brain/metrics'),
    api('brain/backups'),
    api(`brain/calendar?month=${encodeURIComponent(state.calMonth)}`).catch(() => ({ configured: false, events: [] })),
    api('brain/hires').catch(() => ({ hires: [], activity: [] }))
  ]);
  state.calData = calRes;
  renderOverviewCalendar();
  const activeTodos = state.todos.filter((x) => x.status !== 'DONE');
  const highTodos = activeTodos.filter((x) => x.priority === 'HIGH');
  const pendingInbox = items.filter((x) => x.status === 'PENDING');
  const latestSales = [...metrics].reverse().find((m) => Number(m.net_store_sales) > 0);
  const latestCash = [...metrics].reverse().find((m) => Number(m.cash_eoy) > 0);
  const lastRun = runs[0];

  $('ovMeta').textContent = lastRun ? `Last backup: ${fmtDate(lastRun.at)} (${lastRun.ok ? 'OK' : 'FAILED'})` : 'Cloudflare D1 live · $0/mo';
  $('ovKpis').innerHTML = [
    { hash: 'tool=tasks', label: t('tool_tasks'), val: `${activeTodos.length} active`, sub: `${highTodos.length} HIGH priority`, alert: false },
    { hash: 'tool=inbox', label: t('tool_inbox'), val: `${pendingInbox.length} pending`, sub: pendingInbox.length ? 'Review new emails' : 'Queue clear', alert: pendingInbox.length > 0 },
    { hash: 'tool=metrics', label: t('tool_metrics'), val: latestSales ? fmtUsd(latestSales.net_store_sales) : '—', sub: latestCash ? `Cash ${fmtUsd(latestCash.cash_eoy)} (${latestCash.month})` : (latestSales ? latestSales.month : ''), alert: false },
    { hash: 'tool=audit', label: t('lint_heading'), val: report ? `${report.errors.length} err · ${report.warnings.length} warn` : '—', sub: `${state.docs.length} docs · ${state.accounts.length} accounts`, alert: Boolean(report && report.errors.length) }
  ].map((k) => `<button type="button" class="kpi clickable${k.alert ? ' kpi-alert' : ''}" data-jump="${k.hash}"><div class="label">${esc(k.label)}</div><div class="val">${esc(k.val)}</div><div class="small muted">${esc(k.sub)}</div></button>`).join('');

  const upcoming = ((report && report.radar) || []).filter((r) => r.state !== 'DONE').slice(0, 5);
  const badge = (st) => ({ OVERDUE: '❌', WARN: '⚠️', OK: '🟢' }[st] || st);
  $('ovDeadlines').innerHTML = upcoming.length
    ? upcoming.map((r) => `<div class="ov-row"><span>${badge(r.state)}</span><strong>${esc(r.due)}</strong><span class="small muted">(${r.left}d)</span><span style="flex:1;min-width:160px">${esc(r.title)}</span></div>`).join('')
    : '<p class="muted small">—</p>';

  $('ovTasks').innerHTML = highTodos.length
    ? highTodos.slice(0, 5).map((x) => `<div class="ov-row"><span class="item-id">${esc(x.id)}</span><span class="badge s-${esc(x.status)}">${esc(x.status)}</span><span style="flex:1;min-width:160px">${esc(x.title)}</span></div>`).join('')
    : '<p class="muted small">No high-priority active tasks.</p>';

  const logDoc = state.full.get('07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG');
  let logRows = [];
  if (logDoc) {
    const s = logDoc.content.indexOf('<!-- ACTIVITY_LOG_TABLE_START -->');
    const e = logDoc.content.indexOf('<!-- ACTIVITY_LOG_TABLE_END -->');
    if (s >= 0 && e > s) {
      logRows = logDoc.content.slice(s, e).split('\n').filter((l) => /^\|\s*\*\*`\d{4}-\d{2}-\d{2}`/.test(l)).slice(-5).reverse()
        .map((l) => l.split('|').slice(1, -1).map((c) => c.trim().replace(/\*\*|`/g, '')));
    }
  }
  $('ovLog').innerHTML = logRows.length
    ? logRows.map((c) => `<div class="ov-row"><strong>${esc(c[0])}</strong><span class="badge brain">${esc(c[1])}</span><span style="flex:1;min-width:200px">${esc(c[2])}</span></div>`).join('')
    : '<p class="muted small">—</p>';

  const hires = hireRes?.hires || [];
  const empAct = hireRes?.activity || [];
  const empBox = $('ovEmployees');
  if (empBox) {
    const hireRows = hires.slice(0, 4).map((h) => `<div class="ov-row"><span class="item-id">${esc(h.id)}</span><span class="badge ${h.stage === 'COMPLETED' ? 's-OPEN' : 's-IN_PROGRESS'}">${esc(h.stage)}</span><strong>${esc(h.full_name)}</strong><span class="small muted">${esc(h.position)}</span>${h.start_date ? `<span class="due-pill" style="margin-left:auto">${esc(h.start_date)}</span>` : ''}</div>`).join('');
    const actRows = empAct.slice(0, 4).map((a) => `<div class="ov-row"><span class="small muted">${esc(fmtDate(a.at))}</span><span class="badge brain">${esc(a.action)}</span><span style="flex:1;min-width:160px">${esc(a.actor_name || a.email)}: ${esc(a.detail)}</span></div>`).join('');
    empBox.innerHTML = (hireRows || actRows) ? `${hireRows}${actRows}` : '<p class="muted small">No active hires or employee activity yet. Click "+ Start New Hire" to begin onboarding.</p>';
  }

  $('overviewPane').querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', () => go(b.dataset.jump)));
}

function fmtCalStart(ev) {
  if (!ev.start) return '—';
  if (ev.allDay) return `${ev.start} (All day)`;
  const d = new Date(ev.start);
  if (Number.isNaN(d.getTime())) return ev.start;
  return d.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
}

async function shiftCalMonth(delta) {
  const [y, m] = state.calMonth.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  state.calMonth = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  $('ovCalendar').innerHTML = `<p class="muted small">${esc(t('loading'))}</p>`;
  state.calData = await api(`brain/calendar?month=${encodeURIComponent(state.calMonth)}`).catch(() => ({ configured: false, events: [] }));
  renderOverviewCalendar();
}

function evDayKey(ev) {
  if (!ev.start) return '';
  if (ev.allDay) return ev.start.slice(0, 10);
  const d = new Date(ev.start);
  if (Number.isNaN(d.getTime())) return ev.start.slice(0, 10);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

function evShortTime(ev) {
  if (ev.allDay || !ev.start) return '';
  const d = new Date(ev.start);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }).replace(':00 ', '').replace(' ', '').toLowerCase() + ' ';
}

function renderOverviewCalendar() {
  const calRes = state.calData;
  const box = $('ovCalendar');
  const meta = $('calMeta');
  if (!calRes || !calRes.configured) {
    if (meta) meta.textContent = '';
    box.innerHTML = `<p class="muted small" style="margin:0">${esc(t('ov_cal_unset'))}</p>`;
    return;
  }
  const cals = calRes.calendars || [];
  if (meta) meta.textContent = cals.join(' + ');

  const [year, month] = state.calMonth.split('-').map(Number);
  const monthLabel = new Date(Date.UTC(year, month - 1, 15)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const events = calRes.events || [];
  const todayIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

  const bar = `<div class="cal-bar">
    <button type="button" class="cal-nav" id="calPrev" aria-label="Previous month">◀</button>
    <button type="button" class="cal-nav" id="calToday">Today</button>
    <button type="button" class="cal-nav" id="calNext" aria-label="Next month">▶</button>
    <span class="cal-title">${esc(monthLabel)}</span>
    <span class="badge staff" style="margin-left:auto">PricePointOutlet</span>
    <span class="badge p-HIGH">PPO Store</span>
    <button type="button" class="cal-nav" id="calViewBtn">${state.calView === 'MONTH' ? 'List view' : 'Month grid'}</button>
  </div>`;

  let bodyHtml = '';
  if (state.calView === 'LIST') {
    const monthEvents = events.filter((e) => evDayKey(e).startsWith(state.calMonth));
    bodyHtml = monthEvents.length
      ? monthEvents.map((ev) => `<div class="ov-row">
          <span class="badge ${ev.primary ? 'staff' : 'p-HIGH'}">${esc(ev.calendar)}</span>
          <strong>${esc(fmtCalStart(ev))}</strong>
          <span style="flex:1;min-width:180px">${ev.htmlLink ? `<a href="${esc(ev.htmlLink)}" target="_blank" rel="noopener noreferrer">${esc(ev.title)} ↗</a>` : esc(ev.title)}${ev.location ? ` <span class="small muted">· ${esc(ev.location)}</span>` : ''}</span>
        </div>`).join('')
      : `<p class="muted small" style="margin:6px 0">${esc(t('ov_cal_empty'))}</p>`;
  } else {
    const byDay = new Map();
    for (const ev of events) {
      const k = evDayKey(ev);
      if (!k) continue;
      if (!byDay.has(k)) byDay.set(k, []);
      byDay.get(k).push(ev);
    }
    const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const totalCells = Math.ceil((firstDow + daysInMonth) / 7) * 7;
    const dows = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => `<div class="cal-dow">${d}</div>`).join('');
    const cells = [];
    for (let i = 0; i < totalCells; i++) {
      const cellDate = new Date(Date.UTC(year, month - 1, 1 - firstDow + i));
      const iso = cellDate.toISOString().slice(0, 10);
      const inMonth = cellDate.getUTCMonth() === month - 1;
      const dayEvents = byDay.get(iso) || [];
      const pills = dayEvents.map((ev) => {
        const cls = ev.primary ? 'primary' : 'store';
        const txt = `${evShortTime(ev)}${ev.title}`;
        return ev.htmlLink
          ? `<a class="cal-ev ${cls}" href="${esc(ev.htmlLink)}" target="_blank" rel="noopener noreferrer" title="${esc(`${ev.calendar}: ${txt}`)}">${esc(txt)}</a>`
          : `<span class="cal-ev ${cls}" title="${esc(`${ev.calendar}: ${txt}`)}">${esc(txt)}</span>`;
      }).join('');
      cells.push(`<div class="cal-cell${inMonth ? '' : ' other'}${iso === todayIso ? ' today' : ''}"><span class="cal-day">${cellDate.getUTCDate()}</span>${pills}</div>`);
    }
    bodyHtml = `<div class="cal-wrap"><div class="cal-grid">${dows}${cells.join('')}</div></div>`;
  }

  box.innerHTML = bar + bodyHtml;
  $('calPrev').addEventListener('click', () => shiftCalMonth(-1));
  $('calNext').addEventListener('click', () => shiftCalMonth(1));
  $('calToday').addEventListener('click', () => {
    state.calMonth = todayIso.slice(0, 7);
    shiftCalMonth(0);
  });
  $('calViewBtn').addEventListener('click', () => {
    state.calView = state.calView === 'MONTH' ? 'LIST' : 'MONTH';
    renderOverviewCalendar();
  });
}

async function openTool(tool) {
  setActiveNav(tool);
  if (tool === 'overview') {
    showPane('overviewPane');
    await loadOverview();
  } else if (tool === 'tasks') {
    showPane('tasksPane');
    $('taskForm').classList.add('hidden');
    await loadTasks();
  } else if (tool === 'hires') {
    showPane('hiresPane');
    $('hireForm').classList.add('hidden');
    await loadHires();
  } else if (tool === 'decisions') {
    showPane('decisionsPane');
    $('decForm').classList.add('hidden');
    await Promise.all([loadDecisions(), loadTasks()]);
    renderDecisions();
  } else if (tool === 'contacts') {
    showPane('contactsPane');
    $('conForm').classList.add('hidden');
    await loadContacts();
  } else if (tool === 'accounts') {
    showPane('accountsPane');
    $('accForm').classList.add('hidden');
    await loadAccounts();
  } else if (tool === 'inbox') {
    showPane('inboxPane');
    await loadInbox();
  } else if (tool === 'metrics') {
    showPane('metricsPane');
    $('metForm').classList.add('hidden');
    await loadMetrics();
  } else if (tool === 'log') {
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

function openCmdPalette() {
  const dlg = $('cmdPalette');
  if (!dlg) return;
  if (!dlg.open) dlg.showModal();
  const box = $('searchBox');
  if (box) { box.focus(); box.select(); }
}

function closeCmdPalette() {
  const dlg = $('cmdPalette');
  if (dlg && dlg.open) dlg.close();
}

function setDrawer(open) {
  const side = $('sidebar');
  const bd = $('sideBackdrop');
  const btn = $('menuBtn');
  if (!side || !bd) return;
  side.classList.toggle('open', open);
  bd.classList.toggle('hidden', !open);
  if (btn) btn.setAttribute('aria-expanded', String(open));
}

function toggleTheme() {
  const root = document.documentElement;
  const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  if (next === 'light') root.setAttribute('data-theme', 'light');
  else root.removeAttribute('data-theme');
  try { localStorage.setItem('ppo_portal_theme', next); } catch { /* ignore */ }
}

/* ---------------- Init ---------------- */
async function init() {
  applyI18n();
  $('langBtn').addEventListener('click', () => toggleLang(() => { renderWho(); renderNav(); route(); }));
  $('themeBtn')?.addEventListener('click', toggleTheme);
  $('menuBtn')?.addEventListener('click', () => setDrawer(!$('sidebar').classList.contains('open')));
  $('sideBackdrop')?.addEventListener('click', () => setDrawer(false));
  $('cmdOpenBtn')?.addEventListener('click', openCmdPalette);
  $('cmdCloseBtn')?.addEventListener('click', closeCmdPalette);
  $('cmdPalette')?.addEventListener('click', (e) => { if (e.target === $('cmdPalette')) closeCmdPalette(); });
  $('sidebar')?.addEventListener('click', (e) => { if (e.target.closest('.navbtn')) setDrawer(false); });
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
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmdPalette(); }
    if (e.key === 'Escape') setDrawer(false);
  });
  window.addEventListener('beforeunload', (e) => { if (state.dirty) { e.preventDefault(); e.returnValue = ''; } });
  document.querySelectorAll('#navTools .navbtn[data-tool]').forEach((b) => b.addEventListener('click', () => go(`tool=${b.dataset.tool}`)));
  $('copyAiBtn').addEventListener('click', async () => {
    try {
      const res = await fetch('/api/portal/brain/context', { credentials: 'same-origin', cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const md = await res.text();
      await navigator.clipboard.writeText(md);
      toast(t('ai_copied'));
    } catch {
      window.open('/api/portal/brain/context', '_blank', 'noopener,noreferrer');
    }
  });
  let timer;
  $('searchBox').addEventListener('input', (e) => { clearTimeout(timer); timer = setTimeout(() => search(e.target.value.trim()), 120); });

  $('newTaskBtn').addEventListener('click', () => openTaskForm());
  $('cancelTaskBtn').addEventListener('click', () => $('taskForm').classList.add('hidden'));
  document.querySelectorAll('#taskFilters .chip').forEach((c) => c.addEventListener('click', () => { state.taskFilter = c.dataset.filter; renderTasks(); }));
  $('taskForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const payload = {
      title: f.title.value, domain: f.domain.value, owner: f.owner.value,
      priority: f.priority.value, status: f.status.value, due_date: f.due_date.value,
      decision_id: f.decision_id.value, evidence: f.evidence.value, notes: f.notes.value
    };
    try {
      if (f.editId.value) await api(`brain/todos/${encodeURIComponent(f.editId.value)}`, { method: 'PUT', body: payload });
      else await api('brain/todos', { method: 'POST', body: payload });
      f.classList.add('hidden');
      toast(t('tasks_saved'));
      await loadTasks();
    } catch (err) { toast(String(err.message).replace(/_/g, ' '), true); }
  });

  const fmt12 = (hhmm) => {
    const [hStr, mStr = '00'] = String(hhmm || '').split(':');
    const h = Number(hStr);
    if (!Number.isFinite(h)) return hhmm;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = (h % 12) || 12;
    return `${h12}:${mStr} ${ampm}`;
  };
  let wizStep = 1;
  let lastNetHrs = 31;
  const POSITION_DUTY_MAP = {
    'Warehouse & Inventory Operations Associate': ['Warehouse Receiving & Freight Intake', 'Inventory Logistics & Pricing'],
    'Retail Sales & Floor Associate': ['Showroom Restocking & Merchandising', 'Retail Floor & Checkout Support'],
    'Cashier / Checkout Associate': ['Retail Floor & Checkout Support'],
    'Social Media & Inventory Specialist': ['Digital Presence & Social Media Marketing', 'Inventory Logistics & Pricing']
  };
  const syncDutiesFromPositions = () => {
    const picked = [...document.querySelectorAll('#positionChecks input[name="position_opt"]:checked')].map((el) => el.value);
    if (picked.length) $('hireForm').position.value = picked.join(' / ');
    const wanted = new Set(picked.flatMap((p) => POSITION_DUTY_MAP[p] || []));
    document.querySelectorAll('#dutyChecks input[name="duty_opt"]').forEach((el) => {
      el.checked = [...wanted].some((prefix) => String(el.value || '').startsWith(prefix));
    });
  };
  const syncSchedule = () => {
    const rows = [...document.querySelectorAll('#schedGrid .sched-row')];
    const parts = [];
    let grossMins = 0;
    let lunchMins = 0;
    for (const r of rows) {
      const on = r.querySelector('.sched-on');
      const s = r.querySelector('.sched-start');
      const e = r.querySelector('.sched-end');
      const l = r.querySelector('.sched-lunch');
      const out = r.querySelector('.sched-day-hrs');
      s.disabled = !on.checked;
      e.disabled = !on.checked;
      if (l) l.disabled = !on.checked;
      if (on.checked && s.value && e.value) {
        const [sh, sm] = s.value.split(':').map(Number);
        const [eh, em] = e.value.split(':').map(Number);
        const diff = (eh * 60 + em) - (sh * 60 + sm);
        const lVal = l ? Number(l.value || 0) : 0;
        const net = Math.max(0, diff - lVal);
        if (diff > 0) {
          grossMins += diff;
          lunchMins += Math.min(diff, lVal);
          const gHrs = Math.round((diff / 60) * 100) / 100;
          const nHrs = Math.round((net / 60) * 100) / 100;
          if (out) out.textContent = lVal > 0 ? `${nHrs}h paid (${gHrs}h − ${lVal}m)` : `${nHrs}h paid`;
          parts.push(`${r.dataset.day} ${fmt12(s.value)}–${fmt12(e.value)}${lVal ? ` (${lVal}m lunch)` : ''}`);
        } else if (out) {
          out.textContent = 'Check end time';
        }
      } else if (out) {
        out.textContent = '';
      }
    }
    const grossHrs = Math.round((grossMins / 60) * 100) / 100;
    const lunchHrs = Math.round((lunchMins / 60) * 100) / 100;
    lastNetHrs = Math.round(((grossMins - lunchMins) / 60) * 100) / 100;
    const empStatus = lastNetHrs >= 32 ? 'Full-Time' : 'Part-Time';
    if ($('hireForm')?.employment_status) $('hireForm').employment_status.value = empStatus;
    const summary = parts.length ? `${parts.join('; ')} (${lastNetHrs} net paid hrs/wk)` : '';
    if ($('hireForm')?.schedule) $('hireForm').schedule.value = summary;
    if ($('schedPreview')) {
      let sanity = '';
      if (!parts.length) sanity = '<span style="color:var(--magenta);font-weight:700">Select at least one work day above.</span>';
      else if (lastNetHrs > 40) sanity = `<div style="color:var(--yellow);font-weight:700;margin-top:3px">⚠ Overtime Alert: ${lastNetHrs} net paid hrs/wk exceeds 40 hrs (1.5× OT pay required).</div>`;
      else sanity = `<div style="color:var(--mint);font-weight:700;margin-top:3px">✓ Auto-Classified ${esc(empStatus)}: ${lastNetHrs} net paid hrs/wk (${grossHrs}h shift − ${lunchHrs}h lunch · 0 OT).</div>`;
      $('schedPreview').innerHTML = `${parts.length ? `<div><strong>Weekly Totals:</strong> ${lastNetHrs} net paid hrs/wk · <strong>Status:</strong> ${esc(empStatus)}</div>` : ''}${sanity}`;
    }
    return { parts, netHrs: lastNetHrs, empStatus };
  };
  const syncWageCheck = () => {
    const hint = $('wageCheckHint');
    if (!hint) return;
    const val = Number(String($('hireForm')?.hourly_rate?.value || '').replace(/[^0-9.]/g, ''));
    if (!val) { hint.textContent = ''; return; }
    if (val < 13.75) { hint.style.color = '#ef4444'; hint.textContent = '⚠ Below Virginia 2027 legal minimum wage ($13.75/hr).'; }
    else if (val < 15.5) { hint.style.color = 'var(--yellow)'; hint.textContent = '✓ Meets VA min ($13.75+). Note: HRWC OJT requires $15.50+/hr.'; }
    else { hint.style.color = 'var(--mint)'; hint.textContent = '✓ Meets VA 2027 min & HRWC OJT ($15.50+/hr).'; }
  };
  const evalStep3Benefits = () => {
    const f = $('hireForm');
    if (!f) return { ready: false };
    const empStatus = f.employment_status.value || 'Part-Time';
    const rateVal = Number(String(f.hourly_rate.value || '').replace(/[^0-9.]/g, ''));
    const pos = String(f.position.value || '');
    const checkedDuties = [...document.querySelectorAll('#dutyChecks input[name="duty_opt"]:checked')];
    const otherDuty = String(f.duties_other?.value || '').trim();
    const ojtCoreDutyCount = checkedDuties.filter((el) => el.dataset.ojtCore === '1').length + (/warehouse|inventory|logistics|freight/i.test(otherDuty) ? 1 : 0);
    const secondaryDutyCount = checkedDuties.filter((el) => el.dataset.ojtCore === '0').length;
    const posOjtPrimary = /warehouse|logistics|freight|operations/i.test(pos);
    const ojtSteps = [];
    if (empStatus !== 'Full-Time') ojtSteps.push(`Add hours in Step 2 to reach 32+ net paid hrs/wk (currently ${lastNetHrs}h Part-Time).`);
    if (!rateVal || rateVal < 15.5) ojtSteps.push(`Set Hourly Pay Rate to at least $15.50/hr in Step 2 (currently ${rateVal ? '$' + rateVal.toFixed(2) : 'blank'}).`);
    if (!posOjtPrimary) ojtSteps.push('Check "Warehouse & Inventory Operations Associate" as the primary role in Step 1 (Retail/Cashier/Social Media only qualify as secondary backup).');
    if (ojtCoreDutyCount === 0) ojtSteps.push('Check at least one primary Warehouse/Logistics duty in Step 1.');
    const ojtQual = ojtSteps.length === 0;
    const wotcQual = rateVal >= 13.75;

    const pill = (ok, txt) => `<span style="display:inline-block;padding:2px 7px;border-radius:6px;background:${ok ? 'var(--mint)' : '#ef4444'};color:${ok ? '#0a2540' : '#fff'};font-weight:800;font-size:11px;margin-right:6px">${txt}</span>`;
    if ($('gateOjtCard')) {
      $('gateOjtCard').style.borderColor = ojtQual ? 'rgba(0,208,156,.45)' : 'rgba(239,68,68,.55)';
      $('gateOjtCard').style.background = ojtQual ? 'rgba(0,208,156,.05)' : 'rgba(239,68,68,.09)';
    }
    if ($('ojtQualPill')) $('ojtQualPill').innerHTML = pill(ojtQual, ojtQual ? 'QUALIFIES' : 'DOES NOT QUALIFY');
    if ($('ojtToggleWrap')) $('ojtToggleWrap').classList.toggle('hidden', !ojtQual);
    if ($('ojtQualDetail')) {
      $('ojtQualDetail').innerHTML = ojtQual
        ? `<div class="muted" style="display:grid;gap:3px">
            <div><strong>Why use it:</strong> HRWC pays back <strong>50–75% of wages (up to $5,000)</strong> while you train (${esc(empStatus)}, $${rateVal.toFixed(2)}/hr, ${secondaryDutyCount ? 'primary Warehouse/Logistics + secondary backup' : 'primary Warehouse/Logistics'}).</div>
            <div><strong>Who qualifies:</strong> Local workers who are unemployed, laid off, low-income, veterans, or need hands-on job training (HRWC checks for free).</div>
            <div><strong>Before you hire:</strong> Do <strong>not</strong> start payroll yet — HRWC must approve the candidate and sign the OJT Agreement first.</div>
          </div>`
        : `<div class="muted" style="margin-bottom:6px"><strong>Why use it:</strong> Up to <strong>$5,000</strong> wage reimbursement for qualifying Full-Time ($15.50+/hr) Warehouse/Logistics hires.</div>
           <div style="color:#fca5a5;font-weight:700">How to Qualify (ASD-STE100 Steps — or skip and continue):</div><ol style="margin:4px 0 0 18px;padding:0">${ojtSteps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`;
    }
    if (!ojtQual) {
      document.querySelectorAll('input[name="gate_ojt"]').forEach((el) => { el.checked = (el.value === 'NO'); });
    }

    if ($('gateWotcCard')) {
      $('gateWotcCard').style.borderColor = wotcQual ? 'rgba(0,208,156,.45)' : 'rgba(239,68,68,.55)';
      $('gateWotcCard').style.background = wotcQual ? 'rgba(0,208,156,.05)' : 'rgba(239,68,68,.09)';
    }
    if ($('wotcQualPill')) $('wotcQualPill').innerHTML = pill(wotcQual, wotcQual ? 'ROLE QUALIFIES' : 'DOES NOT QUALIFY');
    if ($('wotcQualDetail')) {
      $('wotcQualDetail').innerHTML = wotcQual
        ? `<div class="muted" style="display:grid;gap:3px">
            <div><strong>Why use it:</strong> Cuts S-Corp federal taxes by <strong>$1,500–$9,600 per hire</strong> (any ${esc(empStatus)} role; 120+ hrs partial / 400+ hrs full credit).</div>
            <div><strong>Who qualifies:</strong> Veterans, SNAP (food stamps) or TANF recipients, long-term unemployed (27+ weeks), SSI recipients, or ex-felons.</div>
            <div><strong>Before you hire:</strong> Candidate <strong>must</strong> sign &amp; date <code>IRS Form 8850</code> Page 1 <strong>on or before today's offer date</strong> (1 day late voids the credit).</div>
          </div>`
        : '<div style="color:#fca5a5;font-weight:700">Increase Hourly Pay Rate to at least $13.75/hr in Step 2.</div>';
    }

    const ojtChoice = ojtQual ? (document.querySelector('input[name="gate_ojt"]:checked')?.value || '') : 'NO';
    const wotcChoice = document.querySelector('input[name="gate_wotc"]:checked')?.value || '';
    $('gateOjtSteps')?.classList.toggle('hidden', !(ojtQual && ojtChoice === 'YES'));
    $('gateWotcSteps')?.classList.toggle('hidden', wotcChoice !== 'YES');

    const ojtOk = !ojtQual || ojtChoice === 'NO' || (ojtChoice === 'YES' && $('chkOjtEligible')?.checked && $('chkOjtSigned')?.checked);
    const wotcOk = wotcChoice === 'NO' || (wotcChoice === 'YES' && $('chkWotcSigned')?.checked);
    const ready = Boolean((!ojtQual || ojtChoice) && wotcChoice && ojtOk && wotcOk);
    if ($('hwNext3Btn')) $('hwNext3Btn').disabled = !ready;
    if ($('gateStatusHint')) {
      if ((ojtQual && !ojtChoice) || !wotcChoice) $('gateStatusHint').textContent = 'Select Yes or No for each qualifying program above to continue.';
      else if (!ojtOk) $('gateStatusHint').textContent = 'Confirm both HRWC OJT checkboxes above before continuing.';
      else if (!wotcOk) $('gateStatusHint').textContent = 'Confirm IRS Form 8850 Page 1 is signed before continuing.';
      else $('gateStatusHint').textContent = 'Pre-offer compliance cleared. Click Next to review and send the offer.';
    }
    return { ready, ojtQual, ojtChoice, wotcChoice };
  };
  const renderHireStepper = (step) => {
    const labels = [
      { n: 1, t: '1. Candidate & Role' },
      { n: 2, t: '2. Schedule & Pay' },
      { n: 3, t: '3. Benefits & Gate' },
      { n: 4, t: '4. Review & Send' }
    ];
    if ($('hireWizTitle')) $('hireWizTitle').textContent = `New Hire — Step ${step} of 4: ${labels[step - 1].t.replace(/^\d+\.\s*/, '')}`;
    if ($('hireWizStepper')) {
      $('hireWizStepper').innerHTML = labels.map((s) => {
        const st = s.n < step ? 'COMPLETE' : (s.n === step ? 'IN PROGRESS' : 'PENDING');
        const bg = st === 'COMPLETE' ? 'rgba(0,208,156,.14)' : (st === 'IN PROGRESS' ? 'rgba(255,222,89,.12)' : 'rgba(255,255,255,.02)');
        const bd = st === 'COMPLETE' ? 'rgba(0,208,156,.45)' : (st === 'IN PROGRESS' ? 'rgba(255,222,89,.45)' : 'var(--border)');
        const pill = st === 'COMPLETE' ? 's-OPEN' : (st === 'IN PROGRESS' ? 's-TRIGGERED' : 's-CLOSED');
        return `<div style="padding:6px 8px;border-radius:8px;border:1px solid ${bd};background:${bg}"><div style="font-size:12px;font-weight:700;margin-bottom:2px">${s.t}</div><span class="badge ${pill}" style="font-size:10px">${st}</span></div>`;
      }).join('');
    }
  };
  const renderStep4Review = () => {
    const f = $('hireForm');
    if (!f || !$('hireReviewSummary')) return;
    const dutiesPicked = [...f.querySelectorAll('input[name="duty_opt"]:checked')].map((el) => el.value);
    const otherDuty = String(f.duties_other?.value || '').trim();
    if (otherDuty) dutiesPicked.push(otherDuty);
    const g = evalStep3Benefits();
    $('hireReviewSummary').innerHTML = `
      <div><strong>Candidate:</strong> ${esc(f.full_name.value)} &lt;${esc(f.email.value)}&gt;${f.phone?.value ? ` · ${esc(f.phone.value)}` : ''}</div>
      <div><strong>Position:</strong> ${esc(f.position.value)}</div>
      <div><strong>Status &amp; Pay:</strong> ${esc(f.employment_status.value)} · $${esc(f.hourly_rate.value)}/hr · Start ${esc(f.start_date.value)}</div>
      <div><strong>Schedule:</strong> ${esc(f.schedule.value)}</div>
      <div><strong>Key Duties:</strong> ${esc(dutiesPicked.join('; '))}</div>
      <div><strong>Pre-Offer Compliance:</strong> HRWC OJT = ${g.ojtChoice === 'YES' ? 'Yes (Verified)' : 'Skipped/N/A'} · Federal WOTC = ${g.wotcChoice === 'YES' ? 'Yes (Form 8850 Signed)' : 'Skipped'}</div>`;
  };
  goHireWizStep = (step) => {
    wizStep = step;
    [1, 2, 3, 4].forEach((n) => $(`hwStep${n}`)?.classList.toggle('hidden', n !== step));
    renderHireStepper(step);
    if (step === 2) { syncSchedule(); syncWageCheck(); }
    if (step === 3) { syncSchedule(); evalStep3Benefits(); }
    if (step === 4) { syncSchedule(); renderStep4Review(); }
  };

  $('positionChecks')?.addEventListener('change', syncDutiesFromPositions);
  $('schedGrid')?.addEventListener('change', syncSchedule);
  $('hireForm')?.hourly_rate?.addEventListener('input', syncWageCheck);
  $('schedPresetClear')?.addEventListener('click', () => {
    document.querySelectorAll('#schedGrid .sched-row .sched-on').forEach((el) => { el.checked = false; });
    syncSchedule();
  });
  $('hwStep3')?.addEventListener('change', evalStep3Benefits);

  $('hwNext1Btn')?.addEventListener('click', () => {
    const f = $('hireForm');
    if (!f.full_name.reportValidity() || !f.email.reportValidity() || !f.position.reportValidity()) return;
    const duties = [...f.querySelectorAll('input[name="duty_opt"]:checked')].length + (String(f.duties_other?.value || '').trim() ? 1 : 0);
    if (!duties) return toast('Select at least one Key Duty / Role Scope for the Offer Letter.', true);
    goHireWizStep(2);
  });
  $('hwBack2Btn')?.addEventListener('click', () => goHireWizStep(1));
  $('hwNext2Btn')?.addEventListener('click', () => {
    const f = $('hireForm');
    const sc = syncSchedule();
    if (!sc.parts.length) return toast('Select at least one work day in Expected Weekly Schedule.', true);
    if (!f.hourly_rate.reportValidity() || !f.start_date.reportValidity()) return;
    const rateVal = Number(String(f.hourly_rate.value || '').replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(rateVal) || rateVal < 13.75) return toast('Hourly pay rate must be at least $13.75/hr (Virginia 2027 legal minimum wage).', true);
    goHireWizStep(3);
  });
  $('hwBack3Btn')?.addEventListener('click', () => goHireWizStep(2));
  $('hwNext3Btn')?.addEventListener('click', () => {
    if (!evalStep3Benefits().ready) return;
    goHireWizStep(4);
  });
  $('hwBack4Btn')?.addEventListener('click', () => goHireWizStep(3));

  const sendPreOfferPacket = async ({ ojt, wotc, btn, label }) => {
    const f = $('hireForm');
    const candidate_email = String(f?.email?.value || '').trim();
    if (!candidate_email || !candidate_email.includes('@')) return toast('Enter a valid Candidate Email in Step 1 first.', true);
    btn.disabled = true;
    btn.textContent = 'Sending…';
    try {
      const res = await api('brain/hires/pre-offer-email', {
        method: 'POST',
        body: {
          candidate_name: String(f.full_name.value || 'Candidate').trim(),
          candidate_email,
          candidate_phone: String(f.phone?.value || '').trim(),
          hourly_rate: String(f.hourly_rate.value || '').trim(),
          start_date: String(f.start_date.value || '').trim(),
          position: String(f.position.value || '').trim(),
          ojt,
          wotc,
          send_to_hrwc: ojt && Boolean($('chkSendToHrwc')?.checked)
        }
      });
      const msg = res.emailSent
        ? `Sent ${res.programs} instructions to ${candidate_email}${res.hrwcSent ? ' + OJT Request emailed to HRWC!' : '!'}`
        : `Logged pre-offer send (${res.reason || 'check Gmail secret'})`;
      toast(msg, !res.emailSent);
      await loadHires();
    } catch (err) { toast(String(err.message || err).replace(/_/g, ' '), true); }
    btn.disabled = false;
    btn.textContent = label;
  };
  $('sendOjtEmailBtn')?.addEventListener('click', (e) => sendPreOfferPacket({ ojt: true, wotc: false, btn: e.currentTarget, label: 'Send HRWC OJT Packet' }));
  $('sendWotcEmailBtn')?.addEventListener('click', (e) => sendPreOfferPacket({ ojt: false, wotc: true, btn: e.currentTarget, label: 'Email Form 8850 to Candidate' }));

  $('newHireBtn')?.addEventListener('click', () => {
    const f = $('hireForm');
    f.reset();
    document.querySelectorAll('input[name="gate_ojt"], input[name="gate_wotc"]').forEach((el) => { el.checked = false; });
    ['chkOjtEligible', 'chkOjtSigned', 'chkWotcSigned', 'chkSendToHrwc'].forEach((id) => { if ($(id)) $(id).checked = false; });
    syncDutiesFromPositions();
    syncSchedule();
    f.classList.remove('hidden');
    goHireWizStep(1);
    f.full_name.focus();
  });
  $('cancelHireBtn')?.addEventListener('click', () => $('hireForm').classList.add('hidden'));
  $('hireForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    syncSchedule();
    const btn = $('saveHireBtn');
    btn.disabled = true;
    const f = e.target;
    const dutiesPicked = [...f.querySelectorAll('input[name="duty_opt"]:checked')].map((el) => el.value);
    const otherDuty = String(f.duties_other?.value || '').trim();
    if (otherDuty) dutiesPicked.push(otherDuty);
    const payload = {
      full_name: f.full_name.value,
      email: f.email.value,
      phone: f.phone?.value || '',
      position: f.position.value,
      employment_status: f.employment_status.value,
      hourly_rate: f.hourly_rate.value,
      start_date: f.start_date.value,
      schedule: f.schedule.value,
      duties: dutiesPicked.join('; ')
    };
    try {
      const res = await api('brain/hires', { method: 'POST', body: payload });
      $('hireForm').classList.add('hidden');
      toast(res.emailSent ? 'Hire created, Staff access granted & invite emailed!' : 'Hire created & Staff access granted!');
      await loadHires();
    } catch (err) { toast(String(err.message || err).replace(/_/g, ' '), true); }
    btn.disabled = false;
  });

  $('newDecBtn').addEventListener('click', () => openDecForm());
  $('cancelDecBtn').addEventListener('click', () => $('decForm').classList.add('hidden'));
  $('decForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const payload = {
      title: f.title.value, date: f.date.value, status: f.status.value,
      decided_by: f.decided_by.value, review_date: f.review_date.value,
      options_considered: f.options_considered.value, rationale: f.rationale.value,
      evidence: f.evidence.value, logToCh07: !f.editId.value && f.logToCh07.checked
    };
    try {
      if (f.editId.value) await api(`brain/decisions/${encodeURIComponent(f.editId.value)}`, { method: 'PUT', body: payload });
      else await api('brain/decisions', { method: 'POST', body: payload });
      if (payload.logToCh07) {
        state.full.delete('07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG');
        state.full.delete('canonical-facts');
      }
      f.classList.add('hidden');
      toast(payload.logToCh07 ? t('dec_logged') : t('dec_saved'));
      await loadDecisions();
    } catch (err) { toast(String(err.message).replace(/_/g, ' '), true); }
  });

  $('newConBtn').addEventListener('click', () => openConForm());
  $('cancelConBtn').addEventListener('click', () => $('conForm').classList.add('hidden'));
  $('conForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const payload = {
      name: f.name.value, organization: f.organization.value, category: f.category.value,
      status: f.status.value, email: f.email.value, phone: f.phone.value,
      address: f.address.value, last_contact: f.last_contact.value, notes: f.notes.value
    };
    try {
      if (f.editId.value) await api(`brain/contacts/${encodeURIComponent(f.editId.value)}`, { method: 'PUT', body: payload });
      else await api('brain/contacts', { method: 'POST', body: payload });
      f.classList.add('hidden');
      toast(t('con_saved'));
      await loadContacts();
    } catch (err) { toast(String(err.message).replace(/_/g, ' '), true); }
  });

  $('newAccBtn').addEventListener('click', () => openAccForm());
  $('cancelAccBtn').addEventListener('click', () => $('accForm').classList.add('hidden'));
  $('accForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const payload = {
      service: f.service.value, category: f.category.value, login_identifier: f.login_identifier.value,
      mfa_holder: f.mfa_holder.value, recovery_method: f.recovery_method.value, url: f.url.value, notes: f.notes.value
    };
    try {
      if (f.editId.value) await api(`brain/accounts/${encodeURIComponent(f.editId.value)}`, { method: 'PUT', body: payload });
      else await api('brain/accounts', { method: 'POST', body: payload });
      f.classList.add('hidden');
      toast(t('acc_saved'));
      await loadAccounts();
    } catch (err) { toast(String(err.message).replace(/_/g, ' '), true); }
  });

  $('newMetBtn').addEventListener('click', () => {
    const f = $('metForm');
    f.reset();
    f.month.value = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date()).slice(0, 7);
    f.classList.remove('hidden');
    f.month.focus();
  });
  $('cancelMetBtn').addEventListener('click', () => $('metForm').classList.add('hidden'));
  $('metForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      await api('brain/metrics', {
        method: 'POST',
        body: {
          month: f.month.value, net_store_sales: f.net_store_sales.value, other_revenue: f.other_revenue.value,
          cogs: f.cogs.value, opex: f.opex.value, truckloads: f.truckloads.value,
          cash_eoy: f.cash_eoy.value, heloc_balance: f.heloc_balance.value, notes: f.notes.value
        }
      });
      f.classList.add('hidden');
      toast(t('met_saved'));
      await loadMetrics();
    } catch (err) { toast(String(err.message).replace(/_/g, ' '), true); }
  });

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
    refreshBadges();
    window.addEventListener('hashchange', route);
    await route();
  } catch {
    $('main').innerHTML = `<p class="status err">${esc(t('err_generic'))}</p>`;
  }
}

init();
