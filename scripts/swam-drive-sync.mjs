#!/usr/bin/env node
/**
 * Price Point Outlet — Virginia SWaM, Grant & Contracting Google Drive + Docs + Gmail Bridge
 *
 * Secure local OAuth 2.0 script (stores GDRIVE_REFRESH_TOKEN strictly in gitignored .dev.vars chmod 600;
 * never echoes raw tokens and keeps production Cloudflare Pages GBP_REFRESH_TOKEN separate).
 *
 * Drive & Docs Commands:
 *   node scripts/swam-drive-sync.mjs --auth                          # 1-click browser OAuth for Drive + Docs + Gmail
 *   node scripts/swam-drive-sync.mjs --list                          # List all files/docs in "S-CORP Repository"
 *   node scripts/swam-drive-sync.mjs --read <fileId>                 # Read a Google Doc or text file in Drive
 *   node scripts/swam-drive-sync.mjs --sync-roadmap                  # Create/update Master Roadmap Google Doc
 *
 * Gmail Commands (pricepointoutlet757@gmail.com):
 *   node scripts/swam-drive-sync.mjs --gmail-profile                 # Verify connected Gmail address & thread count
 *   node scripts/swam-drive-sync.mjs --inbox ["search query"]        # Search or list recent inbox messages
 *   node scripts/swam-drive-sync.mjs --read-email <msgId>            # Read full email body & list PDF attachments
 *   node scripts/swam-drive-sync.mjs --save-attachment <msgId>       # Save email PDF/doc attachments straight to S-CORP Drive folder
 *   node scripts/swam-drive-sync.mjs --draft-email --to <addr> --subject <subj> --body-file <path>
 *   node scripts/swam-drive-sync.mjs --send-email  --to <addr> --subject <subj> --body-file <path>
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = process.cwd();
const DEV_VARS_PATH = path.join(ROOT, '.dev.vars');
const ROADMAP_MD_PATH = path.join(ROOT, 'docs', 'SWAM_CERTIFICATION_ROADMAP.md');
const DEFAULT_FOLDER_ID = '1MWKUsupezpNU6hwb4F77g4UJla_b9nr4';
const GCP_PROJECT_NUMBER = '359083891203';
const LOOPBACK_PORT = 8919;
const REDIRECT_URI = `http://127.0.0.1:${LOOPBACK_PORT}/oauth2callback`;

const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/gmail.modify'
].join(' ');

const ROADMAP_DOC_TITLE = '00 — Virginia SWaM, Grant & Contracting Master Roadmap (DP Productions Inc. DBA Price Point Outlet)';

function sanitizeError(msg) {
  return String(msg || 'Unknown error')
    .replace(/access_token=[^&\s"']+/gi, 'access_token=[REDACTED]')
    .replace(/client_secret=[^&\s"']+/gi, 'client_secret=[REDACTED]')
    .replace(/refresh_token=[^&\s"']+/gi, 'refresh_token=[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [REDACTED]');
}

function parseDevVars(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

function upsertEnvVar(rawContent, key, val) {
  const lines = rawContent ? rawContent.split(/\r?\n/).filter(Boolean) : [];
  const prefix = `${key}=`;
  const filtered = lines.filter((l) => !l.startsWith(prefix));
  filtered.push(`${key}=${val}`);
  return `${filtered.join('\n')}\n`;
}

function captureOAuthCode(authUrl) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const u = new URL(req.url || '/', `http://127.0.0.1:${LOOPBACK_PORT}`);
      if (u.pathname !== '/oauth2callback') {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const err = u.searchParams.get('error');
      const code = u.searchParams.get('code');
      if (err) {
        res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h2>Authorization Declined</h2><p>Return to Antigravity.</p>');
        server.close(() => reject(new Error(err)));
        return;
      }
      if (code) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(
          '<html><body style="font-family:system-ui;padding:32px;background:#0a2540;color:#fff;">' +
            '<h2 style="color:#00d09c;margin-top:0;">Google Drive + Docs + Gmail Authorized for SWaM Project</h2>' +
            '<p>You can close this tab and return to Antigravity.</p>' +
            '</body></html>'
        );
        server.close(() => resolve(code));
      }
    });
    server.on('error', reject);
    server.listen(LOOPBACK_PORT, '127.0.0.1', () => {
      console.log('Opening Google Drive + Docs + Gmail authorization tab in your browser...');
      try {
        const child = spawn('open', [authUrl], { detached: true, stdio: 'ignore' });
        child.unref();
      } catch (_) {}
      console.log(`AUTH_URL: ${authUrl}`);
    });
  });
}

async function authorizeInteractive(vars) {
  const clientId = (vars.GBP_CLIENT_ID || '').trim();
  const clientSecret = (vars.GBP_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) {
    throw new Error('Missing GBP_CLIENT_ID or GBP_CLIENT_SECRET in .dev.vars.');
  }

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', WORKSPACE_SCOPES);
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('prompt', 'consent');
  authUrl.searchParams.set('login_hint', 'pricepointoutlet757@gmail.com');

  const code = await captureOAuthCode(authUrl.toString());

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: REDIRECT_URI,
      grant_type: 'authorization_code'
    })
  });
  const tokenJson = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenJson.refresh_token) {
    throw new Error(`OAuth exchange failed: ${sanitizeError(tokenJson.error_description || tokenJson.error || tokenRes.status)}`);
  }

  let content = fs.existsSync(DEV_VARS_PATH) ? fs.readFileSync(DEV_VARS_PATH, 'utf8') : '';
  content = upsertEnvVar(content, 'GDRIVE_REFRESH_TOKEN', String(tokenJson.refresh_token).trim());
  content = upsertEnvVar(content, 'SWAM_DRIVE_FOLDER_ID', vars.SWAM_DRIVE_FOLDER_ID || DEFAULT_FOLDER_ID);
  fs.writeFileSync(DEV_VARS_PATH, content, { encoding: 'utf8', mode: 0o600 });
  console.log('Saved upgraded GDRIVE_REFRESH_TOKEN (Drive + Docs + Gmail) to .dev.vars (chmod 600).');
  return tokenJson.access_token;
}

async function getWorkspaceAccessToken(vars) {
  const clientId = (vars.GBP_CLIENT_ID || '').trim();
  const clientSecret = (vars.GBP_CLIENT_SECRET || '').trim();
  const refreshToken = (vars.GDRIVE_REFRESH_TOKEN || '').trim();
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Missing GDRIVE_REFRESH_TOKEN in .dev.vars. Run: node scripts/swam-drive-sync.mjs --auth');
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    throw new Error(`Token refresh failed: ${sanitizeError(json.error_description || json.error || res.status)}`);
  }
  return json.access_token;
}

function checkServiceDisabled(json) {
  const msg = JSON.stringify(json || '');
  if (/drive\.googleapis\.com/i.test(msg) && /has not been used|is disabled|SERVICE_DISABLED/i.test(msg)) {
    throw new Error(
      `Google Drive API is not enabled yet in GCP project ${GCP_PROJECT_NUMBER}.\n` +
        `Enable it in 1 click here:\n  https://console.developers.google.com/apis/api/drive.googleapis.com/overview?project=${GCP_PROJECT_NUMBER}`
    );
  }
  if (/docs\.googleapis\.com/i.test(msg) && /has not been used|is disabled|SERVICE_DISABLED/i.test(msg)) {
    throw new Error(
      `Google Docs API is not enabled yet in GCP project ${GCP_PROJECT_NUMBER}.\n` +
        `Enable it in 1 click here:\n  https://console.developers.google.com/apis/api/docs.googleapis.com/overview?project=${GCP_PROJECT_NUMBER}`
    );
  }
  if (/gmail\.googleapis\.com/i.test(msg) && /has not been used|is disabled|SERVICE_DISABLED/i.test(msg)) {
    throw new Error(
      `Gmail API is not enabled yet in GCP project ${GCP_PROJECT_NUMBER}.\n` +
        `Enable it in 1 click here:\n  https://console.developers.google.com/apis/api/gmail.googleapis.com/overview?project=${GCP_PROJECT_NUMBER}`
    );
  }
}

async function listFolder(accessToken, folderId) {
  const metaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(folderId)}?fields=id,name,webViewLink,owners(emailAddress,displayName)&supportsAllDrives=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const metaJson = await metaRes.json().catch(() => ({}));
  checkServiceDisabled(metaJson);
  if (!metaRes.ok) {
    throw new Error(
      `Cannot access folder ${folderId} (HTTP ${metaRes.status}): ${sanitizeError(metaJson.error?.message || JSON.stringify(metaJson))}`
    );
  }

  console.log(`\n=== Connected Drive Folder: "${metaJson.name}" (${metaJson.id}) ===`);
  if (metaJson.owners?.length) {
    console.log(`Owner: ${metaJson.owners.map((o) => `${o.displayName || ''} <${o.emailAddress || ''}>`).join(', ')}`);
  }

  const q = `'${folderId}' in parents and trashed = false`;
  const listUrl =
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}` +
    '&fields=files(id,name,mimeType,modifiedTime,size,webViewLink)&orderBy=name&pageSize=100&includeItemsFromAllDrives=true&supportsAllDrives=true';
  const listRes = await fetch(listUrl, { headers: { Authorization: `Bearer ${accessToken}` } });
  const listJson = await listRes.json().catch(() => ({}));
  if (!listRes.ok) {
    throw new Error(`Folder list failed (HTTP ${listRes.status}): ${sanitizeError(listJson.error?.message)}`);
  }

  const files = listJson.files || [];
  if (files.length === 0) {
    console.log('Folder is currently empty (0 files).');
  } else {
    console.log(`Found ${files.length} item(s):`);
    for (const f of files) {
      console.log(`  - ${f.name} | ${f.mimeType} | id=${f.id} | modified=${f.modifiedTime || '—'}`);
    }
  }
  return files;
}

async function readDocOrFile(accessToken, fileId) {
  const metaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType&supportsAllDrives=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const meta = await metaRes.json().catch(() => ({}));
  checkServiceDisabled(meta);
  if (!metaRes.ok) {
    throw new Error(`Metadata fetch failed (HTTP ${metaRes.status}): ${sanitizeError(meta.error?.message)}`);
  }

  let textUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`;
  if (meta.mimeType === 'application/vnd.google-apps.document') {
    textUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/export?mimeType=text/plain`;
  }
  const res = await fetch(textUrl, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error(`Read failed (HTTP ${res.status}): ${sanitizeError(errTxt)}`);
  }
  console.log(`\n=== ${meta.name} (${meta.mimeType}) ===\n`);
  console.log(await res.text());
}

function inlineMdToHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/&lt;br&gt;/gi, '<br/>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code style="background:#f1f5f9;padding:1px 4px;border-radius:3px;font-family:monospace;">$1</code>');
}

function markdownToCleanHtml(md) {
  const lines = md.split(/\r?\n/);
  const out = [
    '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="font-family:Arial,sans-serif;color:#0a2540;line-height:1.5;">'
  ];
  let inTable = false;
  let isHeaderRow = false;
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };
  const closeTable = () => {
    if (inTable) {
      out.push('</tbody></table><br/>');
      inTable = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      closeTable();
      continue;
    }
    if (/^---+$/.test(line)) {
      closeList();
      closeTable();
      out.push('<hr style="border:0;border-top:1px solid #cbd5e1;margin:16px 0;"/>');
      continue;
    }
    if (line.startsWith('|') && line.endsWith('|')) {
      closeList();
      const cells = line
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) {
        continue;
      }
      if (!inTable) {
        out.push('<table border="1" cellpadding="7" cellspacing="0" style="border-collapse:collapse;width:100%;border-color:#cbd5e1;font-size:10.5pt;"><tbody>');
        inTable = true;
        isHeaderRow = true;
      }
      if (isHeaderRow) {
        out.push(
          '<tr style="background-color:#0a2540;color:#ffffff;font-weight:bold;">' +
            cells.map((c) => `<th align="left" style="background-color:#0a2540;color:#ffffff;padding:7px;">${inlineMdToHtml(c)}</th>`).join('') +
            '</tr>'
        );
        isHeaderRow = false;
      } else {
        out.push('<tr>' + cells.map((c) => `<td valign="top" style="padding:7px;">${inlineMdToHtml(c)}</td>`).join('') + '</tr>');
      }
      continue;
    }

    closeTable();

    const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      closeList();
      const lvl = hMatch[1].length;
      const sizes = { 1: '18pt', 2: '14pt', 3: '12pt' };
      out.push(`<h${lvl} style="color:#0a2540;font-size:${sizes[lvl]};margin-top:16px;margin-bottom:6px;">${inlineMdToHtml(hMatch[2])}</h${lvl}>`);
      continue;
    }

    if (line.startsWith('- ')) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${inlineMdToHtml(line.slice(2))}</li>`);
      continue;
    }

    closeList();
    out.push(`<p style="margin:6px 0;">${inlineMdToHtml(line)}</p>`);
  }

  closeList();
  closeTable();
  out.push('</body></html>');
  return out.join('\n');
}

async function syncRoadmapToGoogleDoc(accessToken, folderId) {
  if (!fs.existsSync(ROADMAP_MD_PATH)) {
    throw new Error(`Missing local roadmap file at ${ROADMAP_MD_PATH}`);
  }
  const md = fs.readFileSync(ROADMAP_MD_PATH, 'utf8');
  const html = markdownToCleanHtml(md);

  const q = `'${folderId}' in parents and name = '${ROADMAP_DOC_TITLE.replace(/'/g, "\\'")}' and mimeType = 'application/vnd.google-apps.document' and trashed = false`;
  const findRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,webViewLink)&supportsAllDrives=true&includeItemsFromAllDrives=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const findJson = await findRes.json().catch(() => ({}));
  checkServiceDisabled(findJson);
  const existing = (findJson.files || [])[0];

  const boundary = 'ppo_swam_doc_boundary_' + Date.now();
  const metadata = existing
    ? { name: ROADMAP_DOC_TITLE, mimeType: 'application/vnd.google-apps.document' }
    : { name: ROADMAP_DOC_TITLE, mimeType: 'application/vnd.google-apps.document', parents: [folderId] };

  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    `\r\n--${boundary}\r\n` +
    'Content-Type: text/html; charset=UTF-8\r\n\r\n' +
    html +
    `\r\n--${boundary}--`;

  const uploadUrl = existing
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existing.id)}?uploadType=multipart&fields=id,name,webViewLink&supportsAllDrives=true`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink&supportsAllDrives=true';

  const upRes = await fetch(uploadUrl, {
    method: existing ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`
    },
    body
  });
  const upJson = await upRes.json().catch(() => ({}));
  checkServiceDisabled(upJson);
  if (!upRes.ok) {
    throw new Error(`Roadmap sync failed (HTTP ${upRes.status}): ${sanitizeError(upJson.error?.message || JSON.stringify(upJson))}`);
  }
  console.log(`${existing ? 'Updated' : 'Created'} Google Doc: "${upJson.name}"`);
  console.log(`Link: ${upJson.webViewLink}`);
}

/* ==========================================================================
   Gmail API Integration (pricepointoutlet757@gmail.com)
   ========================================================================== */
