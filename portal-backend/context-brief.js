/**
 * Token-efficient Corporate Brain context briefing builder (zero AI).
 * Used by GET /api/portal/brain/context for Antigravity, future embedded portal AI, or MCP clients.
 */
import { lintCorpus, parseActivityLog } from '../portal/assets/brain-lint.js';

const usd = (n) => `$${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

export function buildContextBrief({ docs = [], todos = [], decisions = [], contacts = [], metrics = [], inbox = [], now = new Date() }) {
  const lint = lintCorpus(docs, now);
  const factsDoc = docs.find((d) => d.slug === 'canonical-facts');
  const logDoc = docs.find((d) => d.slug === '07_CORPORATE_TIMELINE_AND_ACTIVITY_LOG');
  let facts = {};
  try { facts = factsDoc ? JSON.parse(factsDoc.content) : {}; } catch { /* ignore */ }

  const activeTodos = todos.filter((t) => t.status !== 'DONE');
  const activeDecs = decisions.filter((d) => d.status !== 'SUPERSEDED');
  const activeContacts = contacts.filter((c) => c.status === 'ACTIVE');
  const pendingInbox = inbox.filter((i) => i.status === 'PENDING');
  const recentMetrics = metrics.slice(-6);
  const radarHot = (lint.radar || []).filter((r) => r.state === 'OVERDUE' || r.state === 'WARN' || (r.state === 'OK' && r.left <= 60));

  // Extract last 10 rows from Chapter 07 table.
  let recentLogLines = [];
  if (logDoc && parseActivityLog(logDoc.content).valid) {
    const endIdx = logDoc.content.indexOf('<!-- ACTIVITY_LOG_TABLE_END -->');
    const startIdx = logDoc.content.indexOf('<!-- ACTIVITY_LOG_TABLE_START -->');
    recentLogLines = logDoc.content
      .slice(startIdx, endIdx)
      .split('\n')
      .filter((l) => /^\|\s*\*\*`\d{4}-\d{2}-\d{2}`/.test(l))
      .slice(-10);
  }

  const lines = [
    '# Price Point Outlet — Corporate Brain Context Briefing',
    `Generated: ${now.toISOString().slice(0, 16)}Z · Last Verified: ${facts.lastVerified || '—'} · Lint: ${lint.errors.length} err / ${lint.warnings.length} warn`,
    '',
    '## 1. Canonical Entity & Identifiers',
    `- **Legal Entity:** ${facts.entity?.legalName || 'DP Productions Incorporated'} (DBA: ${facts.entity?.dba || 'Price Point Outlet'})`,
    `- **VA SCC ID:** ${facts.entity?.vaSccEntityId || '08204760'} · **FEIN:** ${facts.entity?.fein || '82-2440326'} · **Sole Owner/CEO:** ${facts.principal?.legalName || 'Amanda Fekete'} (100%)`,
    `- **Retail Storefront (Suite E):** 7521-E Richmond Rd, Williamsburg, VA 23188 · **Warehouse (Suite 9):** 7521 Richmond Rd, Suite 9`,
    `- **Registrations:** VA SWaM #849502 · VA eVA SUP379054 (VLIN VA10143610) · Federal SAM.gov UEI T1ZUJUZ99LW8 · JCC BPOL #908277 · VA ST-4 #10-822440326F-001`,
    `- **Drive Vault (PDFs & Scans):** S-CORP Repository (https://drive.google.com/drive/folders/1MWKUsupezpNU6hwb4F77g4UJla_b9nr4)`,
    '',
    '## 2. Deadline & Credential Radar (Overdue / Warn / Next 60d)',
    ...(radarHot.length ? radarHot.map((r) => `- **[${r.state}]** ${r.due} (${r.left}d) — ${r.title}`) : ['- None inside 60-day window.']),
    '',
    `## 3. Active Tasks (${activeTodos.length} active of ${todos.length})`,
    ...(activeTodos.length
      ? activeTodos.map((t) => `- **${t.id}** [${t.priority}/${t.status}]${t.due_date ? ` (Due ${t.due_date})` : ''}${t.decision_id ? ` [${t.decision_id}]` : ''}: ${t.title}${t.evidence ? ` · Ref: ${t.evidence}` : ''}`)
      : ['- No active tasks.']),
    '',
    `## 4. Active Decisions (${activeDecs.length})`,
    ...(activeDecs.length
      ? activeDecs.map((d) => `- **${d.id}** (${d.date}, ${d.status}${d.review_date ? `, review ${d.review_date}` : ''}): ${d.title}${d.rationale ? ` — ${d.rationale}` : ''}`)
      : ['- No active decisions.']),
    '',
    `## 5. Key Contacts (${activeContacts.length} active)`,
    ...(activeContacts.length
      ? activeContacts.map((c) => `- **${c.id}** [${c.category}] ${c.name}${c.organization ? ` (${c.organization})` : ''}${c.email ? ` · ${c.email}` : ''}${c.phone ? ` · ${c.phone}` : ''}`)
      : ['- No contacts.']),
    '',
    '## 6. Recent Monthly Numbers',
    ...(recentMetrics.length
      ? recentMetrics.map((m) => `- **${m.month}:** Net Sales ${usd(m.net_store_sales)} · Truckloads ${m.truckloads}${m.cash_eoy ? ` · Cash ${usd(m.cash_eoy)}` : ''}${m.heloc_balance ? ` · HELOC ${usd(m.heloc_balance)}` : ''}${m.notes ? ` — ${m.notes}` : ''}`)
      : ['- No monthly metrics recorded.']),
    '',
    `## 7. Pending Gmail Inbox Intake (${pendingInbox.length})`,
    ...(pendingInbox.length
      ? pendingInbox.slice(0, 10).map((i) => `- [${i.received_at} · ${i.suggested_category}] ${i.subject} (from ${i.sender}, Gmail [${i.gmail_id}])`)
      : ['- Queue clear.']),
    '',
    '## 8. Recent Activity Log (Last 10 Rows)',
    ...(recentLogLines.length ? recentLogLines : ['- No recent rows.']),
    '',
    '## 9. Deeper Chapters Available On Demand (GET /api/portal/brain/docs/:slug)',
    ...docs.map((d) => `- \`${d.slug}\` (${d.audience}, r${d.revision || 1}) — ${d.title}`)
  ];

  return {
    markdown: `${lines.join('\n')}\n`,
    summary: {
      generatedAt: now.toISOString(),
      lastVerified: facts.lastVerified || '',
      lintErrors: lint.errors.length,
      lintWarnings: lint.warnings.length,
      staleDocs: lint.staleDocs || [],
      counts: { docs: docs.length, activeTodos: activeTodos.length, decisions: activeDecs.length, contacts: activeContacts.length, metrics: metrics.length, pendingInbox: pendingInbox.length }
    }
  };
}
