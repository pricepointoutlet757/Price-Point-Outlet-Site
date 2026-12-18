const DEFAULT_FB_PAGE_ID = '831836733344598';
const GCP_PROJECT_NUMBER = '359083891203';

const ALLOWED_ORIGINS = new Set([
  'https://pricepointoutlet.us',
  'https://www.pricepointoutlet.us',
  'https://price-point-outlet-site.pages.dev',
  'http://localhost:8788',
  'http://127.0.0.1:8788'
]);

function buildCorsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Vary': 'Origin'
  };
  if (ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'GET, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return headers;
}

function sanitizeErrorMessage(msg) {
  return String(msg || 'Upstream Google Business Profile request failed')
    .replace(/access_token=[^&\s"']+/gi, 'access_token=[REDACTED]')
    .replace(/key=[^&\s"']+/gi, 'key=[REDACTED]')
    .replace(/client_secret=[^&\s"']+/gi, 'client_secret=[REDACTED]')
    .replace(/refresh_token=[^&\s"']+/gi, 'refresh_token=[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [REDACTED]');
}

function isServiceDisabledError(status, errMsg) {
  if (status !== 403 && status !== 404) return false;
  return /has not been used in project|is disabled|SERVICE_DISABLED|accessNotConfigured/i.test(String(errMsg || ''));
}

function pad2(n) {
  const v = Number(n) || 0;
  return v < 10 ? `0${v}` : String(v);
}

function toIsoDateStr(d) {
  if (!d || !d.year || !d.month || !d.day) return '';
  return `${d.year}-${pad2(d.month)}-${pad2(d.day)}`;
}

function timeObjToMinutes(t, isClose) {
  if (!t || typeof t !== 'object') return isClose ? 1440 : 0;
  const h = typeof t.hours === 'number' ? t.hours : 0;
  const m = typeof t.minutes === 'number' ? t.minutes : 0;
  if (isClose && h === 24) return 1440;
  return h * 60 + m;
}

function format12h(minutes, lang) {
  const clamped = Math.max(0, Math.min(1440, minutes));
  const h24 = Math.floor(clamped / 60) % 24;
  const m = clamped % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const minPart = m > 0 ? `:${pad2(m)}` : ':00';
  return lang === 'short' ? `${h12}${m > 0 ? ':' + pad2(m) : ''}${suffix === 'AM' ? 'a' : 'p'}` : `${h12}${minPart} ${suffix}`;
}

function format24h(minutes) {
  const clamped = Math.max(0, Math.min(1440, minutes));
  if (clamped === 1440) return '23:59';
  const h24 = Math.floor(clamped / 60) % 24;
  const m = clamped % 60;
  return `${pad2(h24)}:${pad2(m)}`;
}

const WEEKDAYS_ORDER = [
  { id: 'MONDAY', schema: 'Monday', enShort: 'Mon', enFull: 'Monday', esShort: 'Lun', esFull: 'lunes' },
  { id: 'TUESDAY', schema: 'Tuesday', enShort: 'Tue', enFull: 'Tuesday', esShort: 'Mar', esFull: 'martes' },
  { id: 'WEDNESDAY', schema: 'Wednesday', enShort: 'Wed', enFull: 'Wednesday', esShort: 'Mié', esFull: 'miércoles' },
  { id: 'THURSDAY', schema: 'Thursday', enShort: 'Thu', enFull: 'Thursday', esShort: 'Jue', esFull: 'jueves' },
  { id: 'FRIDAY', schema: 'Friday', enShort: 'Fri', enFull: 'Friday', esShort: 'Vie', esFull: 'viernes' },
  { id: 'SATURDAY', schema: 'Saturday', enShort: 'Sat', enFull: 'Saturday', esShort: 'Sáb', esFull: 'sábado' },
  { id: 'SUNDAY', schema: 'Sunday', enShort: 'Sun', enFull: 'Sunday', esShort: 'Dom', esFull: 'domingo' }
];

function groupConsecutiveDays(dayItems) {
  const runs = [];
  for (const item of dayItems) {
    const prev = runs[runs.length - 1];
    if (prev && item.idx === prev[prev.length - 1].idx + 1) {
      prev.push(item);
    } else {
      runs.push([item]);
    }
  }
  return runs;
}

function formatDayRuns(runs, field, rangeSep, listSep) {
  return runs
    .map((r) => (r.length === 1 ? r[0][field] : `${r[0][field]}${rangeSep}${r[r.length - 1][field]}`))
    .join(listSep);
}

function formatEsDayProseRun(run) {
  if (run.length === 1) {
    const d = run[0].esFull;
    return d === 'sábado' || d === 'domingo' ? `los ${d}s` : `los ${d}`;
  }
  return `de ${run[0].esFull} a ${run[run.length - 1].esFull}`;
}

function joinNaturalList(items, conj) {
  if (items.length <= 1) return items[0] || '';
  if (items.length === 2) return `${items[0]} ${conj} ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, ${conj} ${items[items.length - 1]}`;
}

function buildLiveSchedule(regularPeriods) {
  if (!Array.isArray(regularPeriods) || regularPeriods.length === 0) return null;

  const normalizedPeriods = [];
  const dayBuckets = WEEKDAYS_ORDER.map((meta, idx) => {
    const matching = regularPeriods
      .filter((p) => String(p.openDay || '').toUpperCase() === meta.id)
      .map((p) => {
        const openMin = timeObjToMinutes(p.openTime, false);
        const closeMin = timeObjToMinutes(p.closeTime, true);
        return { openMin, closeMin };
      })
      .sort((a, b) => a.openMin - b.openMin);

    matching.forEach((m) => {
      normalizedPeriods.push({ day: meta.id, openMin: m.openMin, closeMin: m.closeMin });
    });

    if (matching.length === 0) {
      return { ...meta, idx, isOpen: false, sig: 'CLOSED', fullTime: '', shortTime: '', proseTimeEn: '', proseTimeEs: '', shifts: [] };
    }

    const fullTime = matching.map((m) => `${format12h(m.openMin)} – ${format12h(m.closeMin)}`).join(', ');
    const shortTime = matching.map((m) => `${format12h(m.openMin, 'short')} – ${format12h(m.closeMin, 'short')}`).join(', ');
    const proseTimeEn = matching.map((m) => `from ${format12h(m.openMin)} to ${format12h(m.closeMin)}`).join(' and ');
    const proseTimeEs = matching.map((m) => `de ${format12h(m.openMin)} a ${format12h(m.closeMin)}`).join(' y ');

    return {
      ...meta,
      idx,
      isOpen: true,
      sig: fullTime,
      fullTime,
      shortTime,
      proseTimeEn,
      proseTimeEs,
      shifts: matching
    };
  });

  const openDays = dayBuckets.filter((d) => d.isOpen);
  const closedDays = dayBuckets.filter((d) => !d.isOpen);
  if (openDays.length === 0) return null;

  // Group consecutive open days that share identical operating hours
  const hourGroups = [];
  for (const d of openDays) {
    const prev = hourGroups[hourGroups.length - 1];
    if (prev && prev.sig === d.sig && d.idx === prev.days[prev.days.length - 1].idx + 1) {
      prev.days.push(d);
    } else {
      hourGroups.push({ sig: d.sig, days: [d] });
    }
  }

  const enSuiteELines = [];
  const esSuiteELines = [];
  const enHeaderParts = [];
  const esHeaderParts = [];
  const enFooterParts = [];
  const esFooterParts = [];
  const enProseParts = [];
  const esProseParts = [];
  const schemaSpecs = [];

  for (const g of hourGroups) {
    const first = g.days[0];
    const last = g.days[g.days.length - 1];
    const single = g.days.length === 1;

    const enDaySpaced = single ? first.enShort : `${first.enShort} – ${last.enShort}`;
    const esDaySpaced = single ? first.esShort : `${first.esShort} – ${last.esShort}`;
    const enDayTight = single ? first.enShort : `${first.enShort}–${last.enShort}`;
    const esDayTight = single ? first.esShort : `${first.esShort}–${last.esShort}`;
    const enDayFull = single ? first.enFull : `${first.enFull}–${last.enFull}`;
    const esDayProse = formatEsDayProseRun(g.days);

    enSuiteELines.push(`${enDaySpaced}: ${first.fullTime}`);
    esSuiteELines.push(`${esDaySpaced}: ${first.fullTime}`);
    enHeaderParts.push(`${enDayTight} ${first.shortTime}`);
    esHeaderParts.push(`${esDayTight} ${first.shortTime}`);
    enFooterParts.push(`${enDayTight}: ${first.fullTime}`);
    esFooterParts.push(`${esDayTight}: ${first.fullTime}`);
    enProseParts.push(`${enDayFull} ${first.proseTimeEn}`);
    esProseParts.push(`${esDayProse} ${first.proseTimeEs}`);

    for (const sh of first.shifts) {
      schemaSpecs.push({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: g.days.map((x) => x.schema),
        opens: format24h(sh.openMin),
        closes: format24h(sh.closeMin)
      });
    }
  }

  const openRuns = groupConsecutiveDays(openDays);
  const closedRuns = groupConsecutiveDays(closedDays);

  const enOpenSpanTight = formatDayRuns(openRuns, 'enShort', '–', ', ');
  const esOpenSpanTight = formatDayRuns(openRuns, 'esShort', '–', ', ');

  const hasClosed = closedDays.length > 0;
  const enClosedSpaced = hasClosed ? formatDayRuns(closedRuns, 'enShort', ' – ', ', ') : '';
  const esClosedSpaced = hasClosed ? formatDayRuns(closedRuns, 'esShort', ' – ', ', ') : '';
  const enClosedTight = hasClosed ? formatDayRuns(closedRuns, 'enShort', '–', ', ') : '';
  const esClosedTight = hasClosed ? formatDayRuns(closedRuns, 'esShort', '–', ', ') : '';
  const enClosedFull = hasClosed ? formatDayRuns(closedRuns, 'enFull', '–', ', ') : '';
  const esClosedProse = hasClosed ? joinNaturalList(closedRuns.map(formatEsDayProseRun), 'y') : '';

  const enOpenProse = joinNaturalList(enProseParts, 'and');
  const esOpenProse = joinNaturalList(esProseParts, 'y');

  return {
    openWeekdays: openDays.map((d) => d.id),
    periods: normalizedPeriods,
    schemaSpecs,
    en: {
      headerLine: enHeaderParts.join(' · '),
      intakeBadge: hasClosed ? `Closed ${enClosedTight} · Suite E Hours` : 'Suite E Store Hours',
      suiteELines: enSuiteELines,
      suite9Line: hasClosed ? `${enClosedSpaced}: Closed to Public` : 'Closed to Public · By Appointment',
      phoneLabel: `Storefront Phone (${enOpenSpanTight})`,
      footerHours: enFooterParts.join(' · '),
      footerClosed: hasClosed
        ? `${enClosedTight}: Closed (Suite 9 warehouse receiving)`
        : 'Suite 9 Warehouse: Receiving & testing by appointment',
      faqQ4: hasClosed
        ? `When are you open, and why are you closed ${enClosedFull}?`
        : 'What are your Suite E storefront hours?',
      faqA4: hasClosed
        ? `Our Suite E storefront is open ${enOpenProse}. We close ${enClosedFull} to receive commercial truckloads in Suite 9, test appliances and electronics, and reset our showroom shelves and discount bins.`
        : `Our Suite E storefront is open ${enOpenProse}, while our Suite 9 warehouse receives commercial truckloads, tests appliances and electronics, and restocks our showroom shelves and discount bins.`,
      jobsR1Dept: `Suite E Storefront · ${enOpenSpanTight} Shifts`,
      jobsR2Dept: hasClosed ? `Suite 9 Warehouse · ${enClosedTight} Intake` : 'Suite 9 Warehouse · Freight Intake'
    },
    es: {
      headerLine: esHeaderParts.join(' · '),
      intakeBadge: hasClosed ? `Cerrado ${esClosedTight} · Horario Suite E` : 'Horario Tienda Suite E',
      suiteELines: esSuiteELines,
      suite9Line: hasClosed ? `${esClosedSpaced}: Cerrado al Público` : 'Cerrado al Público · Con Cita',
      phoneLabel: `Teléfono de Tienda (${esOpenSpanTight})`,
      footerHours: esFooterParts.join(' · '),
      footerClosed: hasClosed
        ? `${esClosedTight}: Cerrado al público (Recepción en almacén Suite 9)`
        : 'Almacén Suite 9: Recepción y pruebas con cita',
      faqQ4: hasClosed
        ? `¿Cuál es su horario y por qué cierran ${esClosedProse}?`
        : '¿Cuál es el horario de la tienda Suite E?',
      faqA4: hasClosed
        ? `Abrimos en Suite E ${esOpenProse}. Cerramos ${esClosedProse} para recibir camiones en nuestro almacén Suite 9, probar artículos y renovar los estantes y contenedores.`
        : `Abrimos en Suite E ${esOpenProse}, mientras nuestro almacén Suite 9 recibe camiones comerciales, prueba artículos y renueva los estantes y contenedores.`,
      jobsR1Dept: `Tienda Suite E · Turnos ${esOpenSpanTight}`,
      jobsR2Dept: hasClosed ? `Almacén Suite 9 · Recepción ${esClosedTight}` : 'Almacén Suite 9 · Recepción de Carga'
    }
  };
}

function getEasternClockNow() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(now);

  const get = (type) => parts.find((p) => p.type === type)?.value || '';
  const year = parseInt(get('year'), 10);
  const month = parseInt(get('month'), 10);
  const day = parseInt(get('day'), 10);
  const rawHour = parseInt(get('hour'), 10);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = parseInt(get('minute'), 10);
  const weekday = get('weekday').toUpperCase();
  const dateStr = `${year}-${pad2(month)}-${pad2(day)}`;

  const future = new Date(Date.UTC(year, month - 1, day) + 30 * 86400000);
  const maxUpcomingStr = `${future.getUTCFullYear()}-${pad2(future.getUTCMonth() + 1)}-${pad2(future.getUTCDate())}`;

  return {
    year,
    month,
    day,
    weekday,
    minutesOfDay: hour * 60 + minute,
    dateStr,
    maxUpcomingStr
  };
}

async function exchangeGbpAccessToken(env) {
  const clientId = env.GBP_CLIENT_ID && String(env.GBP_CLIENT_ID).trim();
  const clientSecret = env.GBP_CLIENT_SECRET && String(env.GBP_CLIENT_SECRET).trim();
  const refreshToken = env.GBP_REFRESH_TOKEN && String(env.GBP_REFRESH_TOKEN).trim();
  const locationName = env.GBP_LOCATION_NAME && String(env.GBP_LOCATION_NAME).trim();

  if (!clientId || !clientSecret || !refreshToken || !locationName) {
    return { configured: false, ok: false, accessToken: null, fullLocationPath: '', shortLocationPath: '', error: null };
  }

  const fullLocationPath = locationName.replace(/^\/+/, '');
  const shortLocationPath = fullLocationPath.replace(/^accounts\/[^/]+\//, '');

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    return {
      configured: true,
      ok: false,
      accessToken: null,
      fullLocationPath,
      shortLocationPath,
      error: sanitizeErrorMessage(json.error_description || json.error || `GBP OAuth HTTP ${res.status}`)
    };
  }

  return {
    configured: true,
    ok: true,
    accessToken: json.access_token,
    fullLocationPath,
    shortLocationPath,
    error: null
  };
}

async function fetchLocationHoursAndStatus(shortLocationPath, accessToken) {
  try {
    const url = new URL(`https://mybusinessbusinessinformation.googleapis.com/v1/${shortLocationPath}`);
    url.searchParams.set('readMask', 'name,title,regularHours,specialHours,openInfo,metadata');

    const res = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`
      }
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      return {
        ok: false,
        apiEnabled: !isServiceDisabledError(res.status, json.error?.message),
        error: sanitizeErrorMessage(json.error?.message || `Business Info HTTP ${res.status}`)
      };
    }

    const clock = getEasternClockNow();
    const openState = json.openInfo?.status || 'OPEN';
    const isTemporarilyClosed = openState === 'CLOSED_TEMPORARILY' || openState === 'CLOSED_PERMANENTLY';

    const rawSpecial = Array.isArray(json.specialHours?.specialHourPeriods)
      ? json.specialHours.specialHourPeriods
      : [];
    const upcomingSpecial = [];
    const todaySpecialPeriods = [];

    for (const sp of rawSpecial) {
      const startStr = toIsoDateStr(sp.startDate);
      const endStr = toIsoDateStr(sp.endDate || sp.startDate) || startStr;
      if (!startStr) continue;

      const isClosed = Boolean(sp.closed);
      const openMin = isClosed ? null : timeObjToMinutes(sp.openTime, false);
      const closeMin = isClosed ? null : timeObjToMinutes(sp.closeTime, true);
      const hoursText = isClosed ? null : `${format12h(openMin)} – ${format12h(closeMin)}`;
      const shortHoursText = isClosed ? null : `${format12h(openMin, 'short')} – ${format12h(closeMin, 'short')}`;

      if (endStr >= clock.dateStr && startStr <= clock.maxUpcomingStr) {
        upcomingSpecial.push({
          startDate: startStr,
          endDate: endStr,
          closed: isClosed,
          hoursText,
          shortHoursText
        });
      }
      if (startStr <= clock.dateStr && endStr >= clock.dateStr) {
        todaySpecialPeriods.push({ closed: isClosed, openMin, closeMin, hoursText, shortHoursText });
      }
    }

    upcomingSpecial.sort((a, b) => a.startDate.localeCompare(b.startDate));

    const regularPeriods = Array.isArray(json.regularHours?.periods) ? json.regularHours.periods : [];
    let isOpenNow = false;
    let isSpecialHoursToday = false;
    let isHolidayClosedToday = false;
    let todayHoursText = null;
    let todayShortHoursText = null;

    if (isTemporarilyClosed) {
      isOpenNow = false;
    } else if (todaySpecialPeriods.length > 0) {
      isSpecialHoursToday = true;
      const openOverride = todaySpecialPeriods.find((p) => !p.closed);
      if (!openOverride) {
        isHolidayClosedToday = true;
        isOpenNow = false;
      } else {
        todayHoursText = openOverride.hoursText;
        todayShortHoursText = openOverride.shortHoursText;
        isOpenNow = todaySpecialPeriods.some(
          (p) => !p.closed && clock.minutesOfDay >= p.openMin && clock.minutesOfDay < p.closeMin
        );
      }
    } else {
      const todayRegular = regularPeriods.filter((p) => String(p.openDay || '').toUpperCase() === clock.weekday);
      isOpenNow = todayRegular.some((p) => {
        const oMin = timeObjToMinutes(p.openTime, false);
        const cMin = timeObjToMinutes(p.closeTime, true);
        return clock.minutesOfDay >= oMin && clock.minutesOfDay < cMin;
      });
      if (todayRegular.length > 0) {
        const first = todayRegular[0];
        const oMin = timeObjToMinutes(first.openTime, false);
        const cMin = timeObjToMinutes(first.closeTime, true);
        todayHoursText = `${format12h(oMin)} – ${format12h(cMin)}`;
        todayShortHoursText = `${format12h(oMin, 'short')} – ${format12h(cMin, 'short')}`;
      }
    }

    const liveSchedule = buildLiveSchedule(regularPeriods);

    return {
      ok: true,
      apiEnabled: true,
      title: json.title || 'Price Point Outlet',
      easternDate: clock.dateStr,
      easternWeekday: clock.weekday,
      openState,
      isTemporarilyClosed,
      isOpenNow,
      isSpecialHoursToday,
      isHolidayClosedToday,
      todayHoursText,
      todayShortHoursText,
      todaySpecialPeriods,
      regularPeriodsCount: regularPeriods.length,
      schedule: liveSchedule,
      upcomingSpecial: upcomingSpecial.slice(0, 10),
      mapsUri: json.metadata?.mapsUri || null,
      newReviewUri: json.metadata?.newReviewUri || null,
      error: null
    };
  } catch (err) {
    return {
      ok: false,
      apiEnabled: true,
      error: sanitizeErrorMessage(err?.message)
    };
  }
}

async function fetchStorefrontMedia(fullLocationPath, accessToken) {
  try {
    const url = new URL(`https://mybusiness.googleapis.com/v4/${fullLocationPath}/media`);
    url.searchParams.set('pageSize', '24');

    const res = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`
      }
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      return {
        ok: false,
        totalCount: 0,
        items: [],
        error: sanitizeErrorMessage(json.error?.message || `GBP Media HTTP ${res.status}`)
      };
    }

    const rawItems = Array.isArray(json.mediaItems) ? json.mediaItems : [];
    const seenFingerprints = new Set();
    const items = [];
    for (let i = 0; i < rawItems.length; i++) {
      const m = rawItems[i];
      if (!m) continue;
      if (m.mediaFormat && m.mediaFormat !== 'PHOTO') continue;
      const category = String(m.locationAssociation?.category || 'ADDITIONAL').toUpperCase();
      if (category === 'LOGO' || category === 'PROFILE') continue;

      const src = m.googleUrl || m.thumbnailUrl || '';
      if (!src) continue;

      // Deduplicate identical photo uploads by byte size + pixel dimensions (or URL)
      const bytes = m.dataRef?.resourceName || m.dimensions
        ? `${m.dimensions?.widthPixels || 0}x${m.dimensions?.heightPixels || 0}_${m.sizeBytes || ''}`
        : src;
      const fp = m.sizeBytes ? bytes : src;
      if (seenFingerprints.has(fp)) continue;
      seenFingerprints.add(fp);

      items.push({
        id: m.name ? String(m.name).split('/').pop() : `media_${i}`,
        url: src,
        thumbUrl: m.thumbnailUrl || src,
        category,
        description: m.description ? String(m.description).trim() : '',
        createTime: m.createTime || null
      });
    }

    items.sort((a, b) => {
      const ta = a.createTime ? new Date(a.createTime).getTime() : 0;
      const tb = b.createTime ? new Date(b.createTime).getTime() : 0;
      return tb - ta;
    });

    // Filter out accidental double-uploads submitted within 3.5 seconds of each other
    const distinctItems = [];
    for (const item of items) {
      const ts = item.createTime ? new Date(item.createTime).getTime() : 0;
      const prevTs =
        distinctItems.length && distinctItems[distinctItems.length - 1].createTime
          ? new Date(distinctItems[distinctItems.length - 1].createTime).getTime()
          : 0;
      if (ts && prevTs && Math.abs(prevTs - ts) <= 3500) continue;
      distinctItems.push(item);
    }

    return {
      ok: true,
      totalCount: typeof json.totalMediaItemCount === 'number' ? json.totalMediaItemCount : distinctItems.length,
      items: distinctItems.slice(0, 12),
      error: null
    };
  } catch (err) {
    return {
      ok: false,
      totalCount: 0,
      items: [],
      error: sanitizeErrorMessage(err?.message)
    };
  }
}

async function fetchLocationQna() {
  return {
    ok: true,
    apiRetiredByGoogle: true,
    totalCount: 0,
    items: [],
    error: null
  };
}

function extractDealPriceText(msg) {
  if (!msg) return '';
  const cleaned = msg.replace(
    /\b(?:retail|msrp|was|reg(?:ular)?|comp(?:are)?|online|amazon|walmart|target)\s*(?:price|is|:)?\s*\$[0-9]{1,4}(?:\.[0-9]{1,2})?/gi,
    ' '
  );
  const matches = cleaned.match(/\$[0-9]{1,4}(?:\.[0-9]{1,2})?(?:\s*(?:each|ea\.?))?/gi);
  return matches && matches.length ? matches[0].trim().replace(/\s+/g, ' ') : '';
}

async function fetchLocalPostsDiagnostics(fullLocationPath, accessToken, env) {
  try {
    const url = new URL(`https://mybusiness.googleapis.com/v4/${fullLocationPath}/localPosts`);
    url.searchParams.set('pageSize', '10');

    const res = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`
      }
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      return {
        ok: false,
        existingCount: 0,
        previewPayloads: [],
        error: sanitizeErrorMessage(json.error?.message || `GBP LocalPosts HTTP ${res.status}`)
      };
    }

    const existingPosts = Array.isArray(json.localPosts) ? json.localPosts : [];
    const existingSummaries = new Set(
      existingPosts.map((p) => String(p?.summary || '').trim().slice(0, 80).toLowerCase()).filter(Boolean)
    );

    const previewPayloads = [];
    const fbToken = env.FB_PAGE_TOKEN && String(env.FB_PAGE_TOKEN).trim();
    const fbPageId = (env.FB_PAGE_ID && String(env.FB_PAGE_ID).trim()) || DEFAULT_FB_PAGE_ID;

    if (fbToken) {
      const fbUrl = new URL(`https://graph.facebook.com/v24.0/${encodeURIComponent(fbPageId)}/posts`);
      fbUrl.searchParams.set('fields', 'id,message,full_picture,created_time,permalink_url');
      fbUrl.searchParams.set('limit', '12');
      fbUrl.searchParams.set('access_token', fbToken);

      const fbRes = await fetch(fbUrl.toString(), { headers: { Accept: 'application/json' } });
      const fbJson = await fbRes.json().catch(() => ({}));
      const fbPosts = Array.isArray(fbJson.data) ? fbJson.data : [];

      for (const post of fbPosts) {
        if (previewPayloads.length >= 3) break;
        const msg = String(post?.message || '').trim();
        if (!msg || /\bsold\b/i.test(msg) || !post?.full_picture) continue;
        const price = extractDealPriceText(msg);
        if (!price) continue;

        const cleanBody = msg.replace(/\s+/g, ' ').slice(0, 950);
        const bodyWithoutPrice = cleanBody.replace(/\$[0-9]{1,4}(?:\.[0-9]{1,2})?(?:\s*(?:each|ea\.?))?/gi, '').replace(/[^\p{L}\p{N}]+/gu, '').trim();
        const headlinePart = bodyWithoutPrice
          ? `${price} at Price Point Outlet (Suite E, 7521-E Richmond Rd, Williamsburg, VA) — ${cleanBody}`
          : `${price} — Fresh showroom arrival at Price Point Outlet (Suite E, 7521-E Richmond Rd, Williamsburg, VA).`;
        const summary = `${headlinePart}\n\nIn-store purchase only; first come, first served.`.slice(0, 1450);
        const alreadyPosted = existingSummaries.has(summary.slice(0, 80).toLowerCase());

        previewPayloads.push({
          fbPostId: post.id,
          price,
          alreadyOnGoogle: alreadyPosted,
          gbpPayload: {
            languageCode: 'en-US',
            topicType: 'STANDARD',
            summary,
            callToAction: {
              actionType: 'LEARN_MORE',
              url: 'https://pricepointoutlet.us/'
            },
            media: [
              {
                mediaFormat: 'PHOTO',
                sourceUrl: post.full_picture
              }
            ]
          }
        });
      }
    }

    return {
      ok: true,
      existingCount: existingPosts.length,
      existingLatestState: existingPosts[0]?.state || null,
      previewCount: previewPayloads.length,
      previewPayloads,
      error: null
    };
  } catch (err) {
    return {
      ok: false,
      existingCount: 0,
      previewPayloads: [],
      error: sanitizeErrorMessage(err?.message)
    };
  }
}

function sumDatedValues(seriesObj) {
  const dated = seriesObj?.timeSeries?.datedValues;
  if (!Array.isArray(dated)) return 0;
  let total = 0;
  for (const dv of dated) {
    const val = dv?.value !== undefined ? Number(dv.value) : 0;
    if (!Number.isNaN(val)) total += val;
  }
  return total;
}

async function fetchPerformanceDiagnostics(shortLocationPath, accessToken) {
  const enableUrl = `https://console.cloud.google.com/apis/library/businessprofileperformance.googleapis.com?project=${GCP_PROJECT_NUMBER}`;
  try {
    const end = new Date(Date.now() - 3 * 86400000);
    const start = new Date(end.getTime() - 90 * 86400000);

    const url = new URL(
      `https://businessprofileperformance.googleapis.com/v1/${shortLocationPath}:fetchMultiDailyMetricsTimeSeries`
    );
    const metrics = [
      'BUSINESS_DIRECTION_REQUESTS',
      'CALL_CLICKS',
      'WEBSITE_CLICKS',
      'BUSINESS_IMPRESSIONS_DESKTOP_MAPS',
      'BUSINESS_IMPRESSIONS_MOBILE_MAPS',
      'BUSINESS_IMPRESSIONS_DESKTOP_SEARCH',
      'BUSINESS_IMPRESSIONS_MOBILE_SEARCH'
    ];
    for (const m of metrics) url.searchParams.append('dailyMetrics', m);
    url.searchParams.set('dailyRange.start_date.year', String(start.getUTCFullYear()));
    url.searchParams.set('dailyRange.start_date.month', String(start.getUTCMonth() + 1));
    url.searchParams.set('dailyRange.start_date.day', String(start.getUTCDate()));
    url.searchParams.set('dailyRange.end_date.year', String(end.getUTCFullYear()));
    url.searchParams.set('dailyRange.end_date.month', String(end.getUTCMonth() + 1));
    url.searchParams.set('dailyRange.end_date.day', String(end.getUTCDate()));

    const res = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`
      }
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      const errMsg = json.error?.message || `GBP Performance HTTP ${res.status}`;
      return {
        ok: false,
        apiEnabled: !isServiceDisabledError(res.status, errMsg),
        windowDays: 90,
        totals: null,
        topKeywords: [],
        enableUrl,
        error: sanitizeErrorMessage(errMsg)
      };
    }

    const totalsByMetric = {};
    const multiList = Array.isArray(json.multiDailyMetricTimeSeries) ? json.multiDailyMetricTimeSeries : [];
    for (const group of multiList) {
      const inner = Array.isArray(group?.dailyMetricTimeSeries) ? group.dailyMetricTimeSeries : [];
      for (const s of inner) {
        if (s?.dailyMetric) {
          totalsByMetric[s.dailyMetric] = sumDatedValues(s);
        }
      }
    }

    const mapsImpressions =
      (totalsByMetric.BUSINESS_IMPRESSIONS_DESKTOP_MAPS || 0) +
      (totalsByMetric.BUSINESS_IMPRESSIONS_MOBILE_MAPS || 0);
    const searchImpressions =
      (totalsByMetric.BUSINESS_IMPRESSIONS_DESKTOP_SEARCH || 0) +
      (totalsByMetric.BUSINESS_IMPRESSIONS_MOBILE_SEARCH || 0);

    // Fetch last full month search keywords
    const kwMonthDate = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 1, 1));
    const kwUrl = new URL(
      `https://businessprofileperformance.googleapis.com/v1/${shortLocationPath}/searchkeywords/impressions/monthly`
    );
    kwUrl.searchParams.set('monthlyRange.start_month.year', String(kwMonthDate.getUTCFullYear()));
    kwUrl.searchParams.set('monthlyRange.start_month.month', String(kwMonthDate.getUTCMonth() + 1));
    kwUrl.searchParams.set('monthlyRange.end_month.year', String(kwMonthDate.getUTCFullYear()));
    kwUrl.searchParams.set('monthlyRange.end_month.month', String(kwMonthDate.getUTCMonth() + 1));
    kwUrl.searchParams.set('pageSize', '15');

    let topKeywords = [];
    const kwRes = await fetch(kwUrl.toString(), {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`
      }
    });
    if (kwRes.ok) {
      const kwJson = await kwRes.json().catch(() => ({}));
      const counts = Array.isArray(kwJson.searchKeywordsCounts) ? kwJson.searchKeywordsCounts : [];
      topKeywords = counts.slice(0, 10).map((k) => ({
        keyword: k.searchKeyword || '',
        impressions:
          k.insightsValue?.value !== undefined
            ? Number(k.insightsValue.value)
            : k.insightsValue?.threshold !== undefined
              ? `<${k.insightsValue.threshold}`
              : 0
      }));
    }

    return {
      ok: true,
      apiEnabled: true,
      windowDays: 90,
      totals: {
        directionRequests: totalsByMetric.BUSINESS_DIRECTION_REQUESTS || 0,
        callClicks: totalsByMetric.CALL_CLICKS || 0,
        websiteClicks: totalsByMetric.WEBSITE_CLICKS || 0,
        mapsImpressions,
        searchImpressions,
        totalImpressions: mapsImpressions + searchImpressions
      },
      topKeywords,
      enableUrl,
      error: null
    };
  } catch (err) {
    return {
      ok: false,
      apiEnabled: true,
      windowDays: 90,
      totals: null,
      topKeywords: [],
      enableUrl,
      error: sanitizeErrorMessage(err?.message)
    };
  }
}

export async function onRequestOptions(context) {
  return new Response(null, {
    status: 204,
    headers: buildCorsHeaders(context.request)
  });
}

export async function onRequestGet(context) {
  const { env, request } = context;
  const baseHeaders = buildCorsHeaders(request);
  const reqUrl = new URL(request.url);
  const isLocalDev = reqUrl.hostname === 'localhost' || reqUrl.hostname === '127.0.0.1';
  const wantDiagnostics = isLocalDev && reqUrl.searchParams.get('diagnostics') === '1';

  const hasGbpSecrets = Boolean(
    env.GBP_CLIENT_ID && env.GBP_CLIENT_SECRET && env.GBP_REFRESH_TOKEN && env.GBP_LOCATION_NAME
  );

  if (!hasGbpSecrets) {
    return new Response(
      JSON.stringify({
        configured: false,
        ok: false,
        hours: { ok: false, upcomingSpecial: [] },
        media: { ok: false, items: [] },
        qna: { ok: false, items: [] }
      }),
      {
        status: 200,
        headers: {
          ...baseHeaders,
          'Cache-Control': 'no-store'
        }
      }
    );
  }

  const cache = caches.default;
  const canonicalCacheUrl = `${reqUrl.origin}/api/gbp-sync?v=7`;
  const cacheKey = new Request(canonicalCacheUrl, { method: 'GET' });

  if (!wantDiagnostics) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      const hitHeaders = new Headers(cached.headers);
      Object.entries(baseHeaders).forEach(([k, v]) => hitHeaders.set(k, v));
      hitHeaders.set('X-GBP-Sync-Cache', 'HIT');
      return new Response(cached.body, {
        status: cached.status,
        headers: hitHeaders
      });
    }
  }

  const auth = await exchangeGbpAccessToken(env);
  if (!auth.ok || !auth.accessToken) {
    return new Response(
      JSON.stringify({
        configured: auth.configured,
        ok: false,
        error: auth.error,
        hours: { ok: false, upcomingSpecial: [] },
        media: { ok: false, items: [] },
        qna: { ok: false, items: [] }
      }),
      {
        status: 200,
        headers: {
          ...baseHeaders,
          'Cache-Control': 'no-store'
        }
      }
    );
  }

  const tasks = [
    fetchLocationHoursAndStatus(auth.shortLocationPath, auth.accessToken),
    fetchStorefrontMedia(auth.fullLocationPath, auth.accessToken),
    fetchLocationQna(auth.shortLocationPath, auth.accessToken)
  ];

  if (wantDiagnostics) {
    tasks.push(fetchLocalPostsDiagnostics(auth.fullLocationPath, auth.accessToken, env));
    tasks.push(fetchPerformanceDiagnostics(auth.shortLocationPath, auth.accessToken));
  }

  const [hours, media, qna, localPosts, performance] = await Promise.all(tasks);
  const ok = Boolean(hours?.ok || media?.ok || qna?.ok);

  const payload = {
    configured: true,
    ok,
    syncedAt: new Date().toISOString(),
    hours,
    media,
    qna
  };

  if (wantDiagnostics) {
    payload.diagnostics = {
      localPosts,
      performance
    };
  }

  const payloadBody = JSON.stringify(payload);

  if (!ok || wantDiagnostics) {
    return new Response(payloadBody, {
      status: 200,
      headers: {
        ...baseHeaders,
        'Cache-Control': 'no-store'
      }
    });
  }

  const cacheableResponse = new Response(payloadBody, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600'
    }
  });

  context.waitUntil(cache.put(cacheKey, cacheableResponse.clone()));

  return new Response(payloadBody, {
    status: 200,
    headers: {
      ...baseHeaders,
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600',
      'X-GBP-Sync-Cache': 'MISS'
    }
  });
}
