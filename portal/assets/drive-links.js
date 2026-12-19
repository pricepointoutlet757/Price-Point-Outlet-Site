/**
 * Zero-drift Google Drive Repository auto-linker (shared by Portal UI + Nightly Drive Backup).
 * Builds a filename -> URL index directly from Chapter 06 (06_COMPLIANCE_CALENDAR_AND_DRIVE_INDEX)
 * so every chapter, task card, decision card, and backed-up Google Doc links directly to the actual Drive file.
 */
import { escapeHtml } from './markdown.js';

export const DRIVE_INDEX_SLUG = '06_COMPLIANCE_CALENDAR_AND_DRIVE_INDEX';

/**
 * Parse Chapter 06 table rows to extract filename -> Drive/Docs URL pairs.
 * Matches rows like: | **03** | `02_Articles_of_Incorporation.pdf` | PDF | [View PDF (`...`)](https://drive.google.com/...) |
 */
export function buildDriveLinkIndex(ch06Markdown) {
  const byName = new Map();
  const byId = new Map();
  const src = String(ch06Markdown || '');

  for (const line of src.split('\n')) {
    if (!line.trim().startsWith('|')) continue;
    const urlMatch = line.match(/\]\((https:\/\/(?:drive|docs)\.google\.com\/[^\s)]+)\)/);
    if (!urlMatch) continue;
    const url = urlMatch[1];
    const idMatch = url.match(/\/(?:d|folders)\/([A-Za-z0-9_-]{20,})/);
    if (idMatch) byId.set(idMatch[1], url);

    // Extract backticked filenames like `02_Articles_of_Incorporation.pdf` or `Source_10A_...jpeg`
    for (const m of line.matchAll(/`([A-Za-z0-9][A-Za-z0-9_.\-\s]{3,120}\.(?:pdf|png|jpe?g|docx?|xlsx?|csv|json|md))`/gi)) {
      const name = m[1].trim();
      if (!byName.has(name)) byName.set(name, url);
    }
  }
  return { byName, byId };
}

/**
 * Auto-link known repository filenames inside already-rendered HTML (outside existing <a> tags).
 * Safe: operates only on HTML text segments and <code>filename.pdf</code> spans, never inside tags or existing links.
 */
export function autoLinkDriveHtml(html, index) {
  if (!index || (!index.byName.size && !index.byId.size)) return html;
  // Split HTML into tags and text so we never corrupt attributes or nest <a> inside <a>.
  const tokens = String(html || '').split(/(<[^>]+>)/g);
  let anchorDepth = 0;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.startsWith('<')) {
      if (/^<a\b/i.test(tok)) anchorDepth++;
      else if (/^<\/a>/i.test(tok)) anchorDepth = Math.max(0, anchorDepth - 1);
      continue;
    }
    if (anchorDepth > 0 || !tok) continue;
    // Match known filenames ending in common document extensions.
    tokens[i] = tok.replace(/\b([A-Za-z0-9][A-Za-z0-9_.\-]{3,120}\.(?:pdf|png|jpe?g|docx?|xlsx?|csv))\b/gi, (m, fname) => {
      const url = index.byName.get(fname);
      if (!url) return m;
      return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" title="Open in Google Drive">${m} ↗</a>`;
    });
  }
  return tokens.join('');
}

/**
 * Render plain text (such as Task/Decision evidence) with auto-linked Drive filenames and Drive IDs.
 */
export function linkifyEvidenceText(text, index) {
  let s = escapeHtml(text || '');
  if (!index) return s;
  s = s.replace(/\b([A-Za-z0-9][A-Za-z0-9_.\-]{3,120}\.(?:pdf|png|jpe?g|docx?|xlsx?|csv))\b/gi, (m, fname) => {
    const url = index.byName.get(fname);
    return url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${m} ↗</a>` : m;
  });
  // Link bare Google Drive IDs (25-44 chars, starting with 1) when known in Chapter 06 or parenthesized.
  s = s.replace(/\b(1[A-Za-z0-9_-]{24,43})\b/g, (m, id) => {
    const url = index.byId.get(id) || `https://drive.google.com/file/d/${id}/view`;
    return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${m} ↗</a>`;
  });
  return s;
}
