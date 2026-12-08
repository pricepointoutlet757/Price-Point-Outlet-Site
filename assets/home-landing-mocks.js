/* ==========================================================================
   Price Point Outlet — Editorial 19-Department Vignette Showcase
   19 Realistic Category Scenes (5 Products Styled Together per Scene, Unpriced)
   ========================================================================== */
(function () {
  const SLIDE_DURATION_MS = 4800;

  // 19 Approved Storewide Departments — 1 Realistic 5-Product Display Scene Each
  const CATEGORIES = [
    {
      id: 'kitchen',
      accent: '#ff1fa9',
      en: 'Kitchen & Small Appliances',
      es: 'Cocina y Electrodomésticos',
      img: '/assets/categories/kitchen.webp'
    },
    {
      id: 'bedding',
      accent: '#00d09c',
      en: 'Bedding & Bath',
      es: 'Cama y Baño',
      img: '/assets/categories/bedding.webp'
    },
    {
      id: 'decor',
      accent: '#ffde59',
      en: 'Home Decor & Accent Furniture',
      es: 'Decoración y Muebles',
      img: '/assets/categories/decor.webp'
    },
    {
      id: 'clothing',
      accent: '#ff1fa9',
      en: 'Clothing',
      es: 'Ropa para Toda la Familia',
      img: '/assets/categories/clothing.webp'
    },
    {
      id: 'shoes',
      accent: '#00d09c',
      en: 'Shoes & Footwear',
      es: 'Zapatos y Calzado',
      img: '/assets/categories/shoes.webp'
    },
    {
      id: 'beauty',
      accent: '#ffde59',
      en: 'Health & Beauty',
      es: 'Salud y Belleza',
      img: '/assets/categories/beauty.webp'
    },
    {
      id: 'seasonal',
      accent: '#ff1fa9',
      en: 'Seasonal & Holiday',
      es: 'Temporada y Festividades',
      img: '/assets/categories/seasonal.webp'
    },
    {
      id: 'toys',
      accent: '#00d09c',
      en: 'Toys, LEGO & Games',
      es: 'Juguetes, LEGO y Juegos',
      img: '/assets/categories/toys.webp'
    },
    {
      id: 'tools',
      accent: '#ffde59',
      en: 'Tools & Hardware',
      es: 'Herramientas y Ferretería',
      img: '/assets/categories/tools.webp'
    },
    {
      id: 'electronics',
      accent: '#ff1fa9',
      en: 'Electronics & Tech',
      es: 'Electrónica y Tecnología',
      img: '/assets/categories/electronics.webp'
    },
    {
      id: 'cleaning',
      accent: '#00d09c',
      en: 'Cleaning',
      es: 'Limpieza',
      img: '/assets/categories/cleaning.webp'
    },
    {
      id: 'essentials',
      accent: '#ffde59',
      en: 'Everyday Household Essentials',
      es: 'Esenciales del Hogar',
      img: '/assets/categories/essentials.webp'
    },
    {
      id: 'baby',
      accent: '#ff1fa9',
      en: 'Baby & Nursery Gear',
      es: 'Bebé y Guardería',
      img: '/assets/categories/baby.webp'
    },
    {
      id: 'patio',
      accent: '#00d09c',
      en: 'Patio, Lawn & Garden',
      es: 'Patio, Césped y Jardín',
      img: '/assets/categories/patio.webp'
    },
    {
      id: 'pets',
      accent: '#ffde59',
      en: 'Pet Supplies',
      es: 'Artículos para Mascotas',
      img: '/assets/categories/pets.webp'
    },
    {
      id: 'sports',
      accent: '#ff1fa9',
      en: 'Sporting Goods & Outdoors',
      es: 'Deportes y Aire Libre',
      img: '/assets/categories/sports.webp'
    },
    {
      id: 'auto',
      accent: '#00d09c',
      en: 'Automotive & Car Care',
      es: 'Automotriz y Cuidado del Auto',
      img: '/assets/categories/auto.webp'
    },
    {
      id: 'office',
      accent: '#ffde59',
      en: 'Office, School & Crafts',
      es: 'Oficina, Escuela y Manualidades',
      img: '/assets/categories/office.webp'
    },
    {
      id: 'mystery',
      accent: '#ff1fa9',
      en: 'Mystery Boxes & Treasure Bins',
      es: 'Cajas Misteriosas y Bins del Tesoro',
      img: '/assets/categories/mystery.webp'
    }
  ];

  const COPY = {
    en: {
      eyebrow: 'Williamsburg’s Woman-Owned Discount Outlet',
      h1_line1: 'Big-Box Name Brands.',
      h1_hl: 'Fresh Finds',
      h1_line2: ' Every Week.',
      story:
        'We bring in truckloads of overstock and shelf-pulls from America’s leading retailers, inspect and test items in-house here in Williamsburg, and stock our showroom shelves and treasure-hunt bins across 19 departments every week.',
      feat1: 'Inspected & Tested In-House',
      feat2: '19 Storewide Departments',
      feat3: 'Showroom Shelves & Treasure Bins',
      ctaDeals: 'Browse Today’s Hot Deals',
      ctaHow: 'This Is How We Do It',
      verifiedRatingsSuffix: 'Verified Google & Facebook Ratings →',
      deptLabel: 'Department',
      ofTotal: 'of 19',
      stripHeading: 'Explore All 19 Storewide Departments',
      prevAria: 'Previous department',
      nextAria: 'Next department',
      pauseAria: 'Pause slideshow',
      playAria: 'Play slideshow',
      scrollLeftAria: 'Scroll departments left',
      scrollRightAria: 'Scroll departments right'
    },
    es: {
      eyebrow: 'Outlet de Descuento en Williamsburg, VA',
      h1_line1: 'Grandes Marcas.',
      h1_hl: 'Nuevos Hallazgos',
      h1_line2: ' Cada Semana.',
      story:
        'Traemos camiones de excedentes de las principales tiendas del país, revisamos y probamos los artículos aquí en Williamsburg, y surtimos nuestros estantes y contenedores del tesoro en 19 departamentos cada semana.',
      feat1: 'Revisado y Probado en Tienda',
      feat2: '19 Departamentos en Tienda',
      feat3: 'Estantes y Bins del Tesoro',
      ctaDeals: 'Ver Ofertas de Hoy',
      ctaHow: 'Así Lo Hacemos',
      verifiedRatingsSuffix: 'Calificaciones Verificadas en Google y Facebook →',
      deptLabel: 'Departamento',
      ofTotal: 'de 19',
      stripHeading: 'Explore Nuestros 19 Departamentos',
      prevAria: 'Departamento anterior',
      nextAria: 'Siguiente departamento',
      pauseAria: 'Pausar galería',
      playAria: 'Reanudar galería',
      scrollLeftAria: 'Desplazar departamentos a la izquierda',
      scrollRightAria: 'Desplazar departamentos a la derecha'
    }
  };

  function getLang() {
    return (window.PPO_GET_LANG && window.PPO_GET_LANG()) === 'es' ? 'es' : 'en';
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function pad2(n) {
    return n < 10 ? `0${n}` : String(n);
  }

  function catTitle(cat, lang) {
    return cat[lang] || cat.en;
  }

  function initEditorialShowcase() {
    const mount = document.getElementById('homeLandingMount');
    if (!mount) return;

    let activeIdx = 0;
    let userPaused = false;
    let hoverPaused = false;
    let slideTimer = null;

    const reduceMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function preloadIndex(idx) {
      const target = CATEGORIES[((idx % CATEGORIES.length) + CATEGORIES.length) % CATEGORIES.length];
      if (!target) return;
      const im = new Image();
      im.src = target.img;
    }

    function clearTimer() {
      if (slideTimer) {
        clearTimeout(slideTimer);
        slideTimer = null;
      }
    }

    function restartProgressHairline(accentColor) {
      const barWrap = document.getElementById('hmProgressWrap');
      if (!barWrap) return;
      if (reduceMotion) {
        barWrap.innerHTML = `<div style="background:${accentColor}" class="h-full w-full"></div>`;
        return;
      }
      barWrap.innerHTML = `<div style="background:${accentColor}" class="hm-progress-run h-full w-full"></div>`;
    }

    function scheduleNext() {
      clearTimer();
      if (userPaused || hoverPaused || reduceMotion) return;
      slideTimer = setTimeout(() => {
        goToIndex(activeIdx + 1, false);
      }, SLIDE_DURATION_MS);
    }

    function centerActivePill(idx, smooth) {
      const strip = document.getElementById('hmDeptStrip');
      if (!strip) return;
      const btn = strip.querySelector(`[data-cat-idx="${idx}"]`);
      if (!btn) return;
      const targetLeft = btn.offsetLeft - strip.clientWidth / 2 + btn.offsetWidth / 2;
      strip.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: smooth && !reduceMotion ? 'smooth' : 'auto'
      });
    }

    function syncStripHighlight(idx) {
      const strip = document.getElementById('hmDeptStrip');
      if (!strip) return;
      const buttons = strip.querySelectorAll('[data-cat-idx]');
      buttons.forEach((btn) => {
        const bIdx = Number(btn.getAttribute('data-cat-idx'));
        const isOn = bIdx === idx;
        btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
        if (isOn) {
          btn.className =
            'min-h-[48px] shrink-0 inline-flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-xl bg-[#0a2540] text-white border border-[#0a2540] shadow-sm transition-all';
        } else {
          btn.className =
            'min-h-[48px] shrink-0 inline-flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-xl bg-white hover:bg-[#0a2540]/[0.04] text-[#0a2540] border border-[#0a2540]/12 transition-all';
        }
      });
    }

    function goToIndex(nextIdx, fromUserClick) {
      const total = CATEGORIES.length;
      const prevCat = CATEGORIES[activeIdx];
      activeIdx = ((nextIdx % total) + total) % total;
      const curCat = CATEGORIES[activeIdx];
      const lang = getLang();
      const c = COPY[lang] || COPY.en;
      const title = catTitle(curCat, lang);

      const baseImg = document.getElementById('hmStageBaseImg');
      const fadeLayer = document.getElementById('hmStageFadeWrap');
      const counterEl = document.getElementById('hmStageCounter');
      const titleWrap = document.getElementById('hmStageTitleWrap');
      const accentBar = document.getElementById('hmStageAccentBar');

      if (baseImg && fadeLayer) {
        // Keep previous image steadily underneath while incoming image crossfades cleanly on top
        baseImg.src = prevCat.img;
        fadeLayer.innerHTML = `
          <img
            src="${curCat.img}"
            alt="${esc(title)}"
            width="1200"
            height="750"
            decoding="async"
            class="${reduceMotion ? '' : 'hm-img-enter '}w-full h-full object-cover"
          />
        `;
      }

      if (counterEl) {
        counterEl.textContent = `${c.deptLabel} ${pad2(activeIdx + 1)} ${c.ofTotal}`;
      }
      if (accentBar) {
        accentBar.style.backgroundColor = curCat.accent;
      }
      if (titleWrap) {
        titleWrap.innerHTML = `
          <h2 id="hmStageTitle" class="${reduceMotion ? '' : 'hm-title-enter '}font-display text-lg sm:text-2xl text-white leading-tight truncate">
            ${esc(title)}
          </h2>
        `;
      }

      syncStripHighlight(activeIdx);
      centerActivePill(activeIdx, true);
      preloadIndex(activeIdx + 1);
      preloadIndex(activeIdx + 2);

      if (fromUserClick && userPaused) {
        // Keep paused if user explicitly paused
        const barWrap = document.getElementById('hmProgressWrap');
        if (barWrap) {
          barWrap.innerHTML = `<div style="background:${curCat.accent}" class="h-full w-full"></div>`;
        }
      } else {
        restartProgressHairline(curCat.accent);
        scheduleNext();
      }
    }

    function syncPauseUi() {
      const rootEl = document.getElementById('homeEditorialRoot');
      const pauseIcon = document.getElementById('hmPauseIcon');
      const playIcon = document.getElementById('hmPlayIcon');
      const toggleBtn = document.getElementById('homeMotionToggleBtn');
      const c = COPY[getLang()] || COPY.en;
      const effectivelyPaused = userPaused || hoverPaused;

      if (rootEl) {
        rootEl.classList.toggle('hm-paused', effectivelyPaused);
      }
      if (pauseIcon && playIcon) {
        pauseIcon.classList.toggle('hidden', userPaused);
        playIcon.classList.toggle('hidden', !userPaused);
      }
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
        toggleBtn.setAttribute('aria-label', userPaused ? c.playAria : c.pauseAria);
      }
    }

    function render() {
      clearTimer();
      const lang = getLang();
      const c = COPY[lang] || COPY.en;
      const curCat = CATEGORIES[activeIdx];
      const title = catTitle(curCat, lang);

      mount.innerHTML = `
        <section id="homeEditorialRoot" class="${userPaused ? 'hm-paused ' : ''}hm-editorial-card rounded-3xl overflow-hidden">
          <!-- Crisp 4-Color Brand Architectural Hairline -->
          <div class="hm-brand-hairline" aria-hidden="true"></div>

          <!-- Spacious 12-Column Editorial Hero Split -->
          <div class="p-6 sm:p-8 lg:p-10">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
              <!-- Left Column: Calm, Confident Brand Story -->
              <div class="lg:col-span-5 space-y-5">
                <div class="flex flex-wrap items-center gap-2">
                  <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0a2540]/[0.05] border border-[#0a2540]/10 text-[#0a2540] text-xs font-extrabold tracking-wide">
                    <span class="w-2 h-2 rounded-full bg-[#00d09c]" aria-hidden="true"></span>
                    <span>${esc(c.eyebrow)}</span>
                  </div>
                  <a
                    id="homeVerifiedReviewsPill"
                    href="${lang === 'es' ? '/es/reviews' : '/reviews'}"
                    class="min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ffde59]/45 hover:bg-[#ffde59] border border-[#0a2540]/20 text-[#0a2540] text-xs font-extrabold tracking-wide transition-colors"
                  >
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" class="w-3.5 h-3.5 text-[#F59E0B] shrink-0"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
                    <span id="homeVerifiedReviewsText">${
                      window.PPO_REVIEWS_STATS && window.PPO_REVIEWS_STATS.totalRatings > 0
                        ? `${Number(window.PPO_REVIEWS_STATS.overallRating || 4.95).toFixed(2).replace(/\.00$/, '.0')}★ · ${window.PPO_REVIEWS_STATS.totalRatings} ${esc(c.verifiedRatingsSuffix)}`
                        : `4.95★ · 84+ ${esc(c.verifiedRatingsSuffix)}`
                    }</span>
                  </a>
                </div>

                <h1 class="font-display text-3xl sm:text-4xl xl:text-[2.7rem] text-[#0a2540] leading-[1.1] tracking-tight">
                  <span class="block">${esc(c.h1_line1)}</span>
                  <span class="block mt-1"><span class="text-[#ff1fa9]">${esc(c.h1_hl)}</span>${esc(c.h1_line2)}</span>
                </h1>

                <p class="text-sm sm:text-[15px] font-medium text-[#0a2540]/80 leading-relaxed">
                  ${esc(c.story)}
                </p>

                <!-- Clean Feature Row -->
                <ul class="space-y-2 pt-0.5 text-xs sm:text-sm font-bold text-[#0a2540]">
                  <li class="flex items-center gap-2.5">
                    <span class="w-5 h-5 rounded-full bg-[#00d09c]/20 text-[#0a2540] inline-flex items-center justify-center shrink-0" aria-hidden="true">
                      <svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5 6.5 11.5l6-6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    </span>
                    <span>${esc(c.feat1)}</span>
                  </li>
                  <li class="flex items-center gap-2.5">
                    <span class="w-5 h-5 rounded-full bg-[#ff1fa9]/15 text-[#0a2540] inline-flex items-center justify-center shrink-0" aria-hidden="true">
                      <svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5 6.5 11.5l6-6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    </span>
                    <span>${esc(c.feat2)}</span>
                  </li>
                  <li class="flex items-center gap-2.5">
                    <span class="w-5 h-5 rounded-full bg-[#ffde59]/45 text-[#0a2540] inline-flex items-center justify-center shrink-0" aria-hidden="true">
                      <svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5 6.5 11.5l6-6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    </span>
                    <span>${esc(c.feat3)}</span>
                  </li>
                </ul>

                <!-- Refined CTA Actions -->
                <div class="flex flex-wrap items-center gap-3 pt-1">
                  <a href="#hot-deals" class="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0a2540] hover:bg-[#13365c] text-[#ffde59] text-xs sm:text-sm font-extrabold shadow-md transition-colors">
                    <span>${esc(c.ctaDeals)}</span>
                    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
                      <path d="M8 3v10M4 9l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  </a>

                  <a href="${lang === 'es' ? '/es/how-we-do-it' : '/how-we-do-it'}" class="min-h-[48px] inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white hover:bg-[#f4f6f9] text-[#0a2540] border border-[#0a2540]/20 text-xs sm:text-sm font-extrabold transition-colors">
                    <span>${esc(c.ctaHow)}</span>
                    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
                      <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  </a>
                </div>
              </div>

              <!-- Right Column: Single High-Resolution 5-Product Category Vignette Stage -->
              <div class="lg:col-span-7">
                <div id="hmVignetteStage" class="hm-vignette-stage rounded-2xl border border-[#0a2540]/12">
                  <!-- Base Buffer Image -->
                  <img
                    id="hmStageBaseImg"
                    src="${curCat.img}"
                    alt=""
                    aria-hidden="true"
                    width="1200"
                    height="750"
                    decoding="async"
                    class="absolute inset-0 w-full h-full object-cover"
                  />

                  <!-- Active Crossfading Image -->
                  <div id="hmStageFadeWrap" class="absolute inset-0">
                    <img
                      src="${curCat.img}"
                      alt="${esc(title)}"
                      width="1200"
                      height="750"
                      fetchpriority="high"
                      decoding="async"
                      class="w-full h-full object-cover"
                    />
                  </div>

                  <!-- Subtle Editorial Scrim for Caption Legibility -->
                  <div class="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0a2540]/90 via-[#0a2540]/40 to-transparent" aria-hidden="true"></div>

                  <!-- Clean Bottom Department Bar & Controls -->
                  <div class="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-3">
                    <div class="flex items-stretch gap-3 min-w-0">
                      <span id="hmStageAccentBar" style="background:${curCat.accent}" class="w-1.5 rounded-full shrink-0" aria-hidden="true"></span>
                      <div class="min-w-0">
                        <p id="hmStageCounter" class="text-[11px] font-extrabold uppercase tracking-wider text-white/75">
                          ${esc(c.deptLabel)} ${pad2(activeIdx + 1)} ${esc(c.ofTotal)}
                        </p>
                        <div id="hmStageTitleWrap" aria-live="polite" class="mt-0.5">
                          <h2 id="hmStageTitle" class="font-display text-lg sm:text-2xl text-white leading-tight truncate">
                            ${esc(title)}
                          </h2>
                        </div>
                      </div>
                    </div>

                    <!-- Minimalist Glass Controls -->
                    <div class="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        id="hmPrevBtn"
                        aria-label="${esc(c.prevAria)}"
                        class="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white inline-flex items-center justify-center transition-colors"
                      >
                        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3.5 5.5 8 10 12.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                      </button>

                      <button
                        type="button"
                        id="homeMotionToggleBtn"
                        aria-pressed="${userPaused ? 'true' : 'false'}"
                        aria-label="${esc(userPaused ? c.playAria : c.pauseAria)}"
                        class="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white inline-flex items-center justify-center transition-colors"
                      >
                        <svg id="hmPauseIcon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" class="${userPaused ? 'hidden' : ''}">
                          <line x1="6" y1="4" x2="6" y2="12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
                          <line x1="10" y1="4" x2="10" y2="12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
                        </svg>
                        <svg id="hmPlayIcon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" class="${userPaused ? '' : 'hidden'}">
                          <polygon points="5.5,3.8 12.2,8 5.5,12.2" fill="currentColor" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        id="hmNextBtn"
                        aria-label="${esc(c.nextAria)}"
                        class="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white inline-flex items-center justify-center transition-colors"
                      >
                        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                      </button>
                    </div>
                  </div>

                  <!-- Calm 3px Progress Hairline -->
                  <div id="hmProgressWrap" class="absolute inset-x-0 bottom-0 h-[3px] bg-white/15" aria-hidden="true"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Curated 19-Department Visual Selector Strip (Static & User-Controlled, Zero Marquee Clutter) -->
          <div class="bg-[#F8FAFC] border-t border-[#0a2540]/10 px-5 sm:px-8 py-4 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <p class="text-[11px] font-extrabold uppercase tracking-wider text-[#0a2540]/65">
                ${esc(c.stripHeading)}
              </p>
              <div class="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  id="hmStripScrollL"
                  aria-label="${esc(c.scrollLeftAria)}"
                  class="w-8 h-8 rounded-full bg-white hover:bg-[#0a2540]/[0.05] border border-[#0a2540]/15 text-[#0a2540] inline-flex items-center justify-center transition-colors"
                >
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M9.5 4 5.5 8l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </button>
                <button
                  type="button"
                  id="hmStripScrollR"
                  aria-label="${esc(c.scrollRightAria)}"
                  class="w-8 h-8 rounded-full bg-white hover:bg-[#0a2540]/[0.05] border border-[#0a2540]/15 text-[#0a2540] inline-flex items-center justify-center transition-colors"
                >
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M6.5 4 10.5 8l-4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </button>
              </div>
            </div>

            <div id="hmDeptStrip" class="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-0.5">
              ${CATEGORIES.map((cat, idx) => {
                const isOn = idx === activeIdx;
                const label = catTitle(cat, lang);
                return `
                  <button
                    type="button"
                    data-cat-idx="${idx}"
                    aria-pressed="${isOn ? 'true' : 'false'}"
                    class="min-h-[48px] shrink-0 inline-flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-xl ${
                      isOn
                        ? 'bg-[#0a2540] text-white border border-[#0a2540] shadow-sm'
                        : 'bg-white hover:bg-[#0a2540]/[0.04] text-[#0a2540] border border-[#0a2540]/12'
                    } transition-all"
                  >
                    <img
                      src="${cat.img}"
                      alt=""
                      width="48"
                      height="30"
                      loading="lazy"
                      decoding="async"
                      class="w-12 h-[30px] rounded-lg object-cover shrink-0 bg-[#0a2540]/10"
                    />
                    <span class="text-xs font-bold whitespace-nowrap">${esc(label)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </section>
      `;

      preloadIndex(activeIdx + 1);
      preloadIndex(activeIdx + 2);
      restartProgressHairline(curCat.accent);
      scheduleNext();

      // Wire Controls
      const prevBtn = document.getElementById('hmPrevBtn');
      const nextBtn = document.getElementById('hmNextBtn');
      const toggleBtn = document.getElementById('homeMotionToggleBtn');
      const stageEl = document.getElementById('hmVignetteStage');
      const stripEl = document.getElementById('hmDeptStrip');
      const scrollLBtn = document.getElementById('hmStripScrollL');
      const scrollRBtn = document.getElementById('hmStripScrollR');

      if (prevBtn) {
        prevBtn.addEventListener('click', () => goToIndex(activeIdx - 1, true));
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', () => goToIndex(activeIdx + 1, true));
      }
      if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
          userPaused = !userPaused;
          syncPauseUi();
          if (userPaused) {
            clearTimer();
          } else {
            restartProgressHairline(CATEGORIES[activeIdx].accent);
            scheduleNext();
          }
        });
      }
      if (stageEl) {
        stageEl.addEventListener('mouseenter', () => {
          hoverPaused = true;
          syncPauseUi();
          clearTimer();
        });
        stageEl.addEventListener('mouseleave', () => {
          hoverPaused = false;
          syncPauseUi();
          if (!userPaused) {
            restartProgressHairline(CATEGORIES[activeIdx].accent);
            scheduleNext();
          }
        });
      }
      if (stripEl) {
        stripEl.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-cat-idx]');
          if (!btn) return;
          const idx = Number(btn.getAttribute('data-cat-idx'));
          if (!Number.isNaN(idx)) {
            goToIndex(idx, true);
          }
        });
      }
      if (scrollLBtn && stripEl) {
        scrollLBtn.addEventListener('click', () => {
          stripEl.scrollBy({ left: -340, behavior: reduceMotion ? 'auto' : 'smooth' });
        });
      }
      if (scrollRBtn && stripEl) {
        scrollRBtn.addEventListener('click', () => {
          stripEl.scrollBy({ left: 340, behavior: reduceMotion ? 'auto' : 'smooth' });
        });
      }
    }

    render();
    window.addEventListener('ppo:langchange', render);
    window.addEventListener('ppo:reviewsstats', () => {
      const textEl = document.getElementById('homeVerifiedReviewsText');
      const st = window.PPO_REVIEWS_STATS;
      if (!textEl || !st || !st.totalRatings) return;
      const c = COPY[getLang()] || COPY.en;
      const scoreStr = Number(st.overallRating || 4.95).toFixed(2).replace(/\.00$/, '.0');
      textEl.textContent = `${scoreStr}★ · ${st.totalRatings} ${c.verifiedRatingsSuffix}`;
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEditorialShowcase);
  } else {
    initEditorialShowcase();
  }
})();
