/**
 * Cloudflare Pages Edge Middleware
 * Permanently 301-redirects www.pricepointoutlet.us to canonical https://pricepointoutlet.us
 * while preserving full pathname and query parameters.
 */
export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'www.pricepointoutlet.us') {
    url.protocol = 'https:';
    url.hostname = 'pricepointoutlet.us';
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
