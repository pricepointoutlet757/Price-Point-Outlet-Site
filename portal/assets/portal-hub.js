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

async function loadOnboarding() {
  const card = $('onboardCard');
  if (!card) return;
  try {
    const { hire } = await api('onboarding');
    if (!hire) { card.classList.add('hidden'); return; }
    card.classList.remove('hidden');
    if (hire.stage === 'COMPLETED') {
      card.innerHTML = `<div class="item-head"><span class="badge s-OPEN">ONBOARDING COMPLETE</span><strong>Welcome, ${esc(hire.full_name)}!</strong></div>
        <p class="small muted" style="margin:6px 0 0">${esc(hire.position)} · ${esc(hire.employment_status)}${hire.start_date ? ` · Start: ${esc(hire.start_date)}` : ''}. Your onboarding packet is signed and saved.</p>`;
      return;
    }
    if (hire.stage === 'READY_TO_SIGN' && hire.signwell_url) {
      card.innerHTML = `<div class="item-head"><span class="badge s-IN_PROGRESS">STEP 2 OF 2 · READY TO SIGN</span><strong>${esc(hire.full_name)} — ${esc(hire.position)}</strong></div>
        <p class="small" style="margin:8px 0">Your Offer Letter, Form I-9, Form W-4, and Virginia Form VA-4 are ready for encrypted e-signature. Enter your Social Security Number securely inside SignWell.</p>
        <div class="item-actions">
          <a class="pill mint" href="${esc(hire.signwell_url)}" target="_blank" rel="noopener noreferrer">Review &amp; Sign Documents in SignWell ↗</a>
          <button class="pill outline" type="button" id="refreshSignBtn">I Finished Signing — Refresh Status</button>
        </div>`;
      $('refreshSignBtn')?.addEventListener('click', () => loadOnboarding());
      return;
    }
    let prev = {};
    try { prev = JSON.parse(hire.intake_json || '{}'); } catch { /* ignore */ }
    const uploadedDocs = Array.isArray(prev.uploaded_docs) ? prev.uploaded_docs : [];
    const docsHtml = uploadedDocs.length
      ? `<div class="small" style="margin-top:8px"><strong>On Record (Secure HR Vault):</strong> ${uploadedDocs.map((d) => `<a href="${esc(d.webViewLink)}" target="_blank" rel="noopener noreferrer">${esc(d.doc_type)}: ${esc(d.file_name)}</a>`).join(' · ')}</div>`
      : '';
    card.innerHTML = `<div class="item-head"><span class="badge s-TRIGGERED">STEP 1 OF 2 · COMPLETE ONBOARDING</span><strong>Welcome, ${esc(hire.full_name)}! (${esc(hire.position)})</strong></div>
      <p class="small muted" style="margin:6px 0 12px">${esc(hire.employment_status)}${hire.hourly_rate ? ` · $${esc(hire.hourly_rate)}/hr` : ''}${hire.start_date ? ` · Target Start: ${esc(hire.start_date)}` : ''}. Fill in your details below — do NOT enter your SSN here (you will enter it safely inside encrypted SignWell in Step 2).</p>
      <form id="empIntakeForm" class="grid cols-2">
        <label class="field"><span>Full Legal Name</span><input name="full_name" value="${esc(prev.full_name || hire.full_name)}" required maxlength="160" /></label>
        <label class="field"><span>Date of Birth</span><input type="date" name="dob" value="${esc(prev.dob || '')}" required /></label>
        <label class="field"><span>Mobile Phone</span><input type="tel" name="phone" value="${esc(prev.phone || '')}" required maxlength="40" placeholder="(757) 555-0100" /></label>
        <label class="field"><span>Street Address</span><input name="street" value="${esc(prev.street || '')}" required maxlength="200" /></label>
        <label class="field"><span>City, State &amp; ZIP</span><input name="city_state_zip" value="${esc(prev.city_state_zip || '')}" required maxlength="140" placeholder="Williamsburg, VA 23188" /></label>
        <label class="field"><span>Federal W-4 Filing Status</span><select name="w4_status">
          <option ${prev.w4_status === 'Single or Married filing separately' ? 'selected' : ''}>Single or Married filing separately</option>
          <option ${prev.w4_status === 'Married filing jointly' ? 'selected' : ''}>Married filing jointly</option>
          <option ${prev.w4_status === 'Head of household' ? 'selected' : ''}>Head of household</option>
        </select></label>
        <label class="field"><span>Virginia VA-4 Exemptions</span><input type="number" min="0" max="20" name="va4_exemptions" value="${esc(prev.va4_exemptions || '1')}" required /></label>
        <label class="field"><span>Emergency Contact Name</span><input name="emergency_name" value="${esc(prev.emergency_name || '')}" required maxlength="140" /></label>
        <label class="field"><span>Emergency Contact Phone</span><input type="tel" name="emergency_phone" value="${esc(prev.emergency_phone || '')}" required maxlength="40" /></label>
        <div class="item-actions" style="grid-column:1/-1"><button class="pill mint" type="submit" id="empIntakeSubmit">Submit &amp; Generate SignWell Packet</button></div>
      </form>
      <div style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--border)">
        <div style="font-weight:700;font-size:13px;margin-bottom:4px">Optional: Upload Pre-Offer / Eligibility Document (HRWC WIOA Approval or Signed Form 8850)</div>
        <p class="small muted" style="margin:0 0 8px">Uploads directly to Price Point Outlet's private HR vault (PDF, JPG, or PNG, max 8 MB).</p>
        <form id="empDocUploadForm" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
          <select name="doc_type" style="padding:7px 10px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--ink);font-size:12.5px">
            <option value="HRWC_OJT_APPROVAL">HRWC WIOA / OJT Approval</option>
            <option value="WOTC_FORM_8850">Signed IRS Form 8850 (Page 1)</option>
            <option value="OTHER_PRE_OFFER">Other Eligibility Document</option>
          </select>
          <input type="file" name="file" accept=".pdf,image/jpeg,image/png,image/webp" required style="font-size:12.5px" />
          <button class="pill outline" type="submit" id="empDocUploadBtn">Upload to HR Vault</button>
        </form>
        ${docsHtml}
      </div>`;
    $('empDocUploadForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('empDocUploadBtn');
      btn.disabled = true;
      btn.textContent = 'Uploading…';
      try {
        const res = await fetch('/api/portal/onboarding/upload', { method: 'POST', credentials: 'same-origin', body: new FormData(e.target) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
        toast('Document uploaded securely to HR vault!');
        await loadOnboarding();
      } catch (err) {
        toast(String(err.message || err).replace(/_/g, ' '), true);
        btn.disabled = false;
        btn.textContent = 'Upload to HR Vault';
      }
    });
    $('empIntakeForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('empIntakeSubmit');
      btn.disabled = true;
      btn.textContent = 'Generating SignWell packet…';
      const fd = new FormData(e.target);
      try {
        const res = await api('onboarding/intake', { method: 'POST', body: Object.fromEntries(fd.entries()) });
        if (res.signwellError) toast(`Saved intake (SignWell notice: ${res.signwellError})`, true);
        else toast('Onboarding packet generated! Click below to sign.');
        await loadOnboarding();
      } catch (err) {
        toast(String(err.message || err).replace(/_/g, ' '), true);
        btn.disabled = false;
        btn.textContent = 'Submit & Generate SignWell Packet';
      }
    });
  } catch { /* non-fatal */ }
}

async function init() {
  applyI18n();
  $('langBtn').addEventListener('click', () => toggleLang(() => { renderWho(); renderList(); }));
  $('backBtn').addEventListener('click', () => { $('docView').classList.add('hidden'); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  try {
    me = await api('me');
    renderWho();
    if (me.role === 'admin') $('brainTile').classList.remove('hidden');
    await loadOnboarding();
    docs = (await api('staff/docs')).docs || [];
    renderList();
  } catch {
    $('docList').innerHTML = `<p class="status err">${esc(t('err_generic'))}</p>`;
  }
}

init();
