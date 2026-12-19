import { api, t, applyI18n, toggleLang, esc, fmtDate, toast } from './portal-common.js';
import { renderMarkdown } from './markdown.js';

const $ = (id) => document.getElementById(id);
let me = null;
let docs = [];

function renderWho() {
  if (!me) return;
  $('who').innerHTML = `${esc(t('signed_in_as'))} <strong>${esc(me.email)}</strong> · <span class="badge ${me.role}">${esc(t(me.role === 'admin' ? 'role_admin' : 'role_staff'))}</span>`;
}

function renderList() {
  const box = $('docList');
  if (!docs.length) {
    box.innerHTML = `<p class="muted">${esc(t('hub_no_docs'))}</p>`;
    return;
  }
  box.innerHTML = `<ul style="list-style:none;padding:0;margin:0;display:grid;gap:8px">${docs.map((d) => `
    <li><button type="button" class="navbtn" data-slug="${esc(d.slug)}" style="border:1px solid var(--line)">
      <span>${esc(d.title)}</span><span class="muted small" style="margin-left:auto">${esc(fmtDate(d.updated_at))}</span>
    </button></li>`).join('')}</ul>`;
  box.querySelectorAll('[data-slug]').forEach((b) => b.addEventListener('click', () => openDoc(b.dataset.slug)));
}

async function openDoc(slug) {
  try {
    const { doc } = await api(`staff/docs/${encodeURIComponent(slug)}`);
    $('docBody').innerHTML = doc.kind === 'json' ? `<pre><code>${esc(doc.content)}</code></pre>` : renderMarkdown(doc.content);
    $('docMeta').textContent = `${t('updated')}: ${fmtDate(doc.updated_at)}`;
    $('docView').classList.remove('hidden');
    $('docView').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch {
    toast(t('err_generic'), true);
  }
}

async function init() {
  applyI18n();
  $('langBtn').addEventListener('click', () => toggleLang(() => { renderWho(); renderList(); }));
  $('backBtn').addEventListener('click', () => { $('docView').classList.add('hidden'); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  try {
    me = await api('me');
    renderWho();
    if (me.role === 'admin') $('brainTile').classList.remove('hidden');
    docs = (await api('staff/docs')).docs || [];
    renderList();
  } catch {
    $('docList').innerHTML = `<p class="status err">${esc(t('err_generic'))}</p>`;
  }
}

init();
