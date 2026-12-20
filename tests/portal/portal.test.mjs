// Tier 5 CI tests for the Corporate Brain lint engine, renderer, and auth helpers (node --test, zero deps).
import test from 'node:test';
import assert from 'node:assert/strict';
import { lintDocument, lintCorpus, scanSecrets, parseActivityLog, deadlineRadar } from '../../portal/assets/brain-lint.js';
import { renderMarkdown } from '../../portal/assets/markdown.js';
import { parseEmailList, isBrainPath } from '../../portal-backend/auth.js';
import { buildContextBrief } from '../../portal-backend/context-brief.js';
import { buildDriveLinkIndex, autoLinkDriveHtml, linkifyEvidenceText } from '../../portal/assets/drive-links.js';
import { buildGbpCalendarDays } from '../../portal/assets/gbp-hours.js';
import { renderTodosMarkdown, renderDecisionsMarkdown, renderContactsMarkdown, renderAccountsMarkdown, renderMetricsMarkdown, buildWeeklyReviewHtml } from '../../workers/brain-backup/src/index.js';
import { buildGmailQuery, matchInboxRule, parseEmailDate } from '../../portal/assets/inbox-rules.js';
import { isTier1InboxAlert, buildTier1AlertHtml, buildDeadlineEvents, parsePpoBooksCsv, parseOnboardingSheets, normalizeStartDateIso, summarizeGbpTraffic, renderWeeklyTrafficHtml } from '../../portal/assets/brain-automations.js';

