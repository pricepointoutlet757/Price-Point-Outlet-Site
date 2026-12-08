(function () {
  // Exact official mascot vector paths from /assets/logo.svg (identical to Scene 3 of how-we-do-it-anim.js)
  const MASCOT_PATHS = {
    torsoOuterSmooth:
      'M1080.04,544.71 C1078.58,521.42 1077.23,498.10 1075.89,474.81 C1074.19,445.15 1066.59,412.87 1095.37,393.43 C1116.96,378.85 1162.62,379.23 1187.74,383.65 C1219.87,389.31 1272.71,408.05 1260.95,450.35 C1253.14,481.86 1240.45,511.86 1229.55,542.35 L1221.05,569.88 C1220.06,570.11 1216.05,580.49 1215.33,582.23 C1206.31,603.93 1199.59,627.53 1189.79,648.79 C1177.83,674.73 1151.32,680.63 1125.02,673.54 C1089.36,663.93 1088.87,636.34 1085.19,605.23 L1082.08,573.93 Z',
    torsoFill:
      'M1225.41,401.08c12.5,6.18,16.01,23.06,13.73,35.82-4.71,26.35-12.6,52.16-20.49,77.8-11.41,37.06-23.45,74.94-36.43,111.04-4.89,13.6-11.44,30.52-25.37,36.9-14.55,6.67-31.21,6.53-45.27-1.3-14.52-5.51-17.12-25.21-19.07-38.62-5.5-37.75-6.96-77.24-9.39-115.31-1.27-19.84-2.66-39.65-3.62-59.5-.32-6.52-1.35-11.89-.45-18.57.8-5.95,3.03-12.3,6.15-17.39l.73,1.18c-.95,3.75-1.51,7.65-1.49,11.52,4.2-13.15,14.89-23.63,27.68-28.76,2.65-.76,19.62-6.29,8.15-4.92-2.94.35-5.85.99-8.73,1.62l-.99-.82c4.69-2.31,10.58-3.6,15.79-4.13,31.14-3.16,59.78-1.73,89.37,8.92,3,1.08,7.22,2.62,9.7,4.52Z',
    torsoShade:
      'M1212.99,551.14c.31.25.7.57.64.89-.04.24,1.51,3.14,1.92,3.47.27.23,5.7,1.74,6.75,2.03,14.75,1.69,31.63,12.91,38.47,26.16.71,1.38,1.42,3.26-.7,3.14-1.31-1.68-2.47-3.58-3.87-5.18-10.84-12.38-31.8-19.57-47.86-16.03l7.75,2.84c-8.32,16.66-13.7,34.71-20.3,52.13-7.76,20.48-12.83,42.79-37.21,48.68-15.24,3.68-34.18,1.38-46.99-7.93,15.54,5.9,29.91,7.57,45.73-.06,15.95-7.69,22.53-32.45,28.27-48.31,9.24-25.51,17.42-51.59,25.48-77.49,9.58-30.78,20.47-64,26.53-95.59,2.89-15.06.45-29.16-12.18-38.83,10.9,3.78,22.47,12.03,28.16,22.29,4.7,8.48,4.43,15.05,2.65,24.29-6,31.22-21.19,62.75-31.57,92.61-3.97,2.37-9.42,6.77-11.65,10.86Z',
    torsoHighlight:
      'M1110.54,391.77c2.52-.68,12.15-2.61,14.15-1.99.51.16.98.63.85,1.2-.55,2.49-10.9,4.94-13.59,6.08-11.61,4.95-19.99,12.95-25.31,24.36-1.1,2.35-1.25,5.17-3.27,7.08-.32-4.67.39-12.08,1.81-16.56,2.72-8.53,17.02-17.94,25.35-20.18Z',
    leftEyeDark:
      'M1137.45,498.87c-6.43-.54-17.81-1.68-20.96,5.7-4.56,10.68,11.66,17.07,19.92,15.01-5.42,5.55-19.33.43-23.28-4.92-4.27-5.79-2.4-14.15,3.1-18.36-7.46-2.36-15.24.19-22.76,1.03-1.02-1.03,3.5-3.12,4.15-3.35,2.84-1.02,6.3-1.41,9.3-1.31-.54-1.67-1.8-2.6-2.68-4.3-7.89-15.33-2.89-48.73,18.98-47.99,19,.64,21.03,30.28,15.66,43.63-1.03,2.56-6.5,9.94-6.55,10.56-.13,1.51,4.69,2.62,5.12,4.3Z',
    leftSocketFull:
      'M1122.96,493.18 C1121.28,494.03 1112.84,493.05 1111.83,492.16 C1111.45,491.83 1108.96,486.50 1108.60,485.56 C1104.19,474.24 1104.04,449.57 1118.92,445.94 C1133.99,442.26 1138.87,463.59 1136.41,474.56 C1135.20,483.80 1130.20,491.80 1122.96,493.18 Z',
    leftEyeCatch:
      'M1128.5,464.32c6.49-1.95,6.23,8.39,0,6.52-3.2-.96-2.9-5.65,0-6.52Z',
    rightEyeDark:
      'M1189.71,496.8c2.45.25,4.73,1.06,6.91,2.15.86.43,4.4,2.27,2.15,2.47-.43.04-6.53-1.82-8.29-2.02-10.37-1.14-21.31.77-30.26,6.2.07-1.7,2.03-1.77,1.48-3.77-.1-.37-2.66-3.36-3.3-4.5-6.96-12.41-6.79-32.35,2.59-43.48,21.75-25.81,42.61.92,37.38,26.51-1.3,6.36-5.26,11.14-8.65,16.44Z',
    rightSocketFull:
      'M1187.46,452.49 C1194.02,459.07 1194.97,469.96 1193.33,478.69 C1191.20,489.20 1183.60,495.20 1175.22,496.28 C1171.86,496.75 1168.82,498.11 1165.70,499.35 C1157.14,488.23 1155.76,470.83 1163.41,458.87 C1168.39,451.09 1179.73,444.74 1187.46,452.49 Z',
    rightEyeCatch:
      'M1184.91,467.92c4.84-1.42,6.77,6.18,1.83,7.08-4.49.81-5.93-5.88-1.83-7.08Z',
    leftBrow:
      'M1137.44,431.61c-7.05-8.29-16.34-10.4-25.82-4.35-2.56,1.63-3.84,3.62-5.99,5.39-.58.48-.83,1.26-1.81,1.03.12-6.43,6.31-15.05,12.06-17.68,10.29-4.71,25.06,3.29,21.56,15.62Z',
    rightBrow:
      'M1165.39,431.61c3.93-10.55,12.21-16.17,23.57-12.44,5.74,1.88,12.85,9.44,14.97,15.04.25.66,2.35,7.53.26,5.95-3.59-4.97-9.72-11.57-15.83-13.15-7.3-1.88-16.42,1.43-22.97,4.6Z',
    mouthSmile:
      'M1104.33,515.43c.13.13.51,3.02.52,3.63,3.1-.52,6.12-1.39,9.31-1.03l-3.62,1.8c1.7,3.88,14.03,12.78,18.1,14.49,11.02,4.62,29,2.3,39.68-2.75,4.49-2.12,8.17-5.63,12.58-7.87.1-.64.18-.66-.32-1.06-1.26-1-4.29-1.96-5.88-2.56.03-.78,2.38-1.05,2.87-1.04,2.94.03,9.75,3.21,10.27,3.08.75-.18,1.27-2.38,2.37-2.55.94,3.55,1.22,7.19,1.04,10.86-1.24.29-.84-.22-1.15-.67-.87-1.27-2.59-5.37-4.3-4.01-1.42,1.13-3.43,7.91-4.45,10.05-4.82,10.15-11.34,22.15-21.31,27.84-18.88,10.78-34.01-1.21-36.04-21.05-.11-1.08.22-5.03-.07-5.37-.11-.13-2.28-.62-3.21-1.18-2.33-1.41-6.06-4.49-8.12-6.37-2.37-2.17-5.46-4.84-6.21-8.03-1.07-.78-3.21,3.23-4.13,3.62-.4-1.91-.66-3.3-.39-5.3.08-.61,1.32-5.66,2.45-4.53Z',
    mouthTongue:
      'M1169.01,546.48c-4.46,10.68-20.72,21.18-31.51,13.15-5.34-3.98-2.43-4.77,2.36-6.87,9.27-4.06,19.27-4.74,29.16-6.28Z',
    chinCrease:
      'M1157.11,573.9c.54.53-1.87,2.76-2.32,3.1-5.85,4.45-19.05,3.55-23.03-3.36l5.56,2.2c6.78.43,13.67,1.87,19.79-1.95Z',
    coinOutline:
      'M1121.82,683.75c27.43-2.15,54.31,7.8,68.16,32.43,36.37,64.71-43.08,136.25-105.03,85.89-44.76-36.38-20.76-113.81,36.88-118.32Z',
    coinFill:
      'M1166.94,699.12c1.37,1.91,3.21,3.72,5.53,5.43,38.43,46.37-7.09,120.44-66.07,103.75-6.67-2.84-10.76-4.81-16.56-9.31-9.52-9.65-16.98-20.81-21.73-33.63-.24-1.22-1.03-4.58-1.03-5.43v-15.52c0-.6.68-3.63,1.03-4.4l.96,1.65c-.13.98.21,13.41.33,12.78,1.08-24.22,13.92-45.76,35.51-56.47,5.56-.96,20.41-6.74,4.43-4.26-5.03,2.04-9.93,4.35-14.69,6.92l-.67-.97c3.69-3.7,9.58-6.37,14.51-8,17.7-5.83,42.97-3.31,58.45,7.48Z',
    coinShade:
      'M1106.4,808.3c5.11-.73,10.72,1.55,15.78,1.59,36.6.32,66.47-34.83,63.32-70.6-.84-9.55-5.88-24.13-11.61-31.85-1.76-2.37-4.54-4.39-6.45-6.5-.57-.63-1.29-.87-.5-1.81,39.6,27.6,33.58,82.86-6.25,106.8-18.32,11.01-35.21,10.48-54.29,2.37Z',
    coinHighlight:
      'M1093.99,699.64c.18-.11.95.04,1.51-.28,6.85-3.88,14.51-9.09,22.81-6.96-1.45,4.88-8.84,4.71-13.28,6.63-7.56,3.26-18.09,12.91-22.85,19.58-9.5,13.33-12.06,29.59-11.99,45.7l-2.06-11.13c.19-4.33-.29-8.9,0-13.19.96-14.42,13.62-33.21,25.87-40.36Z',
    coinDollar:
      'M1140.39,745.6c-1.29-.74-6.79-2.86-6.89-3.77l2.92-15.8c5.61.92,9.47,4.81,13.63,8.24.9-.16,7.4-8.59,7.4-9.54.02-3.12-15.2-11.87-18.92-11.68l1.49-10.8-8.25-1.56c-.42,3.62-1.7,7.17-1.57,10.85-11.3-.51-22.62,1.45-26.79,13.31-5.51,15.72,5.9,23.48,18.48,29.16l-3.59,20.66c-4.65-.88-8.06-4.44-11.13-7.76-.59-.64-2.4-3.64-2.62-3.67-2.15-.33-7.05,8.07-9.28,9.37-1.01,2.23,4.99,7.8,6.84,9.21,4.17,3.17,9.21,4.74,14.12,6.34l-1.55,7.19,8.53,2.09,1.86-7.75c11.2.12,22.8-2.33,27.49-13.64,5.65-13.63-.47-23.6-12.16-30.45ZM1125.03,737.15c-.12.48.3,1.09-.76.77-.71-.21-4.16-2.92-4.65-3.64-4.25-6.04,2.21-10.42,7.99-10.32-1.21,4.29-1.56,8.85-2.59,13.19ZM1127.1,776.22c1.92-5.27,1.7-11.68,3.57-16.88.19-.53-.26-.93.77-.67,1.3.36,4.29,2.57,5.11,3.69,4.46,6.1-2.49,14.8-9.45,13.85Z'
  };

  // Mascot positioned snug toward the right edge of his mount so he stands close to the tilted review card
  const COIN_CX = 1130.43;
  const COIN_CY = 751.26;
  const TORSO_MIRROR_X = 1136;
  const SCALE = 0.485;
  const HUB_X = 148;
  const COIN_X = 144;
  const HUB_Y = 203;
  const QUEUE_STORAGE_KEY = 'ppo_masc_review_queue_v3';

  // Core Reading & Glasses Choreography Constants (ms)
  const T_SLIP_ON_DONE = 460;           // 0.00s .. 0.46s : Review pops in; mascot slips black reading glasses onto eyes
  const T_GLASSES_LOCK_ON = 360;        // Exact ms when glasses lock onto bridge & magnified lenses engage
  const T_READ_DURATION = 4000;         // Exact 4.00 seconds of magnified left-to-right reading!
  const T_READ_END = T_SLIP_ON_DONE + T_READ_DURATION; // 4460ms
  const T_GLASSES_LOCK_OFF = 4680;      // Hand reaches frame & lifts glasses off eyes; normal eyes return
  const T_TAKE_OFF_DONE = 5000;         // Glasses held stylishly at side; mascot looks directly back at us
  const T_PREP_NEXT_MS = 420;           // Final 420ms: begins lifting glasses back up as next review comes up

  const HEART_LAUNCHES = [
    { delay: 0, arc: -34, size: 1.05, color: '#ff1fa9', spin: -14 },
    { delay: 130, arc: 24, size: 0.85, color: '#ffde59', spin: 18 },
    { delay: 260, arc: -18, size: 0.95, color: '#ff1fa9', spin: -10 },
    { delay: 390, arc: 32, size: 0.80, color: '#00d09c', spin: 15 },
    { delay: 520, arc: -28, size: 1.12, color: '#ff1fa9', spin: -16 },
    { delay: 650, arc: 14, size: 0.88, color: '#ffde59', spin: 12 },
    { delay: 780, arc: -22, size: 0.96, color: '#ff1fa9', spin: -8 }
  ];
  const HEART_FLIGHT_MS = 920;

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function extractFirstName(fullAuthor) {
    const clean = String(fullAuthor || '')
      .trim()
      .replace(/^(mr|mrs|ms|miss|dr)\.?\s+/i, '');
    if (!clean) {
      const lang = (window.PPO_GET_LANG && window.PPO_GET_LANG()) || 'en';
      return lang === 'es' ? 'Amiga' : 'Friend';
    }
    const parts = clean.split(/\s+/);
    if (parts[0].replace(/\./g, '').length <= 1 && parts[1]) {
      return `${parts[0]} ${parts[1]}`;
    }
    return parts[0];
  }

  function formatThanksLine(firstName) {
    const tmpl = (window.PPO_T && window.PPO_T('rv_stage_thanks')) || 'Thank you, {name}!';
    return tmpl.replace('{name}', firstName);
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const lang = (window.PPO_GET_LANG && window.PPO_GET_LANG()) || 'en';
    return new Intl.DateTimeFormat(lang === 'es' ? 'es-US' : 'en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(d);
  }

  function buildStarIcons(stars) {
    const n = Math.max(4, Math.min(5, Math.round(stars || 5)));
    let html = '';
    for (let i = 0; i < 5; i++) {
      html += `<svg viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4 ${i < n ? 'text-[#F59E0B]' : 'text-[#0a2540]/15'}"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>`;
    }
    return html;
  }

  // Compute dynamic cycle timing per review so long written owner responses stay up long enough to read comfortably
  function getCycleTiming(rev) {
    const reply = rev && rev.ownerReply ? String(rev.ownerReply).trim() : '';
    if (reply) {
      const readHoldMs = Math.max(4800, Math.min(7600, reply.length * 32));
      const kissTouch = T_TAKE_OFF_DONE + 480; // Blows kiss right after full response bubble is displayed!
      const kissHold = T_TAKE_OFF_DONE + readHoldMs;
      const cycleEnd = kissHold + T_PREP_NEXT_MS;
      return {
        hasReply: true,
        replyText: reply,
        kissTouch,
        kissHold,
        cycleEnd
      };
    }
    // Fallback when review has no written owner reply: keep "AWWW!" -> "Thank you, X!" + kiss
    const awwEnd = T_TAKE_OFF_DONE + 1450;
    const kissTouch = awwEnd + 360;
    const kissHold = kissTouch + 2050;
    const cycleEnd = kissHold + T_PREP_NEXT_MS;
    return {
      hasReply: false,
      replyText: '',
      awwEnd,
      kissTouch,
      kissHold,
      cycleEnd
    };
  }

  function buildMascotActorSVG() {
    return `
      <svg id="rvMascotSvg" viewBox="0 0 250 248" aria-hidden="true" class="w-full h-full block overflow-visible select-none">
        <defs>
          <clipPath id="rvTorsoClip">
            <path d="${MASCOT_PATHS.torsoFill}" />
          </clipPath>
          <clipPath id="rvLeftSocketClip">
            <path d="${MASCOT_PATHS.leftSocketFull}" />
          </clipPath>
          <clipPath id="rvRightSocketClip">
            <path d="${MASCOT_PATHS.rightSocketFull}" />
          </clipPath>
          <!-- Optical Magnifying Lens Clips Inside the Large Black Designer Reading Glasses -->
          <clipPath id="rvGlassLensClip1">
            <rect x="1093" y="440" width="54" height="62" rx="15" />
          </clipPath>
          <clipPath id="rvGlassLensClip2">
            <rect x="1154" y="442" width="56" height="62" rx="15" />
          </clipPath>
          <radialGradient id="rvPinkBlushGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#FF2A85" stop-opacity="0.92" />
            <stop offset="55%" stop-color="#FF5CAA" stop-opacity="0.60" />
            <stop offset="100%" stop-color="#FF85C0" stop-opacity="0" />
          </radialGradient>
        </defs>

        <!-- Soft Studio Ground Shadow -->
        <ellipse id="rvMascShadow" cx="${COIN_X - 4}" cy="238" rx="45" ry="7.2" fill="#0a2540" opacity="0.18" />

        <!-- Gold $ Coin Base -->
        <g id="rvMascCoin">
          <g transform="translate(${COIN_X}, ${HUB_Y}) scale(-${SCALE}, ${SCALE}) translate(-${COIN_CX}, -${COIN_CY})">
            <path d="${MASCOT_PATHS.coinOutline}" fill="#0a2540" />
            <path d="${MASCOT_PATHS.coinFill}" fill="#ffde59" />
            <path d="${MASCOT_PATHS.coinShade}" fill="#f59e0b" opacity="0.28" />
            <path d="${MASCOT_PATHS.coinHighlight}" fill="#ffffff" opacity="0.45" />
          </g>
          <g transform="translate(${COIN_X}, ${HUB_Y}) scale(${SCALE}, ${SCALE}) translate(-${COIN_CX}, -${COIN_CY})">
            <path d="${MASCOT_PATHS.coinDollar}" fill="#0a2540" />
          </g>
        </g>

        <!-- Mascot Head/Face & Torso -->
        <g id="rvMascTorsoPivot">
          <g transform="translate(${HUB_X}, ${HUB_Y}) scale(-${SCALE}, ${SCALE}) translate(-${TORSO_MIRROR_X}, -${COIN_CY})">
            <path d="${MASCOT_PATHS.torsoOuterSmooth}" fill="#0a2540" />
            <path d="${MASCOT_PATHS.torsoFill}" fill="#00d09c" />
            <path d="${MASCOT_PATHS.torsoHighlight}" fill="#00d09c" />
            <g clip-path="url(#rvTorsoClip)">
              <path d="${MASCOT_PATHS.torsoShade}" fill="#059669" opacity="0.42" />
            </g>
            <path d="${MASCOT_PATHS.torsoHighlight}" fill="#7ef7d4" opacity="0.55" />

            <!-- Rosy Pink Cheek Blushes -->
            <g id="rvCheekBlush" opacity="0">
              <ellipse cx="1096" cy="508" rx="20" ry="12.5" fill="url(#rvPinkBlushGrad)" />
              <ellipse cx="1198" cy="508" rx="20" ry="12.5" fill="url(#rvPinkBlushGrad)" />
            </g>

            <!-- Expressive Eyebrows -->
            <g id="rvBrowsNormal" transform="translate(0, -4)">
              <path d="${MASCOT_PATHS.leftBrow}" fill="#0a2540" />
              <path d="${MASCOT_PATHS.rightBrow}" fill="#0a2540" />
            </g>
            <g id="rvBrowsTouched" opacity="0">
              <path d="M1098,430 Q1120,424 1140,406" fill="none" stroke="#0a2540" stroke-width="10.5" stroke-linecap="round" />
              <path d="M1164,406 Q1184,424 1206,430" fill="none" stroke="#0a2540" stroke-width="10.5" stroke-linecap="round" />
            </g>

            <!-- Canonical Nose Outline -->
            <path d="${MASCOT_PATHS.leftEyeDark}" fill="#0a2540" />

            <!-- Normal 1.0x Eyes (Visible when reading glasses are OFF and mascot looks back at us) -->
            <g id="rvNormalEyesGroup">
              <g id="rvEyeLeftOpen">
                <path d="${MASCOT_PATHS.leftSocketFull}" fill="#fefefd" />
                <g clip-path="url(#rvLeftSocketClip)">
                  <g id="rvPupilLeft">
                    <ellipse cx="1125.5" cy="475.5" rx="11.2" ry="18.2" fill="#0a2540" />
                    <path d="${MASCOT_PATHS.leftEyeCatch}" fill="#fcfcfb" />
                  </g>
                </g>
              </g>

              <g id="rvEyeRightOpen">
                <path d="${MASCOT_PATHS.rightEyeDark}" fill="#0a2540" />
                <path d="${MASCOT_PATHS.rightSocketFull}" fill="#fefefd" />
                <g clip-path="url(#rvRightSocketClip)">
                  <g id="rvPupilRight">
                    <ellipse cx="1181.5" cy="477.5" rx="12.2" ry="18.8" fill="#0a2540" />
                    <path d="${MASCOT_PATHS.rightEyeCatch}" fill="#fcfcfb" />
                  </g>
                </g>
              </g>
              <g id="rvEyeRightWink" opacity="0">
                <path d="M1155,478 Q1180,450 1205,476" fill="none" stroke="#0a2540" stroke-width="11" stroke-linecap="round" />
                <path d="M1202,473 L1215,464 M1204,479 L1216,478" fill="none" stroke="#0a2540" stroke-width="6.5" stroke-linecap="round" />
              </g>
            </g>

            <!-- WORN MODERN LARGE-RIMMED BLACK READING GLASSES + OPTICALLY MAGNIFIED EYES! -->
            <g id="rvWornGlassesGroup" opacity="0">
              <!-- Lens 1 (Screen-Right Lens, Closer to Review Card): Magnified White Sclera & Big Reading Pupil -->
              <g clip-path="url(#rvGlassLensClip1)">
                <rect x="1090" y="438" width="60" height="66" fill="#00d09c" />
                <g id="rvMagEye1Blink" transform="translate(1120, 471) scale(1.36) translate(-1122, -470)">
                  <path d="${MASCOT_PATHS.leftEyeDark}" fill="#0a2540" />
                  <path d="${MASCOT_PATHS.leftSocketFull}" fill="#ffffff" />
                </g>
                <g id="rvMagPupil1">
                  <ellipse cx="1120" cy="471" rx="14.5" ry="22.5" fill="#0a2540" />
                  <circle cx="1114.5" cy="462.5" r="4.6" fill="#ffffff" />
                </g>
                <!-- Crisp Optical Glass Tint & Diagonal Lens Reflection -->
                <rect x="1093" y="440" width="54" height="62" fill="#dff6ff" opacity="0.14" />
                <path d="M1137,443 L1145,443 L1110,499 L1102,499 Z" fill="#ffffff" opacity="0.34" />
              </g>

              <!-- Lens 2 (Screen-Left Lens): Magnified White Sclera & Big Reading Pupil -->
              <g clip-path="url(#rvGlassLensClip2)">
                <rect x="1151" y="440" width="62" height="66" fill="#00d09c" />
                <g id="rvMagEye2Blink" transform="translate(1182, 473) scale(1.36) translate(-1177, -473)">
                  <path d="${MASCOT_PATHS.rightEyeDark}" fill="#0a2540" />
                  <path d="${MASCOT_PATHS.rightSocketFull}" fill="#ffffff" />
                </g>
                <g id="rvMagPupil2">
                  <ellipse cx="1179" cy="473" rx="15.2" ry="23.0" fill="#0a2540" />
                  <circle cx="1173.2" cy="464.5" r="4.8" fill="#ffffff" />
                </g>
                <!-- Crisp Optical Glass Tint & Diagonal Lens Reflection -->
                <rect x="1154" y="442" width="56" height="62" fill="#dff6ff" opacity="0.14" />
                <path d="M1198,445 L1206,445 L1171,501 L1163,501 Z" fill="#ffffff" opacity="0.34" />
              </g>

              <!-- Bold Stylish Designer Matte-Jet-Black Acetate Frames, Temple, Keyhole Bridge & Silver Rivets -->
              <!-- Temple Arm Going Back to Ear -->
              <path d="M1210,458 L1242,452 C1246,451 1249,455 1248,461" fill="none" stroke="#090d16" stroke-width="8.5" stroke-linecap="round" />
              <!-- Outer Rim Drop Shadow for 3D Pop -->
              <rect x="1093" y="443" width="54" height="62" rx="15" fill="none" stroke="#0a2540" stroke-width="10" opacity="0.25" />
              <rect x="1154" y="445" width="56" height="62" rx="15" fill="none" stroke="#0a2540" stroke-width="10" opacity="0.25" />
              <!-- Left & Right Thick Stylish Black Frames -->
              <rect x="1093" y="440" width="54" height="62" rx="15" fill="none" stroke="#090d16" stroke-width="9.5" />
              <rect x="1154" y="442" width="56" height="62" rx="15" fill="none" stroke="#090d16" stroke-width="9.5" />
              <!-- Sculpted Upper Browline Accent -->
              <path d="M1091,452 C1094,439 1144,439 1148,452" fill="none" stroke="#090d16" stroke-width="4.5" stroke-linecap="round" />
              <path d="M1152,454 C1156,441 1207,441 1212,454" fill="none" stroke="#090d16" stroke-width="4.5" stroke-linecap="round" />
              <!-- Keyhole Nose Bridge -->
              <path d="M1145,464 Q1150.5,456 1156,465" fill="none" stroke="#090d16" stroke-width="9.5" stroke-linecap="round" />
              <!-- Subtle Top Frame Specular Highlights -->
              <path d="M1104,441 L1135,441" fill="none" stroke="#475569" stroke-width="2.2" stroke-linecap="round" />
              <path d="M1165,443 L1197,443" fill="none" stroke="#475569" stroke-width="2.2" stroke-linecap="round" />
              <!-- Modern Silver Designer Corner Rivet Pins -->
              <rect x="1093.5" y="449" width="5.5" height="2.6" rx="1.2" fill="#e2e8f0" />
              <rect x="1204.5" y="451" width="5.5" height="2.6" rx="1.2" fill="#e2e8f0" />
            </g>

            <!-- Canonical Chin Crease -->
            <path d="${MASCOT_PATHS.chinCrease}" fill="#0a2540" />

            <!-- Mouth 1 & 4: Canonical Beaming Smile + Pink Tongue -->
            <g id="rvMouthBeam">
              <path d="${MASCOT_PATHS.mouthSmile}" fill="#0a2540" />
              <path d="${MASCOT_PATHS.mouthTongue}" fill="#ff1fa9" />
            </g>

            <!-- Mouth 2: Open Blushing "AWWW!" Mouth -->
            <g id="rvMouthAww" opacity="0">
              <ellipse cx="1148" cy="544" rx="17" ry="19.5" fill="#0a2540" />
              <path d="M1135,553 Q1148,543 1161,553 A14,11 0 0,1 1135,553 Z" fill="#ff1fa9" />
            </g>

            <!-- Mouth 3: Kissing Pucker Facing Review Card -->
            <g id="rvMouthKiss" opacity="0">
              <path d="M1136,529 C1119,523 1111,536 1126,541 C1111,546 1119,560 1136,553" fill="#ff1fa9" stroke="#0a2540" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" />
            </g>

            <!-- Glowing Heart Emblem Over Chest During AWWW Fallback -->
            <g id="rvChestHeartGlow" opacity="0" transform="translate(1146, 602)">
              <path d="M0,16 C-22,2 -30,-14 -16,-24 C-7,-30 0,-21 0,-14 C0,-21 7,-30 16,-24 C30,-14 22,2 0,16 Z" fill="#ff1fa9" stroke="#0a2540" stroke-width="5.5" stroke-linejoin="round" />
              <circle cx="-7" cy="-16" r="3" fill="#ffffff" opacity="0.85" />
            </g>
          </g>
        </g>

        <!-- Articulated Yellow Cartoon Gloves & Mint Arms (Left hand holds reading glasses when off face!) -->
        <g id="rvLeftArm"></g>
        <g id="rvRightArm"></g>

        <!-- Dynamic Invisible Anchor Tracking the Kiss Launch Point -->
        <circle id="rvKissLaunchAnchor" cx="194" cy="108" r="1" opacity="0" />
      </svg>
    `;
  }

  // Stylish modern thick-rimmed black reading glasses gripped by the temple in the mascot's glove (both lenses clearly visible!)
  function renderHeldGlassesMarkup() {
    return `
      <g transform="translate(-16, 15) rotate(-32)">
        <!-- Temple Arm Gripped Into Glove -->
        <path d="M16,-10 L26,-22" fill="none" stroke="#090d16" stroke-width="3.6" stroke-linecap="round" />
        <path d="M-20,-10 L-8,-20" fill="none" stroke="#1e293b" stroke-width="3.0" stroke-linecap="round" />
        <!-- Left & Right Large Thick Black Designer Frames (Both Lenses Fully Visible!) -->
        <rect x="-21" y="-9" width="17.5" height="18.5" rx="5" fill="#e0f6ff" fill-opacity="0.55" stroke="#090d16" stroke-width="4.2" />
        <rect x="2.5" y="-9" width="17.5" height="18.5" rx="5" fill="#e0f6ff" fill-opacity="0.55" stroke="#090d16" stroke-width="4.2" />
        <!-- Keyhole Bridge -->
        <path d="M-3.5,-2 Q-0.5,-5 2.5,-2" fill="none" stroke="#090d16" stroke-width="4" stroke-linecap="round" />
        <!-- Crisp Glass Lens Reflections -->
        <line x1="-16" y1="-4.5" x2="-9.5" y2="5.5" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.85" />
        <line x1="7.5" y1="-4.5" x2="14" y2="5.5" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.85" />
        <!-- Silver Corner Rivet Pins -->
        <circle cx="-18.5" cy="-5.5" r="1.1" fill="#e2e8f0" />
        <circle cx="17.5" cy="-5.5" r="1.1" fill="#e2e8f0" />
      </g>
    `;
  }

  function renderGloveArm(sx, sy, cx, cy, hx, hy, angleDeg, mode, holdingGlasses) {
    const sleeve = `M${sx.toFixed(1)},${sy.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${hx.toFixed(1)},${hy.toFixed(1)}`;
    let handMarkup = '';

    if (mode === 'open') {
      handMarkup = `
        <g transform="translate(${hx.toFixed(1)}, ${hy.toFixed(1)}) rotate(${angleDeg.toFixed(1)})">
          <ellipse cx="-7" cy="2" rx="7.5" ry="10" fill="#ffde59" stroke="#0a2540" stroke-width="2.8" />
          <path d="M-4,-8 C5,-14 19,-11 22,-4 C25,2 19,12 8,13 C1,14 -5,9 -5,2 Z" fill="#ffde59" stroke="#0a2540" stroke-width="2.9" stroke-linejoin="round" />
          <path d="M8,-8 C13,-6 15,-2 14,2 M6,-1 C11,0 13,4 12,8" fill="none" stroke="#0a2540" stroke-width="2.1" stroke-linecap="round" />
          ${holdingGlasses ? renderHeldGlassesMarkup() : ''}
        </g>
      `;
    } else {
      handMarkup = `
        <g transform="translate(${hx.toFixed(1)}, ${hy.toFixed(1)}) rotate(${angleDeg.toFixed(1)})">
          <ellipse cx="-7" cy="1" rx="7" ry="9.5" fill="#ffde59" stroke="#0a2540" stroke-width="2.8" />
          <rect x="-4" y="-9.5" width="19" height="19" rx="8.5" fill="#ffde59" stroke="#0a2540" stroke-width="2.9" />
          <line x1="4" y1="-3" x2="13" y2="-3" stroke="#0a2540" stroke-width="2.1" stroke-linecap="round" />
          <line x1="4" y1="3.5" x2="13" y2="3.5" stroke="#0a2540" stroke-width="2.1" stroke-linecap="round" />
          ${holdingGlasses ? renderHeldGlassesMarkup() : ''}
        </g>
      `;
    }

    return `
      <path d="${sleeve}" fill="none" stroke="#0a2540" stroke-width="17" stroke-linecap="round" />
      <path d="${sleeve}" fill="none" stroke="#00d09c" stroke-width="10.6" stroke-linecap="round" />
      ${handMarkup}
    `;
  }

  function mapMirroredMascotPoint(mx, my, leanDeg, hopY) {
    const x0 = HUB_X - (mx - TORSO_MIRROR_X) * SCALE;
    const y0 = HUB_Y + (my - COIN_CY) * SCALE + hopY;
    const pivotX = COIN_X;
    const pivotY = HUB_Y - 18;
    const rad = (leanDeg * Math.PI) / 180;
    const dx = x0 - pivotX;
    const dy = y0 - pivotY;
    return {
      x: pivotX + dx * Math.cos(rad) - dy * Math.sin(rad),
      y: pivotY + dx * Math.sin(rad) + dy * Math.cos(rad)
    };
  }

  function getUniquePool(rawItems) {
    const seenIds = new Set();
    const seenTexts = new Set();
    const out = [];
    for (let i = 0; i < rawItems.length; i++) {
      const r = rawItems[i];
      if (!r || !r.text) continue;
      const idKey = String(r.id || i);
      const txtKey = String(r.text).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 72);
      if (seenIds.has(idKey) || seenTexts.has(txtKey)) continue;
      seenIds.add(idKey);
      seenTexts.add(txtKey);
      out.push({ ...r, _uid: idKey });
    }
    return out;
  }

  function shuffleIds(ids, avoidFirstId, byIdMap) {
    const arr = [...ids];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    if (avoidFirstId && arr.length > 1 && arr[0] === avoidFirstId) {
      const swapIdx = 1 + Math.floor(Math.random() * (arr.length - 1));
      const tmp = arr[0];
      arr[0] = arr[swapIdx];
      arr[swapIdx] = tmp;
    }
    // Lead each fresh shuffled deck with a random review that has an ownerReply so visitors see the reply bubble immediately,
    // while keeping all remaining 4-5 star Google & Facebook reviews in full random order!
    if (byIdMap && arr.length > 1) {
      const firstRev = byIdMap.get(arr[0]);
      if (!firstRev || !firstRev.ownerReply) {
        const replyIdx = arr.findIndex((id, idx) => idx > 0 && id !== avoidFirstId && byIdMap.get(id)?.ownerReply);
        if (replyIdx > 0) {
          const tmp = arr[0];
          arr[0] = arr[replyIdx];
          arr[replyIdx] = tmp;
        }
      }
    }
    return arr;
  }

  function loadQueueState() {
    try {
      const raw = sessionStorage.getItem(QUEUE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.remaining)) return parsed;
    } catch (_) {}
    return null;
  }

  function saveQueueState(remaining, lastId, poolSize) {
    try {
      sessionStorage.setItem(
        QUEUE_STORAGE_KEY,
        JSON.stringify({ remaining, lastId: lastId || '', poolSize })
      );
    } catch (_) {}
  }

  function initMascotReviewStage() {
    const stageEl = document.getElementById('mascotReviewStage');
    const actorMount = document.getElementById('mascActorMount');
    const cardEl = document.getElementById('mascSpotlightCard');
    const starsEl = document.getElementById('mascCardStars');
    const sourceEl = document.getElementById('mascCardSource');
    const quoteEl = document.getElementById('mascCardQuote');
    const authorEl = document.getElementById('mascCardAuthor');
    const dateEl = document.getElementById('mascCardDate');
    const linkEl = document.getElementById('mascCardLink');
    const nameTargetEl = document.getElementById('mascReviewerNameTarget');
    const nameHeartEl = document.getElementById('mascAuthorHeartBadge');
    const bubbleEl = document.getElementById('mascThanksBubble');
    const bubbleCardEl = document.getElementById('mascBubbleCard');
    const bubbleTailEl = document.getElementById('mascBubbleTail');
    const bubbleTextEl = document.getElementById('mascThanksText');
    const heartsSvgEl = document.getElementById('mascHeartsOverlay');

    if (!stageEl || !actorMount || !cardEl) return;

    actorMount.innerHTML = buildMascotActorSVG();

    const torsoPivotEl = document.getElementById('rvMascTorsoPivot');
    const blushEl = document.getElementById('rvCheekBlush');
    const browsNormalEl = document.getElementById('rvBrowsNormal');
    const browsTouchedEl = document.getElementById('rvBrowsTouched');
    const normalEyesGroupEl = document.getElementById('rvNormalEyesGroup');
    const wornGlassesGroupEl = document.getElementById('rvWornGlassesGroup');
    const eyeLeftOpenEl = document.getElementById('rvEyeLeftOpen');
    const eyeRightOpenEl = document.getElementById('rvEyeRightOpen');
    const pupilLeftEl = document.getElementById('rvPupilLeft');
    const pupilRightEl = document.getElementById('rvPupilRight');
    const eyeRightWinkEl = document.getElementById('rvEyeRightWink');
    const magPupil1El = document.getElementById('rvMagPupil1');
    const magPupil2El = document.getElementById('rvMagPupil2');
    const mouthAwwEl = document.getElementById('rvMouthAww');
    const mouthKissEl = document.getElementById('rvMouthKiss');
    const mouthBeamEl = document.getElementById('rvMouthBeam');
    const chestHeartEl = document.getElementById('rvChestHeartGlow');
    const leftArmEl = document.getElementById('rvLeftArm');
    const rightArmEl = document.getElementById('rvRightArm');
    const kissAnchorEl = document.getElementById('rvKissLaunchAnchor');

    let uniquePool = [];
    let byId = new Map();
    let remainingIds = [];
    let lastShownId = '';
    let currentReview = null;
    let currentTiming = getCycleTiming(null);
    let currentThanksLine = 'Thank you!';
    let lastBubbleMode = 'none';
    let started = false;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let inViewport = true;
    let cycleMs = prefersReduced ? 5800 : 0;
    let lastTs = null;
    let rafId = null;

    function syncPool(rawItems) {
      const pool = getUniquePool(rawItems);
      if (!pool.length) return;
      const prevPoolSize = uniquePool.length;
      uniquePool = pool;
      byId = new Map(pool.map((r) => [r._uid, r]));
      const validSet = new Set(byId.keys());

      const saved = loadQueueState();
      if (saved && saved.poolSize === pool.length) {
        const filtered = saved.remaining.filter((id) => validSet.has(id));
        if (filtered.length > 0) {
          remainingIds = filtered;
          lastShownId = saved.lastId || '';
          return;
        }
        lastShownId = saved.lastId || '';
      }

      remainingIds = shuffleIds([...validSet], lastShownId, byId);
      saveQueueState(remainingIds, lastShownId, uniquePool.length);

      // If we initially booted with the 3-item fallback before /api/reviews resolved, upgrade immediately to a live review
      if (started && prevPoolSize <= 3 && pool.length > 3 && currentReview && !currentReview.ownerReply) {
        pickNextReview();
        cycleMs = prefersReduced ? 5800 : 0;
        renderFrame(cycleMs);
      }
    }

    function pickNextReview() {
      if (!uniquePool.length) {
        const fallback = (window.PPO_GET_REVIEWS && window.PPO_GET_REVIEWS()) || [];
        syncPool(fallback);
      }
      if (!uniquePool.length) return;

      if (!remainingIds.length) {
        remainingIds = shuffleIds(
          uniquePool.map((r) => r._uid),
          lastShownId,
          byId
        );
      }

      const nextId = remainingIds.shift();
      lastShownId = nextId;
      saveQueueState(remainingIds, lastShownId, uniquePool.length);

      currentReview = byId.get(nextId) || uniquePool[0];
      currentTiming = getCycleTiming(currentReview);
      lastBubbleMode = 'none';
      applyReviewToCard(currentReview);
    }

    function applyReviewToCard(rev) {
      if (!rev) return;
      const isGoogle = rev.source === 'google';
      const lang = (window.PPO_GET_LANG && window.PPO_GET_LANG()) || 'en';
      const recWord = (window.PPO_T && window.PPO_T('rv_recommends')) || (lang === 'es' ? 'Recomienda' : 'Recommends');

      starsEl.innerHTML = buildStarIcons(rev.stars || 5);
      sourceEl.textContent = isGoogle ? `Google · ${rev.stars || 5}.0★` : `Facebook · ${recWord}`;
      sourceEl.className = isGoogle
        ? 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F2F5F9] border border-[#0a2540]/15 text-[11px] font-extrabold text-[#0a2540]'
        : 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#00d09c]/15 text-[11px] font-extrabold text-[#0a2540]';

      quoteEl.textContent = `“${rev.text}”`;
      const fullAuthor = rev.author || (isGoogle ? 'Google Shopper' : 'Facebook Shopper');
      authorEl.textContent = fullAuthor;
      dateEl.textContent = formatShortDate(rev.createdAt);
      linkEl.href = rev.url || 'https://www.facebook.com/profile.php?id=61581888696342&sk=reviews';

      const firstName = extractFirstName(fullAuthor);
      currentThanksLine = formatThanksLine(firstName);
    }

    function setBubbleContent(mode) {
      if (lastBubbleMode === mode) return;
      lastBubbleMode = mode;

      if (mode === 'ownerReply') {
        bubbleTextEl.textContent = currentTiming.replyText;
        bubbleTextEl.className = 'text-xs sm:text-sm font-bold text-[#0a2540] leading-relaxed whitespace-pre-line';
        if (bubbleCardEl) {
          bubbleCardEl.className = 'rv-bubble-card is-full-reply';
          bubbleCardEl.style.backgroundColor = '#FFFFFF';
        }
        if (bubbleTailEl) bubbleTailEl.style.backgroundColor = '#FFFFFF';
      } else if (mode === 'aww') {
        bubbleTextEl.textContent = (window.PPO_T && window.PPO_T('rv_stage_aww')) || 'AWWW!';
        bubbleTextEl.className = 'font-display text-base sm:text-lg text-[#0a2540] tracking-tight';
        if (bubbleCardEl) {
          bubbleCardEl.className = 'rv-bubble-card is-short-shout';
          bubbleCardEl.style.backgroundColor = '#FFFFFF';
        }
        if (bubbleTailEl) bubbleTailEl.style.backgroundColor = '#FFFFFF';
      } else if (mode === 'thanks') {
        bubbleTextEl.textContent = currentThanksLine;
        bubbleTextEl.className = 'font-display text-base sm:text-lg text-[#0a2540] tracking-tight';
        if (bubbleCardEl) {
          bubbleCardEl.className = 'rv-bubble-card is-short-shout';
          bubbleCardEl.style.backgroundColor = '#ffde59';
        }
        if (bubbleTailEl) bubbleTailEl.style.backgroundColor = '#ffde59';
      }
    }

    function renderFrame(ms) {
      const timing = currentTiming;
      const cycleEnd = timing.cycleEnd;
      const t = Math.max(0, Math.min(cycleEnd, ms));
      const isWideStage = window.innerWidth >= 900;

      // 1. Featured Review Card: Horizontal 3D Tilt Facing the Mascot Directly!
      if (!currentReview) {
        cardEl.style.opacity = '0';
      } else {
        let cardScale = 1;
        let cardOpacity = 1;
        let cardY = 0;
        if (t < T_SLIP_ON_DONE) {
          const u = clamp01(t / T_SLIP_ON_DONE);
          const s = easeOutBack(u);
          cardScale = lerp(0.88, 1, s);
          cardOpacity = clamp01(u * 1.7);
          cardY = lerp(10, 0, easeInOutCubic(u));
        } else if (t > timing.kissHold) {
          const u = clamp01((t - timing.kissHold) / (cycleEnd - timing.kissHold));
          cardScale = lerp(1, 0.96, u);
          cardOpacity = lerp(1, 0, u);
          cardY = lerp(0, -5, u);
        }
        cardEl.style.opacity = cardOpacity.toFixed(3);
        // Cocked horizontally around Y-axis (-16deg) so the card face angles directly toward the mascot!
        const tiltTransform = isWideStage ? 'rotateY(-16deg) rotateZ(-0.6deg) ' : '';
        cardEl.style.transform = `${tiltTransform}translateY(${cardY.toFixed(1)}px) scale(${cardScale.toFixed(3)})`;
      }

      // 2. Mascot Glasses State, Direct Left-to-Right Magnified Reading (4.0s), Look Back at Us, & Kiss!
      const glassesOnFace = t >= T_GLASSES_LOCK_ON && t < T_GLASSES_LOCK_OFF;
      let leanDeg = 0;
      let hopY = 0;
      // Normal eyes straight-at-viewer offset (-4.8 centers pupils squarely looking directly back at US!)
      let normalPupilDx = -4.8;
      let normalPupilDy = -2.2;
      // Magnified reading eyes offset (+14.0 = screen LEFT edge of lens -> -14.0 = screen RIGHT edge of lens!)
      let magReadDx = 0;
      let magReadDy = 0;
      let showTouchedBrows = false;
      let blushAlpha = 0;
      let winkEye = false;
      let mouthMode = 'beam';
      let chestHeartScale = 0;

      if (t < T_SLIP_ON_DONE) {
        // Slipping on black reading glasses & turning toward the tilted review card
        const u = easeInOutCubic(clamp01(t / T_SLIP_ON_DONE));
        leanDeg = lerp(0, isWideStage ? 4.2 : 2.2, u);
        magReadDx = -14.0;
        magReadDy = -6.0;
        normalPupilDx = lerp(-4.8, -11.0, u);
      } else if (t <= T_READ_END) {
        // EXACT 4.0 SECONDS OF MAGNIFIED READING (Mascot's Left-to-Right across the card facing him!)
        const scanU = clamp01((t - T_SLIP_ON_DONE) / T_READ_DURATION);
        const totalLines = 3;
        const lineFloat = scanU * totalLines;
        const lineIdx = Math.min(totalLines - 1, Math.floor(lineFloat));
        const lineFrac = lineFloat - lineIdx;

        // First 86% of each line = steady Left-to-Right reading sweep from mascot's perspective; final 14% = crisp line return!
        let sweepProgress = 0;
        let nextLineBlend = 0;
        if (lineIdx < totalLines - 1 && lineFrac > 0.86) {
          const retU = easeInOutCubic((lineFrac - 0.86) / 0.14);
          sweepProgress = lerp(1, 0, retU);
          nextLineBlend = retU;
        } else {
          const readSpan = lineIdx < totalLines - 1 ? 0.86 : 1.0;
          sweepProgress = clamp01(lineFrac / readSpan);
        }

        // Reversed direction: starts aimed directly at the review card (-14.5) and reads across to (+9.5), then snaps back to (-14.5)!
        magReadDx = lerp(-14.5, 9.5, sweepProgress);
        const curLineY = lerp(-6.5, 6.5, (lineIdx + nextLineBlend) / (totalLines - 1));
        magReadDy = curLineY;

        leanDeg = (isWideStage ? 4.4 : 2.2) - sweepProgress * 1.6;
        hopY = Math.sin(scanU * Math.PI * 3) * 1.1;
        mouthMode = 'beam';
      } else if (t <= T_TAKE_OFF_DONE) {
        // End of 4s reading: takes off black reading glasses & turns upright to look directly back at US!
        const u = easeInOutCubic(clamp01((t - T_READ_END) / (T_TAKE_OFF_DONE - T_READ_END)));
        leanDeg = lerp(isWideStage ? 4.2 : 2.2, 0, u);
        hopY = -Math.sin(u * Math.PI) * 2.5;
        // Look straight out at viewer (-4.8, -2.2 = dead center of both eye sockets!)
        normalPupilDx = -4.8;
        normalPupilDy = -2.2;
        blushAlpha = u * 0.65;
      } else if (timing.hasReply) {
        // HAS WRITTEN OWNER RESPONSE: Looks at us while response bubble shows to his right, then blows kiss with hearts!
        if (t < timing.kissTouch - 220) {
          // Looking directly back at us as response bubble pops in
          leanDeg = 0;
          normalPupilDx = -4.8;
          normalPupilDy = -2.2;
          blushAlpha = 0.75;
          mouthMode = 'beam';
        } else if (t <= timing.kissTouch) {
          // Brings kissing hand to puckered lips
          const ku = easeInOutCubic(clamp01((t - (timing.kissTouch - 220)) / 220));
          leanDeg = lerp(0, isWideStage ? 4.8 : 2.5, ku);
          hopY = lerp(0, -2.5, ku);
          normalPupilDx = -4.8;
          normalPupilDy = -2.0;
          winkEye = ku > 0.45;
          blushAlpha = 0.95;
          mouthMode = 'kiss';
        } else {
          // Blows kiss with hearts, then beams directly back at us while holding glasses!
          const sinceKiss = t - timing.kissTouch;
          const blowU = clamp01(sinceKiss / 520);
          const returnToUs = clamp01((sinceKiss - 900) / 500);
          leanDeg = lerp(isWideStage ? 4.8 : 2.5, 0, easeInOutCubic(returnToUs));
          hopY = Math.sin(sinceKiss * 0.007) * 1.4;
          normalPupilDx = -4.8;
          normalPupilDy = -2.2;
          winkEye = sinceKiss < 1050;
          blushAlpha = 0.85;
          mouthMode = blowU < 0.65 ? 'kiss' : 'beam';
        }
      } else {
        // NO WRITTEN RESPONSE FALLBACK: Keep "AWWW!" -> "Thank you, X!" + kiss with hearts!
        if (t <= timing.awwEnd) {
          const heartU = clamp01((t - T_TAKE_OFF_DONE) / (timing.awwEnd - T_TAKE_OFF_DONE));
          const settle = easeOutBack(Math.min(1, heartU * 2.2));
          leanDeg = lerp(0, -4.0, clamp01(heartU * 2.5));
          hopY = -Math.sin(clamp01(heartU * 2.2) * Math.PI) * 5.0;
          normalPupilDx = -4.8;
          normalPupilDy = -2.2;
          showTouchedBrows = true;
          blushAlpha = 1;
          mouthMode = 'aww';
          chestHeartScale = settle * (1 + Math.sin(heartU * Math.PI * 4) * 0.1);
        } else if (t <= timing.kissTouch) {
          const ku = easeInOutCubic(clamp01((t - timing.awwEnd) / (timing.kissTouch - timing.awwEnd)));
          leanDeg = lerp(-4.0, isWideStage ? 5.2 : 2.8, ku);
          hopY = lerp(0, -2.5, ku);
          normalPupilDx = -4.8;
          normalPupilDy = -2.0;
          winkEye = ku > 0.45;
          blushAlpha = 1;
          mouthMode = 'kiss';
        } else {
          const sinceKiss = t - timing.kissTouch;
          const returnToUs = clamp01((sinceKiss - 900) / 500);
          leanDeg = lerp(isWideStage ? 5.2 : 2.8, 0, easeInOutCubic(returnToUs));
          hopY = Math.sin(sinceKiss * 0.008) * 1.4;
          normalPupilDx = -4.8;
          normalPupilDy = -2.2;
          winkEye = sinceKiss < 1100;
          blushAlpha = 0.9;
          mouthMode = sinceKiss < 380 ? 'kiss' : 'beam';
        }
      }

      // Apply Torso Pivot Transform
      const pivotX = COIN_X;
      const pivotY = HUB_Y - 18;
      torsoPivotEl.setAttribute(
        'transform',
        `translate(0, ${hopY.toFixed(2)}) rotate(${leanDeg.toFixed(2)} ${pivotX} ${pivotY})`
      );

      // Toggle Worn Black Reading Glasses (with Magnified Eyes!) vs Normal Eyes
      if (glassesOnFace) {
        wornGlassesGroupEl.setAttribute('opacity', '1');
        normalEyesGroupEl.setAttribute('opacity', '0');
        const magTransform = `translate(${magReadDx.toFixed(2)}, ${magReadDy.toFixed(2)})`;
        magPupil1El.setAttribute('transform', magTransform);
        magPupil2El.setAttribute('transform', magTransform);
      } else {
        wornGlassesGroupEl.setAttribute('opacity', '0');
        normalEyesGroupEl.setAttribute('opacity', '1');
        if (winkEye) {
          eyeRightOpenEl.setAttribute('opacity', '0');
          eyeRightWinkEl.setAttribute('opacity', '1');
        } else {
          eyeRightOpenEl.setAttribute('opacity', '1');
          eyeRightWinkEl.setAttribute('opacity', '0');
        }
        const normTransform = `translate(${normalPupilDx.toFixed(2)}, ${normalPupilDy.toFixed(2)})`;
        pupilLeftEl.setAttribute('transform', normTransform);
        pupilRightEl.setAttribute('transform', normTransform);
      }

      browsNormalEl.setAttribute('opacity', showTouchedBrows ? '0' : '1');
      browsTouchedEl.setAttribute('opacity', showTouchedBrows ? '1' : '0');
      blushEl.setAttribute('opacity', blushAlpha.toFixed(2));

      mouthAwwEl.setAttribute('opacity', mouthMode === 'aww' ? '1' : '0');
      mouthKissEl.setAttribute('opacity', mouthMode === 'kiss' ? '1' : '0');
      mouthBeamEl.setAttribute('opacity', mouthMode === 'beam' ? '1' : '0');

      if (chestHeartScale > 0.02) {
        chestHeartEl.setAttribute('opacity', '1');
        chestHeartEl.setAttribute('transform', `translate(1146, 602) scale(${chestHeartScale.toFixed(3)})`);
      } else {
        chestHeartEl.setAttribute('opacity', '0');
      }

      // 3. Articulated Hands:
      // Left-side glove holds the large-rimmed black reading glasses when off face, slips them ON at start/end, and takes them OFF at 4.0s!
      // Right-side glove blows the kiss with hearts to the reviewer's name!
      const shL = mapMirroredMascotPoint(1216, 560, leanDeg, hopY);
      const shR = mapMirroredMascotPoint(1084, 564, leanDeg, hopY);
      const templePt = mapMirroredMascotPoint(1206, 466, leanDeg, hopY);
      const heartPt = mapMirroredMascotPoint(1144, 602, leanDeg, hopY);
      const lipsPt = mapMirroredMascotPoint(1124, 540, leanDeg, hopY);

      const holdGlassesPoseL = { x: shL.x - 24, y: shL.y + 18, cx: shL.x - 24, cy: shL.y + 4, ang: 48, mode: 'rest' };
      const freeRestPoseL = { x: shL.x - 22, y: shL.y + 26, cx: shL.x - 20, cy: shL.y + 10, ang: 112, mode: 'rest' };
      const faceBridgePoseL = { x: templePt.x - 4, y: templePt.y + 4, cx: shL.x - 28, cy: templePt.y + 26, ang: -24, mode: 'rest' };

      const restR = { x: shR.x + 22, y: shR.y + 26, cx: shR.x + 20, cy: shR.y + 10, ang: 65, mode: 'rest' };
      const claspR = { x: heartPt.x + 8, y: heartPt.y - 2, cx: shR.x + 22, cy: shR.y - 4, ang: -168, mode: 'open' };
      const kissTouchR = { x: lipsPt.x + 8, y: lipsPt.y + 2, cx: shR.x + 26, cy: shR.y - 14, ang: -142, mode: 'open' };
      const kissBlowR = isWideStage
        ? { x: shR.x + 48, y: lipsPt.y - 3, cx: shR.x + 28, cy: lipsPt.y + 16, ang: -10, mode: 'open' }
        : { x: shR.x + 34, y: shR.y + 14, cx: shR.x + 24, cy: shR.y - 4, ang: 28, mode: 'open' };

      let armL = holdGlassesPoseL;
      let handHasGlasses = !glassesOnFace;

      if (t < T_GLASSES_LOCK_ON) {
        // Lifting glasses onto eyes as new review pops up
        const u = easeInOutCubic(clamp01(t / T_GLASSES_LOCK_ON));
        armL = {
          x: lerp(holdGlassesPoseL.x, faceBridgePoseL.x, u),
          y: lerp(holdGlassesPoseL.y, faceBridgePoseL.y, u),
          cx: lerp(holdGlassesPoseL.cx, faceBridgePoseL.cx, u),
          cy: lerp(holdGlassesPoseL.cy, faceBridgePoseL.cy, u),
          ang: lerp(holdGlassesPoseL.ang, faceBridgePoseL.ang, u),
          mode: 'rest'
        };
      } else if (t < T_SLIP_ON_DONE + 160) {
        // Lowering empty hand after slipping glasses on
        const u = easeInOutCubic(clamp01((t - T_GLASSES_LOCK_ON) / (T_SLIP_ON_DONE + 160 - T_GLASSES_LOCK_ON)));
        armL = {
          x: lerp(faceBridgePoseL.x, freeRestPoseL.x, u),
          y: lerp(faceBridgePoseL.y, freeRestPoseL.y, u),
          cx: lerp(faceBridgePoseL.cx, freeRestPoseL.cx, u),
          cy: lerp(faceBridgePoseL.cy, freeRestPoseL.cy, u),
          ang: lerp(faceBridgePoseL.ang, freeRestPoseL.ang, u),
          mode: 'rest'
        };
      } else if (t <= T_READ_END) {
        // Resting comfortably while reading through worn glasses
        const bob = Math.sin(t * 0.004) * 1.8;
        armL = { ...freeRestPoseL, y: freeRestPoseL.y + bob };
      } else if (t < T_GLASSES_LOCK_OFF) {
        // Reaching up at end of 4s read to take glasses off
        const u = easeInOutCubic(clamp01((t - T_READ_END) / (T_GLASSES_LOCK_OFF - T_READ_END)));
        armL = {
          x: lerp(freeRestPoseL.x, faceBridgePoseL.x, u),
          y: lerp(freeRestPoseL.y, faceBridgePoseL.y, u),
          cx: lerp(freeRestPoseL.cx, faceBridgePoseL.cx, u),
          cy: lerp(freeRestPoseL.cy, faceBridgePoseL.cy, u),
          ang: lerp(freeRestPoseL.ang, faceBridgePoseL.ang, u),
          mode: 'rest'
        };
      } else if (t <= T_TAKE_OFF_DONE) {
        // Lowering hand holding the black reading glasses to his side
        const u = easeInOutCubic(clamp01((t - T_GLASSES_LOCK_OFF) / (T_TAKE_OFF_DONE - T_GLASSES_LOCK_OFF)));
        armL = {
          x: lerp(faceBridgePoseL.x, holdGlassesPoseL.x, u),
          y: lerp(faceBridgePoseL.y, holdGlassesPoseL.y, u),
          cx: lerp(faceBridgePoseL.cx, holdGlassesPoseL.cx, u),
          cy: lerp(faceBridgePoseL.cy, holdGlassesPoseL.cy, u),
          ang: lerp(faceBridgePoseL.ang, holdGlassesPoseL.ang, u),
          mode: 'rest'
        };
      } else if (t > timing.kissHold) {
        // Putting glasses back on as next review comes up!
        const u = easeInOutCubic(clamp01((t - timing.kissHold) / (cycleEnd - timing.kissHold)));
        armL = {
          x: lerp(holdGlassesPoseL.x, faceBridgePoseL.x, u * 0.55),
          y: lerp(holdGlassesPoseL.y, faceBridgePoseL.y, u * 0.55),
          cx: lerp(holdGlassesPoseL.cx, faceBridgePoseL.cx, u * 0.55),
          cy: lerp(holdGlassesPoseL.cy, faceBridgePoseL.cy, u * 0.55),
          ang: lerp(holdGlassesPoseL.ang, faceBridgePoseL.ang, u * 0.55),
          mode: 'rest'
        };
      } else {
        // Holding stylish black reading glasses steadily in hand while showing response & blowing kiss
        const bob = Math.sin(t * 0.004) * 1.4;
        armL = { ...holdGlassesPoseL, y: holdGlassesPoseL.y + bob };
      }

      // Right-side arm: rest during read, then blows kiss with hearts!
      let armR = restR;
      if (t <= T_TAKE_OFF_DONE) {
        const bob = Math.sin(t * 0.004) * 1.8;
        armR = { ...restR, y: restR.y - bob };
      } else if (!timing.hasReply && t <= timing.awwEnd) {
        const u = easeOutBack(clamp01((t - T_TAKE_OFF_DONE) / 360));
        armR = {
          x: lerp(restR.x, claspR.x, u),
          y: lerp(restR.y, claspR.y, u),
          cx: lerp(restR.cx, claspR.cx, u),
          cy: lerp(restR.cy, claspR.cy, u),
          ang: lerp(restR.ang, claspR.ang, u),
          mode: u > 0.35 ? 'open' : 'rest'
        };
      } else if (t < timing.kissTouch - 240) {
        armR = restR;
      } else if (t <= timing.kissTouch) {
        const fromPose = timing.hasReply ? restR : claspR;
        const span = timing.hasReply ? 240 : timing.kissTouch - timing.awwEnd;
        const startT = timing.hasReply ? timing.kissTouch - 240 : timing.awwEnd;
        const u = easeInOutCubic(clamp01((t - startT) / Math.max(1, span)));
        armR = {
          x: lerp(fromPose.x, kissTouchR.x, u),
          y: lerp(fromPose.y, kissTouchR.y, u),
          cx: lerp(fromPose.cx, kissTouchR.cx, u),
          cy: lerp(fromPose.cy, kissTouchR.cy, u),
          ang: lerp(fromPose.ang, kissTouchR.ang, u),
          mode: 'open'
        };
      } else {
        const u = easeOutBack(clamp01((t - timing.kissTouch) / 400));
        const settleBack = clamp01((t - (timing.kissTouch + 1350)) / 500);
        const blownPose = {
          x: lerp(kissTouchR.x, kissBlowR.x, u),
          y: lerp(kissTouchR.y, kissBlowR.y, u),
          cx: lerp(kissTouchR.cx, kissBlowR.cx, u),
          cy: lerp(kissTouchR.cy, kissBlowR.cy, u),
          ang: lerp(-35, kissBlowR.ang, u),
          mode: 'open'
        };
        if (settleBack > 0) {
          const su = easeInOutCubic(settleBack);
          armR = {
            x: lerp(blownPose.x, restR.x, su),
            y: lerp(blownPose.y, restR.y, su),
            cx: lerp(blownPose.cx, restR.cx, su),
            cy: lerp(blownPose.cy, restR.cy, su),
            ang: lerp(blownPose.ang, restR.ang, su),
            mode: su > 0.7 ? 'rest' : 'open'
          };
        } else {
          armR = blownPose;
        }
      }

      leftArmEl.innerHTML = renderGloveArm(
        shL.x,
        shL.y,
        armL.cx,
        armL.cy,
        armL.x,
        armL.y,
        armL.ang,
        armL.mode,
        handHasGlasses
      );
      rightArmEl.innerHTML = renderGloveArm(shR.x, shR.y, armR.cx, armR.cy, armR.x, armR.y, armR.ang, armR.mode, false);

      kissAnchorEl.setAttribute('cx', (armR.x + 12).toFixed(1));
      kissAnchorEl.setAttribute('cy', armR.y.toFixed(1));

      // 4. Speech Bubble in the Dedicated New Space to the Mascot's Right (Viewer's Left!)
      if (!currentReview || t < T_TAKE_OFF_DONE) {
        bubbleEl.style.opacity = '0';
        bubbleEl.style.transform = 'scale(0.84)';
      } else if (timing.hasReply) {
        setBubbleContent('ownerReply');
        if (t <= timing.kissHold) {
          const popU = clamp01((t - T_TAKE_OFF_DONE) / 320);
          const s = easeOutBack(popU);
          bubbleEl.style.opacity = clamp01(popU * 2.1).toFixed(3);
          bubbleEl.style.transform = `scale(${s.toFixed(3)})`;
        } else {
          const outU = clamp01((t - timing.kissHold) / (cycleEnd - timing.kissHold));
          bubbleEl.style.opacity = (1 - outU).toFixed(3);
          bubbleEl.style.transform = `scale(${lerp(1, 0.88, outU).toFixed(3)})`;
        }
      } else {
        // Fallback when no written owner response exists: "AWWW!" -> "Thank you, X!"
        const awwOutStart = timing.awwEnd - 150;
        if (t <= timing.awwEnd) {
          setBubbleContent('aww');
          if (t <= awwOutStart) {
            const popU = clamp01((t - T_TAKE_OFF_DONE) / 280);
            const s = easeOutBack(popU);
            bubbleEl.style.opacity = clamp01(popU * 2.2).toFixed(3);
            bubbleEl.style.transform = `scale(${s.toFixed(3)})`;
          } else {
            const outU = clamp01((t - awwOutStart) / (timing.awwEnd - awwOutStart));
            bubbleEl.style.opacity = (1 - outU).toFixed(3);
            bubbleEl.style.transform = `scale(${lerp(1, 0.8, outU).toFixed(3)})`;
          }
        } else if (t >= timing.awwEnd + 110 && t <= timing.kissHold) {
          setBubbleContent('thanks');
          const popU = clamp01((t - (timing.awwEnd + 110)) / 300);
          const s = easeOutBack(popU);
          bubbleEl.style.opacity = clamp01(popU * 2).toFixed(3);
          bubbleEl.style.transform = `scale(${s.toFixed(3)})`;
        } else if (t > timing.kissHold) {
          setBubbleContent('thanks');
          const outU = clamp01((t - timing.kissHold) / (cycleEnd - timing.kissHold));
          bubbleEl.style.opacity = (1 - outU).toFixed(3);
          bubbleEl.style.transform = `scale(${lerp(1, 0.85, outU).toFixed(3)})`;
        } else {
          bubbleEl.style.opacity = '0';
          bubbleEl.style.transform = 'scale(0.84)';
        }
      }

      // 5. Flying Kiss Hearts From Mascot Hand -> Reviewer's Name Badge!
      let anyHeartLanded = false;
      if (currentReview && t >= timing.kissTouch && t <= timing.kissTouch + 780 + HEART_FLIGHT_MS + 120) {
        const stageRect = stageEl.getBoundingClientRect();
        const originRect = kissAnchorEl.getBoundingClientRect();
        const targetRect = nameTargetEl.getBoundingClientRect();

        if (stageRect.width > 0 && targetRect.width > 0) {
          const sx = originRect.left - stageRect.left;
          const sy = originRect.top - stageRect.top;
          const tx = targetRect.right - stageRect.left - 14;
          const ty = targetRect.top - stageRect.top + targetRect.height * 0.42;

          let heartsMarkup = '';
          for (let i = 0; i < HEART_LAUNCHES.length; i++) {
            const h = HEART_LAUNCHES[i];
            const localMs = t - (timing.kissTouch + h.delay);
            if (localMs >= HEART_FLIGHT_MS) anyHeartLanded = true;
            if (localMs < 0 || localMs > HEART_FLIGHT_MS) continue;

            const u = clamp01(localMs / HEART_FLIGHT_MS);
            const eu = easeInOutCubic(u);
            const midX = (sx + tx) * 0.5;
            const midY = Math.min(sy, ty) - 38 + h.arc;

            const oneMinus = 1 - eu;
            const hx = oneMinus * oneMinus * sx + 2 * oneMinus * eu * midX + eu * eu * tx;
            const hy = oneMinus * oneMinus * sy + 2 * oneMinus * eu * midY + eu * eu * ty;

            const popScale =
              u < 0.18
                ? easeOutBack(u / 0.18) * h.size
                : u > 0.82
                  ? lerp(h.size, h.size * 0.45, (u - 0.82) / 0.18)
                  : h.size;
            const alpha = u > 0.84 ? 1 - (u - 0.84) / 0.16 : 1;
            const rot = h.spin + Math.sin(u * Math.PI * 3) * 12;

            heartsMarkup += `
              <g transform="translate(${hx.toFixed(1)}, ${hy.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${popScale.toFixed(2)})" opacity="${alpha.toFixed(2)}">
                <path d="M0,10 C-14,1 -19,-9 -10,-15 C-4,-19 0,-13 0,-9 C0,-13 4,-19 10,-15 C19,-9 14,1 0,10 Z" fill="${h.color}" stroke="#0a2540" stroke-width="2.4" stroke-linejoin="round" />
                <circle cx="-5" cy="-10" r="1.8" fill="#ffffff" opacity="0.8" />
              </g>
            `;
          }
          heartsSvgEl.innerHTML = heartsMarkup;
        }
      } else {
        if (heartsSvgEl.innerHTML !== '') heartsSvgEl.innerHTML = '';
      }

      if (anyHeartLanded && t <= timing.kissHold) {
        nameTargetEl.style.backgroundColor = 'rgba(255, 222, 89, 0.38)';
        nameTargetEl.style.borderColor = '#ff1fa9';
        nameHeartEl.style.opacity = '1';
        nameHeartEl.style.transform = 'scale(1.15)';
      } else {
        nameTargetEl.style.backgroundColor = '';
        nameTargetEl.style.borderColor = 'transparent';
        nameHeartEl.style.opacity = '0';
        nameHeartEl.style.transform = 'scale(0.5)';
      }
    }

    function tick(ts) {
      if (prefersReduced || !inViewport || !started) {
        lastTs = null;
        rafId = null;
        return;
      }
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(64, ts - lastTs);
      lastTs = ts;
      cycleMs += dt;
      if (cycleMs >= currentTiming.cycleEnd) {
        cycleMs = 0;
        pickNextReview();
      }
      renderFrame(cycleMs);
      rafId = window.requestAnimationFrame(tick);
    }

    function startLoop() {
      if (!rafId && !prefersReduced && inViewport && started) {
        lastTs = null;
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function stopLoop() {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTs = null;
    }

    function bootWithItems(items) {
      if (started) return;
      started = true;
      syncPool(items);
      pickNextReview();
      cycleMs = prefersReduced ? 5800 : 0;
      renderFrame(cycleMs);
      startLoop();
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            inViewport = entry.isIntersecting;
            if (inViewport) startLoop();
            else stopLoop();
          });
        },
        { threshold: 0.05 }
      );
      io.observe(stageEl);
    }

    window.addEventListener('ppo:reviewsready', (ev) => {
      const liveItems = ev.detail?.items || [];
      if (!started && liveItems.length) {
        bootWithItems(liveItems);
      } else if (liveItems.length) {
        syncPool(liveItems);
        if (currentReview) {
          remainingIds = remainingIds.filter((id) => id !== currentReview._uid);
        }
      }
    });

    window.addEventListener('ppo:langchange', () => {
      lastBubbleMode = 'none';
      if (currentReview) applyReviewToCard(currentReview);
      renderFrame(cycleMs);
    });

    renderFrame(0);
    if (window.PPO_REVIEWS_LOADED && window.PPO_GET_REVIEWS) {
      bootWithItems(window.PPO_GET_REVIEWS());
    } else {
      setTimeout(() => {
        if (!started && window.PPO_GET_REVIEWS) {
          bootWithItems(window.PPO_GET_REVIEWS());
        }
      }, 900);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMascotReviewStage);
  } else {
    initMascotReviewStage();
  }
})();
