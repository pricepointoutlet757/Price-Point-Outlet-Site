const DEFAULT_PAGE_ID = '831836733344598';
const TARGET_POST_LIMIT = 75;
const PAGE_BATCH_SIZE = 25;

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
  return String(msg || 'Meta Graph API request failed').replace(/access_token=[^&\s"']+/gi, 'access_token=[REDACTED]');
}

export async function onRequestOptions(context) {
  return new Response(null, {
    status: 204,
    headers: buildCorsHeaders(context.request)
  });
}

export async function onRequestGet(context) {
  const { env, request } = context;
  const pageId = (env.FB_PAGE_ID && String(env.FB_PAGE_ID).trim()) || DEFAULT_PAGE_ID;
  const token = env.FB_PAGE_TOKEN && String(env.FB_PAGE_TOKEN).trim();
  const baseHeaders = buildCorsHeaders(request);

  if (!token) {
    return new Response(
      JSON.stringify({
        configured: false,
        ok: false,
        pageId,
        error: 'FB_PAGE_TOKEN is not set in this environment.',
        data: []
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

  const reqUrl = new URL(request.url);
  const canonicalCacheUrl = `${reqUrl.origin}/api/fb-feed?page=${encodeURIComponent(pageId)}&limit=${TARGET_POST_LIMIT}`;
  const cache = caches.default;
  const cacheKey = new Request(canonicalCacheUrl, { method: 'GET' });

  const cached = await cache.match(cacheKey);
  if (cached) {
    const hitHeaders = new Headers(cached.headers);
    Object.entries(baseHeaders).forEach(([k, v]) => hitHeaders.set(k, v));
    hitHeaders.set('X-Feed-Cache', 'HIT');
    return new Response(cached.body, {
      status: cached.status,
      headers: hitHeaders
    });
  }

  const fields = 'id,message,full_picture,created_time,permalink_url,attachments{media,subattachments,url}';
  let nextUrl = `https://graph.facebook.com/v24.0/${encodeURIComponent(pageId)}/posts?fields=${encodeURIComponent(fields)}&limit=${PAGE_BATCH_SIZE}&access_token=${encodeURIComponent(token)}`;

  try {
    const collected = [];
    const seenIds = new Set();
    let pagesFetched = 0;

    while (nextUrl && collected.length < TARGET_POST_LIMIT && pagesFetched < 4) {
      pagesFetched += 1;
      const fbRes = await fetch(nextUrl, {
        headers: { 'Accept': 'application/json' }
      });
      const fbJson = await fbRes.json();

      if (!fbRes.ok || fbJson.error) {
        if (collected.length > 0) break;
        const errObj = fbJson.error || {};
        return new Response(
          JSON.stringify({
            configured: true,
            ok: false,
            pageId,
            upstreamStatus: fbRes.status,
            errorCode: errObj.code || null,
            errorSubcode: errObj.error_subcode || null,
            error: sanitizeErrorMessage(errObj.message || `Meta Graph API returned HTTP ${fbRes.status}`),
            data: []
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

      if (Array.isArray(fbJson.data)) {
        for (const item of fbJson.data) {
          if (item && item.id && !seenIds.has(item.id)) {
            seenIds.add(item.id);
            collected.push(item);
            if (collected.length >= TARGET_POST_LIMIT) break;
          }
        }
      }

      nextUrl = fbJson.paging && fbJson.paging.next ? fbJson.paging.next : null;
    }

    const payloadBody = JSON.stringify({
      configured: true,
      ok: true,
      pageId,
      syncedAt: new Date().toISOString(),
      count: collected.length,
      data: collected
    });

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
        'X-Feed-Cache': 'MISS'
      }
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        configured: true,
        ok: false,
        pageId,
        error: sanitizeErrorMessage(err && err.message ? err.message : 'Failed to reach Meta Graph API'),
        data: []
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
}
