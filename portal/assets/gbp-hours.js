/**
 * Pure, deterministic Google Business Profile -> Calendar day schedule builder (zero AI).
 * Turns GBP `regularHours.periods` + `specialHours.specialHourPeriods` into 60 days of
 * exact open/special-closed calendar entries so Google Business Profile is the single gospel.
 */

const DAY_NAMES = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

function fmtTime(t) {
  if (!t || typeof t.hours !== 'number') return '';
  const h24 = t.hours;
  const m = Number(t.minutes || 0);
  const suf = h24 >= 12 ? 'p' : 'a';
  const h12 = h24 % 12 || 12;
  return m ? `${h12}:${String(m).padStart(2, '0')}${suf}` : `${h12}${suf}`;
}

function isoDateParts(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { year: y, month: m, day: d };
}

function addDaysIso(startIso, offset) {
  const { year, month, day } = isoDateParts(startIso);
  const dt = new Date(Date.UTC(year, month - 1, day + offset));
  return dt.toISOString().slice(0, 10);
}

function pad2(n) { return String(n).padStart(2, '0'); }

function gbpDateToIso(d) {
  if (!d || !d.year || !d.month || !d.day) return '';
  return `${d.year}-${pad2(d.month)}-${pad2(d.day)}`;
}

/**
 * Build desired calendar entries for `days` starting at `startIso` (YYYY-MM-DD).
 * Returns Map<YYYY-MM-DD, { date, endDate, title, description, isSpecial }>
 * Only creates entries for open days or special-hours closed days (regular Mon-Wed closed days stay uncluttered).
 */
export function buildGbpCalendarDays({ regularPeriods = [], specialPeriods = [], startIso, days = 60 }) {
  const regularByDow = new Map();
  for (const p of regularPeriods) {
    if (!p?.openDay || !p?.openTime || !p?.closeTime) continue;
    const range = `${fmtTime(p.openTime)}–${fmtTime(p.closeTime)}`;
    const prev = regularByDow.get(p.openDay);
    regularByDow.set(p.openDay, prev ? `${prev}, ${range}` : range);
  }

  const specialByDate = new Map();
  for (const sp of specialPeriods) {
    const iso = gbpDateToIso(sp?.startDate);
    if (!iso) continue;
    if (sp.closed) {
      specialByDate.set(iso, { closed: true, range: '' });
    } else if (sp.openTime && sp.closeTime) {
      specialByDate.set(iso, { closed: false, range: `${fmtTime(sp.openTime)}–${fmtTime(sp.closeTime)}` });
    }
  }

  const out = new Map();
  for (let i = 0; i < days; i++) {
    const iso = addDaysIso(startIso, i);
    const endDate = addDaysIso(iso, 1);
    const { year, month, day } = isoDateParts(iso);
    const dowName = DAY_NAMES[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];

    if (specialByDate.has(iso)) {
      const sp = specialByDate.get(iso);
      out.set(iso, {
        date: iso,
        endDate,
        title: sp.closed ? 'Store Closed (GBP Special Hours)' : `Store Open: ${sp.range} (Special Hours)`,
        description: 'Synced automatically from Google Business Profile (Price Point Outlet).',
        isSpecial: true
      });
    } else if (regularByDow.has(dowName)) {
      const range = regularByDow.get(dowName);
      out.set(iso, {
        date: iso,
        endDate,
        title: `Store Open: ${range}`,
        description: 'Synced automatically from Google Business Profile (Price Point Outlet).',
        isSpecial: false
      });
    }
  }
  return out;
}
