/**
 * Cloudflare Pages Edge Middleware
 * 1. Permanently 301-redirects www.pricepointoutlet.us to canonical https://pricepointoutlet.us
 *    while preserving full pathname and query parameters.
 * 2. Returns 404 for repository-internal files that Git-integrated Pages builds would otherwise
 *    publish as static assets (Pages does not honor .assetsignore for Git builds).
 */
const INTERNAL_PATH = /^\/(?:AGENTS\.md|GEMINI\.md|README\.md|wrangler\.toml|package(?:-lock)?\.json|\.assetsignore|\.gitignore|\.dev\.vars[^/]*|JPG-01\.jpg|SVG-01\.svg|headshot\.jpg|suite-e-storefront\.jpg|suite-9-warehouse-loading-dock\.jpg|(?:docs|scripts|wiki|portal-backend|workers|swam-upload-ready|\.agents|\.github|\.wrangler|node_modules)(?:\/.*)?)$/i;

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'www.pricepointoutlet.us') {
    url.protocol = 'https:';
    url.hostname = 'pricepointoutlet.us';
    return Response.redirect(url.toString(), 301);
  }
  if (INTERNAL_PATH.test(url.pathname) || /\.mjs$/i.test(url.pathname)) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' }
    });
  }
  return context.next();
}
