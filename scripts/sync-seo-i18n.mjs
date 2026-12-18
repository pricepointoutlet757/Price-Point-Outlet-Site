#!/usr/bin/env node
/**
 * Synchronizes robots directives, bidirectional hreflang tags, Open Graph & Twitter
 * image alt tags, grouped non-interleaved CSS links, English + Spanish JSON-LD @graph
 * structured data, static /es/*.html Spanish pages, and dynamic-lastmod sitemap.xml.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const ASSET_VER = process.env.PPO_ASSET_VER || '20261217e';

const EN_OG_ALT = 'Price Point Outlet — Name-Brand Outlet and Treasure-Hunt Bins in Williamsburg, VA';
const ES_OG_ALT = 'Price Point Outlet — Outlet de Grandes Marcas y Contenedores del Tesoro en Williamsburg, VA';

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
    esPath: '/es/',
    priority: '1.0',
    freq: 'daily',
    esCrumb: 'Ofertas Destacadas',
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
    esCrumb: 'Así Es Como Lo Hacemos',
    esTitle: 'Así Lo Hacemos — Outlet y Bins | Price Point Outlet VA',
    esDesc:
      'Descubra cómo Price Point Outlet en Williamsburg, VA compra excedentes, prueba productos en tienda y ofrece contenedores de $4 a $1 entre 40% y 70% menos.'
  },
  {
    file: 'wholesale-pallets.html',
    enPath: '/wholesale-pallets',
    esPath: '/es/wholesale-pallets',
    priority: '0.9',
    freq: 'weekly',
    esCrumb: 'Paletas al por Mayor',
    esTitle: 'Paletas de Liquidación al por Mayor VA | Price Point Outlet',
    esDesc:
      'Compre paletas de liquidación al por mayor, excedentes y suministros institucionales en Williamsburg, VA (muelle Suite 9 · Virginia eVA SUP379054 y SAM.gov UEI).'
  },
  {
    file: 'visit.html',
    enPath: '/visit',
    esPath: '/es/visit',
    priority: '0.9',
    freq: 'monthly',
    esCrumb: 'Visítanos y Contacto',
    esTitle: 'Visítanos y Contacto — Horario y Mapa | Williamsburg, VA',
    esDesc:
      'Visite Price Point Outlet en The Historic Candle Factory: tienda en 7521-E Richmond Rd y almacén en 7521 Richmond Rd, Suite 9, Williamsburg, VA 23188.'
  },
  {
    file: 'reviews.html',
    enPath: '/reviews',
    esPath: '/es/reviews',
    priority: '0.8',
    freq: 'weekly',
    esCrumb: 'Reseñas de Clientes',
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
    esCrumb: 'Conoce a Amanda Fekete',
    esTitle: 'Conoce a Amanda Fekete — Fundadora | Price Point Outlet',
    esDesc:
      'Conozca a Amanda Fekete, Dueña y Fundadora de Price Point Outlet (DP Productions Inc.), pequeña empresa de mujer en Williamsburg, Virginia.'
  },
  {
    file: 'community.html',
    enPath: '/community',
    esPath: '/es/community',
    priority: '0.7',
    freq: 'monthly',
    esCrumb: 'Misión Solidaria',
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
    esCrumb: 'Oportunidades de Empleo',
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

function formatDateIso(dateObj) {
  return dateObj.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
}

function buildHeadSeoDirectives(enUrl, esUrl) {
  return [
    '  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />',
    `  <link rel="alternate" hreflang="en-US" href="${enUrl}" />`,
    `  <link rel="alternate" hreflang="es-US" href="${esUrl}" />`,
    `  <link rel="alternate" hreflang="x-default" href="${enUrl}" />`
  ].join('\n');
}

function normalizeHeadAssetsAndAlt(html, ogAltText) {
  let out = html;

  // Ensure og:image:alt right after og:image:height (idempotent)
  out = out.replace(/^\s*<meta property="og:image:alt"[^>]*>\r?\n/gm, '');
  out = out.replace(
    /(<meta property="og:image:height" content="[^"]*"\s*\/>)/,
    `$1\n  <meta property="og:image:alt" content="${escHtml(ogAltText)}" />`
  );

  // Ensure twitter:image:alt right after twitter:image (idempotent)
  out = out.replace(/^\s*<meta name="twitter:image:alt"[^>]*>\r?\n/gm, '');
  out = out.replace(
    /(<meta name="twitter:image" content="[^"]*"\s*\/>)/,
    `$1\n  <meta name="twitter:image:alt" content="${escHtml(ogAltText)}" />`
  );

  // Group local CSS before async Lucide script so third-party script never blocks CSS or local hydration
  out = out.replace(
    /<link rel="stylesheet" href="\/assets\/tailwind\.css(?:\?v=[a-z0-9]+)?"\s*\/>\s*<script src="https:\/\/unpkg\.com\/lucide@[^"]+" (?:defer|async)><\/script>\s*<link rel="stylesheet" href="\/assets\/site\.css(?:\?v=[a-z0-9]+)?"\s*\/>/,
    `<link rel="stylesheet" href="/assets/tailwind.css?v=${ASSET_VER}" />\n  <link rel="stylesheet" href="/assets/site.css?v=${ASSET_VER}" />\n  <script src="https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js" async></script>`
  );
  out = out.replace(
    /<script src="https:\/\/unpkg\.com\/lucide@[^"]+"\s+(?:defer|async)><\/script>/,
    '<script src="https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js" async></script>'
  );

  // Synchronize asset version query string across all /assets/*.js and /assets/*.css references
  out = out.replace(/(\/assets\/[a-z0-9-]+\.(?:js|css))(?:\?v=[a-z0-9]+)?(")/gi, `$1?v=${ASSET_VER}$2`);
  return out;
}

function updateJsonLdBlock(html, transformFn) {
  return html.replace(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/, (full, rawJson) => {
    const data = JSON.parse(rawJson);
    transformFn(data);
    const formatted = JSON.stringify(data, null, 2)
      .split('\n')
      .map((line) => `  ${line}`)
      .join('\n');
    return `<script type="application/ld+json">\n${formatted}\n  </script>`;
  });
}

const PAGE_NODE_TYPES = new Set(['WebPage', 'AboutPage', 'ContactPage', 'ProfilePage']);

function buildEnStaticHeader(esPath) {
  return `    <div id="siteHeader">
      <header class="bg-white border-b border-[#0a2540]/15 px-4 py-3">
        <nav aria-label="Primary" class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-[#0a2540]">
          <a href="/">Price Point Outlet · Williamsburg, VA</a>
          <div class="flex flex-wrap gap-3">
            <a href="/">Hot Deals</a>
            <a href="/how-we-do-it">How We Do It</a>
            <a href="/wholesale-pallets">Wholesale Pallets</a>
            <a href="/reviews">Customer Reviews</a>
            <a href="/community">Charitable Mission</a>
            <a href="/jobs">Job Opportunities</a>
            <a href="/meet-amanda">Meet Amanda Fekete</a>
            <a href="/visit">Visit &amp; Contact Us</a>
            <a href="${esPath}" lang="es" hreflang="es-US">Español</a>
          </div>
        </nav>
      </header>
    </div>`;
}

function buildEsStaticHeader(enPath) {
  return `    <div id="siteHeader">
      <header class="bg-[#0a2540] border-b border-white/15 px-4 py-3">
        <nav aria-label="Primary" class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-white">
          <a href="/es/">Price Point Outlet · 7521-E Richmond Rd, Williamsburg, VA</a>
          <div class="flex flex-wrap gap-3">
            <a href="/es/">Ofertas Destacadas</a>
            <a href="/es/how-we-do-it">Así Lo Hacemos</a>
            <a href="/es/wholesale-pallets">Paletas al por Mayor</a>
            <a href="/es/reviews">Reseñas</a>
            <a href="/es/community">Misión Solidaria</a>
            <a href="/es/jobs">Empleo</a>
            <a href="/es/meet-amanda">Amanda Fekete</a>
            <a href="/es/visit">Visítanos y Contacto</a>
            <a href="${enPath}" lang="en" hreflang="en-US">English</a>
          </div>
        </nav>
      </header>
    </div>`;
}

function buildEnStaticFooter(esPath) {
  return `  <div id="siteFooter">
    <footer class="bg-[#0a2540] text-white/85 py-8 px-4 text-xs text-center space-y-3">
      <nav aria-label="Explore Pages">
        <ul class="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-bold">
          <li><a href="/">Hot Deals</a></li>
          <li><a href="/how-we-do-it">This Is How We Do It</a></li>
          <li><a href="/wholesale-pallets">Wholesale Pallet Resales</a></li>
          <li><a href="/visit">Visit &amp; Contact Us</a></li>
          <li><a href="/reviews">Customer Reviews</a></li>
          <li><a href="/meet-amanda">Meet Amanda Fekete</a></li>
          <li><a href="/community">Charitable Mission</a></li>
          <li><a href="/jobs">Job Opportunities</a></li>
          <li><a href="${esPath}" lang="es" hreflang="es-US" class="text-[#ffde59]">Español</a></li>
        </ul>
      </nav>
      <p>Price Point Outlet (DP Productions Inc.) · 7521-E Richmond Rd, Williamsburg, VA 23188 · (757) 504-4436 · Thu–Sat 10a–6p, Sun 10a–5p</p>
      <p><a href="https://www.google.com/maps/place/?q=place_id:ChIJF9mG64SNsIkRT49ZwIbhjk0" target="_blank" rel="noopener noreferrer">Google Maps</a> · <a href="https://www.facebook.com/profile.php?id=61581888696342" target="_blank" rel="noopener noreferrer">Facebook</a> · <a href="https://www.yelp.com/biz/price-point-outlet-williamsburg" target="_blank" rel="noopener noreferrer">Yelp</a></p>
    </footer>
  </div>`;
}

function buildEsStaticFooter(enPath) {
  return `  <div id="siteFooter">
    <footer class="bg-[#0a2540] text-white/85 py-8 px-4 text-xs text-center space-y-3">
      <nav aria-label="Explorar Páginas">
        <ul class="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-bold">
          <li><a href="/es/">Ofertas Destacadas</a></li>
          <li><a href="/es/how-we-do-it">Así Lo Hacemos</a></li>
          <li><a href="/es/wholesale-pallets">Paletas al por Mayor</a></li>
          <li><a href="/es/visit">Visítanos y Contacto</a></li>
          <li><a href="/es/reviews">Reseñas de Clientes</a></li>
          <li><a href="/es/meet-amanda">Amanda Fekete</a></li>
          <li><a href="/es/community">Misión Solidaria</a></li>
          <li><a href="/es/jobs">Oportunidades de Empleo</a></li>
          <li><a href="${enPath}" lang="en" hreflang="en-US" class="text-[#ffde59]">English</a></li>
        </ul>
      </nav>
      <p>Price Point Outlet (DP Productions Inc.) · 7521-E Richmond Rd, Williamsburg, VA 23188 · (757) 504-4436 · Jue–Sáb 10a–6p, Dom 10a–5p</p>
      <p><a href="https://www.google.com/maps/place/?q=place_id:ChIJF9mG64SNsIkRT49ZwIbhjk0" target="_blank" rel="noopener noreferrer">Google Maps</a> · <a href="https://www.facebook.com/profile.php?id=61581888696342" target="_blank" rel="noopener noreferrer">Facebook</a> · <a href="https://www.yelp.com/biz/price-point-outlet-williamsburg" target="_blank" rel="noopener noreferrer">Yelp</a></p>
    </footer>
  </div>`;
}

fs.mkdirSync(path.join(ROOT, 'es'), { recursive: true });

// Keep 404.html asset version synchronized
const notFoundPath = path.join(ROOT, '404.html');
if (fs.existsSync(notFoundPath)) {
  let nf = fs.readFileSync(notFoundPath, 'utf8');
  nf = normalizeHeadAssetsAndAlt(nf, EN_OG_ALT);
  fs.writeFileSync(notFoundPath, nf, 'utf8');
}

for (const p of PAGES) {
  const enUrl = `https://pricepointoutlet.us${p.enPath}`;
  const esUrl = `https://pricepointoutlet.us${p.esPath}`;
  const enFilePath = path.join(ROOT, p.file);
  const origStat = fs.statSync(enFilePath);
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

  enHtml = normalizeHeadAssetsAndAlt(enHtml, EN_OG_ALT);
  if (p.file !== 'index.html') {
    enHtml = enHtml.replace(/    <div id="siteHeader">[\s\S]*?<\/header>\s*<\/div>/, buildEnStaticHeader(p.esPath));
  }
  enHtml = enHtml.replace(/  <div id="siteFooter">[\s\S]*?<\/footer>\s*<\/div>/, buildEnStaticFooter(p.esPath));

  // Ensure English WebPage/AboutPage/ContactPage/ProfilePage JSON-LD carries inLanguage: "en-US"
  enHtml = updateJsonLdBlock(enHtml, (data) => {
    const graph = Array.isArray(data['@graph']) ? data['@graph'] : [data];
    for (const node of graph) {
      if (PAGE_NODE_TYPES.has(node['@type'])) {
        node.url = enUrl;
        node.inLanguage = 'en-US';
      }
    }
  });

  if (enHtml !== fs.readFileSync(enFilePath, 'utf8')) {
    fs.writeFileSync(enFilePath, enHtml, 'utf8');
  } else {
    // Preserve original mtime when unchanged
    p.lastmod = formatDateIso(origStat.mtime);
  }
  if (!p.lastmod) {
    p.lastmod = formatDateIso(fs.statSync(enFilePath).mtime);
  }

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
  esHtml = normalizeHeadAssetsAndAlt(esHtml, ES_OG_ALT);

  // Localize JSON-LD @graph canonical URLs, breadcrumbs, FAQPage, and language to Spanish
  esHtml = updateJsonLdBlock(esHtml, (data) => {
    const graph = Array.isArray(data['@graph']) ? data['@graph'] : [data];
    for (const node of graph) {
      if (PAGE_NODE_TYPES.has(node['@type'])) {
        node['@id'] = `${esUrl}#webpage`;
        node.url = esUrl;
        node.name = p.esTitle;
        node.inLanguage = 'es-US';
        if (p.file === 'how-we-do-it.html' && node.mainEntity && node.mainEntity['@type'] === 'ItemList') {
          node.mainEntity.name = 'Cómo Price Point Outlet Ofrece Ahorros de 40% a 70% Bajo Retail';
          node.mainEntity.itemListElement = [
            { '@type': 'ListItem', position: 1, name: 'Compramos Excedentes de Inventario de Grandes Tiendas' },
            { '@type': 'ListItem', position: 2, name: 'Cada Producto Es Inspeccionado y Probado en Tienda' },
            { '@type': 'ListItem', position: 3, name: 'El Precio Más Bajo Es Nuestra Meta (40%–70% Bajo Retail)' },
            { '@type': 'ListItem', position: 4, name: 'Ofertas Increíbles en Nuestros Contenedores de $4 a $1' },
            { '@type': 'ListItem', position: 5, name: 'Bajos Costos Operativos Significan Grandes Ahorros' }
          ];
        }
      } else if (node['@type'] === 'BreadcrumbList' && Array.isArray(node.itemListElement)) {
        if (node.itemListElement[0]) {
          node.itemListElement[0].name = 'Ofertas Destacadas';
          node.itemListElement[0].item = 'https://pricepointoutlet.us/es/';
        }
        if (node.itemListElement[1]) {
          node.itemListElement[1].name = p.esCrumb;
          node.itemListElement[1].item = esUrl;
        }
      } else if (node['@type'] === 'FAQPage') {
        node['@id'] = `${esUrl}#faq`;
        const faqPairs =
          p.file === 'wholesale-pallets.html'
            ? [
                { q: ES.wp_faq_q1, a: ES.wp_faq_a1 },
                { q: ES.wp_faq_q2, a: ES.wp_faq_a2 },
                { q: ES.wp_faq_q3, a: ES.wp_faq_a3 },
                { q: ES.wp_faq_q4, a: ES.wp_faq_a4 },
                { q: ES.wp_faq_q5, a: ES.wp_faq_a5 }
              ]
            : [
                { q: ES.faq_q1, a: ES.faq_a1 },
                { q: ES.faq_q2, a: ES.faq_a2 },
                { q: ES.faq_q3, a: ES.faq_a3 },
                { q: ES.faq_q4, a: ES.faq_a4 },
                { q: ES.faq_q5, a: ES.faq_a5 },
                { q: ES.faq_q6, a: ES.faq_a6 },
                { q: ES.faq_q7, a: `${ES.faq_a7_a || ''}${ES.faq_a7_hl || ''}${ES.faq_a7_b || ''}` },
                { q: ES.faq_q8, a: ES.faq_a8 },
                { q: ES.faq_q9, a: ES.faq_a9 },
                { q: ES.faq_q10, a: ES.faq_a10 }
              ];
        node.mainEntity = faqPairs
          .filter((x) => x.q && x.a)
          .map((x) => ({
            '@type': 'Question',
            name: x.q,
            acceptedAnswer: { '@type': 'Answer', text: x.a }
          }));
      } else if (node['@type'] === 'Service' && p.file === 'wholesale-pallets.html') {
        node['@id'] = `${esUrl}#service`;
        node.name = 'Venta de Paletas de Liquidación al por Mayor y Compras Institucionales';
        node.serviceType = 'Venta Mayorista de Paletas de Liquidación, Excedentes y Proveedor Virginia eVA / GPC Federal (NAICS 455219, 459999, 423990)';
        node.description =
          'Compra directa de paletas de liquidación al por mayor, cajas Gaylord, suministros institucionales (Virginia eVA SUP379054 y SAM.gov UEI T1ZUJUZ99LW8) y lotes para revendedores desde nuestro muelle techado Suite 9 en Williamsburg, Virginia.';
        if (node.hasOfferCatalog) {
          node.hasOfferCatalog.name = 'Categorías de Paletas de Liquidación al por Mayor en Suite 9';
          node.hasOfferCatalog.itemListElement = [
            { '@type': 'OfferCatalog', name: 'Mercancía General y Cajas Gaylord de Excedentes Mixtos' },
            { '@type': 'OfferCatalog', name: 'Paletas de Cocina y Pequeños Electrodomésticos' },
            { '@type': 'OfferCatalog', name: 'Paletas de Herramientas Eléctricas, Ferretería y Mejora del Hogar' },
            { '@type': 'OfferCatalog', name: 'Paletas de Juguetes, LEGO, Bebé y Artículos de Temporada' },
            { '@type': 'OfferCatalog', name: 'Paletas de Decoración, Cama, Baño y Esenciales del Hogar' },
            { '@type': 'OfferCatalog', name: 'Suministros Para Universidades, Escuelas y Agencias Públicas (Virginia eVA SUP379054 y GPC Federal)' }
          ];
        }
      } else if (node['@type'] === 'OutletStore' && node.description) {
        node.description =
          'Tienda outlet de descuento, contenedores del tesoro y venta mayorista de paletas de liquidación propiedad de mujer en Virginia (DP Productions Inc. DBA Price Point Outlet) en Williamsburg, VA (Tienda Suite E y Almacén Suite 9), ofreciendo precios de tienda de segunda (40% a 70% bajo retail todos los días) en mercancía nueva de grandes marcas.';
        node.alternateName = [
          'Price Point Outlet Williamsburg',
          'Price Point Outlet Tienda de Descuento y Bins'
        ];
        node.paymentAccepted = 'Efectivo, Tarjeta de Crédito, Tarjeta de Débito, Tarjeta Virginia SPCC, Tarjeta Federal GPC';
        if (node.hasOfferCatalog) {
          node.hasOfferCatalog.name = 'Departamentos de Outlet de Descuento, Bins y Paletas al por Mayor';
          node.hasOfferCatalog.itemListElement = [
            { '@type': 'OfferCatalog', name: 'Cocina y Pequeños Electrodomésticos' },
            { '@type': 'OfferCatalog', name: 'Herramientas y Ferretería' },
            { '@type': 'OfferCatalog', name: 'Electrónica de Consumo Probada en Tienda' },
            { '@type': 'OfferCatalog', name: 'Juguetes, LEGO y Artículos para Bebé' },
            { '@type': 'OfferCatalog', name: 'Decoración, Ropa de Cama y Esenciales del Hogar' },
            { '@type': 'OfferCatalog', name: 'Contenedores del Tesoro de $4 a $1' },
            { '@type': 'OfferCatalog', name: 'Cajas Misteriosas de Amazon' },
            { '@type': 'OfferCatalog', name: 'Paletas de Liquidación al por Mayor y Lotes Para Revendedores (Suite 9)' }
          ];
        }
      }
    }
  });

  // Replace static crawlable header & footer with Spanish navigation/NAP
  if (p.file !== 'index.html') {
    esHtml = esHtml.replace(/<div id="siteHeader">[\s\S]*?<\/header>\s*<\/div>/, buildEsStaticHeader(p.enPath));
  }
  esHtml = esHtml.replace(/<div id="siteFooter">[\s\S]*?<\/footer>\s*<\/div>/, buildEsStaticFooter(p.enPath));

  // Translate homepage pre-rendered header, editorial showcase & toolbar if index.html
  if (p.file === 'index.html') {
    esHtml = esHtml
      .replace('id="langSwitchBtn" href="/es/" hreflang="es-US"', 'id="langSwitchBtn" href="/" hreflang="en-US"')
      .replace('Directions &amp; Contact →', escHtml(ES.hdr_loc_kicker))
      .replace('Suite E Store Hours', escHtml(ES.hdr_hours_kicker))
      .replace('Thu–Sat 10a – 6p · Sun 10a – 5p', escHtml(ES.hdr_hours_full))
      .replace(
        '<span class="px-2.5 py-1 rounded-full text-[11px] leading-none bg-[#ffde59] text-[#0a2540] font-extrabold shadow-sm">EN</span>\n                  <span class="px-2.5 py-1 rounded-full text-[11px] leading-none text-white/70 font-semibold">ES</span>',
        '<span class="px-2.5 py-1 rounded-full text-[11px] leading-none text-white/70 font-semibold">EN</span>\n                  <span class="px-2.5 py-1 rounded-full text-[11px] leading-none bg-[#ffde59] text-[#0a2540] font-extrabold shadow-sm">ES</span>'
      )
      .replace('>HOT</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-[#ffde59]">DEALS<', `>${escHtml(ES.nav_showroom_1)}</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-[#ffde59]">${escHtml(ES.nav_showroom_2)}<`)
      .replace('>THIS IS HOW</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">WE DO IT!<', `>${escHtml(ES.nav_how_1)}</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">${escHtml(ES.nav_how_2)}<`)
      .replace('>WHOLESALE</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">PALLETS<', `>${escHtml(ES.nav_wholesale_1)}</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">${escHtml(ES.nav_wholesale_2)}<`)
      .replace('>WHAT OUR CUSTOMERS</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">SAY ABOUT US<', `>${escHtml(ES.nav_reviews_1)}</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">${escHtml(ES.nav_reviews_2)}<`)
      .replace('>PRICE POINT&#39;S</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">CHARITABLE MISSION<', `>${escHtml(ES.nav_community_1)}</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">${escHtml(ES.nav_community_2)}<`)
      .replace('>JOB</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">OPPORTUNITIES<', `>${escHtml(ES.nav_jobs_1)}</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">${escHtml(ES.nav_jobs_2)}<`)
      .replace('>MEET THE OWNER</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">AMANDA FEKETE<', `>${escHtml(ES.nav_amanda_1)}</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">${escHtml(ES.nav_amanda_2)}<`)
      .replace('>VISIT &amp;</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">CONTACT US<', `>${escHtml(ES.nav_visit_1)}</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight text-white">${escHtml(ES.nav_visit_2)}<`)
      .replace(/href="\/"/g, 'href="/es/"')
      .replace(/href="\/visit"/g, 'href="/es/visit"')
      .replace(/href="\/wholesale-pallets"/g, 'href="/es/wholesale-pallets"')
      .replace(/href="\/reviews"/g, 'href="/es/reviews"')
      .replace(/href="\/jobs"/g, 'href="/es/jobs"')
      .replace('Big-Box Name Brands.', 'Grandes Marcas.')
      .replace('<span class="text-[#ffde59]">Fresh Finds</span> Every Week.', '<span class="text-[#ffde59]">Nuevos Encuentros</span> Cada Semana.')
      .replace(
        'We bring in truckloads of overstock and shelf-pulls from America’s leading retailers, inspect and test items in-house here in Williamsburg, and stock our showroom shelves and treasure-hunt bins every week.',
        'Traemos camiones de excedentes de las tiendas principales de los Estados Unidos, revisamos y probamos los productos aquí en Williamsburg, y surtimos nuestros estantes y contenedores del tesoro cada semana.'
      )
      .replace(
        'Williamsburg’s woman-owned discount outlet, treasure-hunt bin store, and wholesale pallet liquidator at 7521-E Richmond Rd—get thrift-store prices (40–70% below retail every day plus $4–$1 bins) on brand-new big-box overstock and Suite 9 wholesale liquidation pallets.',
        'Tienda outlet de descuento, contenedores del tesoro y venta mayorista de paletas de liquidación propiedad de mujer en 7521-E Richmond Rd, Williamsburg, VA—ahorre 40% a 70% bajo el precio minorista todos los días.'
      )
      .replace('<span>Inspected &amp; Tested In-House</span>', '<span>Revisado y Probado en Tienda</span>')
      .replace('<span>Showroom Shelves &amp; Treasure Bins</span>', '<span>Estantes y Bins del Tesoro</span>')
      .replace('<span>Browse Today’s Hot Deals</span>', '<span>Ver Ofertas de Hoy</span>')
      .replace('<span>This Is How We Do It</span>', '<span>Así Lo Hacemos</span>')
      .replace('Department 01 of 19', 'Departamento 01 de 19')
      .replace(/Kitchen &amp; Small Appliances/g, 'Cocina y Electrodomésticos')
      .replace('Bedding &amp; Bath', 'Cama y Baño')
      .replace('Home Decor &amp; Accent Furniture', 'Decoración y Muebles')
      .replace('>Clothing<', '>Ropa para Toda la Familia<')
      .replace('Shoes &amp; Footwear', 'Zapatos y Calzado')
      .replace('Health &amp; Beauty', 'Salud y Belleza')
      .replace('>Hot Deals!</button>', `>${escHtml(ES.flt_all)}</button>`)
      .replace('>Under $40</button>', `>${escHtml(ES.flt_u40)}</button>`)
      .replace('>$40+</button>', `>${escHtml(ES.flt_o40)}</button>`)
      .replace('>Sort: Newest</option>', `>${escHtml(ES.srt_new)}</option>`)
      .replace(/href="\/how-we-do-it"/g, 'href="/es/how-we-do-it"')
      .replace(/href="\/meet-amanda"/g, 'href="/es/meet-amanda"')
      .replace(/href="\/community"/g, 'href="/es/community"');
  }

  if (p.file === 'wholesale-pallets.html') {
    esHtml = esHtml
      .replace('href="/visit"', 'href="/es/visit"')
      .replace('aria-label="Wholesale Buyer Channels"', 'aria-label="Canales de Compra Mayorista"');
  }

  if (p.file === 'visit.html') {
    esHtml = esHtml
      .replace(/href="\/wholesale-pallets"/g, 'href="/es/wholesale-pallets"')
      .replace(/href="\/community"/g, 'href="/es/community"');
  }

  if (p.file === 'how-we-do-it.html') {
    esHtml = esHtml
      .replace('href="/" data-i18n="how_cta"', 'href="/es/" data-i18n="how_cta"')
      .replace('href="/wholesale-pallets" data-i18n="faq_a10_cta"', 'href="/es/wholesale-pallets" data-i18n="faq_a10_cta"')
      .replace('href="/visit#send-message" data-i18n="faq_ask_cta"', 'href="/es/visit#send-message" data-i18n="faq_ask_cta"');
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
  esHtml = esHtml.replace(/data-i18n-title="([^"]+)"([^>]*?)title="[^"]*"/gi, (full, key, mid) => {
    return ES[key] ? `data-i18n-title="${key}"${mid}title="${escHtml(ES[key])}"` : full;
  });
  esHtml = esHtml.replace(/data-i18n-alt="([^"]+)"([^>]*?)alt="[^"]*"/gi, (full, key, mid) => {
    return ES[key] ? `data-i18n-alt="${key}"${mid}alt="${escHtml(ES[key])}"` : full;
  });

  const esFilePath = path.join(ROOT, 'es', p.file);
  fs.writeFileSync(esFilePath, esHtml, 'utf8');
  console.log(`Synced EN + ES: ${p.enPath} <-> ${p.esPath} (lastmod=${p.lastmod}, esTitle=${p.esTitle.length}c, esDesc=${p.esDesc.length}c)`);
}

// Generate bilingual sitemap.xml with xhtml:link hreflang alternates (14 URLs) and real per-file lastmod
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
    <lastmod>${p.lastmod}</lastmod>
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
console.log(`Updated sitemap.xml with ${PAGES.length * 2} bilingual EN + ES URLs.`);
