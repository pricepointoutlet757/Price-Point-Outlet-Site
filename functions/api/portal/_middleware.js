/**
 * Employee Portal API gate (/api/portal/*). JSON-only, fail-closed.
 */
import { resolvePortalUser, isBrainPath, withSecurityHeaders, SECURITY_HEADERS } from '../../../portal-backend/auth.js';

function jsonError(status, error) {
  return new Response(JSON.stringify({ ok: false, error }), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...SECURITY_HEADERS }
  });
}

export async function onRequest(context) {
  const { request, env, next, data } = context;
  const url = new URL(request.url);

  // CSRF guard: state-changing calls must come from the same origin.
  if (!['GET', 'HEAD'].includes(request.method)) {
    const origin = request.headers.get('Origin');
    if (!origin || origin !== url.origin) return jsonError(403, 'cross_origin_blocked');
  }

  const user = await resolvePortalUser(request, env);
  if (!user.ok) {
    const status = user.reason === 'not_authorized' ? 403 : user.reason === 'portal_not_configured' ? 503 : 401;
    return jsonError(status, user.reason);
  }
  if (isBrainPath(url.pathname) && user.role !== 'admin') return jsonError(403, 'admin_only');
  if (!env.BRAIN_DB) return jsonError(503, 'database_not_bound');

  data.portalUser = user;
  const res = await next();
  return withSecurityHeaders(res);
}
