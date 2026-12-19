/**
 * Price Point Outlet Employee Portal — Identity & Role Gate
 *
 * Trust chain:
 *   1. Cloudflare Access (Google login) signs a JWT and forwards it in `Cf-Access-Jwt-Assertion`.
 *   2. This module verifies the JWT signature (RS256) against the Access team certs, plus `aud`, `iss`, `exp`, `nbf`.
 *   3. Role resolution: `admin` if email is in secret `ADMIN_EMAILS`; `staff` if email is active in D1 `staff`.
 *
 * Fail-closed: missing config, missing JWT, bad signature, or unknown email => no access.
 * Admin emails live only in Cloudflare secrets (never in this public repository).
 */

const CERT_TTL_MS = 60 * 60 * 1000;
let certCache = { url: '', keys: null, fetchedAt: 0 };

function b64urlToBytes(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const b64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function b64urlToJson(str) {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(str)));
}

function normalizeTeamDomain(raw) {
  const v = String(raw || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  if (!/^[a-z0-9-]+\.cloudflareaccess\.com$/i.test(v)) return '';
  return v.toLowerCase();
}

export function parseEmailList(raw) {
  return String(raw || '')
    .split(/[,\s;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));
}

async function getAccessKeys(teamDomain) {
  const url = `https://${teamDomain}/cdn-cgi/access/certs`;
  const now = Date.now();
  if (certCache.keys && certCache.url === url && now - certCache.fetchedAt < CERT_TTL_MS) {
    return certCache.keys;
  }
  const res = await fetch(url, { cf: { cacheTtl: 3600 } });
  if (!res.ok) throw new Error(`Access certs fetch failed (HTTP ${res.status})`);
  const json = await res.json();
  const keys = Array.isArray(json.keys) ? json.keys : [];
  certCache = { url, keys, fetchedAt: now };
  return keys;
}

async function verifyAccessJwt(token, env) {
  const teamDomain = normalizeTeamDomain(env.ACCESS_TEAM_DOMAIN);
  const audList = String(env.ACCESS_AUD || '').split(/[,\s]+/).filter(Boolean);
  if (!teamDomain || audList.length === 0) return { ok: false, reason: 'portal_not_configured' };

  const parts = String(token || '').split('.');
  if (parts.length !== 3) return { ok: false, reason: 'missing_identity' };

  let header;
  let payload;
  try {
    header = b64urlToJson(parts[0]);
    payload = b64urlToJson(parts[1]);
  } catch {
    return { ok: false, reason: 'malformed_identity' };
  }
  if (header.alg !== 'RS256') return { ok: false, reason: 'bad_alg' };

  const keys = await getAccessKeys(teamDomain);
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) return { ok: false, reason: 'unknown_key' };

  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    b64urlToBytes(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  );
  if (!valid) return { ok: false, reason: 'bad_signature' };

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp < nowSec) return { ok: false, reason: 'expired' };
  if (typeof payload.nbf === 'number' && payload.nbf > nowSec + 60) return { ok: false, reason: 'not_yet_valid' };
  if (payload.iss !== `https://${teamDomain}`) return { ok: false, reason: 'bad_issuer' };
  const tokenAud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!tokenAud.some((a) => audList.includes(a))) return { ok: false, reason: 'bad_audience' };

  const email = String(payload.email || '').trim().toLowerCase();
  const commonName = String(payload.common_name || '').trim();
  if (!email && !commonName) return { ok: false, reason: 'no_email' };
  return { ok: true, email, commonName };
}

function readCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return '';
}

/**
 * Resolve the signed-in user for a request.
 * @returns {Promise<{ok:boolean, email?:string, role?:'admin'|'staff', name?:string, reason?:string}>}
 */
export async function resolvePortalUser(request, env) {
  const url = new URL(request.url);
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1';

  let identity;
  if (isLocal && env.PORTAL_DEV_EMAIL) {
    // Local wrangler preview only (no Cloudflare Access at localhost). Never set PORTAL_DEV_EMAIL in production.
    identity = { ok: true, email: String(env.PORTAL_DEV_EMAIL).trim().toLowerCase() };
  } else {
    const token = request.headers.get('Cf-Access-Jwt-Assertion') || readCookie(request, 'CF_Authorization');
    try {
      identity = await verifyAccessJwt(token, env);
    } catch {
      identity = { ok: false, reason: 'identity_check_failed' };
    }
  }
  if (!identity.ok) return identity;

  const email = identity.email;
  if (email && parseEmailList(env.ADMIN_EMAILS).includes(email)) {
    return { ok: true, email, role: 'admin', name: '' };
  }

  // Optional Cloudflare Access Service Token (machine-to-machine LLM/MCP bridge).
  // Fail-closed: only active if secret SERVICE_TOKEN_IDS explicitly lists the token's common_name.
  if (!email && identity.commonName) {
    const allowed = String(env.SERVICE_TOKEN_IDS || '').split(/[,\s;]+/).map((s) => s.trim()).filter(Boolean);
    if (allowed.includes(identity.commonName)) {
      return { ok: true, email: `service:${identity.commonName}`, role: 'admin', name: 'Service Token' };
    }
  }

  if (email && env.BRAIN_DB) {
    const row = await env.BRAIN_DB.prepare('SELECT name FROM staff WHERE email = ?1 AND active = 1')
      .bind(email)
      .first();
    if (row) return { ok: true, email, role: 'staff', name: row.name || '' };
  }
  return { ok: false, email, reason: 'not_authorized' };
}

export function isBrainPath(pathname) {
  return /^\/(api\/)?portal\/brain(\/|$)/.test(pathname);
}

export const SECURITY_HEADERS = {
  'Cache-Control': 'no-store, private',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff'
};

export function withSecurityHeaders(response) {
  const res = new Response(response.body, response);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.headers.set(k, v);
  return res;
}
