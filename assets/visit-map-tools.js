/* ==========================================================================
   Visit & Contact Us — Interactive Campus Map & Live Google Traffic Route Tools
   ========================================================================== */
(function () {
  const STORE_LAT = 37.371719;
  const STORE_LNG = -76.776226;
  const SUITE9_DOCK_LAT = 37.371493;
  const SUITE9_DOCK_LNG = -76.776784;
  const STORE_PLACE_ID = 'ChIJF9mG64SNsIkRT49ZwIbhjk0';
  const STORE_ADDRESS = '7521-E Richmond Rd, Williamsburg, VA 23188';
  const DEST_LABEL = 'Price Point Outlet, 7521-E Richmond Rd, Williamsburg, VA 23188';

  function getLang() {
    return (window.PPO_GET_LANG && window.PPO_GET_LANG()) === 'es' ? 'es' : 'en';
  }

  function tr(key, fallback) {
    if (window.PPO_T) {
      const v = window.PPO_T(key);
      if (v) return v;
    }
    return fallback || '';
  }

  function initVisitTools() {
    const form = document.getElementById('driveRouteForm');
    const input = document.getElementById('driveOriginInput');
    const listEl = document.getElementById('driveAutocompleteList');
    const gpsBtn = document.getElementById('driveUseGpsBtn');
    const gpsLabel = document.getElementById('driveUseGpsLabel');
    const presetBtns = Array.from(document.querySelectorAll('[data-origin-preset]'));

    const originNameEl = document.getElementById('driveResultOriginName');
    const trafficBadgeEl = document.getElementById('driveTrafficBadge');
    const trafficDotEl = document.getElementById('driveTrafficDot');
    const trafficTextEl = document.getElementById('driveTrafficText');
    const minutesValEl = document.getElementById('driveMinutesVal');
    const milesValEl = document.getElementById('driveMilesVal');
    const viaLineEl = document.getElementById('driveViaLine');
    const errorEl = document.getElementById('driveErrorMsg');
    const metricsWrapEl = document.getElementById('driveMetricsWrap');
    const promptLineEl = document.getElementById('drivePromptLine');
    const activeReadoutEl = document.getElementById('driveActiveReadout');

    const navGoogleEl = document.getElementById('navGoogleMapsLink');
    const navAppleEl = document.getElementById('navAppleMapsLink');
    const navWazeEl = document.getElementById('navWazeLink');

    const mapFrame = document.getElementById('campusGoogleMapFrame');
    const roadBtn = document.getElementById('mapModeRoadBtn');
    const satBtn = document.getElementById('mapModeSatBtn');
    const suiteEBtn = document.getElementById('focusSuiteEBtn');
    const suite9Btn = document.getElementById('focusSuite9Btn');
    const suite9Wrap = document.getElementById('suite9CardWrap');
    const copyBtn = document.getElementById('copyStoreAddressBtn');
    const copyLabel = document.getElementById('copyStoreAddressLabel');

    if (!form || !input) return;

    // Map state (Satellite View active by default)
    let mapMode = 'k'; // 'm' = road map, 'k' = satellite
    let mapZoom = 18;
    let activeSuite = 'E';

    // Route state
    let lastRouteSpec = null;
    let lastRouteData = null;

    // Autocomplete state
    let suggestions = [];
    let activeIdx = -1;
    let acTimer = null;
    let selectedPlace = null;

    function updateMapIframe() {
      if (!mapFrame) return;
      const hl = getLang();
      const isDock = activeSuite === '9';
      const targetLat = isDock ? SUITE9_DOCK_LAT : STORE_LAT;
      const targetLng = isDock ? SUITE9_DOCK_LNG : STORE_LNG;
      const q = isDock
        ? encodeURIComponent(`${SUITE9_DOCK_LAT},${SUITE9_DOCK_LNG}`)
        : encodeURIComponent(DEST_LABEL);
      const nextSrc = `https://maps.google.com/maps?q=${q}&ll=${targetLat},${targetLng}&z=${mapZoom}&t=${mapMode}&hl=${hl}&output=embed`;
      if (mapFrame.getAttribute('src') !== nextSrc) {
        mapFrame.setAttribute('src', nextSrc);
      }

      if (roadBtn && satBtn) {
        const isRoad = mapMode === 'm';
        roadBtn.setAttribute('aria-pressed', isRoad ? 'true' : 'false');
        satBtn.setAttribute('aria-pressed', isRoad ? 'false' : 'true');
        roadBtn.className = isRoad
          ? 'min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold bg-[#0a2540] text-[#ffde59] shadow-sm transition-all'
          : 'min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold text-[#0a2540]/80 hover:text-[#0a2540] transition-all';
        satBtn.className = !isRoad
          ? 'min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold bg-[#0a2540] text-[#ffde59] shadow-sm transition-all'
          : 'min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold text-[#0a2540]/80 hover:text-[#0a2540] transition-all';
      }

      if (suiteEBtn && suite9Btn) {
        const onE = activeSuite === 'E';
        suiteEBtn.setAttribute('aria-pressed', onE ? 'true' : 'false');
        suite9Btn.setAttribute('aria-pressed', onE ? 'false' : 'true');
        suiteEBtn.className = onE
          ? 'w-full text-left p-5 rounded-2xl border-2 border-[#0a2540] bg-[#00d09c]/15 hover:bg-[#00d09c]/22 transition-all space-y-2 shadow-sm'
          : 'w-full text-left p-5 rounded-2xl border-2 border-[#0a2540]/20 hover:border-[#0a2540] bg-slate-50 hover:bg-[#00d09c]/12 transition-all space-y-2';
        if (suite9Wrap) {
          suite9Wrap.className = !onE
            ? 'rounded-2xl border-2 border-[#0a2540] bg-[#ffde59]/30 transition-all overflow-hidden shadow-sm'
            : 'rounded-2xl border-2 border-[#0a2540]/20 hover:border-[#0a2540] bg-slate-50 transition-all overflow-hidden';
        }
      }
    }

    if (roadBtn) {
      roadBtn.addEventListener('click', () => {
        mapMode = 'm';
        mapZoom = 17;
        updateMapIframe();
      });
    }

    if (satBtn) {
      satBtn.addEventListener('click', () => {
        mapMode = 'k';
        mapZoom = 18;
        updateMapIframe();
      });
    }

    if (suiteEBtn) {
      suiteEBtn.addEventListener('click', () => {
        activeSuite = 'E';
        mapZoom = 18;
        updateMapIframe();
      });
    }

    if (suite9Btn) {
      suite9Btn.addEventListener('click', () => {
        activeSuite = '9';
        mapMode = 'k';
        mapZoom = 19;
        updateMapIframe();
      });
    }

    if (copyBtn && copyLabel) {
      copyBtn.addEventListener('click', async () => {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(STORE_ADDRESS);
          }
          copyLabel.textContent = tr('vs_copied_addr', 'Address Copied!');
          setTimeout(() => {
            copyLabel.textContent = tr('vs_copy_addr', 'Copy Address');
          }, 2200);
        } catch (_) {}
      });
    }

    function highlightPreset(presetKey) {
      presetBtns.forEach((b) => {
        const active = b.getAttribute('data-origin-preset') === presetKey;
        b.className = active
          ? 'min-h-[38px] px-3 py-1.5 rounded-full text-xs font-extrabold bg-[#ffde59] text-[#0a2540] shadow-sm transition-all'
          : 'min-h-[38px] px-3 py-1.5 rounded-full text-xs font-extrabold bg-white/10 text-white hover:bg-white/20 border border-white/20 transition-all';
      });
    }

    function updateNavDeepLinks(spec) {
      let originStr = '';
      let appleOrigin = '';
      if (spec.type === 'coords' && Number.isFinite(spec.lat) && Number.isFinite(spec.lng)) {
        originStr = `${spec.lat},${spec.lng}`;
        appleOrigin = `${spec.lat},${spec.lng}`;
      } else if (spec.label || spec.address) {
        originStr = spec.address || spec.label;
        appleOrigin = originStr;
      }

      const gParams = new URLSearchParams({
        api: '1',
        destination: DEST_LABEL,
        destination_place_id: STORE_PLACE_ID,
        travelmode: 'driving'
      });
      if (originStr) gParams.set('origin', originStr);
      if (spec.placeId) gParams.set('origin_place_id', spec.placeId);

      if (navGoogleEl) {
        navGoogleEl.href = `https://www.google.com/maps/dir/?${gParams.toString()}`;
      }

      if (navAppleEl) {
        const aParams = new URLSearchParams({
          daddr: `${STORE_LAT},${STORE_LNG}`,
          q: 'Price Point Outlet',
          dirflg: 'd'
        });
        if (appleOrigin) aParams.set('saddr', appleOrigin);
        navAppleEl.href = `https://maps.apple.com/?${aParams.toString()}`;
      }

      if (navWazeEl) {
        navWazeEl.href = `https://waze.com/ul?ll=${STORE_LAT},${STORE_LNG}&navigate=yes`;
      }
    }

    function applyTrafficStyle(state, isEstimated) {
      if (!trafficBadgeEl || !trafficDotEl || !trafficTextEl) return;
      if (isEstimated) {
        trafficBadgeEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-[#0a2540] text-[11px] font-extrabold';
        trafficDotEl.className = 'w-2 h-2 rounded-full bg-[#0a2540]/60';
        trafficTextEl.textContent = tr('vs_rt_estimated', 'Estimated Drive');
        return;
      }
      if (state === 'heavy') {
        trafficBadgeEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ff1fa9]/15 text-[#0a2540] text-[11px] font-extrabold';
        trafficDotEl.className = 'w-2 h-2 rounded-full bg-[#ff1fa9]';
        trafficTextEl.textContent = tr('vs_rt_traffic_heavy', 'Heavy Traffic');
      } else if (state === 'moderate') {
        trafficBadgeEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ffde59]/45 text-[#0a2540] text-[11px] font-extrabold';
        trafficDotEl.className = 'w-2 h-2 rounded-full bg-[#d97706]';
        trafficTextEl.textContent = tr('vs_rt_traffic_mod', 'Moderate Traffic');
      } else {
        trafficBadgeEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#00d09c]/20 text-[#0a2540] text-[11px] font-extrabold';
        trafficDotEl.className = 'w-2 h-2 rounded-full bg-[#00d09c]';
        trafficTextEl.textContent = tr('vs_rt_traffic_clear', 'Clear Traffic');
      }
    }

    function renderRouteResult(data, spec) {
      if (originNameEl) {
        originNameEl.textContent =
          spec.isGps ? tr('vs_rt_my_gps_label', 'Your Current Location') : spec.label || spec.address || '';
      }
      if (!data || !data.ok) {
        if (errorEl) {
          errorEl.textContent = tr('vs_rt_err_route', 'Could not calculate driving time from that location.');
          errorEl.hidden = false;
        }
        return;
      }
      if (errorEl) errorEl.hidden = true;
      if (promptLineEl) promptLineEl.hidden = true;
      if (activeReadoutEl) activeReadoutEl.hidden = false;
      if (metricsWrapEl) metricsWrapEl.classList.remove('opacity-50');
      if (minutesValEl) minutesValEl.textContent = String(data.minutes);
      if (milesValEl) milesValEl.textContent = String(data.miles);
      if (viaLineEl) {
        viaLineEl.textContent = data.routeSummary
          ? `· ${tr('vs_rt_via_prefix', 'Fastest route via')} ${data.routeSummary}`
          : '';
      }
      applyTrafficStyle(data.trafficState || 'clear', Boolean(data.estimated));
      updateNavDeepLinks(spec);
    }

    async function fetchRoute(spec) {
      lastRouteSpec = spec;
      highlightPreset(spec.presetKey || '');
      updateNavDeepLinks(spec);

      if (originNameEl) {
        originNameEl.textContent =
          spec.isGps ? tr('vs_rt_my_gps_label', 'Your Current Location') : spec.label || spec.address || '';
      }
      if (errorEl) errorEl.hidden = true;
      if (promptLineEl) promptLineEl.hidden = true;
      if (activeReadoutEl) activeReadoutEl.hidden = false;
      if (metricsWrapEl) metricsWrapEl.classList.add('opacity-50');
      if (trafficTextEl) trafficTextEl.textContent = tr('vs_rt_loading', 'Checking live Google traffic…');

      const params = new URLSearchParams({
        mode: 'route',
        lang: getLang()
      });
      if (spec.placeId) {
        params.set('originPlaceId', spec.placeId);
      } else if (spec.type === 'coords' && Number.isFinite(spec.lat) && Number.isFinite(spec.lng)) {
        params.set('originLat', String(spec.lat));
        params.set('originLng', String(spec.lng));
      } else if (spec.address) {
        params.set('originAddress', spec.address);
      }

      try {
        const res = await fetch(`/api/visit-tools?${params.toString()}`);
        const data = await res.json();
        lastRouteData = data;
        if (metricsWrapEl) metricsWrapEl.classList.remove('opacity-50');
        renderRouteResult(data, spec);
      } catch (_) {
        if (metricsWrapEl) metricsWrapEl.classList.remove('opacity-50');
        renderRouteResult({ ok: false }, spec);
      }
    }

    function closeAutocomplete() {
      suggestions = [];
      activeIdx = -1;
      if (listEl) {
        listEl.innerHTML = '';
        listEl.hidden = true;
      }
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }

    function renderAutocomplete() {
      if (!listEl) return;
      if (!suggestions.length) {
        closeAutocomplete();
        return;
      }

      listEl.innerHTML = '';
      suggestions.forEach((s, idx) => {
        const li = document.createElement('li');
        li.id = `driveAcOpt-${idx}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', idx === activeIdx ? 'true' : 'false');
        li.className =
          idx === activeIdx
            ? 'px-4 py-2.5 cursor-pointer bg-[#ffde59]/45 text-[#0a2540] flex items-start gap-2.5 text-left'
            : 'px-4 py-2.5 cursor-pointer hover:bg-[#00d09c]/15 text-[#0a2540] flex items-start gap-2.5 text-left';

        const iconSpan = document.createElement('span');
        iconSpan.setAttribute('aria-hidden', 'true');
        iconSpan.className = 'text-[#ff1fa9] font-extrabold text-sm mt-0.5 shrink-0';
        iconSpan.textContent = '⌖';

        const textWrap = document.createElement('div');
        textWrap.className = 'min-w-0';

        const mainP = document.createElement('p');
        mainP.className = 'text-xs sm:text-sm font-extrabold text-[#0a2540] truncate';
        mainP.textContent = s.mainText;

        textWrap.appendChild(mainP);
        if (s.secondaryText) {
          const subP = document.createElement('p');
          subP.className = 'text-[11px] font-semibold text-[#0a2540]/65 truncate';
          subP.textContent = s.secondaryText;
          textWrap.appendChild(subP);
        }

        li.appendChild(iconSpan);
        li.appendChild(textWrap);

        li.addEventListener('mousedown', (ev) => {
          ev.preventDefault();
          chooseSuggestion(idx);
        });

        listEl.appendChild(li);
      });

      listEl.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      if (activeIdx >= 0) {
        input.setAttribute('aria-activedescendant', `driveAcOpt-${activeIdx}`);
      } else {
        input.removeAttribute('aria-activedescendant');
      }
    }

    function chooseSuggestion(idx) {
      const chosen = suggestions[idx];
      if (!chosen) return;
      selectedPlace = chosen;
      input.value = chosen.fullText;
      closeAutocomplete();
      fetchRoute({
        type: 'place',
        placeId: chosen.placeId,
        address: chosen.fullText,
        label: chosen.fullText,
        presetKey: ''
      });
    }

    input.addEventListener('input', () => {
      selectedPlace = null;
      if (errorEl) errorEl.hidden = true;
      const val = input.value.trim();
      if (acTimer) clearTimeout(acTimer);
      if (val.length < 2) {
        closeAutocomplete();
        return;
      }

      acTimer = setTimeout(async () => {
        try {
          const params = new URLSearchParams({
            mode: 'autocomplete',
            q: val,
            lang: getLang()
          });
          const res = await fetch(`/api/visit-tools?${params.toString()}`);
          const d = await res.json();
          if (input.value.trim() !== val) return;
          suggestions = Array.isArray(d.suggestions) ? d.suggestions : [];
          activeIdx = -1;
          renderAutocomplete();
        } catch (_) {
          closeAutocomplete();
        }
      }, 220);
    });

    input.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (!listEl || listEl.hidden || !suggestions.length) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % suggestions.length;
        renderAutocomplete();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = activeIdx <= 0 ? suggestions.length - 1 : activeIdx - 1;
        renderAutocomplete();
      } else if (e.key === 'Enter' && activeIdx >= 0) {
        e.preventDefault();
        chooseSuggestion(activeIdx);
      } else if (e.key === 'Escape') {
        closeAutocomplete();
      }
    });

    document.addEventListener('click', (e) => {
      if (!form.contains(e.target)) {
        closeAutocomplete();
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      closeAutocomplete();
      const val = input.value.trim();
      if (!val) {
        if (errorEl) {
          errorEl.textContent = tr('vs_rt_err_empty', 'Enter a starting address or tap a nearby Virginia town.');
          errorEl.hidden = false;
        }
        input.focus();
        return;
      }

      if (selectedPlace && selectedPlace.fullText === val) {
        fetchRoute({
          type: 'place',
          placeId: selectedPlace.placeId,
          address: selectedPlace.fullText,
          label: selectedPlace.fullText,
          presetKey: ''
        });
      } else {
        fetchRoute({
          type: 'address',
          placeId: '',
          address: val,
          label: val,
          presetKey: ''
        });
      }
    });

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        closeAutocomplete();
        const key = btn.getAttribute('data-origin-preset') || '';
        const label = btn.getAttribute('data-origin-label') || btn.textContent.trim();
        const lat = parseFloat(btn.getAttribute('data-lat') || '');
        const lng = parseFloat(btn.getAttribute('data-lng') || '');
        selectedPlace = null;
        input.value = label;
        fetchRoute({
          type: 'coords',
          lat,
          lng,
          placeId: '',
          address: label,
          label,
          presetKey: key
        });
      });
    });

    if (gpsBtn) {
      gpsBtn.addEventListener('click', () => {
        closeAutocomplete();
        if (!navigator.geolocation) {
          if (errorEl) {
            errorEl.textContent = tr('vs_rt_err_gps', 'Location access was unavailable.');
            errorEl.hidden = false;
          }
          return;
        }
        if (gpsLabel) gpsLabel.textContent = tr('vs_rt_gps_locating', 'Locating…');
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            if (gpsLabel) gpsLabel.textContent = tr('vs_rt_gps', 'Use My Location');
            const lat = Number(pos.coords.latitude.toFixed(4));
            const lng = Number(pos.coords.longitude.toFixed(4));
            selectedPlace = null;
            input.value = '';
            fetchRoute({
              type: 'coords',
              lat,
              lng,
              placeId: '',
              address: '',
              label: tr('vs_rt_my_gps_label', 'Your Current Location'),
              presetKey: '',
              isGps: true
            });
          },
          () => {
            if (gpsLabel) gpsLabel.textContent = tr('vs_rt_gps', 'Use My Location');
            if (errorEl) {
              errorEl.textContent = tr('vs_rt_err_gps', 'Could not read your GPS location. Type your street address, town, or ZIP code instead.');
              errorEl.hidden = false;
            }
          },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
        );
      });
    }

    // Expanding Shopper Message Form -> Forwarded to Gmail via /api/contact
    const msgToggleBtn = document.getElementById('toggleShopperMsgBtn');
    const msgPanel = document.getElementById('shopperMsgPanel');
    const msgChevron = document.getElementById('shopperMsgChevron');
    const msgForm = document.getElementById('shopperContactForm');
    const msgSubmitBtn = document.getElementById('shopperMsgSubmitBtn');
    const msgSubmitText = document.getElementById('shopperMsgSubmitText');
    const msgStatus = document.getElementById('shopperMsgStatus');

    if (msgToggleBtn && msgPanel) {
      const openMessageForm = () => {
        msgPanel.hidden = false;
        msgToggleBtn.setAttribute('aria-expanded', 'true');
        if (msgChevron) msgChevron.classList.add('vs-chevron-open');
        const contactSec = document.getElementById('contact');
        if (contactSec) contactSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const nameField = document.getElementById('shopperMsgName');
        if (nameField) setTimeout(() => nameField.focus(), 200);
      };

      msgToggleBtn.addEventListener('click', () => {
        const willOpen = msgPanel.hidden;
        msgPanel.hidden = !willOpen;
        msgToggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        if (msgChevron) {
          msgChevron.classList.toggle('vs-chevron-open', willOpen);
        }
        if (willOpen) {
          const nameField = document.getElementById('shopperMsgName');
          if (nameField) nameField.focus();
        }
      });

      if (window.location.hash === '#send-message') {
        openMessageForm();
      }
      window.addEventListener('hashchange', () => {
        if (window.location.hash === '#send-message') openMessageForm();
      });
    }

    if (msgForm) {
      msgForm.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        if (!msgSubmitBtn || !msgSubmitText || !msgStatus) return;

        const fd = new FormData(msgForm);
        const payload = {
          name: String(fd.get('name') || '').trim(),
          email: String(fd.get('email') || '').trim(),
          message: String(fd.get('message') || '').trim(),
          _honey: String(fd.get('_honey') || '').trim()
        };

        if (!payload.name || !payload.email || !payload.message) {
          msgStatus.className = 'text-xs font-bold rounded-xl px-3.5 py-2.5 text-[#b91c1c] bg-red-50 border border-red-200';
          msgStatus.textContent = tr('vs_msg_err_fields', 'Please fill in your name, email address, and message.');
          msgStatus.hidden = false;
          return;
        }

        msgSubmitBtn.disabled = true;
        msgSubmitBtn.classList.add('opacity-50');
        msgSubmitText.textContent = tr('vs_msg_sending', 'Sending…');
        msgStatus.hidden = true;

        try {
          const res = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json().catch(() => ({}));

          if (res.ok && data.ok) {
            msgForm.reset();
            msgStatus.className = 'text-xs font-bold rounded-xl px-3.5 py-2.5 text-[#0a2540] bg-[#00d09c]/20 border border-[#00d09c]';
            msgStatus.textContent = tr(
              'vs_msg_sent_ok',
              'Message sent! Thank you—our team will reply to your email soon.'
            );
            msgStatus.hidden = false;
          } else {
            msgStatus.className = 'text-xs font-bold rounded-xl px-3.5 py-2.5 text-[#b91c1c] bg-red-50 border border-red-200';
            msgStatus.textContent = data.activationNotice
              ? tr(
                  'vs_msg_activate_note',
                  'One-time inbox setup sent to store Gmail—click Activate Form in Gmail to enable live messages.'
                )
              : tr('vs_msg_err_send', 'Could not send your message right now. Please try again in a moment.');
            msgStatus.hidden = false;
          }
        } catch (_) {
          msgStatus.className = 'text-xs font-bold rounded-xl px-3.5 py-2.5 text-[#b91c1c] bg-red-50 border border-red-200';
          msgStatus.textContent = tr('vs_msg_err_send', 'Could not send your message right now. Please try again in a moment.');
          msgStatus.hidden = false;
        } finally {
          msgSubmitBtn.disabled = false;
          msgSubmitBtn.classList.remove('opacity-50');
          msgSubmitText.textContent = tr('vs_msg_send_btn', 'Send Message');
        }
      });
    }

    window.addEventListener('ppo:langchange', () => {
      updateMapIframe();
      if (lastRouteData && lastRouteSpec) {
        renderRouteResult(lastRouteData, lastRouteSpec);
      }
    });

    // Initialize Satellite map view without pre-selecting an origin town
    updateMapIframe();
  }

  function initSuiteEStreetViewMascot() {
    const mount = document.getElementById('vsSuiteEMascotMount');
    if (!mount) return;

    const V = '20261209l';

    mount.innerHTML = `
      <svg viewBox="0 0 960 540" aria-hidden="true" focusable="false">
        <defs>
          <filter id="svCardShadow" x="-18%" y="-18%" width="136%" height="145%">
            <feDropShadow dx="0" dy="3" stdDeviation="3.2" flood-color="#061527" flood-opacity="0.38" />
          </filter>
          <filter id="svHeroGlow" x="-25%" y="-25%" width="150%" height="160%">
            <feDropShadow dx="0" dy="4" stdDeviation="4.5" flood-color="#0a2540" flood-opacity="0.48" />
          </filter>
          <clipPath id="svPsIconClip">
            <rect x="178" y="61" width="32" height="32" rx="6" />
          </clipPath>
          <clipPath id="svTkIconClip">
            <rect x="27" y="117" width="42" height="31" rx="5" />
          </clipPath>
        </defs>

        <!-- ==============================================================
             1. T & K Accounting (Far-Left Door / Suite — t-kaccounting.com)
             ============================================================== -->
        <g filter="url(#svCardShadow)">
          <line x1="104" y1="154" x2="118" y2="207" stroke="#0a2540" stroke-width="4.6" stroke-linecap="round" />
          <line x1="104" y1="154" x2="118" y2="207" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" />
          <polygon points="118,215 110,203 125,202" fill="#ffffff" stroke="#0a2540" stroke-width="1.8" stroke-linejoin="round" />
          <rect x="21" y="111" width="138" height="43" rx="10" fill="#1b2430" stroke="#ffffff" stroke-width="2.2" />
          <image href="/assets/plaza/tk-accounting.webp?v=${V}" x="27" y="117" width="42" height="31" preserveAspectRatio="xMidYMid meet" clip-path="url(#svTkIconClip)" />
          <text x="74" y="131" fill="#ffffff" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="14" font-weight="800" letter-spacing="0.3">T &amp; K</text>
          <text x="74" y="144" fill="#67e8f9" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="9.6" font-weight="800" letter-spacing="0.5">ACCOUNTING</text>
        </g>

        <!-- ==============================================================
             2. Prime Storage (Suite F Sign & Entrance)
             ============================================================== -->
        <g filter="url(#svCardShadow)">
          <line x1="252" y1="100" x2="273" y2="203" stroke="#0a2540" stroke-width="4.6" stroke-linecap="round" />
          <line x1="252" y1="100" x2="273" y2="203" stroke="#84BD41" stroke-width="2.5" stroke-linecap="round" />
          <polygon points="274,212 266,200 280,198" fill="#84BD41" stroke="#0a2540" stroke-width="1.8" stroke-linejoin="round" />
          <rect x="171" y="55" width="130" height="45" rx="10" fill="#202A44" stroke="#84BD41" stroke-width="2.4" />
          <image href="/assets/plaza/prime-storage-icon.webp?v=${V}" x="178" y="61" width="32" height="32" preserveAspectRatio="xMidYMid slice" clip-path="url(#svPsIconClip)" />
          <text x="216" y="76" fill="#ffffff" font-family="Georgia, 'Times New Roman', serif" font-size="15" font-weight="700" letter-spacing="0.7">PRIME</text>
          <text x="216" y="90" fill="#c7e59f" font-family="'Bricolage Grotesque', system-ui, sans-serif" font-size="10.5" font-weight="800" letter-spacing="1.1">STORAGE</text>
        </g>

        <!-- ==============================================================
             4. Providential Rain Church (Suite C — Closed Norge Bazaar Omitted)
             ============================================================== -->
        <g filter="url(#svCardShadow)">
          <line x1="578" y1="149" x2="578" y2="213" stroke="#0a2540" stroke-width="4.4" stroke-linecap="round" />
          <line x1="578" y1="149" x2="578" y2="213" stroke="#29d3ff" stroke-width="2.3" stroke-linecap="round" />
          <polygon points="578,222 571,210 585,210" fill="#29d3ff" stroke="#0a2540" stroke-width="1.8" stroke-linejoin="round" />
          <rect x="532" y="112" width="92" height="37" rx="8.5" fill="#0d2542" stroke="#29d3ff" stroke-width="2.0" />
          <image href="/assets/plaza/providential-rain.webp?v=${V}" x="538" y="115.5" width="80" height="30" preserveAspectRatio="xMidYMid meet" />
        </g>

        <!-- ==============================================================
             5. HoneyButter's Kitchen (Restaurant)
             ============================================================== -->
        <g filter="url(#svCardShadow)">
          <line x1="723" y1="87" x2="723" y2="219" stroke="#0a2540" stroke-width="4.6" stroke-linecap="round" />
          <line x1="723" y1="87" x2="723" y2="219" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" />
          <polygon points="723,228 716,216 730,216" fill="#ffffff" stroke="#1d4f91" stroke-width="2" stroke-linejoin="round" />
          <rect x="622" y="29" width="208" height="58" rx="12" fill="#ffffff" stroke="#1d4f91" stroke-width="2.4" />
          <image href="/assets/plaza/honeybutters-nobg.webp?v=${V}" x="631" y="38" width="190" height="40" preserveAspectRatio="xMidYMid meet" />
        </g>

        <!-- ==============================================================
             6. Pizza Hut
             ============================================================== -->
        <g filter="url(#svCardShadow)">
          <line x1="810" y1="160" x2="809" y2="231" stroke="#0a2540" stroke-width="4.6" stroke-linecap="round" />
          <line x1="810" y1="160" x2="809" y2="231" stroke="#ee3a43" stroke-width="2.5" stroke-linecap="round" />
          <polygon points="809,240 802,228 816,228" fill="#ee3a43" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round" />
          <rect x="768" y="106" width="84" height="54" rx="10" fill="#ffffff" stroke="#ee3a43" stroke-width="2.2" />
          <image href="/assets/plaza/pizza-hut.svg?v=${V}" x="786" y="110" width="48" height="46" preserveAspectRatio="xMidYMid meet" />
        </g>

        <!-- ==============================================================
             7. CVS (Far-Right Yellow Building with Red Roof)
             ============================================================== -->
        <g filter="url(#svCardShadow)">
          <line x1="903" y1="88" x2="902" y2="213" stroke="#0a2540" stroke-width="4.6" stroke-linecap="round" />
          <line x1="903" y1="88" x2="902" y2="213" stroke="#cc0000" stroke-width="2.5" stroke-linecap="round" />
          <polygon points="902,222 895,210 909,210" fill="#cc0000" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round" />
          <rect x="857" y="45" width="91" height="43" rx="10" fill="#ffffff" stroke="#cc0000" stroke-width="2.2" />
          <image href="/assets/plaza/cvs.svg?v=${V}" x="867" y="54" width="71" height="25" preserveAspectRatio="xMidYMid meet" />
        </g>

        <!-- ==============================================================
             3. HERO: Price Point Outlet Official Wordmark + Live Animated
                Mascot ("Our Guy") Pointing Straight Down at Suite E!
             ============================================================== -->
        <g filter="url(#svHeroGlow)">
          <line x1="366" y1="93" x2="365" y2="177" stroke="#0a2540" stroke-width="6.5" stroke-linecap="round" />
          <line x1="366" y1="93" x2="365" y2="177" stroke="#ffde59" stroke-width="3.4" stroke-linecap="round" />
          <g data-sv-hero-chevron>
            <polygon points="365,189 355,173 375,173" fill="#ffde59" stroke="#0a2540" stroke-width="2.4" stroke-linejoin="round" />
          </g>
          <rect x="307" y="38" width="118" height="55" rx="13" fill="#ffde59" stroke="#0a2540" stroke-width="2.6" />
          <rect x="311" y="42" width="110" height="47" rx="10" fill="#ffffff" />
          <image href="/assets/plaza/ppo-wordmark.svg?v=${V}" x="316" y="47" width="100" height="37" preserveAspectRatio="xMidYMid meet" />
        </g>

        <!-- Live 60fps Animated Price Point Mascot in the Sky Pointing Down at Suite E -->
        <g transform="translate(456, 212) scale(0.47) translate(-118, -235)" filter="url(#svHeroGlow)">
          <g data-sv-jump>
            <g data-sv-point></g>
            <g data-sv-wave></g>
            <g>
              <g transform="translate(118, 206) scale(-0.47, 0.47) translate(-1130.43, -751.26)">
                <path d="M1121.82,683.75c27.43-2.15,54.31,7.8,68.16,32.43,36.37,64.71-43.08,136.25-105.03,85.89-44.76-36.38-20.76-113.81,36.88-118.32Z" fill="#0a2540" />
                <path d="M1166.94,699.12c1.37,1.91,3.21,3.72,5.53,5.43,38.43,46.37-7.09,120.44-66.07,103.75-6.67-2.84-10.76-4.81-16.56-9.31-9.52-9.65-16.98-20.81-21.73-33.63-.24-1.22-1.03-4.58-1.03-5.43v-15.52c0-.6.68-3.63,1.03-4.4l.96,1.65c-.13.98.21,13.41.33,12.78,1.08-24.22,13.92-45.76,35.51-56.47,5.56-.96,20.41-6.74,4.43-4.26-5.03,2.04-9.93,4.35-14.69,6.92l-.67-.97c3.69-3.7,9.58-6.37,14.51-8,17.7-5.83,42.97-3.31,58.45,7.48Z" fill="#ffde59" />
                <path d="M1106.4,808.3c5.11-.73,10.72,1.55,15.78,1.59,36.6.32,66.47-34.83,63.32-70.6-.84-9.55-5.88-24.13-11.61-31.85-1.76-2.37-4.54-4.39-6.45-6.5-.57-.63-1.29-.87-.5-1.81,39.6,27.6,33.58,82.86-6.25,106.8-18.32,11.01-35.21,10.48-54.29,2.37Z" fill="#f59e0b" opacity="0.28" />
              </g>
              <g transform="translate(118, 206) scale(0.47, 0.47) translate(-1130.43, -751.26)">
                <path d="M1140.39,745.6c-1.29-.74-6.79-2.86-6.89-3.77l2.92-15.8c5.61.92,9.47,4.81,13.63,8.24.9-.16,7.4-8.59,7.4-9.54.02-3.12-15.2-11.87-18.92-11.68l1.49-10.8-8.25-1.56c-.42,3.62-1.7,7.17-1.57,10.85-11.3-.51-22.62,1.45-26.79,13.31-5.51,15.72,5.9,23.48,18.48,29.16l-3.59,20.66c-4.65-.88-8.06-4.44-11.13-7.76-.59-.64-2.4-3.64-2.62-3.67-2.15-.33-7.05,8.07-9.28,9.37-1.01,2.23,4.99,7.8,6.84,9.21,4.17,3.17,9.21,4.74,14.12,6.34l-1.55,7.19,8.53,2.09,1.86-7.75c11.2.12,22.8-2.33,27.49-13.64,5.65-13.63-.47-23.6-12.16-30.45ZM1125.03,737.15c-.12.48.3,1.09-.76.77-.71-.21-4.16-2.92-4.65-3.64-4.25-6.04,2.21-10.42,7.99-10.32-1.21,4.29-1.56,8.85-2.59,13.19ZM1127.1,776.22c1.92-5.27,1.7-11.68,3.57-16.88.19-.53-.26-.93.77-.67,1.3.36,4.29,2.57,5.11,3.69,4.46,6.1-2.49,14.8-9.45,13.85Z" fill="#0a2540" />
              </g>
            </g>
            <g transform="translate(122, 206) scale(-0.47, 0.47) translate(-1136, -751.26)">
              <path d="M1080.04,544.71 C1078.58,521.42 1077.23,498.10 1075.89,474.81 C1074.19,445.15 1066.59,412.87 1095.37,393.43 C1116.96,378.85 1162.62,379.23 1187.74,383.65 C1219.87,389.31 1272.71,408.05 1260.95,450.35 C1253.14,481.86 1240.45,511.86 1229.55,542.35 L1221.05,569.88 C1220.06,570.11 1216.05,580.49 1215.33,582.23 C1206.31,603.93 1199.59,627.53 1189.79,648.79 C1177.83,674.73 1151.32,680.63 1125.02,673.54 C1089.36,663.93 1088.87,636.34 1085.19,605.23 L1082.08,573.93 Z" fill="#0a2540" />
              <path d="M1225.41,401.08c12.5,6.18,16.01,23.06,13.73,35.82-4.71,26.35-12.6,52.16-20.49,77.8-11.41,37.06-23.45,74.94-36.43,111.04-4.89,13.6-11.44,30.52-25.37,36.9-14.55,6.67-31.21,6.53-45.27-1.3-14.52-5.51-17.12-25.21-19.07-38.62-5.5-37.75-6.96-77.24-9.39-115.31-1.27-19.84-2.66-39.65-3.62-59.5-.32-6.52-1.35-11.89-.45-18.57.8-5.95,3.03-12.3,6.15-17.39l.73,1.18c-.95,3.75-1.51,7.65-1.49,11.52,4.2-13.15,14.89-23.63,27.68-28.76,2.65-.76,19.62-6.29,8.15-4.92-2.94.35-5.85.99-8.73,1.62l-.99-.82c4.69-2.31,10.58-3.6,15.79-4.13,31.14-3.16,59.78-1.73,89.37,8.92,3,1.08,7.22,2.62,9.7,4.52Z" fill="#00d09c" />
              <path d="M1110.54,391.77c2.52-.68,12.15-2.61,14.15-1.99.51.16.98.63.85,1.2-.55,2.49-10.9,4.94-13.59,6.08-11.61,4.95-19.99,12.95-25.31,24.36-1.1,2.35-1.25,5.17-3.27,7.08-.32-4.67.39-12.08,1.81-16.56,2.72-8.53,17.02-17.94,25.35-20.18Z" fill="#7ef7d4" opacity="0.55" />
              <path d="M1137.44,431.61c-7.05-8.29-16.34-10.4-25.82-4.35-2.56,1.63-3.84,3.62-5.99,5.39-.58.48-.83,1.26-1.81,1.03.12-6.43,6.31-15.05,12.06-17.68,10.29-4.71,25.06,3.29,21.56,15.62Z" fill="#0a2540" />
              <path d="M1165.39,431.61c3.93-10.55,12.21-16.17,23.57-12.44,5.74,1.88,12.85,9.44,14.97,15.04.25.66,2.35,7.53.26,5.95-3.59-4.97-9.72-11.57-15.83-13.15-7.3-1.88-16.42,1.43-22.97,4.6Z" fill="#0a2540" />
              <path d="M1137.45,498.87c-6.43-.54-17.81-1.68-20.96,5.7-4.56,10.68,11.66,17.07,19.92,15.01-5.42,5.55-19.33.43-23.28-4.92-4.27-5.79-2.4-14.15,3.1-18.36-7.46-2.36-15.24.19-22.76,1.03-1.02-1.03,3.5-3.12,4.15-3.35,2.84-1.02,6.3-1.41,9.3-1.31-.54-1.67-1.8-2.6-2.68-4.3-7.89-15.33-2.89-48.73,18.98-47.99,19,.64,21.03,30.28,15.66,43.63-1.03,2.56-6.5,9.94-6.55,10.56-.13,1.51,4.69,2.62,5.12,4.3Z" fill="#0a2540" />
              <path d="M1122.96,493.18 C1121.28,494.03 1112.84,493.05 1111.83,492.16 C1111.45,491.83 1108.96,486.50 1108.60,485.56 C1104.19,474.24 1104.04,449.57 1118.92,445.94 C1133.99,442.26 1138.87,463.59 1136.41,474.56 C1135.20,483.80 1130.20,491.80 1122.96,493.18 Z" fill="#ffffff" />
              <ellipse cx="1123" cy="474" rx="11.5" ry="18.2" fill="#0a2540" />
              <circle cx="1127" cy="466" r="4" fill="#ffffff" />
              <path d="M1189.71,496.8c2.45.25,4.73,1.06,6.91,2.15.86.43,4.4,2.27,2.15,2.47-.43.04-6.53-1.82-8.29-2.02-10.37-1.14-21.31.77-30.26,6.2.07-1.7,2.03-1.77,1.48-3.77-.1-.37-2.66-3.36-3.3-4.5-6.96-12.41-6.79-32.35,2.59-43.48,21.75-25.81,42.61.92,37.38,26.51-1.3,6.36-5.26,11.14-8.65,16.44Z" fill="#0a2540" />
              <path d="M1187.46,452.49 C1194.02,459.07 1194.97,469.96 1193.33,478.69 C1191.20,489.20 1183.60,495.20 1175.22,496.28 C1171.86,496.75 1168.82,498.11 1165.70,499.35 C1157.14,488.23 1155.76,470.83 1163.41,458.87 C1168.39,451.09 1179.73,444.74 1187.46,452.49 Z" fill="#ffffff" />
              <ellipse cx="1178" cy="476" rx="12.2" ry="18.8" fill="#0a2540" />
              <circle cx="1183" cy="468" r="4.2" fill="#ffffff" />
              <path d="M1104.33,515.43c.13.13.51,3.02.52,3.63,3.1-.52,6.12-1.39,9.31-1.03l-3.62,1.8c1.7,3.88,14.03,12.78,18.1,14.49,11.02,4.62,29,2.3,39.68-2.75,4.49-2.12,8.17-5.63,12.58-7.87.1-.64.18-.66-.32-1.06-1.26-1-4.29-1.96-5.88-2.56.03-.78,2.38-1.05,2.87-1.04,2.94.03,9.75,3.21,10.27,3.08.75-.18,1.27-2.38,2.37-2.55.94,3.55,1.22,7.19,1.04,10.86-1.24.29-.84-.22-1.15-.67-.87-1.27-2.59-5.37-4.3-4.01-1.42,1.13-3.43,7.91-4.45,10.05-4.82,10.15-11.34,22.15-21.31,27.84-18.88,10.78-34.01-1.21-36.04-21.05-.11-1.08.22-5.03-.07-5.37-.11-.13-2.28-.62-3.21-1.18-2.33-1.41-6.06-4.49-8.12-6.37-2.37-2.17-5.46-4.84-6.21-8.03-1.07-.78-3.21,3.23-4.13,3.62-.4-1.91-.66-3.3-.39-5.3.08-.61,1.32-5.66,2.45-4.53Z" fill="#0a2540" />
              <path d="M1169.01,546.48c-4.46,10.68-20.72,21.18-31.51,13.15-5.34-3.98-2.43-4.77,2.36-6.87,9.27-4.06,19.27-4.74,29.16-6.28Z" fill="#ff1fa9" />
              <path d="M1157.11,573.9c.54.53-1.87,2.76-2.32,3.1-5.85,4.45-19.05,3.55-23.03-3.36l5.56,2.2c6.78.43,13.67,1.87,19.79-1.95Z" fill="#0a2540" />
            </g>
          </g>
        </g>
      </svg>
    `;

    const jumpGroup = mount.querySelector('[data-sv-jump]');
    const waveArmEl = mount.querySelector('[data-sv-wave]');
    const pointArmEl = mount.querySelector('[data-sv-point]');
    const heroChevronEl = mount.querySelector('[data-sv-hero-chevron]');

    function renderWaveArm(waveAngleDeg) {
      const rad = (waveAngleDeg * Math.PI) / 180;
      const hx = 198 + Math.sin(rad) * 20;
      const hy = 58 - Math.cos(rad) * 8;
      const cx = 182 + Math.sin(rad) * 8;
      const cy = 96;
      const gloveRot = -55 + waveAngleDeg * 1.15;
      return `
        <path d="M153,120 Q${cx.toFixed(1)},${cy.toFixed(1)} ${hx.toFixed(1)},${hy.toFixed(1)}" fill="none" stroke="#0a2540" stroke-width="18" stroke-linecap="round" />
        <path d="M153,120 Q${cx.toFixed(1)},${cy.toFixed(1)} ${hx.toFixed(1)},${hy.toFixed(1)}" fill="none" stroke="#00d09c" stroke-width="11" stroke-linecap="round" />
        <g transform="translate(${hx.toFixed(1)}, ${hy.toFixed(1)}) rotate(${gloveRot.toFixed(1)})">
          <ellipse cx="-6" cy="2" rx="8" ry="11" fill="#ffde59" stroke="#0a2540" stroke-width="3.2" />
          <path d="M-2,-10 C9,-18 25,-14 28,-4 C31,5 23,16 10,16 C1,16 -5,10 -5,2 Z" fill="#ffde59" stroke="#0a2540" stroke-width="3.2" stroke-linejoin="round" />
          <path d="M10,-10 C16,-7 18,-2 17,3 M8,-1 C14,1 16,5 15,10" fill="none" stroke="#0a2540" stroke-width="2.4" stroke-linecap="round" />
        </g>
      `;
    }

    // Right arm motion-pointing DOWNWARD (-62 deg -> down-left straight toward Suite E below!)
    function renderDownPointArm(jabOffset) {
      const hx = 56 - jabOffset * 0.47;
      const hy = 166 + jabOffset * 0.88;
      const cx = 66 - jabOffset * 0.22;
      const cy = 144 + jabOffset * 0.35;
      return `
        <path d="M88,123 Q${cx.toFixed(1)},${cy.toFixed(1)} ${hx.toFixed(1)},${hy.toFixed(1)}" fill="none" stroke="#0a2540" stroke-width="18" stroke-linecap="round" />
        <path d="M88,123 Q${cx.toFixed(1)},${cy.toFixed(1)} ${hx.toFixed(1)},${hy.toFixed(1)}" fill="none" stroke="#00d09c" stroke-width="11" stroke-linecap="round" />
        <g transform="translate(${hx.toFixed(1)}, ${hy.toFixed(1)}) rotate(-62)">
          <rect x="-28" y="-7" width="24" height="11" rx="5.5" fill="#ffde59" stroke="#0a2540" stroke-width="3.2" />
          <rect x="-10" y="-11" width="18" height="22" rx="8" fill="#ffde59" stroke="#0a2540" stroke-width="3.2" />
          <ellipse cx="9" cy="0" rx="6.5" ry="10" fill="#ffde59" stroke="#0a2540" stroke-width="3.0" />
          <line x1="-5" y1="-2" x2="2" y2="-2" stroke="#0a2540" stroke-width="2.2" stroke-linecap="round" />
          <line x1="-5" y1="4.5" x2="2" y2="4.5" stroke="#0a2540" stroke-width="2.2" stroke-linecap="round" />
        </g>
      `;
    }

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      waveArmEl.innerHTML = renderWaveArm(14);
      pointArmEl.innerHTML = renderDownPointArm(12);
      return;
    }

    const startTs = performance.now();
    const PERIOD = 1040;

    function tick(now) {
      if (!document.hidden) {
        const ms = now - startTs;
        const phase = (ms % PERIOD) / PERIOD;

        let hopY = 0;
        let sx = 1;
        let sy = 1;
        let tilt = 0;

        if (phase < 0.72) {
          const u = phase / 0.72;
          const arc = 4 * u * (1 - u);
          hopY = -22 * arc;
          sx = 1 - 0.04 * arc;
          sy = 1 + 0.05 * arc;
          tilt = -3.8 * Math.sin(u * Math.PI);
        } else {
          const c = (phase - 0.72) / 0.28;
          const sq = Math.sin(c * Math.PI);
          hopY = 4 * sq;
          sx = 1 + 0.07 * sq;
          sy = 1 - 0.07 * sq;
          tilt = 1.4 * sq;
        }

        jumpGroup.setAttribute(
          'transform',
          `translate(118, ${(235 + hopY).toFixed(1)}) rotate(${tilt.toFixed(2)}) scale(${sx.toFixed(3)}, ${sy.toFixed(3)}) translate(-118, -235)`
        );

        waveArmEl.innerHTML = renderWaveArm(Math.sin((ms / PERIOD) * Math.PI * 4) * 24);
        const jabRatio = 0.5 + 0.5 * Math.sin((ms / PERIOD) * Math.PI * 4 + 0.6);
        pointArmEl.innerHTML = renderDownPointArm(jabRatio * 22);
        if (heroChevronEl) {
          heroChevronEl.setAttribute('transform', `translate(0, ${(jabRatio * 5.5).toFixed(1)})`);
        }
      }
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  function initSuite9StreetViewMascot() {
    const mount = document.getElementById('vsSuite9MascotMount');
    if (!mount) return;

    const V = '20261209l';

    mount.innerHTML = `
      <svg viewBox="0 0 960 540" aria-hidden="true" focusable="false">
        <defs>
          <filter id="s9DoorDecalShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0.6" stdDeviation="0.55" flood-color="#040b14" flood-opacity="0.65" />
          </filter>
          <filter id="s9MascotShadow" x="-25%" y="-25%" width="150%" height="155%">
            <feDropShadow dx="0" dy="3" stdDeviation="3.2" flood-color="#071322" flood-opacity="0.46" />
          </filter>
          <filter id="s9WayfindShadow" x="-22%" y="-22%" width="144%" height="150%">
            <feDropShadow dx="0" dy="3" stdDeviation="3.4" flood-color="#061322" flood-opacity="0.48" />
          </filter>
          <filter id="s9CleanLogoLift" x="-25%" y="-25%" width="150%" height="155%">
            <feDropShadow dx="0" dy="0" stdDeviation="1.4" flood-color="#ffffff" flood-opacity="0.92" />
            <feDropShadow dx="0" dy="2.2" stdDeviation="2.4" flood-color="#061322" flood-opacity="0.38" />
          </filter>
        </defs>

        <!-- ==============================================================
             Suite 9 Blue Door on Right (Above Silver Car):
             Large White "9" at Top of Door + Official Full Logo on Door
             ============================================================== -->
        <g filter="url(#s9DoorDecalShadow)" opacity="0.95">
          <text
            x="678.5"
            y="208.2"
            text-anchor="middle"
            fill="#ffffff"
            font-family="'Paytone One', 'Bricolage Grotesque', system-ui, sans-serif"
            font-size="16"
            font-weight="900"
          >9</text>
          <image
            href="/assets/plaza/ppo-full-logo-dark.svg?v=${V}"
            x="669.3"
            y="211.6"
            width="18.4"
            height="10.5"
            preserveAspectRatio="xMidYMid meet"
          />
        </g>

        <!-- ==============================================================
             Left Wayfinding Bearing (Frosted High-Contrast Panel):
             Larger Underlined "Behind", HoneyButter's Logo Beneath It, Pizza Hut Beneath That
             ============================================================== -->
        <g data-s9-wayfind="behind-restaurants" filter="url(#s9WayfindShadow)">
          <rect x="18" y="112" width="198" height="146" rx="15" fill="#f8fbff" fill-opacity="0.90" stroke="#0a2540" stroke-width="2.4" />
          <text
            data-s9-behind-label
            x="117"
            y="142"
            text-anchor="middle"
            fill="#0a2540"
            font-family="'Paytone One', 'Bricolage Grotesque', system-ui, sans-serif"
            font-size="27"
            font-weight="900"
            letter-spacing="0.4"
          >${tr('vs_s9_behind', 'Behind')}</text>
          <line data-s9-behind-underline x1="69" y1="147.2" x2="165" y2="147.2" stroke="#0a2540" stroke-width="2.6" stroke-linecap="round" />
          <image
            href="/assets/plaza/honeybutters-nobg.webp?v=${V}"
            x="28"
            y="155"
            width="178"
            height="31"
            preserveAspectRatio="xMidYMid meet"
          />
          <image
            href="/assets/plaza/pizza-hut.svg?v=${V}"
            x="89"
            y="193"
            width="56"
            height="54"
            preserveAspectRatio="xMidYMid meet"
          />
        </g>

        <!-- ==============================================================
             3 O'Clock Wayfinding Bearing: Arrow Above Official Food Lion Logo
             ============================================================== -->
        <g data-s9-wayfind="food-lion" filter="url(#s9WayfindShadow)">
          <line x1="864" y1="227" x2="921" y2="227" stroke="#0a2540" stroke-width="9.5" stroke-linecap="round" />
          <line x1="864" y1="227" x2="921" y2="227" stroke="#ffffff" stroke-width="4.8" stroke-linecap="round" />
          <polygon points="940,227 919,214.5 919,239.5" fill="#ffffff" stroke="#0a2540" stroke-width="2.6" stroke-linejoin="round" />
          <rect x="858" y="247" width="84" height="82" rx="13" fill="#ffffff" stroke="#0472b0" stroke-width="2.6" />
          <image href="/assets/plaza/food-lion.svg?v=${V}" x="864" y="253" width="72" height="70" preserveAspectRatio="xMidYMid meet" />
        </g>

        <!-- ==============================================================
             5 O'Clock Wayfinding Bearing: Arrow Next To (Left Of) Official CVS Logo
             ============================================================== -->
        <g data-s9-wayfind="cvs" filter="url(#s9WayfindShadow)">
          <line x1="658" y1="457" x2="703" y2="481" stroke="#0a2540" stroke-width="9.5" stroke-linecap="round" />
          <line x1="658" y1="457" x2="703" y2="481" stroke="#ffffff" stroke-width="4.8" stroke-linecap="round" />
          <polygon points="718,489 695.6,490.1 706.4,469.9" fill="#ffffff" stroke="#0a2540" stroke-width="2.6" stroke-linejoin="round" />
          <rect x="729" y="466" width="98" height="46" rx="11" fill="#ffffff" stroke="#cc0000" stroke-width="2.6" />
          <image href="/assets/plaza/cvs.svg?v=${V}" x="741" y="476" width="74" height="26" preserveAspectRatio="xMidYMid meet" />
        </g>

        <!-- ==============================================================
             Middle of the Concrete Loading Dock (cx = 497, footY = 252):
             Our Mascot Standing Waiting for a Delivery, Looking at Us, Waving
             ============================================================== -->
        <g transform="translate(497, 252) scale(0.365) translate(-118, -235)" filter="url(#s9MascotShadow)">
          <!-- Realistic Cast Shadow on Concrete Dock Floor -->
          <ellipse data-s9-shadow cx="118" cy="246" rx="46" ry="8.5" fill="#09111c" opacity="0.52" />

          <g data-s9-stand>
            <!-- Right Arm (Viewer's Left): Perched on Hip Waiting for Delivery -->
            <g data-s9-hip-arm>
              <path d="M88,123 C46,136 46,158 84,166" fill="none" stroke="#0a2540" stroke-width="18" stroke-linecap="round" />
              <path d="M88,123 C46,136 46,158 84,166" fill="none" stroke="#00d09c" stroke-width="11" stroke-linecap="round" />
              <g transform="translate(86, 166) rotate(14)">
                <ellipse cx="0" cy="0" rx="11" ry="8.5" fill="#ffde59" stroke="#0a2540" stroke-width="3.2" />
                <line x1="-3" y1="-2.5" x2="4" y2="-2.5" stroke="#0a2540" stroke-width="2.1" stroke-linecap="round" />
                <line x1="-3" y1="2.5" x2="4" y2="2.5" stroke="#0a2540" stroke-width="2.1" stroke-linecap="round" />
              </g>
            </g>

            <!-- Left Arm (Viewer's Right): Waving Warmly at Us / Delivery Driver -->
            <g data-s9-wave-arm></g>

            <!-- Gold $ Coin Base Planted on Loading Dock -->
            <g>
              <g transform="translate(118, 206) scale(-0.47, 0.47) translate(-1130.43, -751.26)">
                <path d="M1121.82,683.75c27.43-2.15,54.31,7.8,68.16,32.43,36.37,64.71-43.08,136.25-105.03,85.89-44.76-36.38-20.76-113.81,36.88-118.32Z" fill="#0a2540" />
                <path d="M1166.94,699.12c1.37,1.91,3.21,3.72,5.53,5.43,38.43,46.37-7.09,120.44-66.07,103.75-6.67-2.84-10.76-4.81-16.56-9.31-9.52-9.65-16.98-20.81-21.73-33.63-.24-1.22-1.03-4.58-1.03-5.43v-15.52c0-.6.68-3.63,1.03-4.4l.96,1.65c-.13.98.21,13.41.33,12.78,1.08-24.22,13.92-45.76,35.51-56.47,5.56-.96,20.41-6.74,4.43-4.26-5.03,2.04-9.93,4.35-14.69,6.92l-.67-.97c3.69-3.7,9.58-6.37,14.51-8,17.7-5.83,42.97-3.31,58.45,7.48Z" fill="#ffde59" />
                <path d="M1106.4,808.3c5.11-.73,10.72,1.55,15.78,1.59,36.6.32,66.47-34.83,63.32-70.6-.84-9.55-5.88-24.13-11.61-31.85-1.76-2.37-4.54-4.39-6.45-6.5-.57-.63-1.29-.87-.5-1.81,39.6,27.6,33.58,82.86-6.25,106.8-18.32,11.01-35.21,10.48-54.29,2.37Z" fill="#f59e0b" opacity="0.28" />
              </g>
              <g transform="translate(118, 206) scale(0.47, 0.47) translate(-1130.43, -751.26)">
                <path d="M1140.39,745.6c-1.29-.74-6.79-2.86-6.89-3.77l2.92-15.8c5.61.92,9.47,4.81,13.63,8.24.9-.16,7.4-8.59,7.4-9.54.02-3.12-15.2-11.87-18.92-11.68l1.49-10.8-8.25-1.56c-.42,3.62-1.7,7.17-1.57,10.85-11.3-.51-22.62,1.45-26.79,13.31-5.51,15.72,5.9,23.48,18.48,29.16l-3.59,20.66c-4.65-.88-8.06-4.44-11.13-7.76-.59-.64-2.4-3.64-2.62-3.67-2.15-.33-7.05,8.07-9.28,9.37-1.01,2.23,4.99,7.8,6.84,9.21,4.17,3.17,9.21,4.74,14.12,6.34l-1.55,7.19,8.53,2.09,1.86-7.75c11.2.12,22.8-2.33,27.49-13.64,5.65-13.63-.47-23.6-12.16-30.45ZM1125.03,737.15c-.12.48.3,1.09-.76.77-.71-.21-4.16-2.92-4.65-3.64-4.25-6.04,2.21-10.42,7.99-10.32-1.21,4.29-1.56,8.85-2.59,13.19ZM1127.1,776.22c1.92-5.27,1.7-11.68,3.57-16.88.19-.53-.26-.93.77-.67,1.3.36,4.29,2.57,5.11,3.69,4.46,6.1-2.49,14.8-9.45,13.85Z" fill="#0a2540" />
              </g>
            </g>

            <!-- Mint Torso & Direct Eye Contact Looking Straight at Us -->
            <g transform="translate(122, 206) scale(-0.47, 0.47) translate(-1136, -751.26)">
              <path d="M1080.04,544.71 C1078.58,521.42 1077.23,498.10 1075.89,474.81 C1074.19,445.15 1066.59,412.87 1095.37,393.43 C1116.96,378.85 1162.62,379.23 1187.74,383.65 C1219.87,389.31 1272.71,408.05 1260.95,450.35 C1253.14,481.86 1240.45,511.86 1229.55,542.35 L1221.05,569.88 C1220.06,570.11 1216.05,580.49 1215.33,582.23 C1206.31,603.93 1199.59,627.53 1189.79,648.79 C1177.83,674.73 1151.32,680.63 1125.02,673.54 C1089.36,663.93 1088.87,636.34 1085.19,605.23 L1082.08,573.93 Z" fill="#0a2540" />
              <path d="M1225.41,401.08c12.5,6.18,16.01,23.06,13.73,35.82-4.71,26.35-12.6,52.16-20.49,77.8-11.41,37.06-23.45,74.94-36.43,111.04-4.89,13.6-11.44,30.52-25.37,36.9-14.55,6.67-31.21,6.53-45.27-1.3-14.52-5.51-17.12-25.21-19.07-38.62-5.5-37.75-6.96-77.24-9.39-115.31-1.27-19.84-2.66-39.65-3.62-59.5-.32-6.52-1.35-11.89-.45-18.57.8-5.95,3.03-12.3,6.15-17.39l.73,1.18c-.95,3.75-1.51,7.65-1.49,11.52,4.2-13.15,14.89-23.63,27.68-28.76,2.65-.76,19.62-6.29,8.15-4.92-2.94.35-5.85.99-8.73,1.62l-.99-.82c4.69-2.31,10.58-3.6,15.79-4.13,31.14-3.16,59.78-1.73,89.37,8.92,3,1.08,7.22,2.62,9.7,4.52Z" fill="#00d09c" />
              <path d="M1110.54,391.77c2.52-.68,12.15-2.61,14.15-1.99.51.16.98.63.85,1.2-.55,2.49-10.9,4.94-13.59,6.08-11.61,4.95-19.99,12.95-25.31,24.36-1.1,2.35-1.25,5.17-3.27,7.08-.32-4.67.39-12.08,1.81-16.56,2.72-8.53,17.02-17.94,25.35-20.18Z" fill="#7ef7d4" opacity="0.55" />
              <path d="M1137.44,431.61c-7.05-8.29-16.34-10.4-25.82-4.35-2.56,1.63-3.84,3.62-5.99,5.39-.58.48-.83,1.26-1.81,1.03.12-6.43,6.31-15.05,12.06-17.68,10.29-4.71,25.06,3.29,21.56,15.62Z" fill="#0a2540" />
              <path d="M1165.39,431.61c3.93-10.55,12.21-16.17,23.57-12.44,5.74,1.88,12.85,9.44,14.97,15.04.25.66,2.35,7.53.26,5.95-3.59-4.97-9.72-11.57-15.83-13.15-7.3-1.88-16.42,1.43-22.97,4.6Z" fill="#0a2540" />
              <g data-s9-eyes>
                <path d="M1137.45,498.87c-6.43-.54-17.81-1.68-20.96,5.7-4.56,10.68,11.66,17.07,19.92,15.01-5.42,5.55-19.33.43-23.28-4.92-4.27-5.79-2.4-14.15,3.1-18.36-7.46-2.36-15.24.19-22.76,1.03-1.02-1.03,3.5-3.12,4.15-3.35,2.84-1.02,6.3-1.41,9.3-1.31-.54-1.67-1.8-2.6-2.68-4.3-7.89-15.33-2.89-48.73,18.98-47.99,19,.64,21.03,30.28,15.66,43.63-1.03,2.56-6.5,9.94-6.55,10.56-.13,1.51,4.69,2.62,5.12,4.3Z" fill="#0a2540" />
                <path d="M1122.96,493.18 C1121.28,494.03 1112.84,493.05 1111.83,492.16 C1111.45,491.83 1108.96,486.50 1108.60,485.56 C1104.19,474.24 1104.04,449.57 1118.92,445.94 C1133.99,442.26 1138.87,463.59 1136.41,474.56 C1135.20,483.80 1130.20,491.80 1122.96,493.18 Z" fill="#ffffff" />
                <ellipse cx="1121" cy="474" rx="11.5" ry="18.2" fill="#0a2540" />
                <circle cx="1125" cy="466" r="4.2" fill="#ffffff" />
                <path d="M1189.71,496.8c2.45.25,4.73,1.06,6.91,2.15.86.43,4.4,2.27,2.15,2.47-.43.04-6.53-1.82-8.29-2.02-10.37-1.14-21.31.77-30.26,6.2.07-1.7,2.03-1.77,1.48-3.77-.1-.37-2.66-3.36-3.3-4.5-6.96-12.41-6.79-32.35,2.59-43.48,21.75-25.81,42.61.92,37.38,26.51-1.3,6.36-5.26,11.14-8.65,16.44Z" fill="#0a2540" />
                <path d="M1187.46,452.49 C1194.02,459.07 1194.97,469.96 1193.33,478.69 C1191.20,489.20 1183.60,495.20 1175.22,496.28 C1171.86,496.75 1168.82,498.11 1165.70,499.35 C1157.14,488.23 1155.76,470.83 1163.41,458.87 C1168.39,451.09 1179.73,444.74 1187.46,452.49 Z" fill="#ffffff" />
                <ellipse cx="1176" cy="476" rx="12.2" ry="18.8" fill="#0a2540" />
                <circle cx="1181" cy="468" r="4.3" fill="#ffffff" />
              </g>
              <path d="M1104.33,515.43c.13.13.51,3.02.52,3.63,3.1-.52,6.12-1.39,9.31-1.03l-3.62,1.8c1.7,3.88,14.03,12.78,18.1,14.49,11.02,4.62,29,2.3,39.68-2.75,4.49-2.12,8.17-5.63,12.58-7.87.1-.64.18-.66-.32-1.06-1.26-1-4.29-1.96-5.88-2.56.03-.78,2.38-1.05,2.87-1.04,2.94.03,9.75,3.21,10.27,3.08.75-.18,1.27-2.38,2.37-2.55.94,3.55,1.22,7.19,1.04,10.86-1.24.29-.84-.22-1.15-.67-.87-1.27-2.59-5.37-4.3-4.01-1.42,1.13-3.43,7.91-4.45,10.05-4.82,10.15-11.34,22.15-21.31,27.84-18.88,10.78-34.01-1.21-36.04-21.05-.11-1.08.22-5.03-.07-5.37-.11-.13-2.28-.62-3.21-1.18-2.33-1.41-6.06-4.49-8.12-6.37-2.37-2.17-5.46-4.84-6.21-8.03-1.07-.78-3.21,3.23-4.13,3.62-.4-1.91-.66-3.3-.39-5.3.08-.61,1.32-5.66,2.45-4.53Z" fill="#0a2540" />
              <path d="M1169.01,546.48c-4.46,10.68-20.72,21.18-31.51,13.15-5.34-3.98-2.43-4.77,2.36-6.87,9.27-4.06,19.27-4.74,29.16-6.28Z" fill="#ff1fa9" />
              <path d="M1157.11,573.9c.54.53-1.87,2.76-2.32,3.1-5.85,4.45-19.05,3.55-23.03-3.36l5.56,2.2c6.78.43,13.67,1.87,19.79-1.95Z" fill="#0a2540" />
            </g>
          </g>
        </g>
      </svg>
    `;

    const standGroup = mount.querySelector('[data-s9-stand]');
    const shadowEl = mount.querySelector('[data-s9-shadow]');
    const waveArmEl = mount.querySelector('[data-s9-wave-arm]');
    const eyesGroup = mount.querySelector('[data-s9-eyes]');
    const behindLabelEl = mount.querySelector('[data-s9-behind-label]');
    const behindUnderlineEl = mount.querySelector('[data-s9-behind-underline]');

    function syncBehindUnderline() {
      if (!behindLabelEl || !behindUnderlineEl) return;
      const lbl = tr('vs_s9_behind', 'Behind');
      behindLabelEl.textContent = lbl;
      const halfW = Math.min(82, Math.max(46, lbl.length * 7.8));
      behindUnderlineEl.setAttribute('x1', (117 - halfW).toFixed(1));
      behindUnderlineEl.setAttribute('x2', (117 + halfW).toFixed(1));
    }
    syncBehindUnderline();

    window.addEventListener('ppo:langchange', syncBehindUnderline);

    function renderDockWaveArm(waveAngleDeg) {
      const rad = (waveAngleDeg * Math.PI) / 180;
      const hx = 200 + Math.sin(rad) * 23;
      const hy = 58 - Math.cos(rad) * 9;
      const cx = 183 + Math.sin(rad) * 9;
      const cy = 97;
      const gloveRot = -52 + waveAngleDeg * 1.18;
      return `
        <path d="M153,120 Q${cx.toFixed(1)},${cy.toFixed(1)} ${hx.toFixed(1)},${hy.toFixed(1)}" fill="none" stroke="#0a2540" stroke-width="18" stroke-linecap="round" />
        <path d="M153,120 Q${cx.toFixed(1)},${cy.toFixed(1)} ${hx.toFixed(1)},${hy.toFixed(1)}" fill="none" stroke="#00d09c" stroke-width="11" stroke-linecap="round" />
        <g transform="translate(${hx.toFixed(1)}, ${hy.toFixed(1)}) rotate(${gloveRot.toFixed(1)})">
          <ellipse cx="-6" cy="2" rx="8" ry="11" fill="#ffde59" stroke="#0a2540" stroke-width="3.2" />
          <path d="M-2,-10 C9,-18 25,-14 28,-4 C31,5 23,16 10,16 C1,16 -5,10 -5,2 Z" fill="#ffde59" stroke="#0a2540" stroke-width="3.2" stroke-linejoin="round" />
          <path d="M10,-10 C16,-7 18,-2 17,3 M8,-1 C14,1 16,5 15,10" fill="none" stroke="#0a2540" stroke-width="2.4" stroke-linecap="round" />
        </g>
      `;
    }

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      waveArmEl.innerHTML = renderDockWaveArm(15);
      return;
    }

    const startTs = performance.now();

    function tick(now) {
      if (!document.hidden) {
        const ms = now - startTs;
        // Standing on loading dock waiting for delivery: cheerful rhythmic bounce + gentle sway + big friendly wave
        const sway = Math.sin((ms / 1800) * Math.PI * 2);
        const bounce = Math.abs(Math.sin((ms / 900) * Math.PI));
        const bobY = -7.5 * bounce;
        const sx = 1 + 0.025 * (1 - bounce);
        const sy = 1 + 0.03 * bounce;
        const tilt = sway * 2.4;

        standGroup.setAttribute(
          'transform',
          `translate(${(118 + sway * 2.2).toFixed(1)}, ${(235 + bobY).toFixed(1)}) rotate(${tilt.toFixed(2)}) scale(${sx.toFixed(3)}, ${sy.toFixed(3)}) translate(-118, -235)`
        );
        shadowEl.setAttribute('cx', (118 + sway * 2.0).toFixed(1));
        shadowEl.setAttribute('rx', (46 * (1 - 0.14 * bounce)).toFixed(1));

        // Warm continuous wave at the viewer / incoming delivery truck
        const waveDeg = Math.sin((ms / 720) * Math.PI * 2) * 26;
        waveArmEl.innerHTML = renderDockWaveArm(waveDeg);

        // Occasional natural friendly eye blink while watching for delivery
        const blinkCycle = ms % 3400;
        if (blinkCycle > 3230) {
          const b = Math.sin(((blinkCycle - 3230) / 170) * Math.PI);
          const eyeScaleY = Math.max(0.12, 1 - 0.88 * b);
          eyesGroup.setAttribute('transform', `translate(1150, 474) scale(1, ${eyeScaleY.toFixed(2)}) translate(-1150, -474)`);
        } else {
          eyesGroup.removeAttribute('transform');
        }
      }
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initVisitTools();
      initSuiteEStreetViewMascot();
      initSuite9StreetViewMascot();
    });
  } else {
    initVisitTools();
    initSuiteEStreetViewMascot();
    initSuite9StreetViewMascot();
  }
})();
