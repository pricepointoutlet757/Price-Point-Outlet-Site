const DEST_GMAIL = 'pricepointoutlet757@gmail.com';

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
    'Vary': 'Origin',
    'Cache-Control': 'no-store'
  };
  if (ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return headers;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function encodeBase64UrlUtf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function trySendViaGmailApi(env, { name, email, phone, message }) {
  const clientId = env.GBP_CLIENT_ID && String(env.GBP_CLIENT_ID).trim();
  const clientSecret = env.GBP_CLIENT_SECRET && String(env.GBP_CLIENT_SECRET).trim();
  const refreshToken = env.GBP_REFRESH_TOKEN && String(env.GBP_REFRESH_TOKEN).trim();
  if (!clientId || !clientSecret || !refreshToken) return false;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    })
  });
  const tokenJson = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenJson.access_token) return false;
  if (tokenJson.scope && !String(tokenJson.scope).includes('gmail.send')) return false;

  const subject = `Website Message from ${name} — Price Point Outlet`;
  const plainBody = [
    `New message from Price Point Outlet website (https://pricepointoutlet.us/visit):`,
    ``,
    `Name: ${name}`,
    `Email: ${email}`,
    ...(phone ? [`Phone: ${phone}`] : []),
    ``,
    `Message:`,
    message
  ].join('\r\n');

  const rawMime = [
    `To: ${DEST_GMAIL}`,
    `Reply-To: "${name.replace(/"/g, '')}" <${email}>`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    '',
    plainBody
  ].join('\r\n');

  const sendRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenJson.access_token}`
    },
    body: JSON.stringify({ raw: encodeBase64UrlUtf8(rawMime) })
  });
  return sendRes.ok;
}

export async function onRequestOptions(context) {
  return new Response(null, {
    status: 204,
    headers: buildCorsHeaders(context.request)
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const headers = buildCorsHeaders(request);

  let body = null;
  try {
    body = await request.json();
  } catch (_) {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON request.' }), {
      status: 200,
      headers
    });
  }

  // Honeypot anti-spam trap
  if (body && String(body._honey || '').trim()) {
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  }

  const name = String(body?.name || '').trim().slice(0, 120);
  const email = String(body?.email || '').trim().slice(0, 160);
  const phone = String(body?.phone || '').trim().slice(0, 40);
  const message = String(body?.message || '').trim().slice(0, 3000);

  if (name.length < 2 || !isValidEmail(email) || message.length < 4) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Please enter your name, a valid email address, and your message.'
      }),
      { status: 200, headers }
    );
  }

  try {
    // 1. Primary zero-cost direct Gmail API delivery whenever gmail.send scope is authorized on GBP_REFRESH_TOKEN
    const sentViaGmail = await trySendViaGmailApi(env, { name, email, phone, message });
    if (sentViaGmail) {
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    }

    // 2. Optional Resend API override if RESEND_API_KEY is ever configured
    const resendKey = env.RESEND_API_KEY && String(env.RESEND_API_KEY).trim();
    if (resendKey) {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resendKey}`
        },
        body: JSON.stringify({
          from: 'Price Point Outlet Website <onboarding@resend.dev>',
          to: [DEST_GMAIL],
          reply_to: email,
          subject: `Website Inquiry from ${name} — Price Point Outlet`,
          text: `Name: ${name}\nEmail: ${email}\nPhone: ${phone || 'Not provided'}\n\nMessage:\n${message}`
        })
      });
      if (resendRes.ok) {
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
      }
    }

    // Default zero-secret forwarding straight to pricepointoutlet757@gmail.com
    const payload = {
      name,
      email,
      ...(phone ? { phone } : {}),
      message,
      _replyto: email,
      _subject: `Website Message from ${name} — Price Point Outlet`,
      _template: 'table',
      _captcha: 'false'
    };

    const upstream = await fetch(`https://formsubmit.co/ajax/${DEST_GMAIL}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: 'https://pricepointoutlet.us',
        Referer: 'https://pricepointoutlet.us/visit'
      },
      body: JSON.stringify(payload)
    });

    const data = await upstream.json().catch(() => ({}));
    const succeeded =
      upstream.ok && (data.success === 'true' || data.success === true || !data.message?.toLowerCase().includes('error'));

    if (!succeeded) {
      return new Response(
        JSON.stringify({
          ok: false,
          activationNotice: Boolean(data.message && /activate|confirm/i.test(String(data.message))),
          error: String(data.message || 'Message service temporarily unavailable.')
        }),
        { status: 200, headers }
      );
    }

    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  } catch (_) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Could not reach message forwarding service. Please try again shortly.'
      }),
      { status: 200, headers }
    );
  }
}