function decodeBase64Url(b64u) {
  const norm = String(b64u || '').replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(norm, 'base64');
}

function encodeBase64Url(str) {
  return Buffer.from(String(str || ''), 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function checkGmailProfile(accessToken) {
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const json = await res.json().catch(() => ({}));
  checkServiceDisabled(json);
  if (!res.ok) {
    throw new Error(`Gmail profile check failed (HTTP ${res.status}): ${sanitizeError(json.error?.message)}`);
  }
  console.log(`\n=== Connected Gmail Account: ${json.emailAddress} ===`);
  console.log(`Messages Total: ${json.messagesTotal} | Threads Total: ${json.threadsTotal}`);
  return json;
}

function getHeader(headers, name) {
  const h = (headers || []).find((x) => (x.name || '').toLowerCase() === name.toLowerCase());
  return h ? h.value : '';
}

async function listGmailInbox(accessToken, queryStr) {
  const q = queryStr || 'in:inbox';
  const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(q)}&maxResults=15`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  const json = await res.json().catch(() => ({}));
  checkServiceDisabled(json);
  if (!res.ok) {
    throw new Error(`Gmail search failed (HTTP ${res.status}): ${sanitizeError(json.error?.message)}`);
  }
  const msgs = json.messages || [];
  console.log(`\n=== Gmail Search (${q}) — ${msgs.length} message(s) ===`);
  for (const m of msgs) {
    const dRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const d = await dRes.json().catch(() => ({}));
    const hdrs = d.payload?.headers || [];
    console.log(
      `  - [${m.id}] ${getHeader(hdrs, 'Date')} | From: ${getHeader(hdrs, 'From')} | Subject: ${getHeader(hdrs, 'Subject')}`
    );
  }
}

function extractBodyAndAttachments(payload, out = { plain: '', html: '', attachments: [] }) {
  if (!payload) return out;
  if (payload.filename && payload.body?.attachmentId) {
    out.attachments.push({
      filename: payload.filename,
      mimeType: payload.mimeType || 'application/octet-stream',
      size: payload.body.size || 0,
      attachmentId: payload.body.attachmentId
    });
  }
  if (payload.mimeType === 'text/plain' && payload.body?.data && !out.plain) {
    out.plain = decodeBase64Url(payload.body.data).toString('utf8');
  } else if (payload.mimeType === 'text/html' && payload.body?.data && !out.html) {
    out.html = decodeBase64Url(payload.body.data).toString('utf8');
  }
  if (Array.isArray(payload.parts)) {
    for (const part of payload.parts) {
      extractBodyAndAttachments(part, out);
    }
  }
  return out;
}

async function readGmailMessage(accessToken, msgId) {
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(msgId)}?format=full`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Gmail read failed (HTTP ${res.status}): ${sanitizeError(json.error?.message)}`);
  }
  const hdrs = json.payload?.headers || [];
  const parsed = extractBodyAndAttachments(json.payload);
  console.log(`\n=== Email [${msgId}] ===`);
  console.log(`Date:    ${getHeader(hdrs, 'Date')}`);
  console.log(`From:    ${getHeader(hdrs, 'From')}`);
  console.log(`To:      ${getHeader(hdrs, 'To')}`);
  console.log(`Subject: ${getHeader(hdrs, 'Subject')}`);
  if (parsed.attachments.length) {
    console.log(`Attachments (${parsed.attachments.length}):`);
    for (const a of parsed.attachments) {
      console.log(`  * ${a.filename} (${a.mimeType}, ${a.size} bytes)`);
    }
  }
  console.log('\n--- Body ---');
  const bodyTxt = parsed.plain || parsed.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  console.log(bodyTxt);
  return { msgId, parsed };
}

async function saveAttachmentsToDrive(accessToken, msgId, folderId) {
  const { parsed } = await readGmailMessage(accessToken, msgId);
  if (!parsed.attachments.length) {
    console.log('No attachments found on this message.');
    return;
  }
  for (const att of parsed.attachments) {
    const aRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(msgId)}/attachments/${encodeURIComponent(att.attachmentId)}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const aJson = await aRes.json().catch(() => ({}));
    if (!aRes.ok || !aJson.data) {
      throw new Error(`Attachment fetch failed for ${att.filename}`);
    }
    const rawBytes = decodeBase64Url(aJson.data);
    const boundary = 'ppo_att_' + Date.now();
    const metaPart = Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
        JSON.stringify({ name: att.filename, parents: [folderId] }) +
        `\r\n--${boundary}\r\nContent-Type: ${att.mimeType}\r\n\r\n`,
      'utf8'
    );
    const endPart = Buffer.from(`\r\n--${boundary}--`, 'utf8');
    const bodyBuf = Buffer.concat([metaPart, rawBytes, endPart]);

    const upRes = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: bodyBuf
    });
    const upJson = await upRes.json().catch(() => ({}));
    if (!upRes.ok) {
      throw new Error(`Drive upload failed for ${att.filename}: ${sanitizeError(upJson.error?.message)}`);
    }
    console.log(`Saved attachment to Drive: "${upJson.name}" -> ${upJson.webViewLink}`);
  }
}

async function createOrSendEmail(accessToken, { to, subject, bodyText, sendNow }) {
  if (!to || !subject || !bodyText) {
    throw new Error('Missing --to, --subject, or --body-file for email command.');
  }
  const mime = [
    `To: ${to}`,
    `Subject: =?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    bodyText
  ].join('\r\n');

  const raw = encodeBase64Url(mime);
  const endpoint = sendNow
    ? 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send'
    : 'https://gmail.googleapis.com/gmail/v1/users/me/drafts';
  const payload = sendNow ? { raw } : { message: { raw } };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Gmail ${sendNow ? 'send' : 'draft'} failed (HTTP ${res.status}): ${sanitizeError(json.error?.message)}`);
  }
  console.log(sendNow ? `Sent email (id=${json.id}) to ${to}` : `Created Gmail Draft (id=${json.id}) to ${to}`);
}

function getArgVal(args, flag) {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : '';
}

async function main() {
  const args = process.argv.slice(2);
  let vars = parseDevVars(DEV_VARS_PATH);
  const folderId = (vars.SWAM_DRIVE_FOLDER_ID || DEFAULT_FOLDER_ID).trim();

  if (args.includes('--auth')) {
    const accessToken = await authorizeInteractive(vars);
    await checkGmailProfile(accessToken);
    await listFolder(accessToken, folderId);
    return;
  }

  const accessToken = await getWorkspaceAccessToken(vars);

  if (args.includes('--gmail-profile')) {
    await checkGmailProfile(accessToken);
    return;
  }

  if (args.includes('--inbox')) {
    const q = getArgVal(args, '--inbox');
    await listGmailInbox(accessToken, q || 'in:inbox');
    return;
  }

  const readEmailId = getArgVal(args, '--read-email');
  if (readEmailId) {
    await readGmailMessage(accessToken, readEmailId);
    return;
  }

  const saveAttId = getArgVal(args, '--save-attachment');
  if (saveAttId) {
    await saveAttachmentsToDrive(accessToken, saveAttId, folderId);
    return;
  }

  if (args.includes('--draft-email') || args.includes('--send-email')) {
    const to = getArgVal(args, '--to');
    const subject = getArgVal(args, '--subject');
    const bodyFile = getArgVal(args, '--body-file');
    const bodyText = bodyFile ? fs.readFileSync(bodyFile, 'utf8') : '';
    await createOrSendEmail(accessToken, {
      to,
      subject,
      bodyText,
      sendNow: args.includes('--send-email')
    });
    return;
  }

  const readDocId = getArgVal(args, '--read');
  if (readDocId) {
    await readDocOrFile(accessToken, readDocId);
    return;
  }

  if (args.includes('--sync-roadmap')) {
    await syncRoadmapToGoogleDoc(accessToken, folderId);
  }

  if (args.includes('--list') || args.length === 0) {
    await listFolder(accessToken, folderId);
  }
}

main().catch((err) => {
  console.error('SWaM Workspace Error:', sanitizeError(err?.message || err));
  process.exit(1);
});
