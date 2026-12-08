const DEFAULT_PLACE_ID = 'ChIJF9mG64SNsIkRT49ZwIbhjk0';
const STORE_LAT = 37.371719;
const STORE_LNG = -76.776226;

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
  return String(msg || 'Google Maps API request failed')
    .replace(/key=[^&\s"']+/gi, 'key=[REDACTED]')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_KEY]');
}

function haversineMiles(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 3958.8;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

function estimateFallbackRoute(lat, lng) {
  const straightMiles = haversineMiles(lat, lng, STORE_LAT, STORE_LNG);
  const roadMiles = Math.max(0.4, straightMiles * 1.24);
  const avgMph = roadMiles > 14 ? 52 : 34;
  const minutes = Math.max(2, Math.round((roadMiles / avgMph) * 60));
  return {
    miles: Number(roadMiles.toFixed(1)),
    minutes,
    staticMinutes: minutes,
    trafficState: 'clear',
    routeSummary: roadMiles > 12 ? 'I-64 / US-60 Richmond Rd' : 'US-60 / Richmond Rd'
  };
}

function parseSeconds(durationStr) {
  if (!durationStr) return 0;
  const m = String(durationStr).match(/^([0-9.]+)s$/);
  return m ? Math.round(Number(m[1])) : 0;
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
  const apiKey = (env.GOOGLE_PLACES_API_KEY && String(env.GOOGLE_PLACES_API_KEY).trim()) || '';
  const destPlaceId = (env.GOOGLE_PLACE_ID && String(env.GOOGLE_PLACE_ID).trim()) || DEFAULT_PLACE_ID;

  const reqUrl = new URL(request.url);
  const mode = (reqUrl.searchParams.get('mode') || '').trim().toLowerCase();
  const langParam = (reqUrl.searchParams.get('lang') || 'en').trim().toLowerCase() === 'es' ? 'es' : 'en';

  if (mode === 'autocomplete') {
    const rawQ = (reqUrl.searchParams.get('q') || '').trim().slice(0, 120);
    if (rawQ.length < 2) {
      return new Response(
        JSON.stringify({ configured: Boolean(apiKey), ok: true, suggestions: [] }),
        { status: 200, headers: { ...baseHeaders, 'Cache-Control': 'no-store' } }
      );
    }

    if (!apiKey) {
      return new Response(
        JSON.stringify({ configured: false, ok: false, suggestions: [] }),
        { status: 200, headers: { ...baseHeaders, 'Cache-Control': 'no-store' } }
      );
    }

    const normQ = rawQ.toLowerCase().replace(/\s+/g, ' ');
    const canonicalCacheUrl = `${reqUrl.origin}/api/visit-tools?v=1&mode=autocomplete&lang=${langParam}&q=${encodeURIComponent(normQ)}`;
    const cache = caches.default;
    const cacheKey = new Request(canonicalCacheUrl, { method: 'GET' });

    const cached = await cache.match(cacheKey);
    if (cached) {
      const hitHeaders = new Headers(cached.headers);
      Object.entries(baseHeaders).forEach(([k, v]) => hitHeaders.set(k, v));
      hitHeaders.set('X-PPO-Cache', 'HIT');
      return new Response(cached.body, { status: cached.status, headers: hitHeaders });
    }

    try {
      const upstream = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey
        },
        body: JSON.stringify({
          input: rawQ,
          languageCode: langParam,
          includedRegionCodes: ['us'],
          locationBias: {
            circle: {
              center: { latitude: STORE_LAT, longitude: STORE_LNG },
              radius: 50000
            }
          }
        })
      });

      const data = await upstream.json();
      if (!upstream.ok) {
        return new Response(
          JSON.stringify({
            configured: true,
            ok: false,
            error: sanitizeErrorMessage(data?.error?.message || `HTTP ${upstream.status}`),
            suggestions: []
          }),
          { status: 200, headers: { ...baseHeaders, 'Cache-Control': 'no-store' } }
        );
      }

      const rawList = Array.isArray(data.suggestions) ? data.suggestions : [];
      const suggestions = [];
      for (const item of rawList) {
        const pred = item && item.placePrediction;
        if (!pred || !pred.placeId) continue;
        const fullText = (pred.text && pred.text.text) || '';
        const mainText = (pred.structuredFormat?.mainText?.text || fullText).trim();
        const secondaryText = (pred.structuredFormat?.secondaryText?.text || '').trim();
        if (!mainText) continue;
        suggestions.push({
          placeId: String(pred.placeId),
          mainText,
          secondaryText,
          fullText: fullText || (secondaryText ? `${mainText}, ${secondaryText}` : mainText)
        });
        if (suggestions.length >= 5) break;
      }

      const body = JSON.stringify({ configured: true, ok: true, suggestions });
      const cacheHeaders = {
        ...baseHeaders,
        'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
        'X-PPO-Cache': 'MISS'
      };
      const resToCache = new Response(body, { status: 200, headers: cacheHeaders });
      if (context.waitUntil) {
        context.waitUntil(cache.put(cacheKey, resToCache.clone()));
      } else {
        await cache.put(cacheKey, resToCache.clone());
      }
      return resToCache;
    } catch (err) {
      return new Response(
        JSON.stringify({
          configured: true,
          ok: false,
          error: sanitizeErrorMessage(err?.message),
          suggestions: []
        }),
        { status: 200, headers: { ...baseHeaders, 'Cache-Control': 'no-store' } }
      );
    }
  }

  if (mode === 'route') {
    const originPlaceId = (reqUrl.searchParams.get('originPlaceId') || '').trim().slice(0, 160);
    const originAddress = (reqUrl.searchParams.get('originAddress') || '').trim().slice(0, 200);
    const rawLat = reqUrl.searchParams.get('originLat');
    const rawLng = reqUrl.searchParams.get('originLng');
    const hasCoords = rawLat !== null && rawLng !== null && rawLat !== '' && rawLng !== '';
    const lat = hasCoords ? Number(Number(rawLat).toFixed(3)) : NaN;
    const lng = hasCoords ? Number(Number(rawLng).toFixed(3)) : NaN;
    const validCoords = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

    if (!originPlaceId && !validCoords && originAddress.length < 2) {
      return new Response(
        JSON.stringify({
          configured: Boolean(apiKey),
          ok: false,
          error: 'Provide a starting location.'
        }),
        { status: 200, headers: { ...baseHeaders, 'Cache-Control': 'no-store' } }
      );
    }

    if (!apiKey) {
      if (validCoords) {
        const est = estimateFallbackRoute(lat, lng);
        return new Response(
          JSON.stringify({
            configured: false,
            ok: true,
            estimated: true,
            ...est
          }),
          { status: 200, headers: { ...baseHeaders, 'Cache-Control': 'no-store' } }
        );
      }
      return new Response(
        JSON.stringify({
          configured: false,
          ok: false,
          error: 'Live route service is not configured in this local environment.'
        }),
        { status: 200, headers: { ...baseHeaders, 'Cache-Control': 'no-store' } }
      );
    }

    let originPayload = null;
    let originCacheToken = '';
    if (originPlaceId) {
      originPayload = { placeId: originPlaceId };
      originCacheToken = `pid:${originPlaceId}`;
    } else if (validCoords) {
      originPayload = { location: { latLng: { latitude: lat, longitude: lng } } };
      originCacheToken = `ll:${lat},${lng}`;
    } else {
      originPayload = { address: originAddress };
      originCacheToken = `addr:${originAddress.toLowerCase().replace(/\s+/g, ' ')}`;
    }

    const canonicalCacheUrl = `${reqUrl.origin}/api/visit-tools?v=1&mode=route&lang=${langParam}&dest=${encodeURIComponent(destPlaceId)}&orig=${encodeURIComponent(originCacheToken)}`;
    const cache = caches.default;
    const cacheKey = new Request(canonicalCacheUrl, { method: 'GET' });

    const cached = await cache.match(cacheKey);
    if (cached) {
      const hitHeaders = new Headers(cached.headers);
      Object.entries(baseHeaders).forEach(([k, v]) => hitHeaders.set(k, v));
      hitHeaders.set('X-PPO-Cache', 'HIT');
      return new Response(cached.body, { status: cached.status, headers: hitHeaders });
    }

    try {
      const upstream = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'routes.duration,routes.staticDuration,routes.distanceMeters,routes.description'
        },
        body: JSON.stringify({
          origin: originPayload,
          destination: { placeId: destPlaceId },
          travelMode: 'DRIVE',
          routingPreference: 'TRAFFIC_AWARE',
          computeAlternativeRoutes: false,
          languageCode: langParam === 'es' ? 'es' : 'en-US',
          units: 'IMPERIAL'
        })
      });

      const data = await upstream.json();
      if (!upstream.ok) {
        return new Response(
          JSON.stringify({
            configured: true,
            ok: false,
            error: sanitizeErrorMessage(data?.error?.message || `HTTP ${upstream.status}`)
          }),
          { status: 200, headers: { ...baseHeaders, 'Cache-Control': 'no-store' } }
        );
      }

      const route = Array.isArray(data.routes) && data.routes[0];
      if (!route || !route.distanceMeters) {
        return new Response(
          JSON.stringify({
            configured: true,
            ok: false,
            error: 'No driving route found from that starting location.'
          }),
          { status: 200, headers: { ...baseHeaders, 'Cache-Control': 'no-store' } }
        );
      }

      const liveSec = parseSeconds(route.duration);
      const staticSec = parseSeconds(route.staticDuration) || liveSec;
      const miles = Number((Number(route.distanceMeters) / 1609.344).toFixed(1));
      const minutes = Math.max(1, Math.round(liveSec / 60));
      const staticMinutes = Math.max(1, Math.round(staticSec / 60));

      let trafficState = 'clear';
      const delaySec = liveSec - staticSec;
      if (delaySec >= 420 || (staticSec > 0 && liveSec / staticSec >= 1.32)) {
        trafficState = 'heavy';
      } else if (delaySec >= 150 || (staticSec > 0 && liveSec / staticSec >= 1.15)) {
        trafficState = 'moderate';
      }

      const body = JSON.stringify({
        configured: true,
        ok: true,
        estimated: false,
        miles,
        minutes,
        staticMinutes,
        trafficState,
        routeSummary: String(route.description || '').trim()
      });

      const cacheHeaders = {
        ...baseHeaders,
        'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600',
        'X-PPO-Cache': 'MISS'
      };
      const resToCache = new Response(body, { status: 200, headers: cacheHeaders });
      if (context.waitUntil) {
        context.waitUntil(cache.put(cacheKey, resToCache.clone()));
      } else {
        await cache.put(cacheKey, resToCache.clone());
      }
      return resToCache;
    } catch (err) {
      return new Response(
        JSON.stringify({
          configured: true,
          ok: false,
          error: sanitizeErrorMessage(err?.message)
        }),
        { status: 200, headers: { ...baseHeaders, 'Cache-Control': 'no-store' } }
      );
    }
  }

  return new Response(
    JSON.stringify({
      configured: Boolean(apiKey),
      ok: false,
      error: 'Unsupported mode. Use mode=autocomplete or mode=route.'
    }),
    { status: 200, headers: { ...baseHeaders, 'Cache-Control': 'no-store' } }
  );
}
