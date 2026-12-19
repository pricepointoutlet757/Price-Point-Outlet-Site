/**
 * Employee Portal page gate (/portal and /portal/*).
 * Runs before static portal HTML/JS is served. Brain pages require the admin role.
 */
import { resolvePortalUser, isBrainPath, withSecurityHeaders, SECURITY_HEADERS } from '../../portal-backend/auth.js';

function deniedPage(status, reason, email) {
  const safeEmail = String(email || '').replace(/[<>&"']/g, '');
  const notConfigured = reason === 'portal_not_configured';
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Employee Portal · Price Point Outlet</title>
<link rel="icon" href="/assets/favicon.png">
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a2540;color:#fff;font-family:system-ui,-apple-system,Segoe UI,sans-serif;padding:24px}
.card{max-width:460px;background:#fff;color:#0a2540;border-radius:24px;padding:32px;border-top:8px solid #ff1fa9;text-align:center}
img{height:56px}h1{font-size:22px;margin:16px 0 8px}p{line-height:1.5;margin:8px 0}
a.btn{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:999px;background:#00d09c;color:#0a2540;font-weight:800;text-decoration:none;margin:8px 4px}
.es{color:#475569;font-size:14px;border-top:1px solid #e2e8f0;margin-top:16px;padding-top:12px}
</style></head><body><main class="card">
<img src="/assets/logo.svg" alt="Price Point Outlet" width="160" height="70">
<h1>${notConfigured ? 'Portal setup in progress' : 'Access not approved yet'}</h1>
<p>${notConfigured
    ? 'The Employee Portal sign-in is not active yet. Please check back soon.'
    : `${safeEmail ? `You are signed in as <strong>${safeEmail}</strong>. ` : ''}This Google account does not have access to this area. Ask Amanda to add your account.`}</p>
<p class="es">${notConfigured
    ? 'El inicio de sesión del Portal de Empleados aún no está activo. Vuelva pronto.'
    : 'Esta cuenta de Google no tiene acceso a esta área. Pídale a Amanda que agregue su cuenta.'}</p>
<a class="btn" href="/">Back to site · Volver</a>
${notConfigured ? '' : '<a class="btn" href="/cdn-cgi/access/logout">Switch account · Cambiar cuenta</a>'}
</main></body></html>`;
  return new Response(html, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', ...SECURITY_HEADERS }
  });
}

export async function onRequest(context) {
  const { request, env, next, data } = context;
  const url = new URL(request.url);

  const user = await resolvePortalUser(request, env);
  if (!user.ok) {
    const status = user.reason === 'not_authorized' ? 403 : user.reason === 'portal_not_configured' ? 503 : 401;
    return deniedPage(status, user.reason, user.email);
  }
  if (isBrainPath(url.pathname) && user.role !== 'admin') {
    return deniedPage(403, 'not_authorized', user.email);
  }

  data.portalUser = user;
  const res = await next();
  return withSecurityHeaders(res);
}
