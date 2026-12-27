/**
 * Cloudflare Pages Function — Live Deals RSS 2.0 Feed (/deals.xml)
 * Syndicates live in-store arrivals from Price Point Outlet's Facebook Page
 * for search engines, Google Discover, feed aggregators, and AI crawlers.
 */
const DEFAULT_PAGE_ID = '831836733344598';
const FB_PAGE_URL = 'https://www.facebook.com/profile.php?id=61581888696342';
const SITE_ORIGIN = 'https://pricepointoutlet.us';

function escXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function summarizeTitle(msg) {
  const firstLine = String(msg || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find(Boolean) || 'New Arrival at Price Point Outlet — Williamsburg, VA';
  return firstLine.length > 110 ? `${firstLine.slice(0, 107)}...` : firstLine;
}

function buildRssXml(items, nowDate) {
  const pubDate = nowDate.toUTCString();
  const itemXml = items.map((item) => {
    const title = escXml(item.title);
    const link = escXml(item.link || FB_PAGE_URL);
    const guid = escXml(item.guid || link);
    const desc = escXml(item.description);
    const dateStr = item.pubDate ? new Date(item.pubDate).toUTCString() : pubDate;
    const mediaTag = item.image
      ? `\n      <enclosure url="${escXml(item.image)}" type="image/jpeg" length="0" />\n      <media:content url="${escXml(item.image)}" medium="image" />`
      : '';
    return `    <item>
      <title>${title}</title>
      <link>${link}</link>
      <guid isPermaLink="false">${guid}</guid>
      <pubDate>${escXml(dateStr)}</pubDate>
      <description>${desc}</description>${mediaTag}
    </item>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Price Point Outlet — Live Deals &amp; Arrivals (Williamsburg, VA)</title>
    <link>${SITE_ORIGIN}/</link>
    <atom:link href="${SITE_ORIGIN}/deals.xml" rel="self" type="application/rss+xml" />
    <description>Live inspected name-brand overstock, small appliances, LEGO, tools, Amazon mystery boxes, and $4–$1 treasure-hunt discount bins at 7521-E Richmond Rd, Williamsburg, VA 23188. 40–70% below retail every day.</description>
    <language>en-us</language>
    <lastBuildDate>${escXml(pubDate)}</lastBuildDate>
    <ttl>15</ttl>
    <image>
      <url>${SITE_ORIGIN}/assets/og-share.jpg</url>
      <title>Price Point Outlet — Williamsburg, VA</title>
      <link>${SITE_ORIGIN}/</link>
    </image>
${itemXml}
  </channel>
</rss>`;
}

const FALLBACK_ITEMS = [
  {
    guid: 'ppo-fallback-showroom',
    title: '40–70% Below Retail Every Day — Inspected Name-Brand Showroom (Suite E)',
    link: `${SITE_ORIGIN}/`,
    description: 'Shop inspected kitchen appliances, home decor, LEGO & toys, electronics, tools, and everyday essentials at 7521-E Richmond Rd, Williamsburg, VA 23188. Open Thu–Sat 10 AM – 6 PM, Sun 10 AM – 5 PM.',
    image: `${SITE_ORIGIN}/assets/og-share.jpg`
  },
  {
    guid: 'ppo-fallback-bins',
    title: 'Williamsburg Treasure-Hunt Discount Bins ($4–$1) & Amazon Mystery Boxes',
    link: `${SITE_ORIGIN}/bin-store`,
    description: 'Dig through high-turnover overstock bins restocked from weekly semi-truckloads at The Historic Candle Factory in Williamsburg, VA.',
    image: `${SITE_ORIGIN}/assets/og-share.jpg`
  },
  {
    guid: 'ppo-fallback-pallets',
    title: 'Cash-and-Carry Wholesale Liquidation Pallets — Suite 9 Loading Dock',
    link: `${SITE_ORIGIN}/wholesale-pallets`,
    description: 'Local resellers and businesses can inspect and load liquidation pallets and Gaylord boxes directly from Suite 9 with zero LTL freight fees.',
    image: `${SITE_ORIGIN}/assets/og-share.jpg`
  }
];

export async function onRequestGet(context) {
  const { env, request } = context;
  const pageId = (env.FB_PAGE_ID && String(env.FB_PAGE_ID).trim()) || DEFAULT_PAGE_ID;
  const token = env.FB_PAGE_TOKEN && String(env.FB_PAGE_TOKEN).trim();
  const baseHeaders = {
    'Content-Type': 'application/rss+xml; charset=utf-8',
    'X-Content-Type-Options': 'nosniff'
  };

  if (!token) {
    return new Response(buildRssXml(FALLBACK_ITEMS, new Date()), {
      status: 200,
      headers: {
        ...baseHeaders,
        'Cache-Control': 'no-store',
        'X-Deals-Feed': 'FALLBACK'
      }
    });
  }

  const reqUrl = new URL(request.url);
  const cache = caches.default;
  const cacheKey = new Request(`${reqUrl.origin}/deals.xml?page=${encodeURIComponent(pageId)}`, { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) {
    const hitHeaders = new Headers(cached.headers);
    hitHeaders.set('X-Deals-Cache', 'HIT');
    return new Response(cached.body, { status: cached.status, headers: hitHeaders });
  }

  const fields = 'id,message,full_picture,created_time,permalink_url';
  const apiUrl = `https://graph.facebook.com/v24.0/${encodeURIComponent(pageId)}/posts?fields=${encodeURIComponent(fields)}&limit=25&access_token=${encodeURIComponent(token)}`;

  try {
    const res = await fetch(apiUrl, { headers: { Accept: 'application/json' } });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error || !Array.isArray(json.data)) {
      return new Response(buildRssXml(FALLBACK_ITEMS, new Date()), {
        status: 200,
        headers: {
          ...baseHeaders,
          'Cache-Control': 'no-store',
          'X-Deals-Feed': 'UPSTREAM_FALLBACK'
        }
      });
    }

    const items = json.data
      .filter((p) => (p.message && p.message.trim()) || p.full_picture)
      .slice(0, 25)
      .map((p) => ({
        guid: p.id,
        title: summarizeTitle(p.message),
        link: p.permalink_url || FB_PAGE_URL,
        pubDate: p.created_time,
        description: (p.message || 'New in-store arrival at Price Point Outlet, 7521-E Richmond Rd, Williamsburg, VA 23188.').trim(),
        image: p.full_picture || ''
      }));

    const xml = buildRssXml(items.length ? items : FALLBACK_ITEMS, new Date());
    const response = new Response(xml, {
      status: 200,
      headers: {
        ...baseHeaders,
        'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600',
        'X-Deals-Cache': 'MISS',
        'X-Deals-Feed': 'LIVE'
      }
    });
    context.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  } catch (_) {
    return new Response(buildRssXml(FALLBACK_ITEMS, new Date()), {
      status: 200,
      headers: {
        ...baseHeaders,
        'Cache-Control': 'no-store',
        'X-Deals-Feed': 'ERROR_FALLBACK'
      }
    });
  }
}
