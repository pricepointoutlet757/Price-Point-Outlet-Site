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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initVisitTools);
  } else {
    initVisitTools();
  }
})();
