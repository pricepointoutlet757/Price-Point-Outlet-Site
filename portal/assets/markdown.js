/**
 * Minimal, XSS-safe Markdown -> HTML renderer (no dependencies, no DOM).
 * Shared by the portal UI (browser) and the nightly Drive backup Worker.
 * Supports: headings, paragraphs, bold/italic, inline code, links, tables,
 * ordered/unordered lists (2 levels), blockquotes + GitHub alerts, fenced code, hr.
 * All input text is HTML-escaped before formatting; link URLs are allow-listed.
 */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

function safeUrl(raw, linkBase) {
  const url = String(raw || '').trim();
  if (/^(https?:|mailto:|tel:)/i.test(url)) return url;
  if (/^#/.test(url)) return url;
  if (/^[A-Za-z0-9_./-]+(#[\w-]+)?$/.test(url) && !/^\/\//.test(url)) {
    if (linkBase && /\.md(#|$)/.test(url)) return linkBase(url);
    return url;
  }
  return '';
}

function inline(text, opts) {
  // Replace inline code spans with placeholders first so **bold** / *italic* can wrap `code`.
  const codes = [];
  const withPlaceholders = String(text).replace(/`([^`]+)`/g, (_, code) => {
    const idx = codes.length;
    codes.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0001CODE${idx}\u0002`;
  });
  let s = escapeHtml(withPlaceholders);
  s = s.replace(/&lt;br\s*\/?&gt;/gi, '<br>'); // allow literal <br> line breaks used in wiki tables
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, href) => {
    const u = safeUrl(href.replace(/&amp;/g, '&'), opts.linkBase);
    if (!u) return label;
    const ext = /^https?:/i.test(u);
    return `<a href="${escapeHtml(u)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>');
  s = s.replace(/(^|[^\w])_([^_\n]+)_(?!\w)/g, '$1<em>$2</em>');
  return s.replace(/\u0001CODE(\d+)\u0002/g, (_, idx) => codes[Number(idx)]);
}

function splitRow(line) {
  let l = line.trim();
  if (l.startsWith('|')) l = l.slice(1);
  if (l.endsWith('|')) l = l.slice(0, -1);
  // Do not split on pipes inside code spans.
  const cells = [];
  let cur = '';
  let inCode = false;
  for (const ch of l) {
    if (ch === '`') inCode = !inCode;
    if (ch === '|' && !inCode) { cells.push(cur.trim()); cur = ''; } else cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

const ALERTS = { NOTE: 'note', TIP: 'tip', IMPORTANT: 'important', WARNING: 'warning', CAUTION: 'caution' };

export function renderMarkdown(md, opts = {}) {
  const src = String(md || '').replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, '');
  const lines = src.split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (/^\s*$/.test(line)) { i++; continue; }

    const fence = line.match(/^\s*(```|~~~)(.*)$/);
    if (fence) {
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) buf.push(lines[i++]);
      i++;
      out.push(`<pre><code>${escapeHtml(buf.join('\n'))}</code></pre>`);
      continue;
    }

    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const text = h[2].replace(/\s+#+\s*$/, '');
      const id = text.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
      out.push(`<h${level} id="${id}">${inline(text, opts)}</h${level}>`);
      i++;
      continue;
    }

    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { out.push('<hr>'); i++; continue; }

    if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const head = splitRow(line);
      const aligns = splitRow(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? 'center' : /-+:$/.test(c) ? 'right' : ''));
      i += 2;
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(splitRow(lines[i++]));
      const th = head.map((c, k) => `<th${aligns[k] ? ` style="text-align:${aligns[k]}"` : ''}>${inline(c, opts)}</th>`).join('');
      const tb = rows.map((r) => `<tr>${head.map((_, k) => `<td${aligns[k] ? ` style="text-align:${aligns[k]}"` : ''}>${inline(r[k] ?? '', opts)}</td>`).join('')}</tr>`).join('');
      out.push(`<div class="md-table"><table><thead><tr>${th}</tr></thead><tbody>${tb}</tbody></table></div>`);
      continue;
    }

    if (/^\s*>/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''));
      const alert = buf[0] && buf[0].match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/);
      if (alert) {
        const rest = [alert[2], ...buf.slice(1)].filter((x) => x !== undefined).join('\n');
        out.push(`<blockquote class="md-alert md-alert-${ALERTS[alert[1]]}"><strong>${alert[1]}</strong>${renderMarkdown(rest, opts)}</blockquote>`);
      } else {
        out.push(`<blockquote>${renderMarkdown(buf.join('\n'), opts)}</blockquote>`);
      }
      continue;
    }

    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const items = [];
      while (i < lines.length && (/^\s*([-*+]|\d+[.)])\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        const l = lines[i];
        const indent = l.match(/^\s*/)[0].length;
        const m = l.match(/^\s*(?:[-*+]|\d+[.)])\s+(.*)$/);
        if (m && indent < 2) items.push({ text: m[1], sub: [] });
        else if (items.length) items[items.length - 1].sub.push(l.replace(/^\s{2,4}/, ''));
        i++;
      }
      const tag = ordered ? 'ol' : 'ul';
      const lis = items.map((it) => {
        const task = it.text.match(/^\[( |x|X)\]\s+(.*)$/);
        const body = task ? `<input type="checkbox" disabled${task[1].trim() ? ' checked' : ''}> ${inline(task[2], opts)}` : inline(it.text, opts);
        return `<li>${body}${it.sub.length ? renderMarkdown(it.sub.join('\n'), opts) : ''}</li>`;
      }).join('');
      out.push(`<${tag}>${lis}</${tag}>`);
      continue;
    }

    const para = [];
    while (
      i < lines.length && !/^\s*$/.test(lines[i]) && !/^(#{1,6})\s/.test(lines[i]) &&
      !/^\s*(```|~~~)/.test(lines[i]) && !/^\s*>/.test(lines[i]) && !/^\s*\|/.test(lines[i]) &&
      !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i])
    ) para.push(lines[i++]);
    const joined = para.map((p) => p.replace(/\s{2,}$/, '\u0000')).join('\n');
    out.push(`<p>${inline(joined, opts).replace(/\u0000\n?/g, '<br>').replace(/\n/g, ' ')}</p>`);
  }
  return out.join('\n');
}
