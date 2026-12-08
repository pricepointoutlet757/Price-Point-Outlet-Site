#!/usr/bin/env node
/**
 * Synchronizes robots directives, bidirectional hreflang tags, static /es/*.html
 * Spanish pages (with byte-1 Spanish text & metadata), and bilingual sitemap.xml.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();

// Extract I18N.es dictionary safely from assets/site.js
const siteJsSrc = fs.readFileSync(path.join(ROOT, 'assets/site.js'), 'utf8');
const i18nMatch = siteJsSrc.match(/const I18N = (\{[\s\S]*?\n  \});/);
if (!i18nMatch) throw new Error('Could not locate I18N object in assets/site.js');
const I18N = vm.runInNewContext(`(${i18nMatch[1]})`);
const ES = I18N.es;

const PAGES = [
  {
    file: 'index.html',
    enPath: '/',
    esPath: '/es',
    priority: '1.0',
    freq: 'daily',
    esTitle: 'Price Point Outlet | Outlet de Descuento en Williamsburg, VA',
    esDesc:
      'Compre excedentes de grandes marcas, electrodomésticos, artículos del hogar y bins de $4 a $1 en Williamsburg, VA—40% a 70% bajo retail todos los días.'
  },
  {
    file: 'how-we-do-it.html',
    enPath: '/how-we-do-it',
    esPath: '/es/how-we-do-it',
    priority: '0.9',
    freq: 'monthly',
    esTitle: 'Así Lo Hacemos — Outlet y Bins | Price Point Outlet VA',
    esDesc:
      'Descubra cómo Price Point Outlet en Williamsburg, VA compra excedentes, prueba artículos en tienda y ofrece contenedores de $4 a $1 entre 40% y 70% menos.'
  },
  {
    file: 'visit.html',
    enPath: '/visit',
    esPath: '/es/visit',
    priority: '0.9',
    freq: 'monthly',
    esTitle: 'Visítanos y Contacto — Horario y Mapa | Williamsburg, VA',
    esDesc:
      'Visite Price Point Outlet en The Historic Candle Factory, 7521-E Richmond Rd, Williamsburg, VA 23188 (Suite E y muelle Suite 9). Horarios y cómo llegar.'
  },
  {
    file: 'reviews.html',
    enPath: '/reviews',
    esPath: '/es/reviews',
    priority: '0.8',
    freq: 'weekly',
    esTitle: 'Reseñas de Clientes — Williamsburg, VA | Price Point Outlet',
    esDesc:
      'Lea reseñas verificadas de clientes de Williamsburg y la Península de Virginia sobre las ofertas y tesoros de Price Point Outlet en Suite E.'
  },
  {
    file: 'meet-amanda.html',
    enPath: '/meet-amanda',
    esPath: '/es/meet-amanda',
    priority: '0.8',
    freq: 'monthly',
    esTitle: 'Conoce a Amanda Fekete — Fundadora | Price Point Outlet',
    esDesc:
      'Conozca a Amanda Fekete, Propietaria y Fundadora de Price Point Outlet (DP Productions Inc.), pequeña empresa de mujer en Williamsburg, Virginia.'
  },
  {
    file: 'community.html',
    enPath: '/community',
    esPath: '/es/community',
    priority: '0.7',
    freq: 'monthly',
    esTitle: 'Misión Solidaria — Habitat ReStore y CHKD | Williamsburg',
    esDesc:
      'Price Point Outlet dona miles de artículos del hogar y ferretería para apoyar a Habitat for Humanity PGW ReStore y las tiendas benéficas de CHKD en Virginia.'
  },
  {
    file: 'jobs.html',
    enPath: '/jobs',
    esPath: '/es/jobs',
    priority: '0.6',
    freq: 'monthly',
    esTitle: 'Oportunidades de Empleo en Retail | Williamsburg, VA',
    esDesc:
      'Conozca los puestos de ventas en Suite E, almacén e inspección en Suite 9 y marketing digital en Price Point Outlet en Williamsburg, VA 23188.'
  }
];

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHeadSeoDirectives(enUrl, esUrl) {
  return [
    '  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />',
    `  <link rel="alternate" hreflang="en-US" href="${enUrl}" />`,
    `  <link rel="alternate" hreflang="es-US" href="${esUrl}" />`,
    `  <link rel="alternate" hreflang="x-default" href="${enUrl}" />`
  ].join('\n');
}

const ES_STATIC_HEADER = `    <div id="siteHeader">
      <header class="bg-white border-b border-[#0a2540]/15 px-4 py-3">
        <nav aria-label="Primary" class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-[#0a2540]">
          <a href="/es">Price Point Outlet · 7521-E Richmond Rd, Williamsburg, VA</a>
          <div class="flex flex-wrap gap-3">
            <a href="/es">Ofertas del Día</a>
            <a href="/es/how-we-do-it">Así Lo Hacemos</a>
            <a href="/es/reviews">Reseñas</a>
            <a href="/es/community">Misión Solidaria</a>
            <a href="/es/jobs">Empleo</a>
            <a href="/es/meet-amanda">Amanda Fekete</a>
            <a href="/es/visit">Visítanos y Contacto</a>
          </div>
        </nav>
      </header>
    </div>`;

const ES_STATIC_FOOTER = `  <div id="siteFooter">
    <footer class="bg-[#0a2540] text-white/85 py-8 px-4 text-xs text-center">
      <p>Price Point Outlet (DP Productions Inc.) · 7521-E Richmond Rd, Williamsburg, VA 23188 · (757) 504-4436 · Jue–Sáb 10a–6p, Dom 10a–5p</p>
    </footer>
  </div>`;

fs.mkdirSync(path.join(ROOT, 'es'), { recursive: true });

for (const p of PAGES) {
  const enUrl = `https://pricepointoutlet.us${p.enPath}`;
  const esUrl = `https://pricepointoutlet.us${p.esPath}`;
  const enFilePath = path.join(ROOT, p.file);
  let enHtml = fs.readFileSync(enFilePath, 'utf8');

  // Strip any existing robots/hreflang lines so script stays 100% idempotent
  enHtml = enHtml
    .replace(/^\s*<meta name="robots"[^>]*>\r?\n/gm, '')
    .replace(/^\s*<link rel="alternate" hreflang="[^"]+"[^>]*>\r?\n/gm, '');

  // Insert robots + hreflang right after <link rel="canonical" ...>
  enHtml = enHtml.replace(
    /(<link rel="canonical" href="[^"]+"\s*\/>)/,
    `$1\n${buildHeadSeoDirectives(enUrl, esUrl)}`
  );
  fs.writeFileSync(enFilePath, enHtml, 'utf8');

  // Build static Spanish HTML counterpart
  let esHtml = enHtml;
  esHtml = esHtml.replace('<html lang="en">', '<html lang="es">');
  esHtml = esHtml.replace(/<title>[\s\S]*?<\/title>/, `<title>${escHtml(p.esTitle)}</title>`);
  esHtml = esHtml.replace(
    /<meta name="description" content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escHtml(p.esDesc)}" />`
  );
  esHtml = esHtml.replace(
    /<link rel="canonical" href="[^"]*"\s*\/>/,
    `<link rel="canonical" href="${esUrl}" />`
  );
  esHtml = esHtml.replace(
    /<meta property="og:locale" content="en_US"\s*\/>/,
    '<meta property="og:locale" content="es_US" />\n  <meta property="og:locale:alternate" content="en_US" />'
  );
  esHtml = esHtml.replace(
    /<meta property="og:title" content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${escHtml(p.esTitle)}" />`
  );
  esHtml = esHtml.replace(
    /<meta property="og:description" content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escHtml(p.esDesc)}" />`
  );
  esHtml = esHtml.replace(
    /<meta property="og:url" content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${esUrl}" />`
  );
  esHtml = esHtml.replace(
    /<meta name="twitter:title" content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${escHtml(p.esTitle)}" />`
  );
  esHtml = esHtml.replace(
    /<meta name="twitter:description" content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${escHtml(p.esDesc)}" />`
  );

  // Replace static crawlable header & footer with Spanish navigation/NAP
  esHtml = esHtml.replace(/<div id="siteHeader">[\s\S]*?<\/header>\s*<\/div>/, ES_STATIC_HEADER);
  esHtml = esHtml.replace(/<div id="siteFooter">[\s\S]*?<\/footer>\s*<\/div>/, ES_STATIC_FOOTER);

  // Translate homepage crawlable department summary if index.html
  if (p.file === 'index.html') {
    esHtml = esHtml.replace(
      /<div id="homeLandingMount">[\s\S]*?<\/section>\s*<\/div>/,
      `<div id="homeLandingMount">
        <section class="rounded-3xl bg-white border border-[#0a2540]/12 p-6 sm:p-10">
          <h1 class="font-display text-3xl sm:text-4xl text-[#0a2540]">Grandes Marcas. Nuevos Hallazgos Cada Semana.</h1>
          <p class="mt-3 text-sm sm:text-base text-[#0a2540]/80">Tienda outlet de descuento y contenedores del tesoro propiedad de mujer en 7521-E Richmond Rd, Williamsburg, VA—con 19 departamentos incluyendo Cocina y Electrodomésticos, Cama y Baño, Decoración, Ropa, Calzado, Salud y Belleza, Temporada, Juguetes, Herramientas, Electrónica, Limpieza, Esenciales del Hogar, Bebé, Patio y Jardín, Mascotas, Deportes, Automotriz, Oficina y Cajas Misteriosas entre 40% y 70% bajo el precio minorista todos los días.</p>
        </section>
      </div>`
    );
    // Update portal internal links to /es/*
    esHtml = esHtml
      .replace('href="/how-we-do-it"', 'href="/es/how-we-do-it"')
      .replace('href="/meet-amanda"', 'href="/es/meet-amanda"')
      .replace('href="/community"', 'href="/es/community"');
  }

  if (p.file === 'how-we-do-it.html') {
    esHtml = esHtml
      .replace('href="/" data-i18n="how_cta"', 'href="/es" data-i18n="how_cta"')
      .replace('href="/visit#send-message" data-i18n="faq_ask_cta"', 'href="/es/visit#send-message" data-i18n="faq_ask_cta"');

    // Localize FAQPage JSON-LD structured data to Spanish on /es/how-we-do-it
    const esFaqEntities = [
      { q: ES.faq_q1, a: ES.faq_a1 },
      { q: ES.faq_q2, a: ES.faq_a2 },
      { q: ES.faq_q3, a: ES.faq_a3 },
      { q: ES.faq_q4, a: ES.faq_a4 },
      { q: ES.faq_q5, a: ES.faq_a5 },
      { q: ES.faq_q6, a: ES.faq_a6 },
      { q: ES.faq_q7, a: `${ES.faq_a7_a || ''}${ES.faq_a7_hl || ''}${ES.faq_a7_b || ''}` }
    ]
      .filter((x) => x.q && x.a)
      .map((x) => ({
        '@type': 'Question',
        name: x.q,
        acceptedAnswer: { '@type': 'Answer', text: x.a }
      }));

    if (esFaqEntities.length) {
      const esFaqBlock = JSON.stringify(
        {
          '@type': 'FAQPage',
          '@id': 'https://pricepointoutlet.us/es/how-we-do-it#faq',
          mainEntity: esFaqEntities
        },
        null,
        8
      )
        .split('\n')
        .map((line, i) => (i === 0 ? line : `      ${line}`))
        .join('\n');

      esHtml = esHtml.replace(
        /\{\s*"@type":\s*"FAQPage"[\s\S]*?\n      \}/,
        esFaqBlock
      );
    }
  }

  // Pre-translate static leaf [data-i18n="key"] elements that contain no nested HTML tags
  esHtml = esHtml.replace(
    /(<([a-z0-9]+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/gi,
    (full, openTag, tagName, key, innerText, closeTag) => {
      if (ES[key]) {
        return `${openTag}${escHtml(ES[key])}${closeTag}`;
      }
      return full;
    }
  );
  esHtml = esHtml.replace(/data-i18n-placeholder="([^"]+)"([^>]*?)placeholder="[^"]*"/gi, (full, key, mid) => {
    return ES[key] ? `data-i18n-placeholder="${key}"${mid}placeholder="${escHtml(ES[key])}"` : full;
  });

  const esFilePath = path.join(ROOT, 'es', p.file);
  fs.writeFileSync(esFilePath, esHtml, 'utf8');
  console.log(`Synced EN + ES: ${p.enPath} <-> ${p.esPath} (esTitle=${p.esTitle.length}c, esDesc=${p.esDesc.length}c)`);
}

// Generate bilingual sitemap.xml with xhtml:link hreflang alternates (14 URLs)
const sitemapEntries = [];
for (const p of PAGES) {
  const enUrl = `https://pricepointoutlet.us${p.enPath}`;
  const esUrl = `https://pricepointoutlet.us${p.esPath}`;
  const altLinks = [
    `    <xhtml:link rel="alternate" hreflang="en-US" href="${enUrl}" />`,
    `    <xhtml:link rel="alternate" hreflang="es-US" href="${esUrl}" />`,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${enUrl}" />`
  ].join('\n');

  for (const loc of [enUrl, esUrl]) {
    sitemapEntries.push(`  <url>
    <loc>${loc}</loc>
    <lastmod>2026-12-05</lastmod>
    <changefreq>${p.freq}</changefreq>
    <priority>${p.priority}</priority>
${altLinks}
  </url>`);
  }
}

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemapEntries.join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemapXml, 'utf8');
console.log('Updated sitemap.xml with 14 bilingual EN + ES URLs.');
