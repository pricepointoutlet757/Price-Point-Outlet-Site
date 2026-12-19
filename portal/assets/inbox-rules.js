/**
 * Zero-AI deterministic Gmail inbox intake rules for Price Point Outlet.
 * Used by workers/brain-backup (hourly cron `0 * * * *`) and tested in CI.
 */

export const INBOX_RULES = [
  { id: 'VA_SWAM', domains: ['sbsd.virginia.gov'], category: 'Virginia SWaM (#849502)' },
  { id: 'FED_SAM_CAGE', domains: ['sam.gov', 'dla.mil', 'fsd.gov', 'gsa.gov'], category: 'Federal B2G (SAM.gov / CAGE)' },
  { id: 'FED_SBA_WOSB', domains: ['sba.gov'], category: 'Federal SBA WOSB' },
  { id: 'VA_EVA', domains: ['dgs.virginia.gov', 'eva.virginia.gov', 'cgieva.com'], category: 'Virginia eVA (SUP379054)' },
  { id: 'GRANTS', domains: ['fund-nation.org', 'ekccf.org', 'ambergrantsforwomen.com', 'ifundwomen.com', 'galaxyofstars.org', 'hiddenstar.org', 'helloalice.com', 'lisc.org', 'mainstreet.org', 'uschamber.com', 'uschamberfoundation.org', 'toryburchfoundation.org'], category: 'Grants & Capital' },
  { id: 'TAX_CPA', domains: ['t-kaccounting.com'], category: 'Tax & Accounting (CPA)' },
  { id: 'WORKFORCE_JCC', domains: ['theworkforcecouncil.org', 'jamescitycountyva.gov'], category: 'Workforce & Economic Dev' },
  { id: 'GOOGLE_GSC', exactEmails: ['sc-noreply@google.com'], domains: [], category: 'Search Console & SEO' }
];

/** Build a single Gmail search query covering all monitored sender domains over the last N days. */
export function buildGmailQuery(days = 7) {
  const froms = INBOX_RULES.flatMap((r) => [
    ...(r.domains || []).map((d) => `from:${d}`),
    ...(r.exactEmails || []).map((e) => `from:${e}`)
  ]);
  return `(${froms.join(' OR ')}) newer_than:${days}d`;
}

/** Match a sender header string against INBOX_RULES. Returns rule or null. */
export function matchInboxRule(fromHeader) {
  const raw = String(fromHeader || '').toLowerCase();
  const addrMatch = raw.match(/([a-z0-9._%+-]+@[a-z0-9.-]+)/);
  if (!addrMatch) return null;
  const email = addrMatch[1];
  const host = email.split('@')[1];
  for (const rule of INBOX_RULES) {
    if ((rule.exactEmails || []).includes(email)) return rule;
    if ((rule.domains || []).some((d) => host === d || host.endsWith(`.${d}`))) return rule;
  }
  return null;
}

/** Parse RFC 2822 Date header into YYYY-MM-DD (America/New_York). */
export function parseEmailDate(dateHeader, fallbackIso = new Date().toISOString()) {
  const d = new Date(dateHeader || fallbackIso);
  const valid = Number.isNaN(d.getTime()) ? new Date(fallbackIso) : d;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(valid);
}