const LOG = (rows) => `# 07\n<!-- ACTIVITY_LOG_TABLE_START -->\n| Date | C | E | V |\n| :--- | :--- | :--- | :--- |\n${rows.map((d) => `| **\`${d}\`** | Cat | Event | Ref |`).join('\n')}\n<!-- ACTIVITY_LOG_TABLE_END -->\n`;

test('secrets: blocks SSN, tokens, private keys; allows corporate FEIN', () => {
  assert.equal(scanSecrets('SSN 123-45-6789')[0].id, 'SSN');
  assert.equal(scanSecrets('FEIN 82-2440326').length, 0);
  assert.equal(scanSecrets('ST-4 10-822440326F-001').length, 0);
  assert.equal(scanSecrets('ST-4 10-123456789F').some((h) => h.id === 'SSN_ST4'), true);
  assert.equal(scanSecrets('GOCSPX-abcdefghijklmnop')[0].id, 'GOOGLE_SECRET');
  assert.equal(scanSecrets('-----BEGIN PRIVATE KEY-----')[0].id, 'PRIVATE_KEY');
  assert.equal(scanSecrets('Phone (757) 504-4436, date 2026-12-18').length, 0);
});

test('lint: JSON docs must parse; facts schema enforced', () => {
  assert.equal(lintDocument({ slug: 'x', kind: 'json', content: '{bad' }).errors[0].rule, 'JSON');
  const r = lintDocument({ slug: 'canonical-facts', kind: 'json', content: '{"lastVerified":"2026-12-18"}' });
  assert.ok(r.errors.some((e) => e.rule === 'FACTS_SCHEMA'));
});

test('lint: activity log markers and chronological order', () => {
  assert.equal(parseActivityLog(LOG(['2026-12-01', '2026-12-02'])).newest, '2026-12-02');
  const bad = lintDocument({ slug: '07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG', kind: 'markdown', content: LOG(['2026-12-05', '2026-12-01']) });
  assert.ok(bad.errors.some((e) => e.rule === 'LOG_ORDER'));
  const noMarker = lintDocument({ slug: '07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG', kind: 'markdown', content: '# 07\n' });
  assert.ok(noMarker.errors.some((e) => e.rule === 'LOG_MARKERS'));
});

test('lint: broken internal links warn, never block', () => {
  const r = lintDocument({ slug: 'a', kind: 'markdown', content: '# A\n[x](MISSING.md)' }, { knownSlugs: new Set(['a']) });
  assert.equal(r.errors.length, 0);
  assert.equal(r.warnings[0].rule, 'LINK');
});

test('radar: overdue, warning window, done', () => {
  const now = new Date('2026-12-18T15:00:00Z');
  const items = deadlineRadar({ expirationsAndDeadlines: [
    { id: 'a', title: 'Past', dueDate: '2026-12-01' },
    { id: 'b', title: 'Soon', dueDate: '2026-12-25', warningDays: 30 },
    { id: 'c', title: 'Filed', dueDate: '2026-12-01', status: 'Filed' }
  ] }, now);
  assert.deepEqual(items.map((i) => i.state), ['OVERDUE', 'DONE', 'WARN']);
});

test('corpus: freshness warning when lastVerified lags newest log row', () => {
  const docs = [
    { slug: 'canonical-facts', kind: 'json', content: JSON.stringify({ lastVerified: '2026-12-01', entity: {}, registrations: {}, expirationsAndDeadlines: [] }) },
    { slug: '07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG', kind: 'markdown', content: LOG(['2026-12-10']) }
  ];
  const r = lintCorpus(docs, new Date('2026-12-18T12:00:00Z'));
  assert.equal(r.errors.length, 0);
  assert.ok(r.warnings.some((w) => w.rule === 'FRESHNESS'));
});

test('renderer: escapes HTML and unsafe links (XSS)', () => {
  const html = renderMarkdown('<script>alert(1)</script>\n\n[x](javascript:alert(1)) [y](https://ok.example)');
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('javascript:'));
  assert.ok(html.includes('href="https://ok.example"'));
  assert.ok(html.includes('rel="noopener noreferrer"'));
});

test('renderer: tables, alerts, <br> in cells, task lists, bold code', () => {
  const html = renderMarkdown('| A | B |\n| :--- | ---: |\n| `x|y` | **`$67,481.00`**<br>2 |\n\n> [!WARNING] Careful\n\n- [x] done');
  assert.ok(html.includes('<table>'));
  assert.ok(html.includes('<code>x|y</code>'));
  assert.ok(html.includes('<strong><code>$67,481.00</code></strong><br>2'));
  assert.ok(html.includes('md-alert-warning'));
  assert.ok(html.includes('checked'));
});

test('auth helpers: email list parsing and brain path matching', () => {
  assert.deepEqual(parseEmailList(' A@x.com, bad, b@y.org '), ['a@x.com', 'b@y.org']);
  assert.equal(isBrainPath('/portal/brain/'), true);
  assert.equal(isBrainPath('/api/portal/brain/docs'), true);
  assert.equal(isBrainPath('/portal/brainy'), false);
  assert.equal(isBrainPath('/portal/'), false);
});

test('phase 2: task/decision Drive exports and Monday review HTML escape unsafe text', () => {
  const todos = [{ id: 'TODO-01', priority: 'HIGH', status: 'OPEN', title: 'Check <script>x</script>', due_date: '2027-01-08', decision_id: 'DEC-001', owner: 'Amanda Fekete' }];
  const decisions = [{ id: 'DEC-001', date: '2026-12-18', status: 'REVISIT', title: 'Warehouse plan', decided_by: 'Amanda Fekete', review_date: '2027-01-05', rationale: 'Sprinkler clearance' }];
  assert.ok(renderTodosMarkdown(todos).includes('TODO-01'));
  assert.ok(renderDecisionsMarkdown(decisions).includes('DEC-001'));
  const html = buildWeeklyReviewHtml({
    date: '2026-12-28',
    lint: { errors: [], warnings: [], radar: [{ title: 'Passport', due: '2027-06-05', left: 159, state: 'WARN' }] },
    todos,
    decisions
  });
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('TODO-01'));
  assert.ok(html.includes('DEC-001'));
  assert.ok(html.includes('Passport'));
});

test('phase 3: contacts and accounts map Drive exports render cleanly', () => {
  const cm = renderContactsMarkdown([{ id: 'CON-001', category: 'Accounting/CPA', name: 'Crystal Fountain', organization: 'T & K Accounting', email: 'Crystal@t-kaccounting.com', phone: '(757) 345-6690', last_contact: '2026-12-18' }]);
  const am = renderAccountsMarkdown([{ id: 'ACC-001', category: 'Cloud/Web', service: 'Cloudflare', login_identifier: 'Primary Store Google Account', mfa_holder: 'Amanda Fekete', recovery_method: 'Backup codes' }]);
  assert.ok(cm.includes('CON-001') && cm.includes('T & K Accounting'));
  assert.ok(am.includes('ACC-001') && am.includes('No passwords or secrets stored'));
});

test('phase 4: zero-AI inbox rules, freshness radar, and metrics Drive export', () => {
  assert.equal(matchInboxRule('SBSD <noreply@sbsd.virginia.gov>').id, 'VA_SWAM');
  assert.equal(matchInboxRule('CAGEReview@dla.mil').id, 'FED_SAM_CAGE');
  assert.equal(matchInboxRule('Crystal <Crystal@t-kaccounting.com>').id, 'TAX_CPA');
  assert.equal(matchInboxRule('random@example.com'), null);
  assert.ok(buildGmailQuery(7).includes('from:sbsd.virginia.gov'));
  assert.equal(parseEmailDate('Thu, 18 Dec 2026 19:00:00 -0500'), '2026-12-18');
  const stale = lintCorpus([
    { slug: '01_ENTITY', kind: 'markdown', content: '# 01\n', updated_at: '2026-01-01T00:00:00Z' },
    { slug: 'canonical-facts', kind: 'json', content: JSON.stringify({ lastVerified: '2026-12-18', entity: {}, registrations: {}, expirationsAndDeadlines: [] }), updated_at: '2026-12-18T00:00:00Z' },
    { slug: '07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG', kind: 'markdown', content: LOG(['2026-12-18']), updated_at: '2026-12-18T00:00:00Z' }
  ], new Date('2026-12-18T12:00:00Z'));
  assert.ok(stale.staleDocs.some((s) => s.slug === '01_ENTITY'));
  assert.ok(renderMetricsMarkdown([{ month: '2026-11', net_store_sales: 75260.41, other_revenue: 0, truckloads: 0, cash_eoy: 50121.57, heloc_balance: 25000, notes: 'Nov' }]).includes('75,260.41'));
});

test('context briefing: compiles compact Markdown & JSON summary from D1 records', () => {
  const brief = buildContextBrief({
    docs: [
      { slug: 'canonical-facts', title: 'Facts', kind: 'json', audience: 'brain', revision: 1, content: JSON.stringify({ lastVerified: '2026-12-18', entity: { legalName: 'DP Productions Incorporated', dba: 'Price Point Outlet', vaSccEntityId: '08204760', fein: '82-2440326' }, registrations: {}, expirationsAndDeadlines: [{ title: 'Passport', dueDate: '2027-06-05', warningDays: 180 }] }) },
      { slug: '07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG', title: 'Log', kind: 'markdown', audience: 'brain', revision: 2, content: LOG(['2026-12-18']) }
    ],
    todos: [{ id: 'TODO-10', priority: 'HIGH', status: 'OPEN', title: 'Submit SBA WOSB', due_date: '', decision_id: 'DEC-001', evidence: 'SAM' }],
    decisions: [{ id: 'DEC-001', date: '2026-12-18', status: 'ACTIVE', title: 'Cloud Brain', rationale: 'Zero AI' }],
    contacts: [{ id: 'CON-001', status: 'ACTIVE', category: 'CPA', name: 'Crystal', organization: 'T & K', email: 'c@t-k.com', phone: '' }],
    metrics: [{ month: '2026-11', net_store_sales: 75260.41, truckloads: 2, cash_eoy: 50121, heloc_balance: 25000, notes: '' }],
    inbox: [{ gmail_id: 'abc', received_at: '2026-12-18', sender: 'sbsd@va.gov', subject: 'SWaM update', suggested_category: 'SWaM', status: 'PENDING' }],
    now: new Date('2026-12-18T12:00:00Z')
  });
  assert.ok(brief.markdown.includes('TODO-10'));
  assert.ok(brief.markdown.includes('DEC-001'));
  assert.ok(brief.markdown.includes('SWaM update'));
  assert.equal(brief.summary.counts.activeTodos, 1);
  assert.equal(brief.summary.counts.pendingInbox, 1);
});

test('drive auto-linker: extracts Ch 06 URLs, links filenames/IDs, never nests anchors', () => {
  const ch06 = '| **03** | `02_Articles_of_Incorporation.pdf` | PDF | [View PDF (`169Bl0bQ...`)](https://drive.google.com/file/d/169Bl0bQ1iI-gVRhfGJZYQ7CkKDen3cQL/view) | Charter |';
  const idx = buildDriveLinkIndex(ch06);
  assert.equal(idx.byName.get('02_Articles_of_Incorporation.pdf'), 'https://drive.google.com/file/d/169Bl0bQ1iI-gVRhfGJZYQ7CkKDen3cQL/view');
  const linked = autoLinkDriveHtml('<p>See <code>02_Articles_of_Incorporation.pdf</code> and <a href="https://example.com">02_Articles_of_Incorporation.pdf</a></p>', idx);
  assert.equal((linked.match(/<a /g) || []).length, 2);
  assert.ok(linked.includes('https://drive.google.com/file/d/169Bl0bQ1iI-gVRhfGJZYQ7CkKDen3cQL/view'));
  const ev = linkifyEvidenceText('S-CORP #02 (169Bl0bQ1iI-gVRhfGJZYQ7CkKDen3cQL)', idx);
  assert.ok(ev.includes('https://drive.google.com/file/d/169Bl0bQ1iI-gVRhfGJZYQ7CkKDen3cQL/view'));
});

test('gbp-hours: builds open days and overrides with GBP special hours', () => {
  const days = buildGbpCalendarDays({
    regularPeriods: [
      { openDay: 'THURSDAY', openTime: { hours: 10 }, closeTime: { hours: 18 } },
      { openDay: 'FRIDAY', openTime: { hours: 10 }, closeTime: { hours: 18 } },
      { openDay: 'SUNDAY', openTime: { hours: 10 }, closeTime: { hours: 17 } }
    ],
    specialPeriods: [
      { startDate: { year: 2026, month: 12, day: 25 }, closed: true }
    ],
    startIso: '2026-12-24',
    days: 4
  });
  assert.equal(days.get('2026-12-24').title, 'Store Open: 10a–6p');
  assert.equal(days.get('2026-12-25').title, 'Store Closed (GBP Special Hours)');
  assert.equal(days.has('2026-12-26'), false); // Saturday omitted in fixture
  assert.equal(days.get('2026-12-27').title, 'Store Open: 10a–5p');
});

test('brain-automations: Tier-1 alerts, deadline calendar builder, PPO Books CSV, onboarding sheets', () => {
  assert.equal(isTier1InboxAlert({ id: 'GRANTS' }), true);
  assert.equal(isTier1InboxAlert({ id: 'GOOGLE_GSC' }), false);
  const alertHtml = buildTier1AlertHtml([{ category: 'Grants', sender: 'a@mainstreet.org', subject: 'Window <Open>', snippet: 'Apply now', threadId: 't1' }]);
  assert.ok(alertHtml.includes('Window &lt;Open&gt;'));
  assert.ok(alertHtml.includes('mail.google.com'));

  const dlEvents = buildDeadlineEvents({
    factsJson: JSON.stringify({ deadlines: [{ id: 'f941', name: 'Q4 Form 941', date: '2027-01-31' }, { id: 'done', name: 'Old', date: '2026-01-01', status: 'DONE' }] }),
    todos: [
      { id: 'TODO-18', title: 'Grant Plan: Execute Q1', priority: 'MEDIUM', status: 'OPEN', due_date: '2027-01-31' },
      { id: 'TODO-01', title: 'Done Task', status: 'DONE', due_date: '2026-12-17' }
    ]
  });
  assert.equal(dlEvents.size, 2);
  assert.equal(dlEvents.get('radar:f941').endDate, '2027-02-01');
  assert.ok(dlEvents.get('todo:TODO-18').title.includes('TODO-18'));

  const books = parsePpoBooksCsv('Meta row\nMonth,Status,Gross receipts,Sales before tax,Card fees,Unexplained,Open items,Sales tax return due\n2026-11,READY,"$80,506.15","$75,260.41","$1,460.07",0,2,2026-12-20\n2026 total,,"$546,565.63","$508,613.73","$8,741.11",2,61,\n');
  assert.equal(books.length, 1);
  assert.equal(books[0].month, '2026-11');
  assert.equal(books[0].netStoreSales, 75260.41);

  const hires = parseOnboardingSheets({
    intakeCsv: 'Timestamp,Full Legal Name,Email Address,Phone Number\n2027-01-05,Jane Doe,jane@example.com,757-555-0100\n',
    offerCsv: 'Timestamp,Candidate Email,Position Title,Employment Status,Hourly Pay Rate,Target Start Date\n2027-01-05,jane@example.com,Warehouse Associate,Full-Time,$16.50,01/15/2027\n'
  });
  assert.equal(hires.length, 1);
  assert.equal(hires[0].rate, '16.50');
  assert.equal(normalizeStartDateIso(hires[0].startDate, '2027-01-05'), '2027-01-15');

  const gbpSum = summarizeGbpTraffic({
    curStartIso: '2026-12-11',
    perfJson: {
      multiDailyMetricTimeSeries: [{
        dailyMetricTimeSeries: [
          { dailyMetric: 'BUSINESS_IMPRESSIONS_MOBILE_SEARCH', timeSeries: { datedValues: [{ date: { year: 2026, month: 12, day: 10 }, value: '50' }, { date: { year: 2026, month: 12, day: 12 }, value: '120' }] } },
          { dailyMetric: 'WEBSITE_CLICKS', timeSeries: { datedValues: [{ date: { year: 2026, month: 12, day: 12 }, value: '25' }] } }
        ]
      }]
    }
  });
  assert.equal(gbpSum.cur.totalImp, 120);
  assert.equal(gbpSum.prev.totalImp, 50);
  const trafficHtml = renderWeeklyTrafficHtml({ windowLabel: '2026-12-11 to 2026-12-17', gbp: gbpSum, gsc: { clicks: 40, prevClicks: 30, impressions: 500, topPages: [{ page: 'https://pricepointoutlet.us/visit', clicks: 20, impressions: 200 }], topQueries: [{ query: 'price point outlet', clicks: 15, impressions: 100, position: 1.2 }] } });
  assert.ok(trafficHtml.includes('Total Google Views'));
  assert.ok(trafficHtml.includes('/visit'));
});
