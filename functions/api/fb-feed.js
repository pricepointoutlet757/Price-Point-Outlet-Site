export async function onRequestGet(context) {
  const { env, request } = context;
  const pageId = env.FB_PAGE_ID || '61581888696342';
  const token = env.FB_PAGE_TOKEN;

  if (!token) {
    return new Response(
      JSON.stringify({
        configured: false,
        error: 'FB_PAGE_TOKEN environment variable is not set in Cloudflare Pages.',
        data: []
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store'
        }
      }
    );
  }

  const cache = caches.default;
  const cacheKey = new Request(request.url, { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) {
    return cached;
  }

  const fields = 'id,message,full_picture,created_time,permalink_url,attachments{media,subattachments}';
  const graphUrl = `https://graph.facebook.com/v24.0/${encodeURIComponent(pageId)}/posts?fields=${encodeURIComponent(fields)}&limit=25&access_token=${encodeURIComponent(token)}`;

  try {
    const fbRes = await fetch(graphUrl);
    const fbJson = await fbRes.json();

    if (!fbRes.ok || fbJson.error) {
      return new Response(
        JSON.stringify({
          configured: true,
          error: (fbJson.error && fbJson.error.message) || `Meta Graph API returned HTTP ${fbRes.status}`,
          data: []
        }),
        {
          status: 502,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
        }
      );
    }

    const response = new Response(
      JSON.stringify({
        configured: true,
        syncedAt: new Date().toISOString(),
        data: fbJson.data || []
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=300'
        }
      }
    );

    context.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  } catch (err) {
    return new Response(
      JSON.stringify({
        configured: true,
        error: err.message || 'Failed to reach Meta Graph API',
        data: []
      }),
      {
        status: 502,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
      }
    );
  }
}
