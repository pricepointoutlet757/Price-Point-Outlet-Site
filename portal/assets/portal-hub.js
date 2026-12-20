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

function renderProgressBar(activeStep) {
  const steps = [
    { n: 1, label: '1. Personal & Contact' },
    { n: 2, label: '2. Tax & Work Auth' },
    { n: 3, label: '3. Sign Documents' },
    { n: 4, label: '4. Ready for Day 1' }
  ];
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:6px;margin:10px 0 14px">${steps.map((s) => {
    const state = s.n < activeStep ? 'COMPLETE' : (s.n === activeStep ? (activeStep === 4 ? 'COMPLETE' : 'IN PROGRESS') : 'PENDING');
    const bg = state === 'COMPLETE' ? 'rgba(0,208,156,.14)' : (state === 'IN PROGRESS' ? 'rgba(255,222,89,.12)' : 'rgba(255,255,255,.02)');
    const bd = state === 'COMPLETE' ? 'rgba(0,208,156,.45)' : (state === 'IN PROGRESS' ? 'rgba(255,222,89,.45)' : 'var(--border)');
    const pill = state === 'COMPLETE' ? 's-OPEN' : (state === 'IN PROGRESS' ? 's-TRIGGERED' : 's-CLOSED');
    return `<div style="padding:7px 9px;border-radius:8px;border:1px solid ${bd};background:${bg}">
      <div style="font-size:12px;font-weight:700;margin-bottom:3px">${s.label}</div>
      <span class="badge ${pill}" style="font-size:10px">${state}</span>
    </div>`;
  }).join('')}</div>`;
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
        ${renderProgressBar(4)}
        <p class="small muted" style="margin:6px 0 0">${esc(hire.position)} · ${esc(hire.employment_status)}${hire.start_date ? ` · Start: ${esc(hire.start_date)}` : ''}. All onboarding steps are complete and recorded. Use the Staff Resources below to prepare for Day 1.</p>`;
      return;
    }
    if (hire.stage === 'READY_TO_SIGN' && hire.signwell_url) {
      card.innerHTML = `<div class="item-head"><span class="badge s-IN_PROGRESS">STEP 3 OF 4 · READY TO SIGN</span><strong>${esc(hire.full_name)} — ${esc(hire.position)}</strong></div>
        ${renderProgressBar(3)}
        <p class="small" style="margin:6px 0 10px">Your Offer Letter, Federal Form W-4, and Virginia Form VA-4 are ready for encrypted e-signature. Enter your Social Security Number securely inside SignWell.</p>
        <div class="item-actions">
          <a class="pill mint" href="${esc(hire.signwell_url)}" target="_blank" rel="noopener noreferrer">Review &amp; Sign Documents in SignWell ↗</a>
          <button class="pill outline" type="button" id="refreshSignBtn">I Finished Signing — Refresh Status</button>
        </div>`;
      $('refreshSignBtn')?.addEventListener('click', () => loadOnboarding());
      return;
    }
    let prev = {};
    try { prev = JSON.parse(hire.intake_json || '{}'); } catch { /* ignore */ }
    const nameParts = String(hire.full_name || '').trim().split(/\s+/);
    const defFirst = prev.first_name || nameParts[0] || '';
    const defLast = prev.last_name || (nameParts.length > 1 ? nameParts.slice(1).join(' ') : '');
    const uploadedDocs = Array.isArray(prev.uploaded_docs) ? prev.uploaded_docs : [];
    const docsHtml = uploadedDocs.length
      ? `<div class="small" style="margin-top:8px"><strong>On Record (Secure HR Vault):</strong> ${uploadedDocs.map((d) => `<a href="${esc(d.webViewLink)}" target="_blank" rel="noopener noreferrer">${esc(d.doc_type)}: ${esc(d.file_name)}</a>`).join(' · ')}</div>`
      : '';

    const renderIntakeWizard = (wizardStep) => {
      card.innerHTML = `<div class="item-head"><span class="badge s-TRIGGERED">STEP ${wizardStep} OF 4 · ${wizardStep === 1 ? 'PERSONAL & CONTACT' : 'TAX & WORK AUTHORIZATION'}</span><strong>Welcome, ${esc(hire.full_name)}! (${esc(hire.position)})</strong></div>
        ${renderProgressBar(wizardStep)}
        <p class="small muted" style="margin:0 0 12px">${esc(hire.employment_status)}${hire.hourly_rate ? ` · $${esc(hire.hourly_rate)}/hr` : ''}${hire.start_date ? ` · Target Start: ${esc(hire.start_date)}` : ''}. <strong>Do not enter your SSN here</strong> — you will enter it safely inside encrypted SignWell in Step 3.</p>
        <form id="empIntakeForm">
          <div id="wizStep1" class="grid cols-2 ${wizardStep === 1 ? '' : 'hidden'}">
            <label class="field"><span>First Name</span><input name="first_name" value="${esc(prev.first_name ?? defFirst)}" required maxlength="80" /></label>
            <label class="field"><span>Middle Initial (optional)</span><input name="middle_initial" value="${esc(prev.middle_initial || '')}" maxlength="10" /></label>
            <label class="field"><span>Last Name (Family Name)</span><input name="last_name" value="${esc(prev.last_name ?? defLast)}" required maxlength="80" /></label>
            <label class="field"><span>Date of Birth</span><input type="date" name="dob" value="${esc(prev.dob || '')}" required /></label>
            <label class="field"><span>Mobile Phone Number</span><input type="tel" name="phone" value="${esc(prev.phone || '')}" required maxlength="40" placeholder="(757) 555-0100" /></label>
            <label class="field"><span>Email Address</span><input type="email" name="email" value="${esc(hire.email)}" readonly style="opacity:.85" /></label>
            <label class="field"><span>Home Street Address</span><input name="street" value="${esc(prev.street || '')}" required maxlength="200" /></label>
            <label class="field"><span>Apt / Unit Number (optional)</span><input name="apt" value="${esc(prev.apt || '')}" maxlength="40" /></label>
            <label class="field"><span>City</span><input name="city" value="${esc(prev.city || '')}" required maxlength="80" placeholder="Williamsburg" /></label>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <label class="field"><span>State</span><input name="state" value="${esc(prev.state || 'VA')}" required maxlength="2" placeholder="VA" /></label>
              <label class="field"><span>ZIP Code</span><input name="zip" value="${esc(prev.zip || '')}" required maxlength="16" placeholder="23188" /></label>
            </div>
            <label class="field"><span>Emergency Contact Full Name &amp; Relationship</span><input name="emergency_name" value="${esc(prev.emergency_name || '')}" required maxlength="140" placeholder="Jane Doe (Spouse)" /></label>
            <label class="field"><span>Emergency Contact Phone Number</span><input type="tel" name="emergency_phone" value="${esc(prev.emergency_phone || '')}" required maxlength="40" placeholder="(757) 555-0199" /></label>
            <div class="item-actions" style="grid-column:1/-1">
              <button class="pill mint" type="button" id="wizNextBtn">Next: Step 2 (Tax &amp; Work Auth) &rarr;</button>
            </div>
          </div>

          <div id="wizStep2" class="grid cols-2 ${wizardStep === 2 ? '' : 'hidden'}">
            <label class="field" style="grid-column:1/-1"><span>Federal W-4 Filing Status</span>
              <span class="small muted" style="font-weight:400;line-height:1.45">Pick the same status you use on your yearly federal taxes. Pick &ldquo;Single&rdquo; if you are unmarried with no dependents (or married filing separately). Pick &ldquo;Head of household&rdquo; ONLY if you are unmarried AND pay more than half the cost of a home for yourself and a child or dependent. Pick &ldquo;Married filing jointly&rdquo; if you are married and file one tax return together.</span>
              <select name="w4_status">
                <option ${prev.w4_status === 'Single or Married filing separately' ? 'selected' : ''}>Single or Married filing separately</option>
                <option ${prev.w4_status === 'Married filing jointly or Qualifying surviving spouse' ? 'selected' : ''}>Married filing jointly or Qualifying surviving spouse</option>
                <option ${prev.w4_status === 'Head of household' ? 'selected' : ''}>Head of household</option>
              </select></label>
            <label class="field" style="grid-column:1/-1"><span>Federal W-4 Step 2(c) — Multiple Jobs or Spouse Works?</span>
              <span class="small muted" style="font-weight:400;line-height:1.45">Choose &ldquo;Yes&rdquo; ONLY if you work two jobs at the same time (or you are married filing jointly and your spouse also works) and both jobs pay roughly similar amounts. Otherwise, choose &ldquo;No.&rdquo;</span>
              <select name="w4_multiple_jobs">
                <option ${prev.w4_multiple_jobs !== 'Yes' ? 'selected' : ''}>No</option>
                <option ${prev.w4_multiple_jobs === 'Yes' ? 'selected' : ''}>Yes</option>
              </select></label>
            <label class="field" style="grid-column:1/-1"><span>Federal W-4 Step 3 — Total Dependent Credit ($0 if none)</span>
              <span class="small muted" style="font-weight:400;line-height:1.45">Only fill this in if you claim children or dependents on your taxes: enter $2,000 for each child under age 17, plus $500 for any other dependent (if household income is under $200,000, or $400,000 married). Enter $0 if you have no dependents or are unsure.</span>
              <input type="number" min="0" step="1" name="w4_dependents" value="${esc(prev.w4_dependents || '0')}" /></label>
            <label class="field" style="grid-column:1/-1"><span>Federal W-4 Step 4(c) — Extra Federal Withholding per Pay Period ($0 if none)</span>
              <span class="small muted" style="font-weight:400;line-height:1.45">Optional: enter a dollar amount ONLY if you want extra federal tax taken out of every paycheck to help avoid owing money at tax time. Most people enter $0.</span>
              <input type="number" min="0" step="1" name="w4_extra" value="${esc(prev.w4_extra || '0')}" /></label>
            <label class="field" style="grid-column:1/-1"><span>Virginia Form VA-4 — Total Exemptions (usually 1 for yourself; 0 if claiming none)</span>
              <span class="small muted" style="font-weight:400;line-height:1.45">This tells Virginia how much state tax to hold from your paycheck. Count 1 for yourself, plus 1 for your spouse (if filing jointly and not claimed elsewhere), plus 1 for each dependent. Most single workers enter 1 (or 0 if you want maximum state tax withheld).</span>
              <input type="number" min="0" max="20" name="va4_exemptions" value="${esc(prev.va4_exemptions || '1')}" required /></label>
            <label class="field" style="grid-column:1/-1"><span>Form I-9 Citizenship / Work Authorization Status</span>
              <span class="small muted" style="font-weight:400;line-height:1.45">Select the option that matches your legal right to work in the United States. Most U.S.-born or naturalized workers select &ldquo;U.S. Citizen.&rdquo; (You will show your original ID in person within 3 days of starting.)</span>
              <select name="i9_status">
                <option ${prev.i9_status === 'U.S. Citizen' ? 'selected' : ''}>U.S. Citizen</option>
                <option ${prev.i9_status === 'Noncitizen National of the United States' ? 'selected' : ''}>Noncitizen National of the United States</option>
                <option ${prev.i9_status === 'Lawful Permanent Resident' ? 'selected' : ''}>Lawful Permanent Resident</option>
                <option ${prev.i9_status === 'Alien Authorized to Work' ? 'selected' : ''}>Alien Authorized to Work</option>
              </select></label>
            <div class="item-actions" style="grid-column:1/-1">
              <button class="pill outline" type="button" id="wizBackBtn">&larr; Back to Step 1</button>
              <button class="pill mint" type="submit" id="empIntakeSubmit">Save &amp; Generate SignWell Packet &rarr;</button>
            </div>
          </div>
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

      const saveLocalDraft = () => {
        const fd = new FormData($('empIntakeForm'));
        for (const [k, v] of fd.entries()) prev[k] = v;
      };
      $('wizNextBtn')?.addEventListener('click', () => {
        const step1Inputs = [...$('wizStep1').querySelectorAll('input[required]')];
        for (const inp of step1Inputs) {
          if (!inp.reportValidity()) return;
        }
        saveLocalDraft();
        renderIntakeWizard(2);
      });
      $('wizBackBtn')?.addEventListener('click', () => { saveLocalDraft(); renderIntakeWizard(1); });
      $('empDocUploadForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = $('empDocUploadBtn');
        btn.disabled = true;
        btn.textContent = 'Uploading…';
        try {
          const r = await fetch('/api/portal/onboarding/upload', { method: 'POST', credentials: 'same-origin', body: new FormData(e.target) });
          const data = await r.json().catch(() => ({}));
          if (!r.ok || !data.ok) throw new Error(data.error || `HTTP ${r.status}`);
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
        saveLocalDraft();
        const btn = $('empIntakeSubmit');
        btn.disabled = true;
        btn.textContent = 'Generating SignWell packet…';
        try {
          const r = await api('onboarding/intake', { method: 'POST', body: prev });
          if (r.signwellError) toast(`Saved intake (SignWell notice: ${r.signwellError})`, true);
          else toast('Onboarding packet generated! Proceed to Step 3 to sign.');
          await loadOnboarding();
        } catch (err) {
          toast(String(err.message || err).replace(/_/g, ' '), true);
          btn.disabled = false;
          btn.textContent = 'Save & Generate SignWell Packet →';
        }
      });
    };
    renderIntakeWizard(1);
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
