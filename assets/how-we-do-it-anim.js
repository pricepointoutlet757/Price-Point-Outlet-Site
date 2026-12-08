(function () {
  const STAGE_MOUNT_ID = 'howStep1Stage';
  const PLAY_BTN_ID = 'howStep1ToggleBtn';
  const REPLAY_BTN_ID = 'howStep1ReplayBtn';

  // Exact official mascot vector paths from /assets/logo.svg (armless L48 smooth outer contour + L50/L62 fills)
  const MASCOT_PATHS = {
    // Smooth outer navy silhouette from L48 with arms cleanly excised — zero top-left head notch or side bumps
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
    leftEyeSclera:
      'M1136.41,474.56l-.64-5.31c-2.11-8.04-10.67-17.6-17.97-8.39-5.78,7.28-5.43,21.99,1.01,28.97l4.15,3.35c-1.68.85-10.12-.13-11.13-1.02-.38-.33-2.87-5.66-3.23-6.6-4.41-11.32-4.56-35.99,10.32-39.62,15.07-3.68,19.95,17.65,17.49,28.62Z',
    leftSocketFull:
      'M1122.96,493.18 C1121.28,494.03 1112.84,493.05 1111.83,492.16 C1111.45,491.83 1108.96,486.50 1108.60,485.56 C1104.19,474.24 1104.04,449.57 1118.92,445.94 C1133.99,442.26 1138.87,463.59 1136.41,474.56 C1135.20,483.80 1130.20,491.80 1122.96,493.18 Z',
    leftEyeCatch:
      'M1128.5,464.32c6.49-1.95,6.23,8.39,0,6.52-3.2-.96-2.9-5.65,0-6.52Z',
    rightEyeDark:
      'M1189.71,496.8c2.45.25,4.73,1.06,6.91,2.15.86.43,4.4,2.27,2.15,2.47-.43.04-6.53-1.82-8.29-2.02-10.37-1.14-21.31.77-30.26,6.2.07-1.7,2.03-1.77,1.48-3.77-.1-.37-2.66-3.36-3.3-4.5-6.96-12.41-6.79-32.35,2.59-43.48,21.75-25.81,42.61.92,37.38,26.51-1.3,6.36-5.26,11.14-8.65,16.44Z',
    rightEyeSclera:
      'M1187.46,452.49c6.56,6.58,7.51,17.47,5.87,26.2l-1.44-7.09c-12.39-26.04-32.15,5.64-20.51,21.03l3.84,3.65c-3.36.47-6.4,1.83-9.52,3.07-8.56-11.12-9.94-28.52-2.29-40.48,4.98-7.78,16.32-14.13,24.04-6.38Z',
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

  // Physics & geometry constants (viewBox 0 0 1080 450)
  const FLOOR_Y = 352;
  const MASCOT_SCALE = 0.40;
  const COIN_CX = 1130.43;
  const COIN_CY = 751.26;
  const COIN_R = 67.80 * MASCOT_SCALE; // 27.12 px
  const COIN_HUB_Y = FLOOR_Y - COIN_R; // 324.88 px
  const REVOLUTIONS = 2; // Exact integer revolutions (-720 deg) so $ lands 100% upright
  const TRAVEL_DIST = REVOLUTIONS * 2 * Math.PI * COIN_R; // 340.80 px
  const END_X = 168;
  const START_X = END_X + TRAVEL_DIST; // 508.80 px (mascot visible right at open trailer threshold at t=0!)

  // Timeline (ms)
  const PULL_END = 3850;
  const TURN_MID = 4060;
  const TURN_END = 4320;
  const WIPE_END = 6050;
  const S1_ACT_END = 7200;

  // Pouring sweat emitter seeds during heavy pull
  const POUR_STREAMS = [
    { period: 520, phase: 0.0, vx: -26, vy: -34, g: 98, ox: 1126, oy: 404, r: 4.2 },
    { period: 580, phase: 0.33, vx: -38, vy: -24, g: 92, ox: 1106, oy: 426, r: 3.6 },
    { period: 490, phase: 0.66, vx: 22, vy: -36, g: 102, ox: 1188, oy: 402, r: 3.8 },
    { period: 640, phase: 0.18, vx: -18, vy: -42, g: 96, ox: 1148, oy: 392, r: 3.4 },
    { period: 550, phase: 0.52, vx: -32, vy: -16, g: 88, ox: 1098, oy: 452, r: 3.9 },
    { period: 610, phase: 0.81, vx: 28, vy: -26, g: 95, ox: 1204, oy: 418, r: 3.3 }
  ];

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function getLang() {
    const htmlLang = (document.documentElement.lang || 'en').toLowerCase();
    return htmlLang.startsWith('es') ? 'es' : 'en';
  }

  const LABELS = {
    en: { pause: 'Pause', play: 'Play' },
    es: { pause: 'Pausar', play: 'Reproducir' }
  };

  function buildWalmartSpark(cx, cy, rOuter, rInner) {
    let rays = '';
    for (let i = 0; i < 6; i++) {
      const deg = -90 + i * 60;
      rays += `<rect x="${(cx - 2.3).toFixed(1)}" y="${(cy - rOuter).toFixed(1)}" width="4.6" height="${(rOuter - rInner).toFixed(1)}" rx="2.3" fill="#FFC220" transform="rotate(${deg} ${cx} ${cy})" />`;
    }
    return rays;
  }

  function buildWheel(cx, cy, r) {
    return `
      <g>
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="#1E293B" stroke="#0a2540" stroke-width="2.5" />
        <circle cx="${cx}" cy="${cy}" r="${(r * 0.56).toFixed(1)}" fill="#CBD5E1" stroke="#0a2540" stroke-width="1.8" />
        <circle cx="${cx}" cy="${cy}" r="${(r * 0.22).toFixed(1)}" fill="#475569" />
      </g>
    `;
  }

  function buildBackgroundGaylord(x, boxColorA, boxColorB, boxColorC) {
    // Abstract muted Gaylord of products lining the back warehouse wall for depth & high contrast with foreground mascot
    return `
      <g transform="translate(${x}, 0)">
        <!-- Abstract product silhouettes peeking above Gaylord rim -->
        <rect x="12" y="226" width="26" height="22" rx="2.5" fill="${boxColorA}" opacity="0.52" transform="rotate(-4 25 237)" />
        <rect x="38" y="221" width="28" height="26" rx="2.5" fill="${boxColorB}" opacity="0.52" transform="rotate(3 52 234)" />
        <rect x="66" y="227" width="24" height="20" rx="2.5" fill="${boxColorC}" opacity="0.52" transform="rotate(5 78 237)" />
        <!-- Muted Background Gaylord Body -->
        <rect x="6" y="242" width="92" height="100" rx="2.5" fill="#3B536E" stroke="#526D8A" stroke-width="1.5" />
        <line x1="6" y1="249" x2="98" y2="249" stroke="#293E56" stroke-width="2" />
        <!-- Strapping & shipping patch silhouette -->
        <rect x="24" y="242" width="3" height="100" fill="#6482A1" opacity="0.45" />
        <rect x="77" y="242" width="3" height="100" fill="#6482A1" opacity="0.45" />
        <rect x="36" y="268" width="32" height="20" rx="2" fill="#526D8A" opacity="0.55" />
        <!-- Muted Wooden Pallet Base -->
        <rect x="2" y="342" width="100" height="4" rx="1" fill="#475E78" />
        <rect x="2" y="348" width="100" height="4" rx="1" fill="#334960" />
      </g>
    `;
  }

  function buildStageSVG() {
    return `
      <svg id="s1DockSvg" viewBox="0 0 1080 450" aria-hidden="true" class="w-full h-auto block select-none">
        <defs>
          <linearGradient id="s1SkyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#CFE4FF" />
            <stop offset="100%" stop-color="#EBF3FF" />
          </linearGradient>
          <linearGradient id="s1WarehouseWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#14263B" />
            <stop offset="100%" stop-color="#213954" />
          </linearGradient>
          <linearGradient id="s1CardboardFront" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#DDA96B" />
            <stop offset="100%" stop-color="#BC8446" />
          </linearGradient>
          <linearGradient id="s1CardboardSide" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#A36E35" />
            <stop offset="100%" stop-color="#8A5926" />
          </linearGradient>
          <linearGradient id="s1TrailerWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFFFFF" />
            <stop offset="88%" stop-color="#F8FAFC" />
            <stop offset="100%" stop-color="#E2E8F0" />
          </linearGradient>
          <clipPath id="s1DockOpeningClip">
            <rect x="0" y="0" width="560" height="450" />
          </clipPath>
          <clipPath id="s1TorsoClip">
            <path d="${MASCOT_PATHS.torsoFill}" />
          </clipPath>
        </defs>

        <!-- 1. Outdoor Daylight Sky & Asphalt Right Half (High contrast with dark interior warehouse) -->
        <rect x="530" y="0" width="550" height="404" fill="url(#s1SkyGrad)" />
        <g fill="#FFFFFF" opacity="0.82">
          <ellipse cx="690" cy="44" rx="46" ry="14" />
          <ellipse cx="718" cy="40" rx="32" ry="16" />
          <ellipse cx="920" cy="52" rx="52" ry="13" />
        </g>
        <rect x="0" y="398" width="1080" height="52" fill="#1E293B" />
        <line x1="560" y1="415" x2="1068" y2="415" stroke="#ffde59" stroke-width="2" stroke-dasharray="18 14" opacity="0.65" />

        <!-- 2. High-Contrast Deep Slate-Navy Warehouse Interior (Left Half: x=0..552) -->
        <rect x="0" y="0" width="552" height="352" fill="url(#s1WarehouseWall)" />

        <!-- Subtle Industrial Skylight Beams -->
        <polygon points="90,28 165,28 210,352 45,352" fill="#FFFFFF" opacity="0.035" />
        <polygon points="315,28 390,28 435,352 270,352" fill="#FFFFFF" opacity="0.035" />

        <!-- Warehouse Ceiling Steel Truss -->
        <rect x="0" y="0" width="552" height="28" fill="#091626" />
        <g stroke="#294566" stroke-width="2" opacity="0.8">
          <line x1="20" y1="26" x2="90" y2="4" />
          <line x1="90" y1="4" x2="160" y2="26" />
          <line x1="160" y1="26" x2="230" y2="4" />
          <line x1="230" y1="4" x2="300" y2="26" />
          <line x1="300" y1="26" x2="370" y2="4" />
          <line x1="370" y1="4" x2="440" y2="26" />
          <line x1="440" y1="26" x2="510" y2="4" />
        </g>
        <!-- Subtle Structural Wall Girts -->
        <g stroke="#2D4A6A" stroke-width="1" opacity="0.55">
          <line x1="0" y1="104" x2="540" y2="104" />
          <line x1="0" y1="176" x2="540" y2="176" />
        </g>

        <!-- Abstract Gaylords of Products Already Lining the Back Warehouse Wall -->
        <g opacity="0.62">
          ${buildBackgroundGaylord(16, '#38BDF8', '#FB7185', '#FBBF24')}
          ${buildBackgroundGaylord(142, '#34D399', '#60A5FA', '#F472B6')}
          ${buildBackgroundGaylord(268, '#FBBF24', '#38BDF8', '#A78BFA')}
          ${buildBackgroundGaylord(394, '#FB7185', '#34D399', '#60A5FA')}
        </g>

        <!-- Concrete Dock Foundation Wall & Slab -->
        <rect x="0" y="352" width="556" height="52" fill="#94A3B8" stroke="#0a2540" stroke-width="2.5" />
        <rect x="0" y="352" width="556" height="8" fill="#ffde59" stroke="#0a2540" stroke-width="1.8" />
        <!-- Rubber Dock Bumper -->
        <rect x="548" y="355" width="11" height="34" rx="2" fill="#0F172A" stroke="#0a2540" stroke-width="2" />

        <!-- Open Dock Portal & Dark Semi-Trailer Interior Pocket -->
        <rect x="536" y="76" width="34" height="276" fill="#061220" />
        <!-- Overhead Rolled-Up Steel Dock Door -->
        <rect x="526" y="54" width="32" height="30" rx="4" fill="#94A3B8" stroke="#0a2540" stroke-width="2.5" />
        <line x1="529" y1="62" x2="555" y2="62" stroke="#0a2540" stroke-width="1.5" />
        <line x1="529" y1="69" x2="555" y2="69" stroke="#0a2540" stroke-width="1.5" />
        <line x1="529" y1="76" x2="555" y2="76" stroke="#0a2540" stroke-width="1.5" />
        <rect x="546" y="76" width="12" height="276" fill="#0F172A" stroke="#0a2540" stroke-width="2" />
        <rect x="532" y="76" width="6" height="276" fill="#ffde59" stroke="#0a2540" stroke-width="1.5" />

        <!-- 3. Clipped Moving Rig: Emerges Out of the Open Back of the Semi-Truck (x <= 560) -->
        <g clip-path="url(#s1DockOpeningClip)">
          <!-- Steel Dock Leveler Plate -->
          <polygon points="518,352 562,350 562,354 518,354" fill="#64748B" stroke="#0a2540" stroke-width="1.8" />

          <g id="s1MovingRig" transform="translate(142, 0)">
            <!-- Ground Contact Shadows -->
            <ellipse cx="0" cy="353" rx="32" ry="4.8" fill="#091626" opacity="0.38" />
            <ellipse cx="195" cy="353" rx="92" ry="5.2" fill="#091626" opacity="0.34" />

            <!-- A. Wooden Pallet + 5-Foot Cardboard Gaylord Box ("Overstock Liquidation") -->
            <g id="s1GaylordLoad">
              <!-- Overflowing Big-Box Retail Cartons Peeking Above Gaylord Rim -->
              <g>
                <rect x="134" y="170" width="44" height="38" rx="3" fill="#0071CE" stroke="#0a2540" stroke-width="2.2" transform="rotate(-5 156 189)" />
                <rect x="141" y="177" width="28" height="14" rx="1.5" fill="#FFFFFF" opacity="0.9" transform="rotate(-5 156 189)" />
                <rect x="174" y="164" width="46" height="42" rx="3" fill="#E11D48" stroke="#0a2540" stroke-width="2.2" transform="rotate(3 197 185)" />
                <circle cx="197" cy="182" r="8" fill="#FFFFFF" opacity="0.9" />
                <rect x="216" y="173" width="42" height="34" rx="3" fill="#FFDE59" stroke="#0a2540" stroke-width="2.2" transform="rotate(6 237 190)" />
                <rect x="225" y="181" width="24" height="8" rx="1.5" fill="#0a2540" transform="rotate(6 237 190)" />
              </g>

              <!-- 5-Foot Kraft Corrugated Gaylord Box -->
              <rect x="124" y="198" width="144" height="138" rx="3" fill="url(#s1CardboardFront)" stroke="#0a2540" stroke-width="2.8" />
              <polygon points="268,198 278,204 278,334 268,336" fill="url(#s1CardboardSide)" stroke="#0a2540" stroke-width="2.4" stroke-linejoin="round" />
              <!-- Open Top Flaps -->
              <polygon points="124,198 114,186 154,188 160,198" fill="#E2B67F" stroke="#0a2540" stroke-width="2.2" stroke-linejoin="round" />
              <polygon points="268,198 280,187 240,188 232,198" fill="#C9965B" stroke="#0a2540" stroke-width="2.2" stroke-linejoin="round" />
              <line x1="124" y1="205" x2="268" y2="205" stroke="#8C5B28" stroke-width="2" />

              <!-- Vertical Gaylord Rib Creases -->
              <line x1="168" y1="205" x2="168" y2="335" stroke="#8C5B28" stroke-width="1.5" stroke-dasharray="5 4" opacity="0.55" />
              <line x1="224" y1="205" x2="224" y2="335" stroke="#8C5B28" stroke-width="1.5" stroke-dasharray="5 4" opacity="0.55" />

              <!-- Poly Strapping Bands -->
              <rect x="142" y="198" width="5" height="138" fill="#F8FAFC" stroke="#0a2540" stroke-width="1.3" opacity="0.9" />
              <rect x="245" y="198" width="5" height="138" fill="#F8FAFC" stroke="#0a2540" stroke-width="1.3" opacity="0.9" />

              <!-- Bold "Overstock Liquidation" Label -->
              <rect x="148" y="232" width="96" height="52" rx="5" fill="#FFFBEB" stroke="#0a2540" stroke-width="2.2" />
              <text x="196" y="254" text-anchor="middle" fill="#0a2540" font-family="'Bricolage Grotesque', sans-serif" font-size="11" font-weight="800" letter-spacing="0.03em" data-i18n="how_s1_box_l1">OVERSTOCK</text>
              <text x="196" y="270" text-anchor="middle" fill="#ff1fa9" font-family="'Bricolage Grotesque', sans-serif" font-size="11" font-weight="800" letter-spacing="0.03em" data-i18n="how_s1_box_l2">LIQUIDATION</text>
              <line x1="160" y1="277" x2="232" y2="277" stroke="#0a2540" stroke-width="1.5" opacity="0.3" />

              <!-- Wooden Pallet -->
              <g>
                <rect x="118" y="336" width="162" height="5" rx="1" fill="#D4A373" stroke="#0a2540" stroke-width="2" />
                <rect x="118" y="346" width="162" height="4" rx="1" fill="#BC8A5F" stroke="#0a2540" stroke-width="1.8" />
                <rect x="122" y="341" width="22" height="5" fill="#8D5B4C" stroke="#0a2540" stroke-width="1.6" />
                <rect x="188" y="341" width="22" height="5" fill="#8D5B4C" stroke="#0a2540" stroke-width="1.6" />
                <rect x="254" y="341" width="22" height="5" fill="#8D5B4C" stroke="#0a2540" stroke-width="1.6" />
              </g>
            </g>

            <!-- B. Hydraulic Pallet Jack -->
            <g id="s1PalletJack">
              <rect x="92" y="341" width="156" height="6" rx="2" fill="#FF9F1C" stroke="#0a2540" stroke-width="2.2" />
              <path d="M84,342 L108,342 L106,312 L88,312 Z" fill="#FF9F1C" stroke="#0a2540" stroke-width="2.4" stroke-linejoin="round" />
              <rect x="92" y="302" width="10" height="12" rx="2" fill="#CBD5E1" stroke="#0a2540" stroke-width="2" />
              <g id="s1JackSteerWheel" transform="translate(94, 342)">
                <circle cx="0" cy="0" r="10" fill="#1E293B" stroke="#0a2540" stroke-width="2.4" />
                <circle cx="0" cy="0" r="4.5" fill="#E2E8F0" />
                <line x1="-8" y1="0" x2="8" y2="0" stroke="#94A3B8" stroke-width="2" />
                <line x1="0" y1="-8" x2="0" y2="8" stroke="#94A3B8" stroke-width="2" />
              </g>
              <g id="s1JackFrontWheel" transform="translate(236, 347)">
                <circle cx="0" cy="0" r="5" fill="#1E293B" stroke="#0a2540" stroke-width="2" />
                <line x1="-4" y1="0" x2="4" y2="0" stroke="#E2E8F0" stroke-width="1.5" />
              </g>
              <g id="s1JackHandleGroup">
                <line id="s1JackShaft" x1="96" y1="308" x2="54" y2="246" stroke="#0a2540" stroke-width="6.5" stroke-linecap="round" />
                <line id="s1JackShaftInner" x1="96" y1="308" x2="54" y2="246" stroke="#FFDE59" stroke-width="3" stroke-linecap="round" />
                <g id="s1JackGrip" transform="translate(54, 246)">
                  <rect x="-11" y="-6" width="22" height="12" rx="6" fill="#0a2540" stroke="#FFFFFF" stroke-width="1.5" />
                </g>
              </g>
            </g>

            <!-- C. Canonical Price Point Outlet Mascot -->
            <g id="s1MascotRoot">
              <!-- Back-Layer Arm (side-view far arm reaching to pallet jack bar) -->
              <g id="s1BackArm"></g>

              <!-- Rolling Gold $ Coin Foot (NO LEGS — coin rolls backward, lands upright!) -->
              <g id="s1MascotCoin" transform="translate(0, ${COIN_HUB_Y.toFixed(2)}) rotate(0) scale(${MASCOT_SCALE}) translate(-${COIN_CX}, -${COIN_CY})">
                <path d="${MASCOT_PATHS.coinOutline}" fill="#0a2540" />
                <path d="${MASCOT_PATHS.coinFill}" fill="#ffde59" />
                <path d="${MASCOT_PATHS.coinShade}" fill="#f59e0b" opacity="0.28" />
                <path d="${MASCOT_PATHS.coinHighlight}" fill="#ffffff" opacity="0.45" />
                <path d="${MASCOT_PATHS.coinDollar}" fill="#0a2540" />
              </g>

              <!-- Torso Pivot & Turn Wrapper -->
              <g id="s1MascotTorsoPivot">
                <g id="s1MascotTurnScale">
                  <!-- POSE 1: SIDE PROFILE FACING RIGHT (TOWARD PALLET & SEMI) WHILE PULLING -->
                  <g id="s1MascotSideGroup" transform="translate(0, ${COIN_HUB_Y.toFixed(2)}) scale(${MASCOT_SCALE}) translate(-${COIN_CX}, -${COIN_CY})">
                    <!-- Side-Profile Exclamation Body + Projecting Profile Nose Outline -->
                    <path d="M1088,434 C1084,394 1118,380 1160,382 C1202,384 1230,404 1226,446 C1224,464 1221,476 1219,484 C1234,487 1244,496 1242,507 C1240,517 1228,521 1213,520 C1206,558 1194,606 1180,646 C1170,672 1146,678 1124,672 C1100,665 1094,638 1092,602 C1090,552 1090,486 1088,434 Z" fill="#00d09c" stroke="#0a2540" stroke-width="18" stroke-linejoin="round" />
                    <!-- Back-Left 3D Profile Shadow -->
                    <path d="M1094,434 C1092,404 1110,390 1134,388 C1114,404 1110,434 1112,482 C1114,544 1116,608 1128,664 C1106,658 1100,634 1098,600 C1096,550 1096,486 1094,434 Z" fill="#059669" opacity="0.42" />
                    <!-- Front-Crown Highlight -->
                    <path d="M1156,392 C1188,392 1212,406 1212,434 C1204,414 1182,404 1154,402 Z" fill="#7ef7d4" opacity="0.65" />
                    <!-- Side-Profile Eye Looking Right at Pallet -->
                    <ellipse cx="1188" cy="464" rx="17" ry="26" fill="#fefefd" stroke="#0a2540" stroke-width="8" />
                    <ellipse cx="1196" cy="466" rx="9" ry="15" fill="#0a2540" />
                    <circle cx="1193" cy="459" r="4" fill="#ffffff" />
                    <!-- Determined Furrowed Side Eyebrow -->
                    <path d="M1164,428 Q1190,416 1214,436" fill="none" stroke="#0a2540" stroke-width="10" stroke-linecap="round" />
                    <!-- Straining Gritted Effort Mouth Facing Right -->
                    <path d="M1168,542 Q1192,532 1210,544 Q1192,560 1168,548 Z" fill="#fefefd" stroke="#0a2540" stroke-width="7.5" stroke-linejoin="round" />
                    <line x1="1172" y1="545" x2="1206" y2="544" stroke="#0a2540" stroke-width="3.5" />
                    <path d="M1160,534 Q1154,544 1161,554" fill="none" stroke="#0a2540" stroke-width="5.5" stroke-linecap="round" />
                    <!-- Rolling Sweat Beads Sliding Down Side Temple & Cheek -->
                    <g id="s1SideSweatBead1">
                      <path d="M0,-14 C6,-4 10,4 10,10 C10,16 5.5,20 0,20 C-5.5,20 -10,16 -10,10 C-10,4 -6,-4 0,-14 Z" fill="#38BDF8" stroke="#0a2540" stroke-width="4" />
                      <circle cx="-3" cy="8" r="2.5" fill="#FFFFFF" />
                    </g>
                    <g id="s1SideSweatBead2">
                      <path d="M0,-12 C5,-3 8.5,3 8.5,8.5 C8.5,13.5 4.5,17 0,17 C-4.5,17 -8.5,13.5 -8.5,8.5 C-8.5,3 -5,-3 0,-12 Z" fill="#38BDF8" stroke="#0a2540" stroke-width="3.8" />
                      <circle cx="-2.5" cy="7" r="2.2" fill="#FFFFFF" />
                    </g>
                  </g>

                  <!-- POSE 2: CANONICAL FRONT-FACING MASCOT LOOKING AT CAMERA SMILING -->
                  <g id="s1MascotFrontGroup" opacity="0" transform="translate(0, ${COIN_HUB_Y.toFixed(2)}) scale(${MASCOT_SCALE}) translate(-${COIN_CX}, -${COIN_CY})">
                    <!-- Smooth Canonical L48 Armless Outer Contour (Fixes top-left head notch completely!) -->
                    <path d="${MASCOT_PATHS.torsoOuterSmooth}" fill="#0a2540" />
                    <!-- Solid Mint Body + Top-Left Crescent Fill -->
                    <path d="${MASCOT_PATHS.torsoFill}" fill="#00d09c" />
                    <path d="${MASCOT_PATHS.torsoHighlight}" fill="#00d09c" />
                    <!-- Clipped 3D Right Shading -->
                    <g clip-path="url(#s1TorsoClip)">
                      <path d="${MASCOT_PATHS.torsoShade}" fill="#059669" opacity="0.42" />
                    </g>
                    <!-- Soft Forehead Highlight -->
                    <path d="${MASCOT_PATHS.torsoHighlight}" fill="#7ef7d4" opacity="0.55" />

                    <!-- Cheerful Raised Eyebrows -->
                    <g transform="translate(0, -3)">
                      <path d="${MASCOT_PATHS.leftBrow}" fill="#0a2540" />
                      <path d="${MASCOT_PATHS.rightBrow}" fill="#0a2540" />
                    </g>

                    <!-- Front-Facing Eyes Centered Warmly on Camera -->
                    <g transform="translate(-2.5, 0)">
                      <path d="${MASCOT_PATHS.leftEyeDark}" fill="#0a2540" />
                      <path d="${MASCOT_PATHS.leftEyeSclera}" fill="#fefefd" />
                      <path d="${MASCOT_PATHS.leftEyeCatch}" fill="#fcfcfb" />
                      <path d="${MASCOT_PATHS.rightEyeDark}" fill="#0a2540" />
                      <path d="${MASCOT_PATHS.rightEyeSclera}" fill="#fefefd" />
                      <path d="${MASCOT_PATHS.rightEyeCatch}" fill="#fcfcfb" />
                    </g>

                    <!-- Canonical Beaming Smile & Magenta Tongue -->
                    <path d="${MASCOT_PATHS.mouthSmile}" fill="#0a2540" />
                    <path d="${MASCOT_PATHS.mouthTongue}" fill="#ff1fa9" />
                    <path d="${MASCOT_PATHS.chinCrease}" fill="#0a2540" />

                    <!-- Lingering Forehead Sweat Drops (wiped clean by glove!) -->
                    <g id="s1FrontBrowSweat" opacity="1">
                      <g transform="translate(1196, 398)">
                        <path d="M0,-16 C7,-4 12,4 12,11 C12,18 6.5,23 0,23 C-6.5,23 -12,18 -12,11 C-12,4 -7,-4 0,-16 Z" fill="#38BDF8" stroke="#0a2540" stroke-width="4.2" />
                        <ellipse cx="-3.5" cy="9" rx="2.8" ry="4.5" fill="#FFFFFF" opacity="0.88" />
                      </g>
                      <g transform="translate(1112, 404) scale(0.78)">
                        <path d="M0,-16 C7,-4 12,4 12,11 C12,18 6.5,23 0,23 C-6.5,23 -12,18 -12,11 C-12,4 -7,-4 0,-16 Z" fill="#38BDF8" stroke="#0a2540" stroke-width="4.5" />
                        <ellipse cx="-3.5" cy="9" rx="2.8" ry="4.5" fill="#FFFFFF" opacity="0.88" />
                      </g>
                    </g>
                  </g>
                </g>
              </g>

              <!-- Front-Layer Articulated Arms -->
              <g id="s1RightArmFront"></g>
              <g id="s1LeftArmFront"></g>

              <!-- Continuous Pouring Sweat Drops (during pull) + Brow-Wipe Splash Drops -->
              <g id="s1SweatParticles"></g>
            </g>
          </g>
        </g>

        <!-- 4. Foreground 53-Foot White Semi-Truck Backed Up to Dock (x=556..1066) -->
        <g id="s1SemiTruck">
          <rect x="572" y="352" width="470" height="14" fill="#1E293B" stroke="#0a2540" stroke-width="2" />
          <rect x="854" y="352" width="9" height="36" fill="#475569" stroke="#0a2540" stroke-width="2" />
          <rect x="847" y="386" width="23" height="5" rx="1.5" fill="#334155" stroke="#0a2540" stroke-width="1.8" />

          ${buildWheel(604, 378, 21)}
          ${buildWheel(654, 378, 21)}
          <polygon points="676,398 694,398 682,384" fill="#ffde59" stroke="#0a2540" stroke-width="2" stroke-linejoin="round" />

          ${buildWheel(956, 378, 21)}
          ${buildWheel(1034, 378, 21)}

          <!-- Semi Tractor Cab -->
          <g>
            <rect x="947" y="96" width="9" height="256" rx="3" fill="#E2E8F0" stroke="#0a2540" stroke-width="2.2" />
            <path d="M947,98 Q947,88 957,86" fill="none" stroke="#94A3B8" stroke-width="5" stroke-linecap="round" />
            <path d="M956,108 Q992,114 1012,166 L1052,248 Q1062,254 1062,272 L1062,348 L956,348 Z" fill="#0a2540" stroke="#0a2540" stroke-width="2.8" stroke-linejoin="round" />
            <path d="M956,286 L1061,286 L1061,296 L956,296 Z" fill="#00d09c" />
            <path d="M956,298 L1061,298 L1061,303 L956,303 Z" fill="#ffde59" />
            <path d="M972,176 L1006,176 L1022,226 L972,226 Z" fill="#BAE6FD" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round" />
            <line x1="984" y1="182" x2="998" y2="220" stroke="#FFFFFF" stroke-width="3" opacity="0.6" stroke-linecap="round" />
            <rect x="1018" y="182" width="6" height="28" rx="2" fill="#E2E8F0" stroke="#0a2540" stroke-width="1.8" />
            <rect x="1053" y="264" width="10" height="48" rx="2" fill="#E2E8F0" stroke="#0a2540" stroke-width="2" />
            <rect x="1044" y="316" width="18" height="11" rx="2" fill="#FEF08A" stroke="#0a2540" stroke-width="1.8" />
            <rect x="1048" y="338" width="18" height="14" rx="3" fill="#CBD5E1" stroke="#0a2540" stroke-width="2.2" />
            <rect x="980" y="346" width="36" height="18" rx="7" fill="#94A3B8" stroke="#0a2540" stroke-width="2" />
          </g>

          <!-- 53-Foot Crisp White Semi-Trailer Side Wall -->
          <rect x="558" y="82" width="394" height="270" rx="4" fill="url(#s1TrailerWall)" stroke="#0a2540" stroke-width="3" />
          <rect x="558" y="82" width="394" height="11" fill="#CBD5E1" stroke="#0a2540" stroke-width="2" />
          <rect x="558" y="341" width="394" height="11" fill="#CBD5E1" stroke="#0a2540" stroke-width="2" />
          <rect x="556" y="82" width="9" height="270" fill="#94A3B8" stroke="#0a2540" stroke-width="2.2" />

          <!-- DOT Red/White Reflective Safety Strip -->
          <g>
            ${Array.from({ length: 12 }, (_, i) => {
              const rx = 570 + i * 31;
              return `<rect x="${rx}" y="343.5" width="16" height="5" fill="#EF4444" /><rect x="${rx + 16}" y="343.5" width="15" height="5" fill="#FFFFFF" />`;
            }).join('')}
          </g>
          <circle cx="576" cy="87.5" r="2.5" fill="#F59E0B" />
          <circle cx="755" cy="87.5" r="2.5" fill="#F59E0B" />
          <circle cx="936" cy="87.5" r="2.5" fill="#F59E0B" />

          <!-- Vertical Trailer Panel Seams -->
          <g stroke="#E2E8F0" stroke-width="1.2">
            <line x1="612" y1="94" x2="612" y2="340" />
            <line x1="666" y1="94" x2="666" y2="340" />
            <line x1="720" y1="94" x2="720" y2="340" />
            <line x1="774" y1="94" x2="774" y2="340" />
            <line x1="828" y1="94" x2="828" y2="340" />
            <line x1="882" y1="94" x2="882" y2="340" />
            <line x1="936" y1="94" x2="936" y2="340" />
          </g>

          <!-- REAL RETAIL BRAND LOGOS ON SEMI-TRAILER SIDE -->
          <!-- 1. TARGET -->
          <g transform="translate(576, 114)">
            <rect x="0" y="0" width="112" height="90" rx="12" fill="#FFFFFF" stroke="#0a2540" stroke-opacity="0.12" stroke-width="1.5" />
            <circle cx="56" cy="34" r="17" fill="none" stroke="#CC0000" stroke-width="5.6" />
            <circle cx="56" cy="34" r="6" fill="#CC0000" />
            <text x="56" y="74" text-anchor="middle" fill="#CC0000" font-family="'Helvetica Neue', Arial, sans-serif" font-size="15.5" font-weight="900" letter-spacing="0.06em">TARGET</text>
          </g>

          <!-- 2. WALMART -->
          <g transform="translate(699, 114)">
            <rect x="0" y="0" width="122" height="90" rx="12" fill="#FFFFFF" stroke="#0a2540" stroke-opacity="0.12" stroke-width="1.5" />
            <text x="48" y="51" text-anchor="middle" fill="#0071CE" font-family="'Bricolage Grotesque', Arial, sans-serif" font-size="18.5" font-weight="800">Walmart</text>
            ${buildWalmartSpark(101, 45, 13.5, 5)}
          </g>

          <!-- 3. AMAZON -->
          <g transform="translate(832, 114)">
            <rect x="0" y="0" width="108" height="90" rx="12" fill="#FFFFFF" stroke="#0a2540" stroke-opacity="0.12" stroke-width="1.5" />
            <text x="54" y="48" text-anchor="middle" fill="#111827" font-family="'Bricolage Grotesque', Arial, sans-serif" font-size="21" font-weight="800" letter-spacing="-0.02em">amazon</text>
            <path d="M24,55 Q53,69 82,54" fill="none" stroke="#FF9900" stroke-width="3.4" stroke-linecap="round" />
            <path d="M77,52 L84,53.5 L80.5,60" fill="none" stroke="#FF9900" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
          </g>

          <!-- 4. DOLLAR GENERAL -->
          <g transform="translate(604, 218)">
            <rect x="0" y="0" width="166" height="84" rx="12" fill="#FFF000" stroke="#111111" stroke-width="2.2" />
            <text x="83" y="38" text-anchor="middle" fill="#111111" font-family="'Arial Black', 'Bricolage Grotesque', sans-serif" font-size="20" font-weight="900" letter-spacing="0.02em">DOLLAR</text>
            <text x="83" y="63" text-anchor="middle" fill="#111111" font-family="'Arial Black', 'Bricolage Grotesque', sans-serif" font-size="19" font-weight="900" letter-spacing="0.01em">GENERAL</text>
          </g>

          <!-- 5. CVS -->
          <g transform="translate(784, 218)">
            <rect x="0" y="0" width="130" height="84" rx="12" fill="#FFFFFF" stroke="#0a2540" stroke-opacity="0.12" stroke-width="1.5" />
            <path d="M31,52 L20,40 A7.5,7.5 0 0,1 31,29.5 A7.5,7.5 0 0,1 42,40 Z" fill="#CC0000" />
            <text x="82" y="52" text-anchor="middle" fill="#CC0000" font-family="'Arial Black', 'Bricolage Grotesque', sans-serif" font-size="25" font-weight="900" letter-spacing="0.01em">CVS</text>
          </g>
        </g>
      </svg>
    `;
  }

  function renderGlovedArm(sx, sy, cx, cy, hx, hy, handAngleDeg, mode) {
    const sleevePath = `M${sx.toFixed(1)},${sy.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${hx.toFixed(1)},${hy.toFixed(1)}`;
    let handMarkup = '';
    if (mode === 'wipe') {
      handMarkup = `
        <g transform="translate(${hx.toFixed(1)}, ${hy.toFixed(1)}) rotate(${handAngleDeg.toFixed(1)})">
          <ellipse cx="-6" cy="3" rx="7" ry="9" fill="#ffde59" stroke="#0a2540" stroke-width="2.6" />
          <path d="M-4,-7 C4,-13 17,-11 20,-4 C23,2 18,11 8,12 C1,13 -5,9 -5,2 Z" fill="#ffde59" stroke="#0a2540" stroke-width="2.8" stroke-linejoin="round" />
          <path d="M7,-8 C12,-6 14,-2 13,2 M5,-1 C10,0 12,4 11,7" fill="none" stroke="#0a2540" stroke-width="2" stroke-linecap="round" />
        </g>
      `;
    } else {
      handMarkup = `
        <g transform="translate(${hx.toFixed(1)}, ${hy.toFixed(1)}) rotate(${handAngleDeg.toFixed(1)})">
          <ellipse cx="-6" cy="1" rx="6" ry="7.5" fill="#ffde59" stroke="#0a2540" stroke-width="2.5" />
          <rect x="-4" y="-8" width="16" height="16" rx="7.5" fill="#ffde59" stroke="#0a2540" stroke-width="2.7" />
          <line x1="3" y1="-6" x2="3" y2="6" stroke="#0a2540" stroke-width="1.8" stroke-linecap="round" />
          <line x1="8" y1="-6" x2="8" y2="6" stroke="#0a2540" stroke-width="1.8" stroke-linecap="round" />
        </g>
      `;
    }

    return `
      <path d="${sleevePath}" fill="none" stroke="#0a2540" stroke-width="15" stroke-linecap="round" />
      <path d="${sleevePath}" fill="none" stroke="#00d09c" stroke-width="9.4" stroke-linecap="round" />
      ${handMarkup}
    `;
  }

  function renderSweatDrop(x, y, r, angleDeg, alpha) {
    return `
      <g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${angleDeg.toFixed(0)})" opacity="${alpha.toFixed(2)}">
        <path d="M0,${(-r * 1.9).toFixed(1)} C${(r * 0.85).toFixed(1)},${(-r * 0.4).toFixed(1)} ${r.toFixed(1)},${(r * 0.35).toFixed(1)} ${r.toFixed(1)},${r.toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 1,1 ${(-r).toFixed(1)},${r.toFixed(1)} C${(-r).toFixed(1)},${(r * 0.35).toFixed(1)} ${(-r * 0.85).toFixed(1)},${(-r * 0.4).toFixed(1)} 0,${(-r * 1.9).toFixed(1)} Z" fill="#38BDF8" stroke="#0a2540" stroke-width="1.6" />
        <circle cx="${(-r * 0.28).toFixed(1)}" cy="${(r * 0.55).toFixed(1)}" r="${(r * 0.28).toFixed(1)}" fill="#FFFFFF" />
      </g>
    `;
  }

  function torsoWorldPoint(mx, my, leanDeg, bounceY, turnScaleX) {
    const sx = turnScaleX === undefined ? 1 : turnScaleX;
    const x0 = (mx - COIN_CX) * MASCOT_SCALE * sx;
    const y0 = COIN_HUB_Y + (my - COIN_CY) * MASCOT_SCALE + bounceY;
    const pivotX = 0;
    const pivotY = 300;
    const rad = (leanDeg * Math.PI) / 180;
    const dx = x0 - pivotX;
    const dy = y0 - pivotY;
    return {
      x: pivotX + dx * Math.cos(rad) - dy * Math.sin(rad),
      y: pivotY + dx * Math.sin(rad) + dy * Math.cos(rad)
    };
  }

  function initStep1Animation() {
    const mount = document.getElementById(STAGE_MOUNT_ID);
    if (!mount) return;

    mount.innerHTML = buildStageSVG();

    const rigEl = document.getElementById('s1MovingRig');
    const coinEl = document.getElementById('s1MascotCoin');
    const torsoPivotEl = document.getElementById('s1MascotTorsoPivot');
    const turnScaleEl = document.getElementById('s1MascotTurnScale');
    const sideGroupEl = document.getElementById('s1MascotSideGroup');
    const frontGroupEl = document.getElementById('s1MascotFrontGroup');
    const sideBead1El = document.getElementById('s1SideSweatBead1');
    const sideBead2El = document.getElementById('s1SideSweatBead2');
    const frontBrowSweatEl = document.getElementById('s1FrontBrowSweat');
    const backArmEl = document.getElementById('s1BackArm');
    const rightArmEl = document.getElementById('s1RightArmFront');
    const leftArmFrontEl = document.getElementById('s1LeftArmFront');
    const sweatParticlesEl = document.getElementById('s1SweatParticles');
    const jackSteerEl = document.getElementById('s1JackSteerWheel');
    const jackFrontEl = document.getElementById('s1JackFrontWheel');
    const jackShaftEl = document.getElementById('s1JackShaft');
    const jackShaftInnerEl = document.getElementById('s1JackShaftInner');
    const jackGripEl = document.getElementById('s1JackGrip');
    const gaylordEl = document.getElementById('s1GaylordLoad');

    function renderAt(ms) {
      const t = Math.max(0, Math.min(S1_ACT_END, ms));

      // 1. Pull progress (0 -> 1 over 0..PULL_END)
      const rawPull = clamp01(t / PULL_END);
      const pullProgress = easeInOutCubic(rawPull);
      const rigX = lerp(START_X, END_X, pullProgress);
      const distMoved = START_X - rigX;

      // Exact non-slip backward rolling angle: -720 deg total -> lands at 0 deg mod 360 ($ upright!)
      const coinDeg = -(distMoved / COIN_R) * (180 / Math.PI);
      const steerWheelDeg = -(distMoved / 10) * (180 / Math.PI);
      const frontWheelDeg = -(distMoved / 5) * (180 / Math.PI);

      // Dock-plate micro-bump when pallet crosses x=545
      const gaylordWorldCenter = rigX + 196;
      const plateBump =
        Math.exp(-Math.pow((gaylordWorldCenter - 542) / 14, 2)) * -2.2;

      rigEl.setAttribute('transform', `translate(${rigX.toFixed(2)}, 0)`);
      rigEl.setAttribute('opacity', '1');
      gaylordEl.setAttribute('transform', `translate(0, ${plateBump.toFixed(2)})`);

      coinEl.setAttribute(
        'transform',
        `translate(0, ${COIN_HUB_Y.toFixed(2)}) rotate(${coinDeg.toFixed(2)}) scale(${MASCOT_SCALE}) translate(-${COIN_CX}, -${COIN_CY})`
      );
      jackSteerEl.setAttribute(
        'transform',
        `translate(94, 342) rotate(${steerWheelDeg.toFixed(1)})`
      );
      jackFrontEl.setAttribute(
        'transform',
        `translate(236, 347) rotate(${frontWheelDeg.toFixed(1)})`
      );

      // 2. Mascot Side-Profile Pull -> 3D Rotational Turn -> Front-Facing Smile & Brow Wipe
      let leanDeg = 0;
      let bounceY = 0;
      let turnScaleX = 1;
      let isFront = false;
      let handleGripX = 78;
      let handleGripY = 234;

      if (t < PULL_END) {
        // True side-view leaning back hard (-12.5 deg) pulling the heavy Gaylord pallet
        const rampIn = clamp01(t / 300);
        const rampOut = clamp01((PULL_END - t) / 280);
        const heave = Math.sin(t * 0.011) * 1.6;
        leanDeg = -12.5 * Math.min(rampIn, 0.35 + 0.65 * rampOut) + heave * rampOut;
        bounceY = Math.abs(Math.sin(t * 0.011)) * -1.8;
        handleGripX = 48;
        handleGripY = 250;
        isFront = false;
        turnScaleX = 1;
      } else if (t < TURN_MID) {
        // First half of turn: side-profile straightens & narrows horizontally as he pivots toward camera
        const u = clamp01((t - PULL_END) / (TURN_MID - PULL_END));
        leanDeg = lerp(-4.5, 0, u);
        bounceY = Math.sin(u * Math.PI * 0.5) * -4.5;
        turnScaleX = lerp(1, 0.16, easeInOutCubic(u));
        handleGripX = lerp(48, 66, u);
        handleGripY = lerp(250, 240, u);
        isFront = false;
      } else if (t < TURN_END) {
        // Second half of turn: front-facing mascot expands with cheerful spring pop toward camera!
        const u = clamp01((t - TURN_MID) / (TURN_END - TURN_MID));
        leanDeg = 0;
        bounceY = (1 - u) * -4.5;
        turnScaleX = clamp01(lerp(0.16, 1, easeOutBack(u)));
        handleGripX = lerp(66, 78, u);
        handleGripY = lerp(240, 234, u);
        isFront = true;
      } else {
        // Front-facing smiling at camera
        leanDeg = Math.sin((t - TURN_END) * 0.003) * 0.7;
        bounceY = Math.sin((t - TURN_END) * 0.004) * -1.2;
        turnScaleX = 1;
        handleGripX = 78;
        handleGripY = 234;
        isFront = true;
      }

      sideGroupEl.setAttribute('opacity', isFront ? '0' : '1');
      frontGroupEl.setAttribute('opacity', isFront ? '1' : '0');

      jackShaftEl.setAttribute('x2', handleGripX.toFixed(1));
      jackShaftEl.setAttribute('y2', handleGripY.toFixed(1));
      jackShaftInnerEl.setAttribute('x2', handleGripX.toFixed(1));
      jackShaftInnerEl.setAttribute('y2', handleGripY.toFixed(1));
      jackGripEl.setAttribute(
        'transform',
        `translate(${handleGripX.toFixed(1)}, ${handleGripY.toFixed(1)})`
      );

      torsoPivotEl.setAttribute(
        'transform',
        `translate(0, ${(300 + bounceY).toFixed(2)}) rotate(${leanDeg.toFixed(2)}) translate(0, -300)`
      );
      turnScaleEl.setAttribute(
        'transform',
        `scale(${turnScaleX.toFixed(3)}, 1)`
      );

      // 3. Sweat Pouring During Pull + Forehead Wipe Splash
      let particlesMarkup = '';

      if (t > 0 && t < PULL_END) {
        // Animate 2 rolling sweat beads sliding down his side temple/cheek
        const b1 = (t % 700) / 700;
        const b2 = ((t + 350) % 700) / 700;
        sideBead1El.setAttribute(
          'transform',
          `translate(${lerp(1148, 1142, b1).toFixed(1)}, ${lerp(418, 508, b1).toFixed(1)}) scale(${(0.85 + 0.25 * Math.sin(b1 * Math.PI)).toFixed(2)})`
        );
        sideBead1El.setAttribute('opacity', Math.sin(b1 * Math.PI).toFixed(2));
        sideBead2El.setAttribute(
          'transform',
          `translate(${lerp(1122, 1116, b2).toFixed(1)}, ${lerp(432, 524, b2).toFixed(1)}) scale(${(0.8 + 0.25 * Math.sin(b2 * Math.PI)).toFixed(2)})`
        );
        sideBead2El.setAttribute('opacity', Math.sin(b2 * Math.PI).toFixed(2));

        // Continuous pouring sweat droplets flying off his head & brow while pulling!
        for (let i = 0; i < POUR_STREAMS.length; i++) {
          const s = POUR_STREAMS[i];
          const age = ((t / s.period + s.phase) % 1);
          const origin = torsoWorldPoint(s.ox, s.oy, leanDeg, bounceY, 1);
          const px = origin.x + s.vx * age;
          const py = origin.y + s.vy * age + 0.5 * s.g * age * age;
          const alpha = Math.sin(age * Math.PI) * 0.95;
          const vxNow = s.vx;
          const vyNow = s.vy + s.g * age;
          const rot = (Math.atan2(vyNow, vxNow) * 180) / Math.PI - 90;
          particlesMarkup += renderSweatDrop(px, py, s.r, rot, alpha);
        }
      }

      // Lingering forehead sweat drops once turned front -> wiped clean at ~5050ms
      if (isFront) {
        const wipeFade = 1 - clamp01((t - 4850) / 340);
        frontBrowSweatEl.setAttribute('opacity', wipeFade.toFixed(2));
      }

      // 4. Articulated Arms (Side-Profile Both-Hand Pull -> Front-Facing Brow Wipe)
      if (!isFront) {
        // Side-profile: both arms reach forward (right) from side shoulder to pull pallet jack T-bar
        const sideShoulderFront = torsoWorldPoint(1176, 562, leanDeg, bounceY, turnScaleX);
        const sideShoulderBack = torsoWorldPoint(1192, 548, leanDeg, bounceY, turnScaleX);

        backArmEl.innerHTML = renderGlovedArm(
          sideShoulderBack.x,
          sideShoulderBack.y,
          (sideShoulderBack.x + handleGripX) * 0.5,
          Math.max(sideShoulderBack.y, handleGripY) + 10,
          handleGripX - 7,
          handleGripY - 3,
          14,
          'grip'
        );

        rightArmEl.innerHTML = renderGlovedArm(
          sideShoulderFront.x,
          sideShoulderFront.y,
          (sideShoulderFront.x + handleGripX) * 0.5 - 2,
          Math.max(sideShoulderFront.y, handleGripY) + 18,
          handleGripX - 2,
          handleGripY + 2,
          16,
          'grip'
        );
        leftArmFrontEl.innerHTML = '';
      } else {
        backArmEl.innerHTML = '';
        const rShoulder = torsoWorldPoint(1204, 558, leanDeg, bounceY, turnScaleX);
        const lShoulder = torsoWorldPoint(1088, 558, leanDeg, bounceY, turnScaleX);

        // Right hand rests proudly on upright pallet jack handle
        const rElbowX = (rShoulder.x + handleGripX) * 0.5 - 4;
        const rElbowY = Math.max(rShoulder.y, handleGripY) + 18;
        rightArmEl.innerHTML = renderGlovedArm(
          rShoulder.x,
          rShoulder.y,
          rElbowX,
          rElbowY,
          handleGripX - 3,
          handleGripY,
          0,
          'grip'
        );

        // Left hand arcs around outside of head and wipes sweaty brow above eyebrows (never crossing eyes!)
        const browLeft = torsoWorldPoint(1094, 384, leanDeg, bounceY, 1);
        const browRight = torsoWorldPoint(1190, 386, leanDeg, bounceY, 1);
        const hipRest = { x: lShoulder.x - 28, y: lShoulder.y + 20 };

        let lx = hipRest.x;
        let ly = hipRest.y;
        let handAngle = -18;
        let elbowOut = 38;

        if (t < TURN_END + 260) {
          const u = easeInOutCubic(clamp01((t - TURN_MID) / (TURN_END + 260 - TURN_MID)));
          lx = lerp(lShoulder.x - 20, browLeft.x - 6, u) - Math.sin(u * Math.PI) * 26;
          ly = lerp(lShoulder.y + 16, browLeft.y, u);
          handAngle = lerp(18, -16, u);
          elbowOut = lerp(24, 42, u);
        } else if (t < WIPE_END) {
          const w = clamp01((t - (TURN_END + 260)) / (WIPE_END - (TURN_END + 260)));
          const sweep = Math.sin(w * Math.PI);
          lx = lerp(browLeft.x - 6, browRight.x, sweep);
          ly = lerp(browLeft.y - 2, browRight.y - 3, sweep) - Math.sin(w * Math.PI * 2) * 1.5;
          handAngle = lerp(-16, 10, sweep);
          elbowOut = 42;

          if (w > 0.22 && w < 0.92) {
            const sp = clamp01((w - 0.22) / 0.7);
            const drop1X = browRight.x + 14 + sp * 26;
            const drop1Y = browRight.y - 6 - Math.sin(sp * Math.PI) * 14 + sp * 10;
            const drop2X = browLeft.x - 16 - sp * 22;
            const drop2Y = browLeft.y - 8 - Math.sin(sp * Math.PI) * 10 + sp * 12;
            const splashAlpha = (1 - sp) * 0.95;
            particlesMarkup += renderSweatDrop(drop1X, drop1Y, 3.6, 45, splashAlpha);
            particlesMarkup += renderSweatDrop(drop1X + 8, drop1Y + 6, 2.6, 55, splashAlpha * 0.85);
            particlesMarkup += renderSweatDrop(drop2X, drop2Y, 3.2, -45, splashAlpha);
          }
        } else {
          const d = easeInOutCubic(clamp01((t - WIPE_END) / 500));
          lx = lerp(browLeft.x - 6, hipRest.x, d) - Math.sin(d * Math.PI) * 26;
          ly = lerp(browLeft.y - 2, hipRest.y, d);
          handAngle = lerp(-16, 28, d);
          elbowOut = lerp(42, 24, d);
        }

        const lElbowX = lShoulder.x - elbowOut;
        const lElbowY = (lShoulder.y + ly) * 0.5 - 6;
        leftArmFrontEl.innerHTML = renderGlovedArm(
          lShoulder.x,
          lShoulder.y,
          lElbowX,
          lElbowY,
          lx,
          ly,
          handAngle,
          'wipe'
        );
      }

      sweatParticlesEl.innerHTML = particlesMarkup;
    }

    renderAt(0);
    return { mount, duration: S1_ACT_END, renderAt };
  }

  function initAllHowAnimations() {
    const scenes = [
      initStep1Animation(),
      initStep2Animation(),
      initStep3Animation(),
      initStep4Animation(),
      initStep5Animation()
    ].filter(Boolean);

    if (!scenes.length) return;

    const playerEl = document.getElementById('howContinuousVideo');
    const toggleBtn = document.getElementById('howVideoToggleBtn');
    const replayBtn = document.getElementById('howVideoReplayBtn');
    const pauseIconEl = document.getElementById('howVideoPauseIcon');
    const playIconEl = document.getElementById('howVideoPlayIcon');
    const progressBarEl = document.getElementById('howVideoProgressBar');

    const captionEls = scenes.map((_, idx) =>
      document.querySelector(`[data-scene-caption="${idx}"]`)
    );

    const READ_HOLD_MS = 1000; // 1.0s reading hold on each new scene's title verbiage before motion begins
    const CROSSFADE_MS = 700;  // Smooth dissolve from outgoing scene into next scene

    const slotLengths = scenes.map((s) => READ_HOLD_MS + s.duration + CROSSFADE_MS);
    const totalCycleMs = slotLengths.reduce((acc, n) => acc + n, 0);

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let playing = !prefersReduced;
    let inViewport = true;
    let masterElapsed = prefersReduced ? READ_HOLD_MS + 5100 : 0;
    let lastTs = null;
    let rafId = null;

    function syncControlLabels() {
      const dict = LABELS[getLang()] || LABELS.en;
      if (toggleBtn) {
        const span = toggleBtn.querySelector('[data-btn-label]');
        if (span) span.textContent = playing ? dict.pause : dict.play;
      }
      if (pauseIconEl && playIconEl) {
        pauseIconEl.classList.toggle('hidden', !playing);
        playIconEl.classList.toggle('hidden', playing);
      }
    }

    function setStageLayer(idx, visible, opacity, zIndex) {
      const el = scenes[idx].mount;
      if (!el) return;
      el.style.visibility = visible ? 'visible' : 'hidden';
      el.style.opacity = visible ? opacity.toFixed(3) : '0';
      el.style.zIndex = String(zIndex);
    }

    function setCaptionLayer(idx, visible, opacity) {
      const el = captionEls[idx];
      if (!el) return;
      el.style.visibility = visible ? 'visible' : 'hidden';
      el.style.opacity = visible ? opacity.toFixed(3) : '0';
      el.setAttribute('aria-hidden', visible && opacity > 0.05 ? 'false' : 'true');
      el.classList.toggle('pointer-events-none', !(visible && opacity > 0.5));
    }

    function renderMaster(elapsedMs) {
      const cycleT = ((elapsedMs % totalCycleMs) + totalCycleMs) % totalCycleMs;

      if (progressBarEl) {
        progressBarEl.style.width = `${((cycleT / totalCycleMs) * 100).toFixed(2)}%`;
      }

      let acc = 0;
      let activeIdx = 0;
      let localT = cycleT;

      for (let i = 0; i < slotLengths.length; i++) {
        if (cycleT < acc + slotLengths[i]) {
          activeIdx = i;
          localT = cycleT - acc;
          break;
        }
        acc += slotLengths[i];
      }

      const activeScene = scenes[activeIdx];
      const fadeStart = READ_HOLD_MS + activeScene.duration;

      if (localT < fadeStart) {
        // Phase A (0..1000ms): 1-second static hold so viewer reads title verbiage before animation begins
        // Phase B (1000ms..fadeStart): Active scene animation
        const animMs = localT < READ_HOLD_MS ? 0 : localT - READ_HOLD_MS;
        activeScene.renderAt(animMs);

        for (let k = 0; k < scenes.length; k++) {
          const isCurrent = k === activeIdx;
          setStageLayer(k, isCurrent, isCurrent ? 1 : 0, isCurrent ? 2 : 1);
          setCaptionLayer(k, isCurrent, isCurrent ? 1 : 0);
        }
      } else {
        // Phase C (fadeStart..slotEnd): Outgoing scene fades out to incoming scene at frame 0
        const nextIdx = (activeIdx + 1) % scenes.length;
        const rawFade = clamp01((localT - fadeStart) / CROSSFADE_MS);
        const stageDissolve = easeInOutCubic(rawFade);

        activeScene.renderAt(activeScene.duration);
        scenes[nextIdx].renderAt(0);

        for (let k = 0; k < scenes.length; k++) {
          if (k === activeIdx) {
            // Keep outgoing stage opaque underneath (z=1) while incoming stage dissolves over top (z=2) -> zero background bleed
            setStageLayer(k, true, 1, 1);
          } else if (k === nextIdx) {
            setStageLayer(k, true, stageDissolve, 2);
          } else {
            setStageLayer(k, false, 0, 0);
          }

          // Sequential caption fade-out -> fade-in so titles never overlap mid-dissolve
          if (k === activeIdx && rawFade < 0.45) {
            const outOp = 1 - easeInOutCubic(rawFade / 0.45);
            setCaptionLayer(k, true, outOp);
          } else if (k === nextIdx && rawFade >= 0.45) {
            const inOp = easeInOutCubic((rawFade - 0.45) / 0.55);
            setCaptionLayer(k, true, inOp);
          } else {
            setCaptionLayer(k, false, 0);
          }
        }
      }
    }

    function tick(ts) {
      if (!playing || !inViewport) {
        lastTs = null;
        rafId = null;
        return;
      }
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(64, ts - lastTs);
      lastTs = ts;
      masterElapsed += dt;
      renderMaster(masterElapsed);
      rafId = window.requestAnimationFrame(tick);
    }

    function startLoop() {
      if (!rafId && playing && inViewport) {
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

    window.PPO_HOW_SEEK = function (sceneIdx, animMs, shouldPause) {
      let offset = 0;
      for (let i = 0; i < sceneIdx && i < slotLengths.length; i++) offset += slotLengths[i];
      masterElapsed = offset + READ_HOLD_MS + (animMs || 0);
      if (shouldPause) {
        playing = false;
        stopLoop();
        syncControlLabels();
      }
      renderMaster(masterElapsed);
    };

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        playing = !playing;
        syncControlLabels();
        if (playing) startLoop();
        else stopLoop();
      });
    }

    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        masterElapsed = 0;
        playing = true;
        renderMaster(0);
        syncControlLabels();
        startLoop();
      });
    }

    if ('IntersectionObserver' in window && playerEl) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            inViewport = entry.isIntersecting;
            if (inViewport && playing) startLoop();
            else stopLoop();
          });
        },
        { threshold: 0.05 }
      );
      io.observe(playerEl);
    }

    window.addEventListener('ppo:langchange', () => {
      syncControlLabels();
    });

    renderMaster(masterElapsed);
    syncControlLabels();
    if (playing) startLoop();
  }

  function buildStep2StageSVG(s2Scale, s2CoinHubY) {
    return `
      <svg id="s2BenchSvg" viewBox="0 0 1080 450" aria-hidden="true" class="w-full h-auto block select-none">
        <defs>
          <filter id="s2WoodShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5.5" />
          </filter>
          <linearGradient id="s2BoxKraft" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#D7A46B" />
            <stop offset="100%" stop-color="#B07A42" />
          </linearGradient>
          <linearGradient id="s2BoxFrontGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#F8FAFC" />
            <stop offset="68%" stop-color="#E2E8F0" />
            <stop offset="100%" stop-color="#CBD5E1" />
          </linearGradient>
          <linearGradient id="s2BezelGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1E293B" />
            <stop offset="100%" stop-color="#0F172A" />
          </linearGradient>
          <clipPath id="s2TorsoClip">
            <path d="${MASCOT_PATHS.torsoFill}" />
          </clipPath>
          <clipPath id="s2ScreenClip">
            <rect x="756" y="110" width="272" height="196" rx="6" />
          </clipPath>
        </defs>

        <!-- 1. Photorealistic Butcher-Block Inspection Workbench with Soft Opaque Studio Bokeh Backdrop -->
        <image href="/assets/how-step2-bench.webp?v=2" x="0" y="0" width="1080" height="450" preserveAspectRatio="xMidYMid slice" />

        <!-- 2. Warm Realistic Perspective Contact Shadow Under Real 3D KitchenAid Box -->
        <polygon points="42,340 164,372 202,326 88,308" fill="#2A1608" opacity="0.48" filter="url(#s2WoodShadow)" />
        <ellipse id="s2MixerShadow" cx="418" cy="365" rx="64" ry="8" fill="#2A1608" opacity="0" filter="url(#s2WoodShadow)" />
        <ellipse id="s2MascotShadow" cx="252" cy="364" rx="34" ry="6.5" fill="#2A1608" opacity="0.48" filter="url(#s2WoodShadow)" />
        <ellipse cx="888" cy="366" rx="154" ry="9" fill="#2A1608" opacity="0.52" filter="url(#s2WoodShadow)" />

        <!-- 3. Back Interior Cavity & Open Top Flaps of Real KitchenAid Artisan Box (x=36..202, y=200..370) -->
        <g id="s2BoxBack">
          <!-- Raised Back Dark-Charcoal Lid Flap -->
          <polygon points="87.5,200.4 201.4,207.2 208,176 95,170" fill="#2D2F31" stroke="#18191B" stroke-width="1.6" stroke-linejoin="round" />
          <!-- Open Left & Right Cardboard Side Flaps -->
          <polygon points="36.4,209.3 87.5,200.4 72,180 20,192" fill="#3A3C3F" stroke="#18191B" stroke-width="1.5" stroke-linejoin="round" />
          <polygon points="167.5,219.4 201.4,207.2 220,218 186,231" fill="#323437" stroke="#18191B" stroke-width="1.5" stroke-linejoin="round" />
          <!-- Dark Interior Box Opening Diamond + Kraft Inner Liner -->
          <polygon points="36.4,209.3 87.5,200.4 201.4,207.2 167.5,219.4" fill="#1F1915" />
          <polygon points="42,210 88,202.5 194,208.5 166,218.5" fill="#5C442C" opacity="0.7" />
        </g>

        <!-- 4. Dynamic Black AC Power Cord, 3-Prong Plug & Real Socket #1 Glow (683.6, 289.1) -->
        <g id="s2PowerSystem">
          <!-- Subtle Green Power-Verified LED Glow on Real Stainless Outlet Strip -->
          <g id="s2OutletOnGlow" opacity="0">
            <circle cx="662" cy="276" r="5.5" fill="#00d09c" opacity="0.45" />
            <circle cx="662" cy="276" r="2.8" fill="#10B981" stroke="#064E3B" stroke-width="1" />
          </g>
          <!-- Flexible Rubberized Black Power Cord -->
          <path id="s2CordPath" d="" fill="none" stroke="#111827" stroke-width="4.2" stroke-linecap="round" />
          <path id="s2CordHighlight" d="" fill="none" stroke="#475569" stroke-width="1.1" stroke-linecap="round" opacity="0.65" />
          <!-- Molded 3-Prong AC Plug -->
          <g id="s2AcPlug">
            <line id="s2Prong1" x1="6" y1="-3" x2="14" y2="-3" stroke="#CBD5E1" stroke-width="2.2" stroke-linecap="round" />
            <line id="s2Prong2" x1="6" y1="3" x2="14" y2="3" stroke="#CBD5E1" stroke-width="2.2" stroke-linecap="round" />
            <rect x="-9" y="-7" width="16" height="14" rx="3.5" fill="#0F172A" stroke="#334155" stroke-width="1.5" />
          </g>
          <!-- Crisp Plug-In Sparkle Accent -->
          <g id="s2PlugSpark" opacity="0" transform="translate(683.6, 289.1)">
            <line x1="-14" y1="-12" x2="-7" y2="-6" stroke="#ffde59" stroke-width="2.5" stroke-linecap="round" />
            <line x1="14" y1="-12" x2="7" y2="-6" stroke="#ffde59" stroke-width="2.5" stroke-linecap="round" />
            <line x1="0" y1="-18" x2="0" y2="-9" stroke="#00d09c" stroke-width="2.5" stroke-linecap="round" />
          </g>
        </g>

        <!-- 5. Photorealistic Glossy Empire Red Tilt-Head Stand Mixer Sprite -->
        <g id="s2MixerGroup" transform="translate(56, 222)">
          <image href="/assets/how-step2-mixer.webp" x="0" y="0" width="120" height="133" />
          <!-- Spinning Beater Motion-Blur Vortex Inside Bowl When Powered On! -->
          <g id="s2MixerSpinEffect" opacity="0">
            <ellipse cx="79" cy="61" rx="21" ry="3.6" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-dasharray="14 8" opacity="0.85" />
            <ellipse cx="79" cy="64" rx="14" ry="2.4" fill="none" stroke="#BAE6FD" stroke-width="1.8" stroke-dasharray="9 6" opacity="0.8" />
            <path d="M17,10 Q27,3 38,8" fill="none" stroke="#00d09c" stroke-width="2.2" stroke-linecap="round" />
            <path d="M93,8 Q105,3 113,11" fill="none" stroke="#00d09c" stroke-width="2.2" stroke-linecap="round" />
          </g>
        </g>

        <!-- Floating Inspection Verified Pill Above Mixer -->
        <g id="s2TestedBadge" opacity="0" transform="translate(415, 198)">
          <rect x="-88" y="-15" width="176" height="28" rx="14" fill="#0a2540" stroke="#00d09c" stroke-width="2" />
          <text x="0" y="3.5" text-anchor="middle" fill="#00d09c" font-family="'Bricolage Grotesque', sans-serif" font-size="11" font-weight="800" data-i18n="how_s2_tested">✓ Power &amp; Motor Verified</text>
        </g>

        <!-- 6. Front & Side Shell of Actual KitchenAid Artisan 5-Qt Box (Occludes mixer while inside box, KitchenAid logo 100% visible!) -->
        <g id="s2BoxFront">
          <image href="/assets/kitchenaid-box-open.webp" x="36" y="200" width="166" height="170" />
          <line x1="36.4" y1="209.3" x2="167.5" y2="219.4" stroke="#18191B" stroke-width="1.6" />
        </g>

        <!-- 7. Sleek Workbench Laptop / Retail Comp Display on Right (x=722..1046, y=98..366) -->
        <g id="s2Laptop">
          <!-- Aluminum Display Lid & Bezel -->
          <rect x="746" y="98" width="292" height="222" rx="12" fill="url(#s2BezelGrad)" stroke="#475569" stroke-width="2.2" />
          <circle cx="892" cy="104.5" r="2" fill="#64748B" />
          <!-- Screen Viewport Background -->
          <rect x="756" y="110" width="272" height="196" rx="6" fill="#0F172A" />

          <g clip-path="url(#s2ScreenClip)">
            <!-- Standby / Lookup Screen Before Page Loads -->
            <g id="s2ScreenIdle">
              <rect x="756" y="110" width="272" height="196" fill="#1E293B" />
              <rect x="792" y="192" width="200" height="26" rx="13" fill="#334155" stroke="#64748B" stroke-width="1.2" />
              <circle cx="808" cy="205" r="5" fill="none" stroke="#94A3B8" stroke-width="1.8" />
              <line x1="812" y1="209" x2="816" y2="213" stroke="#94A3B8" stroke-width="1.8" stroke-linecap="round" />
              <text x="826" y="209" fill="#CBD5E1" font-family="'Bricolage Grotesque', sans-serif" font-size="10.5" font-weight="700">walmart.com / stand mixer</text>
            </g>

            <!-- Live Walmart Product Page Showing Exact Same Red Mixer at $325.00! -->
            <g id="s2WalmartPage" opacity="0">
              <rect x="756" y="110" width="272" height="196" fill="#FFFFFF" />
              <!-- Authentic Walmart Blue Header Bar + Spark -->
              <rect x="756" y="110" width="272" height="34" fill="#0071CE" />
              <text x="770" y="132" fill="#FFFFFF" font-family="'Bricolage Grotesque', Arial, sans-serif" font-size="15.5" font-weight="800">Walmart</text>
              ${buildWalmartSpark(842, 127, 9.5, 3.5)}
              <rect x="862" y="118" width="154" height="18" rx="9" fill="#FFFFFF" />
              <text x="872" y="130" fill="#475569" font-family="'Bricolage Grotesque', sans-serif" font-size="8.5" font-weight="700">tilt-head stand mixer red</text>

              <!-- Left Column: Exact Same Photorealistic Red Stand Mixer Thumbnail -->
              <rect x="766" y="154" width="96" height="118" rx="8" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.2" />
              <image href="/assets/how-step2-mixer.webp" x="774" y="164" width="80" height="89" />

              <!-- Right Column: Product Details & Giant $325.00 Retail Price -->
              <text x="872" y="168" fill="#0F172A" font-family="'Bricolage Grotesque', sans-serif" font-size="10" font-weight="800" data-i18n="how_s2_wm_title">KitchenAid Artisan 5 Qt Mixer</text>
              <text x="872" y="182" fill="#F59E0B" font-family="Arial, sans-serif" font-size="10" font-weight="900">★★★★★ <tspan fill="#64748B" font-size="8.5" font-weight="700">(1,428)</tspan></text>
              <text x="872" y="199" fill="#64748B" font-family="'Bricolage Grotesque', sans-serif" font-size="8.5" font-weight="800" letter-spacing="0.04em" data-i18n="how_s2_wm_retail">Big-Box Retail Price</text>

              <!-- Animated Pop Group for $325.00 -->
              <g id="s2PricePopGroup" transform="translate(932, 226)">
                <rect x="-62" y="-20" width="128" height="38" rx="8" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2" />
                <text x="2" y="8" text-anchor="middle" fill="#0F172A" font-family="'Paytone One', 'Bricolage Grotesque', sans-serif" font-size="27" font-weight="900">$325</text>
              </g>

              <!-- Walmart Blue Add-to-Cart Pill -->
              <rect x="872" y="256" width="142" height="26" rx="13" fill="#0071CE" />
              <text x="943" y="272.5" text-anchor="middle" fill="#FFFFFF" font-family="'Bricolage Grotesque', sans-serif" font-size="10.5" font-weight="800" data-i18n="how_s2_wm_cart">Add to cart</text>
            </g>
          </g>

          <!-- Angled Aluminum Laptop Base / Keyboard Deck Resting on Workbench -->
          <polygon points="746,320 1038,320 1052,360 716,360" fill="#CBD5E1" stroke="#334155" stroke-width="2" stroke-linejoin="round" />
          <polygon points="752,325 1030,325 1038,346 734,346" fill="#1E293B" />
          <rect x="716" y="358" width="336" height="7" rx="3" fill="#94A3B8" stroke="#334155" stroke-width="1.8" />
        </g>

        <!-- 8. Canonical 2D Animated Mascot Interacting with the Realistic Workbench! -->
        <g id="s2MascotRoot" transform="translate(252, 0)">
          <!-- Rolling Gold $ Coin Foot -->
          <g id="s2MascotCoin" transform="translate(0, ${s2CoinHubY.toFixed(2)}) rotate(0) scale(${s2Scale}) translate(-${COIN_CX}, -${COIN_CY})">
            <path d="${MASCOT_PATHS.coinOutline}" fill="#0a2540" />
            <path d="${MASCOT_PATHS.coinFill}" fill="#ffde59" />
            <path d="${MASCOT_PATHS.coinShade}" fill="#f59e0b" opacity="0.28" />
            <path d="${MASCOT_PATHS.coinHighlight}" fill="#ffffff" opacity="0.45" />
            <path d="${MASCOT_PATHS.coinDollar}" fill="#0a2540" />
          </g>

          <!-- Exclamation Body & 3-State Expressive Face (Meticulous -> Happy -> Shocked at $325!) -->
          <g id="s2MascotTorsoPivot">
            <g transform="translate(0, ${s2CoinHubY.toFixed(2)}) scale(${s2Scale}) translate(-${COIN_CX}, -${COIN_CY})">
              <!-- Smooth Canonical Outer Silhouette (No head notch!) -->
              <path d="${MASCOT_PATHS.torsoOuterSmooth}" fill="#0a2540" />
              <path d="${MASCOT_PATHS.torsoFill}" fill="#00d09c" />
              <path d="${MASCOT_PATHS.torsoHighlight}" fill="#00d09c" />
              <g clip-path="url(#s2TorsoClip)">
                <path d="${MASCOT_PATHS.torsoShade}" fill="#059669" opacity="0.42" />
              </g>
              <path d="${MASCOT_PATHS.torsoHighlight}" fill="#7ef7d4" opacity="0.55" />

              <!-- Normal / Meticulous Eyebrows -->
              <g id="s2BrowsNormal">
                <path d="${MASCOT_PATHS.leftBrow}" fill="#0a2540" />
                <path d="${MASCOT_PATHS.rightBrow}" fill="#0a2540" />
              </g>

              <!-- Normal / Meticulous Eyes -->
              <g id="s2EyesNormal">
                <path d="${MASCOT_PATHS.leftEyeDark}" fill="#0a2540" />
                <path d="${MASCOT_PATHS.leftEyeSclera}" fill="#fefefd" />
                <path d="${MASCOT_PATHS.leftEyeCatch}" fill="#fcfcfb" />
                <path d="${MASCOT_PATHS.rightEyeDark}" fill="#0a2540" />
                <path d="${MASCOT_PATHS.rightEyeSclera}" fill="#fefefd" />
                <path d="${MASCOT_PATHS.rightEyeCatch}" fill="#fcfcfb" />
              </g>

              <!-- Roger Rabbit Eye-Popping SHOCKED Eyes & Sky-High Eyebrows! -->
              <g id="s2FaceShockEyes" opacity="0">
                <!-- Sky-High Arched Shocked Brows -->
                <path d="M1098,406 Q1120,382 1144,402" fill="none" stroke="#0a2540" stroke-width="11" stroke-linecap="round" />
                <path d="M1162,402 Q1188,382 1212,408" fill="none" stroke="#0a2540" stroke-width="11" stroke-linecap="round" />
                <!-- Huge Popped White Toon Eyes -->
                <ellipse cx="1122" cy="466" rx="24" ry="34" fill="#fefefd" stroke="#0a2540" stroke-width="8" />
                <ellipse cx="1180" cy="466" rx="24" ry="34" fill="#fefefd" stroke="#0a2540" stroke-width="8" />
                <!-- Tiny Stunned Pupils (shift between $325 screen and camera!) -->
                <g id="s2ShockPupils">
                  <circle cx="1130" cy="466" r="8" fill="#0a2540" />
                  <circle cx="1128" cy="463" r="2.8" fill="#ffffff" />
                  <circle cx="1188" cy="466" r="8" fill="#0a2540" />
                  <circle cx="1186" cy="463" r="2.8" fill="#ffffff" />
                </g>
              </g>

              <!-- Mouth 1: Meticulous Concentration (with cute tiny tongue tip while unpacking!) -->
              <g id="s2MouthFocus">
                <path d="M1122,534 Q1150,544 1178,532" fill="none" stroke="#0a2540" stroke-width="9" stroke-linecap="round" />
                <path d="M1160,537 C1163,550 1176,550 1175,535 Z" fill="#ff1fa9" stroke="#0a2540" stroke-width="5" stroke-linejoin="round" />
              </g>

              <!-- Mouth 2: Happy "It Works!" Canonical Grin -->
              <g id="s2MouthHappy" opacity="0">
                <path d="${MASCOT_PATHS.mouthSmile}" fill="#0a2540" />
                <path d="${MASCOT_PATHS.mouthTongue}" fill="#ff1fa9" />
                <path d="${MASCOT_PATHS.chinCrease}" fill="#0a2540" />
              </g>

              <!-- Mouth 3: Jaw-Dropped Stunned "O" Gasp at $325 Price! -->
              <g id="s2MouthShock" opacity="0">
                <ellipse cx="1152" cy="548" rx="23" ry="31" fill="#0a2540" />
                <path d="M1136,564 Q1152,550 1168,564 A18,16 0 0,1 1136,564 Z" fill="#ff1fa9" />
              </g>
            </g>
          </g>

          <!-- Articulated Cartoon Arms -->
          <g id="s2LeftArm"></g>
          <g id="s2RightArm"></g>

          <!-- Comic Shock Burst & "$325?!" Reaction Callout -->
          <g id="s2ShockBurst" opacity="0">
            <line x1="-54" y1="168" x2="-72" y2="152" stroke="#ffde59" stroke-width="4" stroke-linecap="round" />
            <line x1="-42" y1="152" x2="-52" y2="130" stroke="#ff1fa9" stroke-width="4" stroke-linecap="round" />
            <line x1="56" y1="162" x2="74" y2="146" stroke="#ffde59" stroke-width="4" stroke-linecap="round" />
            <g transform="translate(0, 142)">
              <rect x="-44" y="-18" width="88" height="30" rx="15" fill="#ffde59" stroke="#0a2540" stroke-width="2.6" />
              <text x="0" y="2" text-anchor="middle" fill="#0a2540" font-family="'Paytone One', 'Bricolage Grotesque', sans-serif" font-size="16" font-weight="900">$325?!</text>
            </g>
          </g>
        </g>
      </svg>
    `;
  }

  function initStep2Animation() {
    const mount = document.getElementById('howStep2Stage');
    if (!mount) return;

    const S2_BENCH_Y = 362;
    const S2_SCALE = 0.38;
    const S2_COIN_R = 67.80 * S2_SCALE; // 25.764 px
    const S2_COIN_HUB_Y = S2_BENCH_Y - S2_COIN_R; // 336.24 px
    const S2_REV_DIST = 2 * Math.PI * S2_COIN_R; // 161.88 px per revolution
    const S2_START_X = 252;
    const S2_END_X = S2_START_X + 2 * S2_REV_DIST; // 575.76 px (+720 deg -> $ upright!)

    // Real Socket #1 bullseye in 1080x450 bench plate
    const SOCKET_X = 683.6;
    const SOCKET_Y = 289.1;

    mount.innerHTML = buildStep2StageSVG(S2_SCALE, S2_COIN_HUB_Y);

    const mascotRootEl = document.getElementById('s2MascotRoot');
    const mascotShadowEl = document.getElementById('s2MascotShadow');
    const mascotCoinEl = document.getElementById('s2MascotCoin');
    const torsoPivotEl = document.getElementById('s2MascotTorsoPivot');
    const browsNormalEl = document.getElementById('s2BrowsNormal');
    const eyesNormalEl = document.getElementById('s2EyesNormal');
    const faceShockEyesEl = document.getElementById('s2FaceShockEyes');
    const shockPupilsEl = document.getElementById('s2ShockPupils');
    const mouthFocusEl = document.getElementById('s2MouthFocus');
    const mouthHappyEl = document.getElementById('s2MouthHappy');
    const mouthShockEl = document.getElementById('s2MouthShock');
    const leftArmEl = document.getElementById('s2LeftArm');
    const rightArmEl = document.getElementById('s2RightArm');
    const shockBurstEl = document.getElementById('s2ShockBurst');

    const mixerGroupEl = document.getElementById('s2MixerGroup');
    const mixerShadowEl = document.getElementById('s2MixerShadow');
    const mixerSpinEl = document.getElementById('s2MixerSpinEffect');
    const testedBadgeEl = document.getElementById('s2TestedBadge');
    const cordPathEl = document.getElementById('s2CordPath');
    const cordHighlightEl = document.getElementById('s2CordHighlight');
    const acPlugEl = document.getElementById('s2AcPlug');
    const plugSparkEl = document.getElementById('s2PlugSpark');
    const outletGlowEl = document.getElementById('s2OutletOnGlow');
    const walmartPageEl = document.getElementById('s2WalmartPage');
    const pricePopGroupEl = document.getElementById('s2PricePopGroup');

    // Step 2 Timeline (ms)
    const T_LIFT_UP = 1250;     // 0..1250: Lift mixer vertically out of open box
    const T_SET_DOWN = 2450;    // 1250..2450: Carry right & place gently on wooden bench (x=355..481)
    const T_PLUG_IN = 3550;     // 2450..3550: Roll to x=575.76 (+720 deg upright $) & plug into Socket #1
    const T_TEST_RUN = 4550;    // 3550..4550: Mixer hums/spins, verified working!
    const T_WM_OPEN = 5350;     // 4550..5350: Tap laptop -> Walmart $325 page slides up!
    const S2_ACT_END = 7400;    // 5350..7400: Mascot shocked double-take at $325 retail price!

    function s2TorsoPoint(mx, my, leanDeg, jumpY) {
      const x0 = (mx - COIN_CX) * S2_SCALE;
      const y0 = S2_COIN_HUB_Y + (my - COIN_CY) * S2_SCALE + jumpY;
      const pivotY = 310;
      const rad = (leanDeg * Math.PI) / 180;
      const dy = y0 - pivotY;
      return {
        x: x0 * Math.cos(rad) - dy * Math.sin(rad),
        y: pivotY + x0 * Math.sin(rad) + dy * Math.cos(rad)
      };
    }

    function renderAt(ms) {
      const t = Math.max(0, Math.min(S2_ACT_END, ms));
      const stageFade = 1;

      // 1. Mascot X position & Exact Non-Slip Clockwise $ Coin Roll (+720 deg -> lands upright!)
      let mascotX = S2_START_X;
      if (t < T_LIFT_UP) {
        mascotX = S2_START_X;
      } else if (t < T_SET_DOWN) {
        const u = easeInOutCubic(clamp01((t - T_LIFT_UP) / (T_SET_DOWN - T_LIFT_UP)));
        mascotX = lerp(S2_START_X, 340, u);
      } else if (t < T_PLUG_IN) {
        const u = easeInOutCubic(clamp01((t - T_SET_DOWN) / (T_PLUG_IN - T_SET_DOWN)));
        mascotX = lerp(340, S2_END_X, u);
      } else {
        mascotX = S2_END_X;
      }

      const distRight = mascotX - S2_START_X;
      const coinDeg = (distRight / S2_COIN_R) * (180 / Math.PI); // +720.0 deg at S2_END_X -> 0 mod 360!

      // Shock jump when seeing $325 at t=5450ms!
      let jumpY = 0;
      let coinJumpY = 0;
      let leanDeg = 0;
      if (t < T_LIFT_UP) {
        const u = Math.sin(clamp01(t / T_LIFT_UP) * Math.PI);
        leanDeg = -8 * u; // Leaning left over the open box meticulously
      } else if (t < T_SET_DOWN) {
        const u = clamp01((t - T_LIFT_UP) / (T_SET_DOWN - T_LIFT_UP));
        leanDeg = lerp(-4, 5, Math.sin(u * Math.PI));
      } else if (t < T_PLUG_IN) {
        const u = clamp01((t - T_SET_DOWN) / (T_PLUG_IN - T_SET_DOWN));
        leanDeg = Math.sin(u * Math.PI) * 7; // Leaning right to plug into Socket #1
      } else if (t >= 5420 && t < 5920) {
        const sj = clamp01((t - 5420) / 500);
        const hop = Math.sin(sj * Math.PI);
        jumpY = -16 * hop;
        coinJumpY = -7 * hop;
        leanDeg = -9 * hop;
      } else if (t >= 5920) {
        leanDeg = -4 + Math.sin((t - 5920) * 0.005) * 1.2;
      }

      mascotRootEl.setAttribute('transform', `translate(${mascotX.toFixed(2)}, 0)`);
      mascotRootEl.setAttribute('opacity', stageFade.toFixed(3));
      mascotShadowEl.setAttribute('cx', mascotX.toFixed(1));
      mascotShadowEl.setAttribute('opacity', (0.48 * stageFade * (1 + jumpY / 45)).toFixed(2));

      mascotCoinEl.setAttribute(
        'transform',
        `translate(0, ${(S2_COIN_HUB_Y + coinJumpY).toFixed(2)}) rotate(${coinDeg.toFixed(2)}) scale(${S2_SCALE}) translate(-${COIN_CX}, -${COIN_CY})`
      );
      torsoPivotEl.setAttribute(
        'transform',
        `translate(0, ${(310 + jumpY).toFixed(2)}) rotate(${leanDeg.toFixed(2)}) translate(0, -310)`
      );

      // 2. Stand Mixer Trajectory: Inside Real KitchenAid Box (56, 222) -> Lifted Out (62, 62) -> Set on Bench (355, 230)
      let mixX = 56;
      let mixY = 222;
      let mixerShadowAlpha = 0;

      if (t < 250) {
        mixX = 56;
        mixY = 222;
      } else if (t < T_LIFT_UP) {
        const u = easeInOutCubic(clamp01((t - 250) / (T_LIFT_UP - 250)));
        mixX = lerp(56, 66, u);
        mixY = lerp(222, 62, u); // Rises cleanly above open KitchenAid box top y=200!
      } else if (t < T_SET_DOWN) {
        const u = easeInOutCubic(clamp01((t - T_LIFT_UP) / (T_SET_DOWN - T_LIFT_UP)));
        mixX = lerp(66, 355, u);
        mixY = lerp(62, 230, easeInOutCubic(u)) - Math.sin(u * Math.PI) * 18;
        mixerShadowAlpha = clamp01((u - 0.55) / 0.45) * 0.48;
      } else {
        mixX = 355;
        mixY = 230;
        mixerShadowAlpha = 0.48;
      }

      // Motor hum & spinning beater once plugged into Socket #1 (t >= T_PLUG_IN)
      const isPowered = t >= T_PLUG_IN;
      let humX = 0;
      let humY = 0;
      if (isPowered) {
        humX = Math.sin(t * 0.09) * 0.65;
        humY = Math.cos(t * 0.12) * 0.45;
        mixerSpinEl.setAttribute('opacity', (0.75 + 0.25 * Math.sin(t * 0.04)).toFixed(2));
        outletGlowEl.setAttribute('opacity', '1');
      } else {
        mixerSpinEl.setAttribute('opacity', '0');
        outletGlowEl.setAttribute('opacity', '0');
      }

      mixerGroupEl.setAttribute(
        'transform',
        `translate(${(mixX + humX).toFixed(2)}, ${(mixY + humY).toFixed(2)})`
      );
      mixerGroupEl.setAttribute('opacity', stageFade.toFixed(3));
      mixerShadowEl.setAttribute('cx', (mixX + 63).toFixed(1));
      mixerShadowEl.setAttribute('opacity', (mixerShadowAlpha * stageFade).toFixed(2));

      //Plug-in sparkle & "Power & Motor Verified" badge
      if (t >= T_PLUG_IN && t < T_PLUG_IN + 420) {
        const sp = 1 - (t - T_PLUG_IN) / 420;
        plugSparkEl.setAttribute('opacity', sp.toFixed(2));
      } else {
        plugSparkEl.setAttribute('opacity', '0');
      }

      const badgeAlpha = isPowered ? clamp01((t - T_PLUG_IN) / 260) * stageFade : 0;
      testedBadgeEl.setAttribute('opacity', badgeAlpha.toFixed(2));

      // 3. AC Power Cord & 3-Prong Plug (Trails from back of mixer to bench -> picked up -> plugged into 683.6, 289.1!)
      const cordStartX = mixX + 94;
      const cordStartY = mixY + 118;
      let plugX = mixX + 128;
      let plugY = mixY + 132;
      let plugAngle = 0;
      let cordVisible = t >= T_SET_DOWN - 250;

      if (t < T_SET_DOWN) {
        plugX = mixX + 122;
        plugY = Math.min(358, mixY + 132);
        plugAngle = 8;
      } else if (t < T_PLUG_IN) {
        const u = easeInOutCubic(clamp01((t - T_SET_DOWN) / (T_PLUG_IN - T_SET_DOWN)));
        plugX = lerp(477, SOCKET_X, u);
        plugY = lerp(356, SOCKET_Y, u) - Math.sin(u * Math.PI) * 24;
        plugAngle = lerp(0, -8, u);
      } else {
        plugX = SOCKET_X;
        plugY = SOCKET_Y;
        plugAngle = 0;
      }

      if (cordVisible) {
        const midX = (cordStartX + plugX) * 0.5;
        const sagY = Math.min(363, Math.max(cordStartY, plugY) + 28);
        const dCord = `M${cordStartX.toFixed(1)},${cordStartY.toFixed(1)} Q${midX.toFixed(1)},${sagY.toFixed(1)} ${plugX.toFixed(1)},${plugY.toFixed(1)}`;
        cordPathEl.setAttribute('d', dCord);
        cordHighlightEl.setAttribute('d', dCord);
        cordPathEl.setAttribute('opacity', stageFade.toFixed(2));
        cordHighlightEl.setAttribute('opacity', (0.65 * stageFade).toFixed(2));
        acPlugEl.setAttribute(
          'transform',
          `translate(${plugX.toFixed(1)}, ${plugY.toFixed(1)}) rotate(${plugAngle.toFixed(1)})`
        );
        acPlugEl.setAttribute('opacity', stageFade.toFixed(2));
        // Hide metal prongs once inserted snugly inside Socket #1!
        const prongOpacity = t >= T_PLUG_IN - 40 ? '0' : '1';
        document.getElementById('s2Prong1').setAttribute('opacity', prongOpacity);
        document.getElementById('s2Prong2').setAttribute('opacity', prongOpacity);
      } else {
        cordPathEl.setAttribute('opacity', '0');
        cordHighlightEl.setAttribute('opacity', '0');
        acPlugEl.setAttribute('opacity', '0');
      }

      // 4. Walmart $325 Screen Reveal & Price Pop
      if (t >= 4820) {
        const wmAlpha = clamp01((t - 4820) / 280) * stageFade;
        walmartPageEl.setAttribute('opacity', wmAlpha.toFixed(2));
        let popScale = 1;
        if (t >= 5250 && t < 5750) {
          const pu = clamp01((t - 5250) / 500);
          popScale = 1 + Math.sin(pu * Math.PI) * 0.18;
        }
        pricePopGroupEl.setAttribute(
          'transform',
          `translate(932, 226) scale(${popScale.toFixed(3)})`
        );
      } else {
        walmartPageEl.setAttribute('opacity', '0');
      }

      // 5. Mascot Facial Expression State & Articulated Arms (in Mascot local coords relative to mascotX)
      const lShoulder = s2TorsoPoint(1088, 558, leanDeg, jumpY);
      const rShoulder = s2TorsoPoint(1204, 558, leanDeg, jumpY);

      const isShocked = t >= 5400;
      const isHappy = t >= T_PLUG_IN && !isShocked;

      if (isShocked) {
        browsNormalEl.setAttribute('opacity', '0');
        eyesNormalEl.setAttribute('opacity', '0');
        faceShockEyesEl.setAttribute('opacity', '1');
        mouthFocusEl.setAttribute('opacity', '0');
        mouthHappyEl.setAttribute('opacity', '0');
        mouthShockEl.setAttribute('opacity', '1');

        // Pupils dart to $325 screen (+7px right), briefly glance at camera (6700..7500ms), then back at $325!
        const lookCam = t >= 6700 && t < 7550 ? Math.sin(clamp01((t - 6700) / 850) * Math.PI) : 0;
        const px = lerp(6, -6, lookCam);
        shockPupilsEl.setAttribute('transform', `translate(${px.toFixed(1)}, 0)`);

        const burstAlpha = clamp01((t - 5420) / 200) * stageFade;
        shockBurstEl.setAttribute('opacity', burstAlpha.toFixed(2));
      } else if (isHappy) {
        browsNormalEl.setAttribute('opacity', '1');
        browsNormalEl.setAttribute('transform', 'translate(0, -4)');
        eyesNormalEl.setAttribute('opacity', '1');
        const lookRight = t >= 4450 ? 6 : -4;
        eyesNormalEl.setAttribute('transform', `translate(${lookRight}, 0)`);
        faceShockEyesEl.setAttribute('opacity', '0');
        mouthFocusEl.setAttribute('opacity', '0');
        mouthHappyEl.setAttribute('opacity', '1');
        mouthShockEl.setAttribute('opacity', '0');
        shockBurstEl.setAttribute('opacity', '0');
      } else {
        // Meticulous unpacking & plugging focus
        browsNormalEl.setAttribute('opacity', '1');
        browsNormalEl.setAttribute('transform', 'translate(0, 4)');
        eyesNormalEl.setAttribute('opacity', '1');
        const gx = t < T_SET_DOWN ? -8 : 7;
        eyesNormalEl.setAttribute('transform', `translate(${gx}, 3)`);
        faceShockEyesEl.setAttribute('opacity', '0');
        mouthFocusEl.setAttribute('opacity', '1');
        mouthHappyEl.setAttribute('opacity', '0');
        mouthShockEl.setAttribute('opacity', '0');
        shockBurstEl.setAttribute('opacity', '0');
      }

      // Compute Left & Right Hand Targets in Mascot Local Coordinates (worldX - mascotX)
      let lHand = { x: lShoulder.x - 24, y: lShoulder.y + 22, angle: 20, mode: 'grip' };
      let rHand = { x: rShoulder.x + 24, y: rShoulder.y + 22, angle: -20, mode: 'grip' };

      if (t < T_SET_DOWN) {
        // Both hands meticulously cradling the base of the Stand Mixer below face level!
        const mixLeftLocalX = mixX + 14 - mascotX;
        const mixRightLocalX = mixX + 112 - mascotX;
        const mixHoldY = Math.max(226, mixY + 122);
        lHand = { x: mixLeftLocalX, y: mixHoldY, angle: -8, mode: 'grip' };
        rHand = { x: mixRightLocalX, y: mixHoldY, angle: 8, mode: 'grip' };
      } else if (t < T_PLUG_IN + 160) {
        // Left hand steadies mixer / relaxes; Right hand carries AC plug right into Socket #1!
        lHand = { x: lShoulder.x - 26, y: lShoulder.y + 20, angle: 24, mode: 'grip' };
        rHand = { x: plugX - 8 - mascotX, y: plugY + 2, angle: -10, mode: 'grip' };
      } else if (t < 4450) {
        // Admiring working mixer!
        lHand = { x: lShoulder.x - 30, y: lShoulder.y + 12, angle: 18, mode: 'grip' };
        rHand = { x: rShoulder.x + 26, y: rShoulder.y + 18, angle: -18, mode: 'grip' };
      } else if (t < 5380) {
        // Right hand reaches over & taps Laptop keyboard (world x=734, y=346) to pull up Walmart.com!
        const tapWave = Math.sin((t - 4450) * 0.022) * 4;
        lHand = { x: lShoulder.x - 26, y: lShoulder.y + 20, angle: 24, mode: 'grip' };
        rHand = { x: 734 - mascotX, y: 342 + tapWave, angle: 12, mode: 'wipe' };
      } else {
        // SHOCKED AT $325! Both yellow cartoon gloves frame the outside of his cheeks in disbelief!
        const su = easeOutBack(clamp01((t - 5380) / 280));
        const cheekL = s2TorsoPoint(1070, 526, leanDeg, jumpY);
        const cheekR = s2TorsoPoint(1232, 526, leanDeg, jumpY);
        lHand = {
          x: lerp(lShoulder.x - 26, cheekL.x - 8, su),
          y: lerp(lShoulder.y + 20, cheekL.y, su),
          angle: -65,
          mode: 'wipe'
        };
        rHand = {
          x: lerp(734 - mascotX, cheekR.x + 8, su),
          y: lerp(342, cheekR.y, su),
          angle: -115,
          mode: 'wipe'
        };
      }

      const lElbowX = Math.min(lShoulder.x, lHand.x) - (isShocked ? 28 : 14);
      const lElbowY = Math.max(lShoulder.y, lHand.y) + (isShocked ? 12 : 16);
      leftArmEl.innerHTML = renderGlovedArm(
        lShoulder.x,
        lShoulder.y,
        lElbowX,
        lElbowY,
        lHand.x,
        lHand.y,
        lHand.angle,
        lHand.mode
      );

      const rElbowX = isShocked
        ? Math.max(rShoulder.x, rHand.x) + 28
        : (rShoulder.x + rHand.x) * 0.5 + 8;
      const rElbowY = Math.max(rShoulder.y, rHand.y) + (isShocked ? 12 : 16);
      rightArmEl.innerHTML = renderGlovedArm(
        rShoulder.x,
        rShoulder.y,
        rElbowX,
        rElbowY,
        rHand.x,
        rHand.y,
        rHand.angle,
        rHand.mode
      );
    }

    renderAt(0);
    return { mount, duration: S2_ACT_END, renderAt };
  }

  function buildStep3StageSVG(s3Scale, s3CoinHubY) {
    return `
      <svg id="s3TagSvg" viewBox="0 0 1080 450" aria-hidden="true" class="w-full h-auto block select-none">
        <defs>
          <filter id="s3WoodShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
          <filter id="s3StickerGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#0a2540" flood-opacity="0.38" />
          </filter>
          <linearGradient id="s3StickerFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFF033" />
            <stop offset="55%" stop-color="#FFDE59" />
            <stop offset="100%" stop-color="#FFD026" />
          </linearGradient>
          <clipPath id="s3TorsoClip">
            <path d="${MASCOT_PATHS.torsoFill}" />
          </clipPath>
          <clipPath id="s3TagRevealClip">
            <rect id="s3TagRevealRect" x="255" y="145" width="0" height="125" />
          </clipPath>
        </defs>

        <!-- Camera Rig: Starts at 2.18x Tight Box Closeup -> Smoothly Zooms Out to Mascot Head/Face + Tagged Box -->
        <g id="s3CameraWorld">
          <!-- 1. Warm Butcher-Block Workbench & Soft Opaque Studio Bokeh Plate -->
          <image href="/assets/how-step2-bench.webp?v=2" x="0" y="0" width="1080" height="450" preserveAspectRatio="xMidYMid slice" />

          <!-- 2. Soft Wood-Grain Contact Shadows -->
          <polygon points="190,322 392,374 456,314 258,288" fill="#2A1608" opacity="0.5" filter="url(#s3WoodShadow)" />
          <ellipse cx="720" cy="374" rx="54" ry="9" fill="#2A1608" opacity="0.45" filter="url(#s3WoodShadow)" />

          <!-- 3. Actual Closed KitchenAid Artisan 5-Qt Box (High-Res Reusable Cutout) -->
          <image href="/assets/kitchenaid-box.webp" x="180" y="86" width="276" height="284" />

          <!-- 4. Oversized, Bright Fluorescent "UNBEATABLE PRICES!" Price Sticker Applied to Box -->
          <g clip-path="url(#s3TagRevealClip)">
            <g id="s3PriceSticker" transform="translate(346, 206) rotate(-6.5)" filter="url(#s3StickerGlow)">
              <!-- Bright Fluorescent Retail Price Label Body with Side Security Notches -->
              <path d="M-78,-33 L78,-33 A6,6 0 0,1 84,-27 L84,-8 A7,7 0 0,0 84,8 L84,27 A6,6 0 0,1 78,33 L-78,33 A6,6 0 0,1 -84,27 L-84,8 A7,7 0 0,0 -84,-8 L-84,-27 A6,6 0 0,1 -78,-33 Z" fill="url(#s3StickerFill)" stroke="#0a2540" stroke-width="2.8" />
              <!-- Hot-Magenta Top Retail Header Strip -->
              <path d="M-81,-26 A4,4 0 0,1 -77,-30 L77,-30 A4,4 0 0,1 81,-26 L81,-14 L-81,-14 Z" fill="#ff1fa9" />
              <text x="0" y="-18.5" text-anchor="middle" fill="#FFFFFF" font-family="'Bricolage Grotesque', sans-serif" font-size="8.2" font-weight="800" letter-spacing="0.09em" data-i18n="how_s3_tag_kicker">40–70% BELOW RETAIL</text>
              <!-- Bold Stacked "UNBEATABLE PRICES!" Callout -->
              <text x="0" y="5" text-anchor="middle" fill="#0a2540" font-family="'Paytone One', 'Bricolage Grotesque', sans-serif" font-size="18.5" font-weight="900" letter-spacing="0.02em" data-i18n="how_s3_tag_l1">UNBEATABLE</text>
              <text x="0" y="24.5" text-anchor="middle" fill="#ff1fa9" stroke="#0a2540" stroke-width="0.6" font-family="'Paytone One', 'Bricolage Grotesque', sans-serif" font-size="19.5" font-weight="900" letter-spacing="0.03em" data-i18n="how_s3_tag_l2">PRICES!</text>
              <!-- Specular Sticker Sheen Sweep -->
              <polygon id="s3StickerSheen" points="-95,-34 -68,-34 -48,34 -75,34" fill="#FFFFFF" opacity="0" />
            </g>
          </g>

          <!-- Mechanical Stamp Impact Burst Lines -->
          <g id="s3StampImpact" opacity="0" transform="translate(302, 198)">
            <line x1="-18" y1="-16" x2="-8" y2="-7" stroke="#ffde59" stroke-width="3" stroke-linecap="round" />
            <line x1="-22" y1="2" x2="-10" y2="2" stroke="#ff1fa9" stroke-width="3" stroke-linecap="round" />
            <line x1="-14" y1="18" x2="-6" y2="9" stroke="#00d09c" stroke-width="3" stroke-linecap="round" />
          </g>

          <!-- 5. Canonical Mascot (Medium-Closeup Scale for Confident Nod & Wink!) -->
          <g id="s3MascotRoot" transform="translate(720, 0)">
            <!-- Gold $ Coin Base -->
            <g transform="translate(0, ${s3CoinHubY.toFixed(2)}) scale(${s3Scale}) translate(-${COIN_CX}, -${COIN_CY})">
              <path d="${MASCOT_PATHS.coinOutline}" fill="#0a2540" />
              <path d="${MASCOT_PATHS.coinFill}" fill="#ffde59" />
              <path d="${MASCOT_PATHS.coinShade}" fill="#f59e0b" opacity="0.28" />
              <path d="${MASCOT_PATHS.coinHighlight}" fill="#ffffff" opacity="0.45" />
              <path d="${MASCOT_PATHS.coinDollar}" fill="#0a2540" />
            </g>

            <!-- Mascot Head/Face & Torso (Animated Nod + Cheeky Wink!) -->
            <g id="s3MascotHeadPivot">
              <g transform="translate(0, ${s3CoinHubY.toFixed(2)}) scale(${s3Scale}) translate(-${COIN_CX}, -${COIN_CY})">
                <path d="${MASCOT_PATHS.torsoOuterSmooth}" fill="#0a2540" />
                <path d="${MASCOT_PATHS.torsoFill}" fill="#00d09c" />
                <path d="${MASCOT_PATHS.torsoHighlight}" fill="#00d09c" />
                <g clip-path="url(#s3TorsoClip)">
                  <path d="${MASCOT_PATHS.torsoShade}" fill="#059669" opacity="0.42" />
                </g>
                <path d="${MASCOT_PATHS.torsoHighlight}" fill="#7ef7d4" opacity="0.55" />

                <!-- Expressive Left & Right Eyebrows -->
                <g id="s3LeftBrowGroup">
                  <path d="${MASCOT_PATHS.leftBrow}" fill="#0a2540" />
                </g>
                <g id="s3RightBrowGroup">
                  <path d="${MASCOT_PATHS.rightBrow}" fill="#0a2540" />
                </g>

                <!-- Left Eye (Always open, centered warmly on viewer) -->
                <g transform="translate(-2, 0)">
                  <path d="${MASCOT_PATHS.leftEyeDark}" fill="#0a2540" />
                  <path d="${MASCOT_PATHS.leftEyeSclera}" fill="#fefefd" />
                  <path d="${MASCOT_PATHS.leftEyeCatch}" fill="#fcfcfb" />
                </g>

                <!-- Right Eye Open State -->
                <g id="s3RightEyeOpen" transform="translate(-2, 0)">
                  <path d="${MASCOT_PATHS.rightEyeDark}" fill="#0a2540" />
                  <path d="${MASCOT_PATHS.rightEyeSclera}" fill="#fefefd" />
                  <path d="${MASCOT_PATHS.rightEyeCatch}" fill="#fcfcfb" />
                </g>

                <!-- Right Eye Cheeky Wink State! -->
                <g id="s3RightEyeWink" opacity="0">
                  <path d="M1155,478 Q1180,450 1205,476" fill="none" stroke="#0a2540" stroke-width="11" stroke-linecap="round" />
                  <path d="M1202,473 L1215,464 M1204,479 L1216,478" fill="none" stroke="#0a2540" stroke-width="6.5" stroke-linecap="round" />
                </g>

                <!-- Confident Beaming Smile -->
                <path d="${MASCOT_PATHS.mouthSmile}" fill="#0a2540" />
                <path d="${MASCOT_PATHS.mouthTongue}" fill="#ff1fa9" />
                <path d="${MASCOT_PATHS.chinCrease}" fill="#0a2540" />
              </g>
            </g>

            <!-- Right Arm (Confident Thumbs-Up / Relaxed Hip Pose on Zoom-Out) -->
            <g id="s3RightArm"></g>

            <!-- Wink Sparkle Star Beside Winking Eye -->
            <g id="s3WinkSparkle" opacity="0" transform="translate(52, 146)">
              <path d="M0,-15 L3.8,-3.8 L15,0 L3.8,3.8 L0,15 L-3.8,3.8 L-15,0 L-3.8,-3.8 Z" fill="#ffde59" stroke="#0a2540" stroke-width="2" stroke-linejoin="round" />
            </g>
          </g>

          <!-- 6. Foreground Mascot Left Arm + Photorealistic Retail Price Gun (Enters Closeup & Tags Box!) -->
          <g id="s3TaggingArmLayer">
            <path id="s3GunSleeveOuter" d="" fill="none" stroke="#0a2540" stroke-width="20" stroke-linecap="round" />
            <path id="s3GunSleeveInner" d="" fill="none" stroke="#00d09c" stroke-width="12.5" stroke-linecap="round" />
            <!-- Price Gun Anchored at Applicator Roller (0,0) + Wrapped Yellow Cartoon Glove -->
            <g id="s3PriceGunRig">
              <!-- Cartoon Yellow Thumb Behind Top of Pistol Grip -->
              <ellipse cx="104" cy="-48" rx="11" ry="7.5" fill="#ffde59" stroke="#0a2540" stroke-width="2.8" transform="rotate(-18 104 -48)" />
              <!-- Photorealistic Monarch-Style Retail Price Gun -->
              <image href="/assets/how-step3-pricegun.webp" x="-26" y="-82" width="162" height="90" />
              <!-- Cartoon Yellow Glove Palm, Cuff & Trigger-Squeezing Fingers Wrapped Over Handle -->
              <g id="s3GunGloveGrip">
                <ellipse cx="136" cy="-42" rx="9" ry="12" fill="#ffde59" stroke="#0a2540" stroke-width="2.8" transform="rotate(12 136 -42)" />
                <rect x="108" y="-52" width="26" height="22" rx="10" fill="#ffde59" stroke="#0a2540" stroke-width="2.8" transform="rotate(8 121 -41)" />
                <!-- Fingers curled under red squeeze trigger (animate upward when squeezing!) -->
                <g id="s3TriggerFingers">
                  <rect x="94" y="-29" width="24" height="11" rx="5.5" fill="#ffde59" stroke="#0a2540" stroke-width="2.5" transform="rotate(10 106 -23)" />
                  <line x1="102" y1="-28" x2="101" y2="-18" stroke="#0a2540" stroke-width="2" />
                  <line x1="110" y1="-27" x2="109" y2="-17" stroke="#0a2540" stroke-width="2" />
                </g>
              </g>
            </g>
          </g>
        </g>
      </svg>
    `;
  }

  function initStep3Animation() {
    const mount = document.getElementById('howStep3Stage');
    if (!mount) return;

    const S3_SCALE = 0.62;
    const S3_COIN_R = 67.80 * S3_SCALE; // 42.04 px
    const S3_COIN_HUB_Y = 342;
    const MASCOT_WORLD_X = 720;

    mount.innerHTML = buildStep3StageSVG(S3_SCALE, S3_COIN_HUB_Y);

    const camWorldEl = document.getElementById('s3CameraWorld');
    const tagRevealRectEl = document.getElementById('s3TagRevealRect');
    const stickerSheenEl = document.getElementById('s3StickerSheen');
    const stampImpactEl = document.getElementById('s3StampImpact');
    const headPivotEl = document.getElementById('s3MascotHeadPivot');
    const leftBrowEl = document.getElementById('s3LeftBrowGroup');
    const rightBrowEl = document.getElementById('s3RightBrowGroup');
    const rightEyeOpenEl = document.getElementById('s3RightEyeOpen');
    const rightEyeWinkEl = document.getElementById('s3RightEyeWink');
    const winkSparkleEl = document.getElementById('s3WinkSparkle');
    const rightArmEl = document.getElementById('s3RightArm');
    const gunSleeveOuterEl = document.getElementById('s3GunSleeveOuter');
    const gunSleeveInnerEl = document.getElementById('s3GunSleeveInner');
    const priceGunRigEl = document.getElementById('s3PriceGunRig');
    const triggerFingersEl = document.getElementById('s3TriggerFingers');

    // Step 3 Timeline (ms)
    const T_ENTER = 1250;       // 0..1250: Closeup on KitchenAid box; arm + price gun enters view
    const T_PRESS = 1620;       // 1250..1620: Roller presses onto box at left edge of tag
    const T_ROLL_TAG = 2350;    // 1620..2350: Trigger squeeze + price gun rolls out bright "UNBEATABLE PRICES!" tag!
    const T_ADMIRE_TAG = 2950;  // 2350..2950: Tag gleams in closeup!
    const T_ZOOM_OUT = 4350;    // 2950..4350: Smooth zoom-out to mascot's head/face beside tagged box
    const S3_ACT_END = 7200;    // 4350..7200: Confident nod (4500..5550) + cheeky wink & sparkle (5280..6580)

    function s3MascotWorldPt(mx, my, nodDeg, nodY) {
      const lx = (mx - COIN_CX) * S3_SCALE;
      const ly = S3_COIN_HUB_Y + (my - COIN_CY) * S3_SCALE + nodY;
      const pivotY = 278;
      const rad = (nodDeg * Math.PI) / 180;
      const dy = ly - pivotY;
      return {
        x: MASCOT_WORLD_X + lx * Math.cos(rad) - dy * Math.sin(rad),
        y: pivotY + lx * Math.sin(rad) + dy * Math.cos(rad)
      };
    }

    function renderThumbsUpArm(sx, sy, cx, cy, hx, hy) {
      const p = `M${sx.toFixed(1)},${sy.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${hx.toFixed(1)},${hy.toFixed(1)}`;
      return `
        <path d="${p}" fill="none" stroke="#0a2540" stroke-width="20" stroke-linecap="round" />
        <path d="${p}" fill="none" stroke="#00d09c" stroke-width="12.5" stroke-linecap="round" />
        <g transform="translate(${hx.toFixed(1)}, ${hy.toFixed(1)})">
          <ellipse cx="-8" cy="2" rx="8" ry="11" fill="#ffde59" stroke="#0a2540" stroke-width="3" />
          <!-- Thumbs-Up Cartoon Glove -->
          <path d="M-3,-6 L-3,-22 C-3,-28 6,-28 6,-21 L6,-8 Z" fill="#ffde59" stroke="#0a2540" stroke-width="3" stroke-linejoin="round" />
          <rect x="-4" y="-9" width="21" height="21" rx="9" fill="#ffde59" stroke="#0a2540" stroke-width="3" />
          <line x1="5" y1="-3" x2="15" y2="-3" stroke="#0a2540" stroke-width="2.2" stroke-linecap="round" />
          <line x1="5" y1="4" x2="15" y2="4" stroke="#0a2540" stroke-width="2.2" stroke-linecap="round" />
        </g>
      `;
    }

    function renderAt(ms) {
      const t = Math.max(0, Math.min(S3_ACT_END, ms));
      camWorldEl.setAttribute('opacity', '1');

      // 1. Camera Transform: 2.18x Box Closeup (348, 206) -> 1.36x Mascot Head/Face + Tagged Box (548, 212)
      const zoomProgress = easeInOutCubic(clamp01((t - T_ADMIRE_TAG) / (T_ZOOM_OUT - T_ADMIRE_TAG)));
      const camZoom = lerp(2.18, 1.36, zoomProgress);
      const camX = lerp(348, 548, zoomProgress);
      const camY = lerp(206, 212, zoomProgress);
      camWorldEl.setAttribute(
        'transform',
        `translate(540, 225) scale(${camZoom.toFixed(4)}) translate(${(-camX).toFixed(2)}, ${(-camY).toFixed(2)})`
      );

      // 2. Mascot Confident Nod & Cheeky Wink (after zoom-out completes at 4350ms)
      let nodY = 0;
      let nodDeg = 0;
      if (t >= 4500 && t < 5550) {
        // Deliberate confident main nod + smaller second affirmative nod ("Yeah, our prices are that good!")
        const u = (t - 4500) / 1050;
        const mainNod = Math.exp(-Math.pow((u - 0.32) / 0.18, 2));
        const microNod = Math.exp(-Math.pow((u - 0.74) / 0.14, 2)) * 0.45;
        const amt = mainNod + microNod;
        nodY = amt * 12;
        nodDeg = amt * -3.6;
      } else if (t >= 5550) {
        nodY = Math.sin((t - 5550) * 0.0035) * -1.8;
      }

      headPivotEl.setAttribute(
        'transform',
        `translate(0, ${(278 + nodY).toFixed(2)}) rotate(${nodDeg.toFixed(2)}) translate(0, -278)`
      );

      // Cheeky Wink on Viewer's Right Eye (5280..6580ms)
      const isWinking = t >= 5280 && t < 6580;
      rightEyeOpenEl.setAttribute('opacity', isWinking ? '0' : '1');
      rightEyeWinkEl.setAttribute('opacity', isWinking ? '1' : '0');

      if (isWinking) {
        const wu = clamp01((t - 5280) / 220) * (1 - clamp01((t - 6360) / 220));
        leftBrowEl.setAttribute('transform', `translate(0, ${(-9 * wu).toFixed(1)})`);
        rightBrowEl.setAttribute('transform', `translate(0, ${(5 * wu).toFixed(1)})`);
        const spScale = 0.6 + 0.55 * Math.sin(clamp01((t - 5340) / 550) * Math.PI);
        const spRot = (t - 5280) * 0.04;
        const spAlpha = clamp01((t - 5340) / 180) * (1 - clamp01((t - 6150) / 300));
        winkSparkleEl.setAttribute('opacity', spAlpha.toFixed(2));
        winkSparkleEl.setAttribute(
          'transform',
          `translate(56, ${(142 + nodY).toFixed(1)}) rotate(${spRot.toFixed(1)}) scale(${spScale.toFixed(2)})`
        );
      } else {
        leftBrowEl.setAttribute('transform', 'translate(0, -2)');
        rightBrowEl.setAttribute('transform', 'translate(0, -2)');
        winkSparkleEl.setAttribute('opacity', '0');
      }

      // 3. Price Gun Trajectory & Bright "UNBEATABLE PRICES!" Tag Peel-Reveal
      let gunX = 560;
      let gunY = 216;
      let gunAngle = 8;
      let squeezeY = 0;

      if (t < T_ENTER) {
        const u = easeInOutCubic(clamp01(t / T_ENTER));
        gunX = lerp(640, 286, u);
        gunY = lerp(244, 198, u);
        gunAngle = lerp(16, 6, u);
      } else if (t < T_PRESS) {
        const u = easeInOutCubic(clamp01((t - T_ENTER) / (T_PRESS - T_ENTER)));
        gunX = lerp(286, 274, u);
        gunY = lerp(198, 212, u);
        gunAngle = lerp(6, -11, u);
        squeezeY = -4.5 * u;
      } else if (t < T_ROLL_TAG) {
        // Squeeze trigger & roll price gun across KitchenAid box to apply bright tag!
        const u = easeInOutCubic(clamp01((t - T_PRESS) / (T_ROLL_TAG - T_PRESS)));
        gunX = lerp(274, 434, u);
        gunY = lerp(212, 194, u);
        gunAngle = lerp(-11, -5, u);
        squeezeY = -4.5;
      } else if (t < T_ADMIRE_TAG) {
        // Lift gun slightly away so full bright "UNBEATABLE PRICES!" tag shines in closeup
        const u = easeInOutCubic(clamp01((t - T_ROLL_TAG) / (T_ADMIRE_TAG - T_ROLL_TAG)));
        gunX = lerp(434, 495, u);
        gunY = lerp(194, 214, u);
        gunAngle = lerp(-5, 8, u);
        squeezeY = lerp(-4.5, 0, u);
      } else {
        // Retract comfortably to mascot's side as camera zooms out
        const u = easeInOutCubic(clamp01((t - T_ADMIRE_TAG) / (T_ZOOM_OUT - T_ADMIRE_TAG)));
        gunX = lerp(495, 558, u);
        gunY = lerp(214, 294, u);
        gunAngle = lerp(8, 18, u);
      }

      // Progressive sticker reveal behind the applicator roller
      let revealW = 0;
      if (t >= T_PRESS) {
        const ru = clamp01((t - T_PRESS) / (T_ROLL_TAG - T_PRESS));
        revealW = lerp(0, 190, easeInOutCubic(ru));
      }
      tagRevealRectEl.setAttribute('width', revealW.toFixed(1));

      // Stamp impact lines at moment roller presses down
      if (t >= T_PRESS - 60 && t < T_PRESS + 280) {
        const ia = 1 - Math.abs(t - (T_PRESS + 80)) / 200;
        stampImpactEl.setAttribute('opacity', clamp01(ia).toFixed(2));
      } else {
        stampImpactEl.setAttribute('opacity', '0');
      }

      // Specular sheen sweep across bright "UNBEATABLE PRICES!" tag right after application
      if (t >= T_ROLL_TAG && t < T_ROLL_TAG + 650) {
        const su = (t - T_ROLL_TAG) / 650;
        const sx = lerp(-20, 195, su);
        stickerSheenEl.setAttribute('transform', `translate(${sx.toFixed(1)}, 0)`);
        stickerSheenEl.setAttribute('opacity', (Math.sin(su * Math.PI) * 0.65).toFixed(2));
      } else {
        stickerSheenEl.setAttribute('opacity', '0');
      }

      // Update Price Gun Rig &Mascot Left Sleeve Connection
      priceGunRigEl.setAttribute(
        'transform',
        `translate(${gunX.toFixed(1)}, ${gunY.toFixed(1)}) rotate(${gunAngle.toFixed(1)})`
      );
      triggerFingersEl.setAttribute('transform', `translate(0, ${squeezeY.toFixed(1)})`);

      const radG = (gunAngle * Math.PI) / 180;
      const cuffLocalX = 138;
      const cuffLocalY = -42;
      const wristWorldX = gunX + cuffLocalX * Math.cos(radG) - cuffLocalY * Math.sin(radG);
      const wristWorldY = gunY + cuffLocalX * Math.sin(radG) + cuffLocalY * Math.cos(radG);

      const lShoulderWorld = s3MascotWorldPt(1086, 556, nodDeg, nodY);
      const elbowWorldX = (lShoulderWorld.x + wristWorldX) * 0.5 + 14;
      const elbowWorldY = Math.max(lShoulderWorld.y, wristWorldY) + 26;
      const sleeveD = `M${lShoulderWorld.x.toFixed(1)},${lShoulderWorld.y.toFixed(1)} Q${elbowWorldX.toFixed(1)},${elbowWorldY.toFixed(1)} ${wristWorldX.toFixed(1)},${wristWorldY.toFixed(1)}`;
      gunSleeveOuterEl.setAttribute('d', sleeveD);
      gunSleeveInnerEl.setAttribute('d', sleeveD);

      // 4. Mascot Right Arm (Confident Thumbs-Up in Mascot Local Coords during Zoom-Out!)
      const rShoulderWorld = s3MascotWorldPt(1206, 556, nodDeg, nodY);
      const rSx = rShoulderWorld.x - MASCOT_WORLD_X;
      const rSy = rShoulderWorld.y;
      const thumbRaise = easeOutBack(clamp01((t - 4200) / 480));
      const rHx = lerp(rSx + 34, rSx + 58, thumbRaise);
      const rHy = lerp(rSy + 32, rSy - 6, thumbRaise);
      rightArmEl.innerHTML = renderThumbsUpArm(
        rSx,
        rSy,
        rSx + 36,
        rSy + 28,
        rHx,
        rHy
      );
    }

    renderAt(0);
    return { mount, duration: S3_ACT_END, renderAt };
  }

  function buildRaisedBinBack(idx, x, items) {
    // 6'x3' light-grey raised bin back interior + colorful rummage merchandise pile (in front of mascot & bag!)
    return `
      <g transform="translate(${x}, 22)">
        <!-- Back Left & Right Recessed Legs -->
        <rect x="18" y="312" width="9" height="72" rx="2" fill="#94A3B8" stroke="#475569" stroke-width="1.5" />
        <rect x="201" y="312" width="9" height="72" rx="2" fill="#94A3B8" stroke="#475569" stroke-width="1.5" />
        <!-- 3D Recessed Bin Interior Cavity (y=244..264 + 22 = 266..286) -->
        <polygon points="10,244 218,244 228,264 0,264" fill="#CBD5E1" stroke="#64748B" stroke-width="2" stroke-linejoin="round" />
        <polygon points="14,248 214,248 220,264 8,264" fill="#94A3B8" />
        <!-- Assorted Colorful Treasure-Hunt Merchandise Inside Bin (In Front of Mascot!) -->
        <g>
          ${items}
        </g>
      </g>
    `;
  }

  function buildRaisedBinFront(x, priceStr, accentColor) {
    // 6'x3' light-grey raised bin front wall + front legs + bold "EVERYTHING $X" plaque
    return `
      <g transform="translate(${x}, 22)">
        <!-- Floor Contact Shadow -->
        <ellipse cx="114" cy="394" rx="112" ry="7" fill="#332B22" opacity="0.28" />
        <!-- Sturdy Light-Grey Tubular Steel Front Legs & Feet -->
        <rect x="14" y="320" width="12" height="74" rx="3" fill="#CBD5E1" stroke="#475569" stroke-width="2" />
        <rect x="202" y="320" width="12" height="74" rx="3" fill="#CBD5E1" stroke="#475569" stroke-width="2" />
        <rect x="11" y="389" width="18" height="6" rx="2" fill="#334155" />
        <rect x="199" y="389" width="18" height="6" rx="2" fill="#334155" />

        <!-- Light-Grey 6'x3' Raised Bin Trough Front Wall -->
        <rect x="0" y="262" width="228" height="60" rx="5" fill="url(#s4GreyBinGrad)" stroke="#475569" stroke-width="2.2" />
        <!-- Rolled Top Rim Lip -->
        <rect x="-3" y="258" width="234" height="8" rx="4" fill="#F1F5F9" stroke="#475569" stroke-width="1.8" />
        <!-- Subtle Molded Structural Ribs on Light-Grey Side -->
        <line x1="20" y1="272" x2="20" y2="314" stroke="#94A3B8" stroke-width="2" stroke-linecap="round" />
        <line x1="208" y1="272" x2="208" y2="314" stroke="#94A3B8" stroke-width="2" stroke-linecap="round" />

        <!-- Bold Retail Bin Sign: "EVERYTHING $4 / $3 / $2 / $1" -->
        <g transform="translate(114, 293)">
          <rect x="-78" y="-22" width="156" height="44" rx="9" fill="#FFFFFF" stroke="#0a2540" stroke-width="2.4" />
          <rect x="-74" y="-18" width="148" height="14" rx="4" fill="${accentColor}" />
          <text x="0" y="-8" text-anchor="middle" fill="#0a2540" font-family="'Bricolage Grotesque', sans-serif" font-size="9" font-weight="800" letter-spacing="0.09em" data-i18n="how_s4_every">EVERYTHING</text>
          <text x="0" y="16" text-anchor="middle" fill="#0a2540" font-family="'Paytone One', 'Bricolage Grotesque', sans-serif" font-size="22" font-weight="900">${priceStr}</text>
        </g>
      </g>
    `;
  }

  function buildStep4StageSVG(s4Scale, s4CoinHubY) {
    const bin1Items = `
      <!-- Headphones Box, Insulated Tumbler, Kitchen Box, Tool Case, Smart Bulb -->
      <g transform="translate(20, 224) rotate(-7 20 18)">
        <rect x="0" y="0" width="38" height="34" rx="3" fill="#FB7185" stroke="#0a2540" stroke-width="1.8" />
        <path d="M11,22 A8,8 0 0,1 27,22" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" />
        <rect x="9" y="20" width="4" height="7" rx="1.5" fill="#FFFFFF" />
        <rect x="25" y="20" width="4" height="7" rx="1.5" fill="#FFFFFF" />
      </g>
      <g transform="translate(64, 218) rotate(5 14 20)">
        <line x1="14" y1="-6" x2="17" y2="6" stroke="#CBD5E1" stroke-width="2.5" stroke-linecap="round" />
        <rect x="4" y="4" width="20" height="5" rx="2" fill="#FFFFFF" stroke="#0a2540" stroke-width="1.6" />
        <polygon points="5,9 23,9 20,38 8,38" fill="#38BDF8" stroke="#0a2540" stroke-width="1.8" />
      </g>
      <g transform="translate(98, 228) rotate(-4 20 16)">
        <rect x="0" y="0" width="40" height="30" rx="3" fill="#FBBF24" stroke="#0a2540" stroke-width="1.8" />
        <rect x="6" y="6" width="28" height="10" rx="1.5" fill="#0a2540" />
      </g>
      <g transform="translate(144, 223) rotate(6 18 18)">
        <rect x="0" y="0" width="36" height="34" rx="3" fill="#A78BFA" stroke="#0a2540" stroke-width="1.8" />
        <circle cx="18" cy="17" r="8" fill="#FFFFFF" opacity="0.85" />
      </g>
      <g transform="translate(182, 230) rotate(-6 15 14)">
        <rect x="0" y="0" width="30" height="28" rx="3" fill="#34D399" stroke="#0a2540" stroke-width="1.8" />
        <line x1="6" y1="10" x2="24" y2="10" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" />
      </g>
    `;
    const bin2Items = `
      <g transform="translate(18, 226) rotate(6 19 16)">
        <rect x="0" y="0" width="38" height="32" rx="3" fill="#60A5FA" stroke="#0a2540" stroke-width="1.8" />
        <rect x="7" y="7" width="24" height="14" rx="2" fill="#FFFFFF" opacity="0.88" />
      </g>
      <g transform="translate(62, 221) rotate(-7 17 18)">
        <rect x="0" y="0" width="34" height="36" rx="3" fill="#F472B6" stroke="#0a2540" stroke-width="1.8" />
        <circle cx="17" cy="16" r="7" fill="#FFFBEB" />
      </g>
      <g transform="translate(102, 226) rotate(4 19 16)">
        <rect x="0" y="0" width="38" height="32" rx="3" fill="#34D399" stroke="#0a2540" stroke-width="1.8" />
        <path d="M10,16 L28,16 M19,8 L19,24" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" />
      </g>
      <g transform="translate(145, 222) rotate(-5 17 18)">
        <rect x="0" y="0" width="34" height="35" rx="3" fill="#FBBF24" stroke="#0a2540" stroke-width="1.8" />
        <rect x="7" y="8" width="20" height="8" rx="1.5" fill="#0a2540" />
      </g>
      <g transform="translate(181, 229) rotate(8 15 14)">
        <rect x="0" y="0" width="30" height="29" rx="3" fill="#FB923C" stroke="#0a2540" stroke-width="1.8" />
        <circle cx="15" cy="14" r="6" fill="#FFFFFF" opacity="0.85" />
      </g>
    `;
    const bin3Items = `
      <g transform="translate(22, 225) rotate(-6 18 16)">
        <rect x="0" y="0" width="36" height="33" rx="3" fill="#FBBF24" stroke="#0a2540" stroke-width="1.8" />
        <rect x="6" y="7" width="24" height="9" rx="1.5" fill="#0a2540" />
      </g>
      <g transform="translate(63, 222) rotate(7 18 18)">
        <rect x="0" y="0" width="36" height="35" rx="3" fill="#FB7185" stroke="#0a2540" stroke-width="1.8" />
        <circle cx="18" cy="17" r="7.5" fill="#FFFFFF" opacity="0.88" />
      </g>
      <g transform="translate(105, 227) rotate(-5 17 15)">
        <rect x="0" y="0" width="34" height="31" rx="3" fill="#38BDF8" stroke="#0a2540" stroke-width="1.8" />
        <rect x="6" y="7" width="22" height="12" rx="2" fill="#FFFFFF" opacity="0.85" />
      </g>
      <g transform="translate(143, 221) rotate(6 18 18)">
        <rect x="0" y="0" width="36" height="36" rx="3" fill="#A78BFA" stroke="#0a2540" stroke-width="1.8" />
        <path d="M10,18 L26,18" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" />
      </g>
      <g transform="translate(182, 229) rotate(-7 14 14)">
        <rect x="0" y="0" width="28" height="29" rx="3" fill="#4ADE80" stroke="#0a2540" stroke-width="1.8" />
        <circle cx="14" cy="14" r="5.5" fill="#FFFFFF" opacity="0.85" />
      </g>
    `;
    const bin4Items = `
      <g transform="translate(20, 224) rotate(5 18 17)">
        <rect x="0" y="0" width="36" height="34" rx="3" fill="#34D399" stroke="#0a2540" stroke-width="1.8" />
        <rect x="7" y="7" width="22" height="12" rx="2" fill="#FFFFFF" opacity="0.88" />
      </g>
      <g transform="translate(62, 221) rotate(-8 18 18)">
        <rect x="0" y="0" width="36" height="36" rx="3" fill="#FBBF24" stroke="#0a2540" stroke-width="1.8" />
        <circle cx="18" cy="17" r="7.5" fill="#0a2540" opacity="0.8" />
      </g>
      <g transform="translate(104, 226) rotate(6 18 16)">
        <rect x="0" y="0" width="36" height="32" rx="3" fill="#F472B6" stroke="#0a2540" stroke-width="1.8" />
        <path d="M18,6 L18,26 M8,16 L28,16" stroke="#FFFBEB" stroke-width="2.4" />
      </g>
      <g transform="translate(144, 222) rotate(-4 17 17)">
        <rect x="0" y="0" width="34" height="35" rx="3" fill="#60A5FA" stroke="#0a2540" stroke-width="1.8" />
        <rect x="6" y="8" width="22" height="10" rx="1.5" fill="#FFFFFF" opacity="0.88" />
      </g>
      <g transform="translate(180, 228) rotate(7 15 15)">
        <rect x="0" y="0" width="30" height="30" rx="3" fill="#FB7185" stroke="#0a2540" stroke-width="1.8" />
        <circle cx="15" cy="15" r="6" fill="#FFFFFF" opacity="0.85" />
      </g>
    `;

    return `
      <svg id="s4BinsSvg" viewBox="0 0 1080 450" aria-hidden="true" class="w-full h-auto block select-none">
        <defs>
          <linearGradient id="s4GreyBinGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#E5E9F0" />
            <stop offset="65%" stop-color="#CBD5E1" />
            <stop offset="100%" stop-color="#B6C2D1" />
          </linearGradient>
          <clipPath id="s4TorsoClip">
            <path d="${MASCOT_PATHS.torsoFill}" />
          </clipPath>
          <clipPath id="s4LeftSocketClip">
            <path d="${MASCOT_PATHS.leftSocketFull}" />
          </clipPath>
          <clipPath id="s4RightSocketClip">
            <path d="${MASCOT_PATHS.rightSocketFull}" />
          </clipPath>
        </defs>

        <!-- 1. Photorealistic Out-of-Focus Retail Bokeh & Warm Polished Showroom Floor -->
        <image href="/assets/how-step4-floor.webp" x="0" y="0" width="1080" height="450" preserveAspectRatio="xMidYMid slice" />

        <!-- 2. Mascot, Coin & Blue Tote Bag Standing 100% BEHIND the Bins AND BEHIND the Bin Products! -->
        <g id="s4BehindBinsLayer">
          <g id="s4MascotRoot" transform="translate(156, 0)">
            <ellipse cx="0" cy="392" rx="38" ry="6" fill="#332B22" opacity="0.30" />

            <!-- Rolling Gold $ Coin Foot (Behind both back & front bin legs!) -->
            <g id="s4MascotCoin" transform="translate(0, ${s4CoinHubY.toFixed(2)}) rotate(0) scale(${s4Scale.toFixed(4)}) translate(-${COIN_CX}, -${COIN_CY})">
              <path d="${MASCOT_PATHS.coinOutline}" fill="#0a2540" />
              <path d="${MASCOT_PATHS.coinFill}" fill="#ffde59" />
              <path d="${MASCOT_PATHS.coinShade}" fill="#f59e0b" opacity="0.28" />
              <path d="${MASCOT_PATHS.coinHighlight}" fill="#ffffff" opacity="0.45" />
              <path d="${MASCOT_PATHS.coinDollar}" fill="#0a2540" />
            </g>

            <!-- Mascot Torso & Canonical Face Peering Down Into the Bins (Behind the Products!) -->
            <g id="s4MascotTorsoPivot">
              <g transform="translate(0, ${s4CoinHubY.toFixed(2)}) scale(${s4Scale.toFixed(4)}) translate(-${COIN_CX}, -${COIN_CY})">
                <path d="${MASCOT_PATHS.torsoOuterSmooth}" fill="#0a2540" />
                <path d="${MASCOT_PATHS.torsoFill}" fill="#00d09c" />
                <path d="${MASCOT_PATHS.torsoHighlight}" fill="#00d09c" />
                <g clip-path="url(#s4TorsoClip)">
                  <path d="${MASCOT_PATHS.torsoShade}" fill="#059669" opacity="0.42" />
                </g>
                <path d="${MASCOT_PATHS.torsoHighlight}" fill="#7ef7d4" opacity="0.55" />

                <!-- Expressive Eyebrows (Shoot Up High on Surprise!) -->
                <g id="s4BrowsGroup" transform="translate(0, -3)">
                  <path d="${MASCOT_PATHS.leftBrow}" fill="#0a2540" />
                  <path d="${MASCOT_PATHS.rightBrow}" fill="#0a2540" />
                </g>

                <!-- Canonical Left Eye + Curved C-Nose + Downward-Looking Socket-Clipped Pupil -->
                <path d="${MASCOT_PATHS.leftEyeDark}" fill="#0a2540" />
                <path d="${MASCOT_PATHS.leftSocketFull}" fill="#fefefd" />
                <g clip-path="url(#s4LeftSocketClip)">
                  <g id="s4PupilLeft" transform="translate(0, 12)">
                    <ellipse cx="1125.5" cy="475.5" rx="10.8" ry="16.8" fill="#0a2540" />
                    <path d="${MASCOT_PATHS.leftEyeCatch}" fill="#fcfcfb" />
                  </g>
                </g>

                <!-- Canonical Right Eye + Cheek Crease + Downward-Looking Socket-Clipped Pupil -->
                <path d="${MASCOT_PATHS.rightEyeDark}" fill="#0a2540" />
                <path d="${MASCOT_PATHS.rightSocketFull}" fill="#fefefd" />
                <g clip-path="url(#s4RightSocketClip)">
                  <g id="s4PupilRight" transform="translate(0, 12)">
                    <ellipse cx="1181.5" cy="477.5" rx="11.6" ry="17.2" fill="#0a2540" />
                    <path d="${MASCOT_PATHS.rightEyeCatch}" fill="#fcfcfb" />
                  </g>
                </g>

                <path d="${MASCOT_PATHS.chinCrease}" fill="#0a2540" />

                <!-- Eager Happy Smile -->
                <g id="s4FaceEager">
                  <path d="${MASCOT_PATHS.mouthSmile}" fill="#0a2540" />
                  <path d="${MASCOT_PATHS.mouthTongue}" fill="#ff1fa9" />
                </g>

                <!-- Shocked Surprised "O" Gasp Below Canonical C-Nose! -->
                <g id="s4FaceSurprised" opacity="0">
                  <ellipse cx="1149" cy="539" rx="18.5" ry="21.5" fill="#0a2540" />
                  <path d="M1135,549 Q1149,538 1163,549 A15,12 0 0,1 1135,549 Z" fill="#ff1fa9" />
                </g>
              </g>
            </g>

            <!-- Surprise Callout Bubble Above Mascot ("$4?!", "$3?!", "$2?!", "$1?!") -->
            <g id="s4SurpriseBubble" opacity="0" transform="translate(0, 102)">
              <line x1="-46" y1="16" x2="-62" y2="2" stroke="#ffde59" stroke-width="3.5" stroke-linecap="round" />
              <line x1="46" y1="16" x2="62" y2="2" stroke="#ff1fa9" stroke-width="3.5" stroke-linecap="round" />
              <rect x="-38" y="-16" width="76" height="30" rx="15" fill="#ffde59" stroke="#0a2540" stroke-width="2.6" />
              <text id="s4SurpriseText" x="0" y="5" text-anchor="middle" fill="#0a2540" font-family="'Paytone One', 'Bricolage Grotesque', sans-serif" font-size="17" font-weight="900">$4?!</text>
            </g>
          </g>

          <!-- Mascot Left Arm & Royal-Blue Tote Bag Held BEHIND the Bins & Products -->
          <g id="s4LeftBagArm"></g>
          <g id="s4BlueBagGroup" transform="translate(68, 162)">
            <image href="/assets/how-step4-bluebag.webp" x="-52" y="-26" width="104" height="126" />
            <g id="s4BagLoot1" opacity="0">
              <g transform="translate(-34, -8) rotate(-10 14 14)">
                <rect x="0" y="0" width="28" height="28" rx="3" fill="#FB7185" stroke="#0a2540" stroke-width="1.8" />
                <path d="M8,18 A6,6 0 0,1 20,18" fill="none" stroke="#FFFFFF" stroke-width="2" />
              </g>
              <g transform="translate(-4, -14) rotate(7 10 15)">
                <line x1="10" y1="-5" x2="12" y2="4" stroke="#E2E8F0" stroke-width="2.2" stroke-linecap="round" />
                <polygon points="2,4 18,4 16,28 4,28" fill="#38BDF8" stroke="#0a2540" stroke-width="1.8" />
              </g>
            </g>
            <g id="s4BagLoot2" opacity="0">
              <g transform="translate(10, -16) rotate(12 14 14)">
                <rect x="0" y="0" width="28" height="28" rx="3" fill="#FBBF24" stroke="#0a2540" stroke-width="1.8" />
                <rect x="5" y="6" width="18" height="7" rx="1" fill="#0a2540" />
              </g>
              <g transform="translate(-22, -20) rotate(-6 13 13)">
                <rect x="0" y="0" width="26" height="26" rx="3" fill="#34D399" stroke="#0a2540" stroke-width="1.8" />
                <circle cx="13" cy="13" r="5" fill="#FFFFFF" opacity="0.88" />
              </g>
            </g>
            <g id="s4BagLoot3" opacity="0">
              <g transform="translate(-38, -24) rotate(-14 13 13)">
                <rect x="0" y="0" width="26" height="26" rx="3" fill="#A78BFA" stroke="#0a2540" stroke-width="1.8" />
                <rect x="5" y="6" width="16" height="9" rx="1.5" fill="#FFFFFF" opacity="0.88" />
              </g>
              <g transform="translate(-2, -27) rotate(8 14 13)">
                <rect x="0" y="0" width="28" height="26" rx="3" fill="#FB923C" stroke="#0a2540" stroke-width="1.8" />
                <circle cx="14" cy="13" r="5" fill="#FFFFFF" opacity="0.85" />
              </g>
            </g>
            <g id="s4BagLoot4" opacity="0">
              <g transform="translate(-20, -34) rotate(-4 15 14)">
                <rect x="0" y="0" width="30" height="28" rx="3" fill="#F472B6" stroke="#0a2540" stroke-width="1.8" />
                <path d="M15,4 L15,24 M5,14 L25,14" stroke="#FFFBEB" stroke-width="2.2" />
              </g>
              <g transform="translate(12, -30) rotate(14 13 13)">
                <rect x="0" y="0" width="26" height="26" rx="3" fill="#4ADE80" stroke="#0a2540" stroke-width="1.8" />
                <rect x="5" y="6" width="16" height="8" rx="1.5" fill="#FFFFFF" opacity="0.88" />
              </g>
            </g>
            <image href="/assets/how-step4-bluebag-front.webp" x="-52" y="-26" width="104" height="126" />
            <g transform="translate(8, -14)">
              <rect x="-9" y="-7" width="18" height="14" rx="7" fill="#ffde59" stroke="#0a2540" stroke-width="2.6" />
              <line x1="-3" y1="-5" x2="-3" y2="5" stroke="#0a2540" stroke-width="1.8" />
              <line x1="3" y1="-5" x2="3" y2="5" stroke="#0a2540" stroke-width="1.8" />
            </g>
          </g>

          <!-- Mascot Right Arm When Behind Bins (Rolling, Looking Down, Surprised, Celebrating) -->
          <g id="s4RightBehindArm"></g>
        </g>

        <!-- 3. Back Interior, Recessed Legs & Colorful Rummage Products (IN FRONT of Mascot & Blue Bag!) -->
        <g id="s4BinsBackLayer">
          ${buildRaisedBinBack(0, 42, bin1Items)}
          ${buildRaisedBinBack(1, 294, bin2Items)}
          ${buildRaisedBinBack(2, 546, bin3Items)}
          ${buildRaisedBinBack(3, 798, bin4Items)}
        </g>

        <!-- 4. Active Pluck Over Back Rim (Only Visible During Grab Arc Into Blue Bag; Still Behind Front Bin Wall!) -->
        <g id="s4ForegroundAction">
          <g id="s4FlyingItem" opacity="0">
            <rect id="s4FlyingBox" x="-15" y="-14" width="30" height="28" rx="4" fill="#FB7185" stroke="#0a2540" stroke-width="2.2" />
            <rect x="-9" y="-8" width="18" height="8" rx="1.5" fill="#FFFFFF" opacity="0.88" />
          </g>
          <g id="s4RightGrabArm"></g>
        </g>

        <!-- 5. Front Light-Grey 6'x3' Raised Bin Walls, Front Legs & Bold "EVERYTHING $4 / $3 / $2 / $1" Signs -->
        <g id="s4BinsFrontLayer">
          ${buildRaisedBinFront(42, '$4', '#00d09c')}
          ${buildRaisedBinFront(294, '$3', '#38BDF8')}
          ${buildRaisedBinFront(546, '$2', '#ffde59')}
          ${buildRaisedBinFront(798, '$1', '#ff1fa9')}
        </g>
      </svg>
    `;
  }

  function initStep4Animation() {
    const mount = document.getElementById('howStep4Stage');
    if (!mount) return;

    // Exact non-slip math: 252px spacing between bin centers = 1 exact 360-deg coin revolution!
    const BIN_CENTERS = [156, 408, 660, 912];
    const BIN_PRICES = ['$4?!', '$3?!', '$2?!', '$1?!'];
    const ITEM_COLORS = ['#FB7185', '#FBBF24', '#A78BFA', '#F472B6'];

    const S4_COIN_R = 252 / (2 * Math.PI); // 40.107 px -> 1 rev = 252.0 px!
    const S4_SCALE = S4_COIN_R / 67.80;    // 0.5915
    const S4_FLOOR_Y = 392;                // Behind the raised bin legs & cavity!
    const S4_COIN_HUB_Y = S4_FLOOR_Y - S4_COIN_R; // 351.89 px

    mount.innerHTML = buildStep4StageSVG(S4_SCALE, S4_COIN_HUB_Y);

    const mascotRootEl = document.getElementById('s4MascotRoot');
    const mascotCoinEl = document.getElementById('s4MascotCoin');
    const torsoPivotEl = document.getElementById('s4MascotTorsoPivot');
    const browsGroupEl = document.getElementById('s4BrowsGroup');
    const pupilLeftEl = document.getElementById('s4PupilLeft');
    const pupilRightEl = document.getElementById('s4PupilRight');
    const faceEagerEl = document.getElementById('s4FaceEager');
    const faceSurprisedEl = document.getElementById('s4FaceSurprised');
    const surpriseBubbleEl = document.getElementById('s4SurpriseBubble');
    const surpriseTextEl = document.getElementById('s4SurpriseText');
    const leftBagArmEl = document.getElementById('s4LeftBagArm');
    const rightBehindArmEl = document.getElementById('s4RightBehindArm');
    const rightGrabArmEl = document.getElementById('s4RightGrabArm');
    const blueBagGroupEl = document.getElementById('s4BlueBagGroup');
    const flyingItemEl = document.getElementById('s4FlyingItem');
    const flyingBoxEl = document.getElementById('s4FlyingBox');
    const lootEls = [
      document.getElementById('s4BagLoot1'),
      document.getElementById('s4BagLoot2'),
      document.getElementById('s4BagLoot3'),
      document.getElementById('s4BagLoot4')
    ];

    // 4-Stop Schedule (ms): Each bin stop = Look Down Into Bin (360ms) -> Get Surprised! (840ms) -> Grab & Stuff Bag (960ms) -> Roll (600ms)
    const STOPS = [
      { start: 0, lookEnd: 360, surpriseEnd: 1200, grabEnd: 2160, moveEnd: 2760 },
      { start: 2760, lookEnd: 3120, surpriseEnd: 3960, grabEnd: 4920, moveEnd: 5520 },
      { start: 5520, lookEnd: 5880, surpriseEnd: 6720, grabEnd: 7680, moveEnd: 8280 },
      { start: 8280, lookEnd: 8640, surpriseEnd: 9520, grabEnd: 10480, moveEnd: 10480 }
    ];
    const S4_ACT_END = 11250;

    function s4WorldShoulder(mx, my, mascotX, hopY, leanDeg) {
      const lx = (mx - COIN_CX) * S4_SCALE;
      const ly = S4_COIN_HUB_Y + (my - COIN_CY) * S4_SCALE + hopY;
      const pivotY = 248;
      const rad = (leanDeg * Math.PI) / 180;
      const dy = ly - pivotY;
      return {
        x: mascotX + lx * Math.cos(rad) - dy * Math.sin(rad),
        y: pivotY + lx * Math.sin(rad) + dy * Math.cos(rad)
      };
    }

    function renderAt(ms) {
      const t = Math.max(0, Math.min(S4_ACT_END, ms));
      const fade = 1;

      // Determine active bin index, mascot X, downward gaze, and surprise reaction!
      let mascotX = BIN_CENTERS[0];
      let hopY = 0;
      let leanDeg = 3.5;
      let surprised = false;
      let activeBin = 0;
      let grabProgress = -1; // 0..1 while grabbing & stuffing item into bag
      let bagSquash = 0;
      let pupilDx = 0;
      let pupilDy = 12.5; // Looking straight DOWN into the bin!
      let pupilScale = 1;
      let browLiftY = -3;

      for (let i = 0; i < 4; i++) {
        const s = STOPS[i];
        if (t >= s.start && (i === 3 || t < s.moveEnd)) {
          activeBin = i;
          if (t < s.lookEnd) {
            // Beat 1: Mascot leans slightly forward behind the bin and scans DOWN at the products!
            mascotX = BIN_CENTERS[i];
            const lu = clamp01((t - s.start) / (s.lookEnd - s.start));
            leanDeg = lerp(2.5, 5.5, lu);
            hopY = lerp(0, 2.5, lu);
            pupilDx = Math.sin(lu * Math.PI * 2) * 3.5;
            pupilDy = lerp(9.5, 13.5, lu);
            browLiftY = -2;
          } else if (t < s.surpriseEnd) {
            // Beat 2: Looking DOWN at the deal, he gets SURPRISED ("$4?!" -> "$3?!" -> "$2?!" -> "$1?!")!
            mascotX = BIN_CENTERS[i];
            const su = clamp01((t - s.lookEnd) / (s.surpriseEnd - s.lookEnd));
            const pop = Math.sin(Math.min(1, su * 1.45) * Math.PI);
            const amp = 8 + i * 2.5;
            hopY = -pop * amp;
            leanDeg = lerp(5.5, -2.5, Math.min(1, su * 2.2));
            surprised = true;
            // Eyes stay aimed DOWN into the bin while pupils shrink slightly in shock & brows shoot up!
            pupilDx = 0;
            pupilDy = 12.5;
            pupilScale = 0.80;
            browLiftY = -16;
          } else if (t < s.grabEnd) {
            // Beat 3: Looking down into the bin -> plucking gem -> watching it drop into his blue tote bag!
            mascotX = BIN_CENTERS[i];
            grabProgress = clamp01((t - s.surpriseEnd) / (s.grabEnd - s.surpriseEnd));
            leanDeg = Math.sin(grabProgress * Math.PI) * 6;
            hopY = -Math.abs(Math.sin(grabProgress * Math.PI * 2)) * 3;
            pupilDx = grabProgress < 0.4 ? 5 : lerp(5, -8, (grabProgress - 0.4) / 0.6);
            pupilDy = grabProgress < 0.4 ? 13 : lerp(13, 5, (grabProgress - 0.4) / 0.6);
            browLiftY = -6;
            if (grabProgress > 0.72) {
              bagSquash = Math.sin(((grabProgress - 0.72) / 0.28) * Math.PI);
            }
          } else if (i < 3 && t < s.moveEnd) {
            // Beat 4: Brisk eager roll behind the bins on his $ coin to the next bin!
            const mu = easeInOutCubic(clamp01((t - s.grabEnd) / (s.moveEnd - s.grabEnd)));
            mascotX = lerp(BIN_CENTERS[i], BIN_CENTERS[i + 1], mu);
            leanDeg = Math.sin(mu * Math.PI) * 5;
            pupilDx = 6.5;
            pupilDy = 9.5;
            browLiftY = -4;
          } else {
            // Finale: Happy hop behind the $1 bin glancing proudly between the $1 bin and his packed bag!
            mascotX = BIN_CENTERS[3];
            hopY = -Math.abs(Math.sin((t - s.grabEnd) * 0.006)) * 5;
            leanDeg = Math.sin((t - s.grabEnd) * 0.004) * 2.5;
            pupilDx = -5;
            pupilDy = 8;
            browLiftY = -8;
          }
          break;
        }
      }

      // Exact non-slip clockwise $ coin rotation (+360 deg per bin -> upright at EVERY bin!)
      const distMoved = mascotX - BIN_CENTERS[0];
      const coinDeg = (distMoved / S4_COIN_R) * (180 / Math.PI);

      mascotRootEl.setAttribute('transform', `translate(${mascotX.toFixed(2)}, 0)`);
      mascotRootEl.setAttribute('opacity', fade.toFixed(3));
      document.getElementById('s4ForegroundAction').setAttribute('opacity', fade.toFixed(3));

      mascotCoinEl.setAttribute(
        'transform',
        `translate(0, ${(S4_COIN_HUB_Y + hopY * 0.35).toFixed(2)}) rotate(${coinDeg.toFixed(2)}) scale(${S4_SCALE.toFixed(4)}) translate(-${COIN_CX}, -${COIN_CY})`
      );
      torsoPivotEl.setAttribute(
        'transform',
        `translate(0, ${(248 + hopY).toFixed(2)}) rotate(${leanDeg.toFixed(2)}) translate(0, -248)`
      );

      // Update downward pupil gaze & eyebrows
      browsGroupEl.setAttribute('transform', `translate(0, ${browLiftY.toFixed(1)})`);
      pupilLeftEl.setAttribute(
        'transform',
        `translate(${(1125.5 + pupilDx).toFixed(1)}, ${(475.5 + pupilDy).toFixed(1)}) scale(${pupilScale.toFixed(2)}) translate(-1125.5, -475.5)`
      );
      pupilRightEl.setAttribute(
        'transform',
        `translate(${(1181.5 + pupilDx).toFixed(1)}, ${(477.5 + pupilDy).toFixed(1)}) scale(${pupilScale.toFixed(2)}) translate(-1181.5, -477.5)`
      );

      // Surprised vs Eager Mouth + Price Bubble
      faceSurprisedEl.setAttribute('opacity', surprised ? '1' : '0');
      faceEagerEl.setAttribute('opacity', surprised ? '0' : '1');
      if (surprised) {
        surpriseTextEl.textContent = BIN_PRICES[activeBin];
        const bScale = 0.94 + activeBin * 0.06;
        surpriseBubbleEl.setAttribute('opacity', '1');
        surpriseBubbleEl.setAttribute(
          'transform',
          `translate(0, ${(102 + hopY).toFixed(1)}) scale(${bScale.toFixed(2)})`
        );
      } else {
        surpriseBubbleEl.setAttribute('opacity', '0');
      }

      // Accumulated loot inside the royal-blue bag (each bin adds a new layer of items!)
      let completedBins = 0;
      for (let i = 0; i < 4; i++) {
        const stuffedTime = STOPS[i].surpriseEnd + (STOPS[i].grabEnd - STOPS[i].surpriseEnd) * 0.78;
        const hasLoot = t >= stuffedTime;
        lootEls[i].setAttribute('opacity', hasLoot ? '1' : '0');
        if (hasLoot) completedBins++;
      }

      // Position Oversized Royal-Blue Tote Bag BEHIND the bins & BEHIND the bin products!
      const celebrating = t >= STOPS[3].grabEnd;
      const bagWorldX = mascotX - (celebrating ? 82 : 86);
      const bagWorldY = (celebrating ? 156 : 164) + hopY * 0.55 + bagSquash * 5;
      const bagGrow = 0.88 + completedBins * 0.042;
      const bagScaleX = bagGrow * (1 + bagSquash * 0.08);
      const bagScaleY = bagGrow * (1 - bagSquash * 0.06);
      const bagTilt = celebrating ? -5 + Math.sin(t * 0.008) * 3 : -4;

      blueBagGroupEl.setAttribute(
        'transform',
        `translate(${bagWorldX.toFixed(1)}, ${bagWorldY.toFixed(1)}) rotate(${bagTilt.toFixed(1)}) scale(${bagScaleX.toFixed(3)}, ${bagScaleY.toFixed(3)})`
      );

      // Left Sleeve connecting Mascot Left Shoulder to the Blue Bag Strap Grip (Behind Bins!)
      const lShoulder = s4WorldShoulder(1086, 558, mascotX, hopY, leanDeg);
      const bagStrapGripX = bagWorldX + 8;
      const bagStrapGripY = bagWorldY - 14;
      const lElbowX = (lShoulder.x + bagStrapGripX) * 0.5 - 10;
      const lElbowY = Math.max(lShoulder.y, bagStrapGripY) + 16;
      const lPath = `M${lShoulder.x.toFixed(1)},${lShoulder.y.toFixed(1)} Q${lElbowX.toFixed(1)},${lElbowY.toFixed(1)} ${bagStrapGripX.toFixed(1)},${bagStrapGripY.toFixed(1)}`;
      leftBagArmEl.innerHTML = `
        <path d="${lPath}" fill="none" stroke="#0a2540" stroke-width="16" stroke-linecap="round" />
        <path d="${lPath}" fill="none" stroke="#00d09c" stroke-width="10" stroke-linecap="round" />
      `;

      // Right Arm: Behind bins/products when idle/surprised/celebrating; reaches over back rim ONLY during grab!
      const rShoulder = s4WorldShoulder(1204, 558, mascotX, hopY, leanDeg);
      let rHx = rShoulder.x + 26;
      let rHy = rShoulder.y + 10;
      let rAngle = -15;

      if (grabProgress >= 0) {
        const binPickX = BIN_CENTERS[activeBin] + 38;
        const binPickY = 258;
        const bagDropX = bagWorldX - 4;
        const bagDropY = bagWorldY - 18;

        if (grabProgress < 0.35) {
          const u = easeInOutCubic(grabProgress / 0.35);
          rHx = lerp(rShoulder.x + 24, binPickX, u);
          rHy = lerp(rShoulder.y + 4, binPickY, u);
          rAngle = lerp(-15, 25, u);
          flyingItemEl.setAttribute('opacity', '0');
        } else if (grabProgress < 0.84) {
          const u = easeInOutCubic((grabProgress - 0.35) / 0.49);
          const arcX = lerp(binPickX, bagDropX, u);
          const arcY = lerp(binPickY, bagDropY, u) - Math.sin(u * Math.PI) * 58;
          rHx = arcX + 6;
          rHy = arcY - 4;
          rAngle = lerp(25, -25, u);

          flyingBoxEl.setAttribute('fill', ITEM_COLORS[activeBin]);
          flyingItemEl.setAttribute('opacity', '1');
          flyingItemEl.setAttribute(
            'transform',
            `translate(${arcX.toFixed(1)}, ${arcY.toFixed(1)}) rotate(${(u * -28 + 10).toFixed(1)})`
          );
        } else {
          const u = easeInOutCubic((grabProgress - 0.84) / 0.16);
          rHx = lerp(bagDropX + 6, rShoulder.x + 26, u);
          rHy = lerp(bagDropY - 4, rShoulder.y + 6, u);
          rAngle = lerp(-25, -15, u);
          flyingItemEl.setAttribute('opacity', '0');
        }

        const rElbowX = (rShoulder.x + rHx) * 0.5 + 14;
        const rElbowY = Math.max(rShoulder.y, rHy) + 12;
        rightBehindArmEl.innerHTML = '';
        rightGrabArmEl.innerHTML = renderGlovedArm(
          rShoulder.x,
          rShoulder.y,
          rElbowX,
          rElbowY,
          rHx,
          rHy,
          rAngle,
          'grip'
        );
      } else {
        flyingItemEl.setAttribute('opacity', '0');
        rightGrabArmEl.innerHTML = '';
        if (surprised) {
          // Shocked raised open-palm reaction behind the bin!
          rHx = rShoulder.x + 34;
          rHy = rShoulder.y - 22;
          rAngle = -38;
        } else if (celebrating) {
          rHx = rShoulder.x + 38;
          rHy = rShoulder.y - 22 + Math.sin(t * 0.016) * 6;
          rAngle = -40;
        }
        const rElbowX = (rShoulder.x + rHx) * 0.5 + 14;
        const rElbowY = Math.max(rShoulder.y, rHy) + 12;
        rightBehindArmEl.innerHTML = renderGlovedArm(
          rShoulder.x,
          rShoulder.y,
          rElbowX,
          rElbowY,
          rHx,
          rHy,
          rAngle,
          surprised || celebrating ? 'wipe' : 'grip'
        );
      }
    }

    renderAt(0);
    return { mount, duration: S4_ACT_END, renderAt };
  }

  function buildStep5StageSVG(s5Scale, s5BaseY, counterBackY) {
    return `
      <svg id="s5OverheadSvg" viewBox="0 0 1080 450" aria-hidden="true" class="w-full h-auto block select-none">
        <defs>
          <linearGradient id="s5BeamWeb" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1E293B" />
            <stop offset="50%" stop-color="#334155" />
            <stop offset="100%" stop-color="#0F172A" />
          </linearGradient>
          <linearGradient id="s5BeamFlange" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#CBD5E1" />
            <stop offset="100%" stop-color="#64748B" />
          </linearGradient>
          <filter id="s5CounterShadow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#0F172A" flood-opacity="0.35" />
          </filter>
          <clipPath id="s5BehindCounterClip">
            <rect x="0" y="0" width="1080" height="${counterBackY.toFixed(1)}" />
          </clipPath>
          <clipPath id="s5TorsoClip">
            <path d="${MASCOT_PATHS.torsoFill}" />
          </clipPath>
          <clipPath id="s5PosScreenClip">
            <polygon points="850.5,165.0 1012.5,165.0 1023.8,266.8 861.5,266.8" />
          </clipPath>
          <linearGradient id="s5PosLcdGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFFFFF" />
            <stop offset="100%" stop-color="#F1F5F9" />
          </linearGradient>
        </defs>

        <!-- 1. Photorealistic Customer-POV Checkout Counter (Products Left · Clear Center · POS Register Right) -->
        <image href="/assets/how-step5-counter.webp" x="0" y="0" width="1080" height="450" preserveAspectRatio="xMidYMid slice" />

        <!-- Illuminated Customer-Facing POS Screen Displaying Full Official Price Point Outlet Logo -->
        <g clip-path="url(#s5PosScreenClip)">
          <g transform="matrix(1, 0, 0.1081, 1, 850.5, 165.0)">
            <rect x="-2" y="-2" width="166" height="106" fill="url(#s5PosLcdGlow)" />
            <!-- Subtle Brand Top Accent Bar on POS Screen -->
            <rect x="0" y="0" width="162" height="3.5" fill="#00d09c" />
            <!-- Official Full Price Point Outlet Logo (/assets/logo.svg) -->
            <image href="/assets/logo.svg" x="9" y="10" width="144" height="82" preserveAspectRatio="xMidYMid meet" />
            <!-- Realistic Diagonal LCD Glass Sheen & Inner Bezel Vignette -->
            <polygon points="0,0 92,0 44,102 0,102" fill="#FFFFFF" opacity="0.16" />
            <rect x="0.5" y="0.5" width="161" height="100.8" fill="none" stroke="#0F172A" stroke-width="1.4" opacity="0.28" />
          </g>
        </g>

        <!-- Tagged KitchenAid Box Staged Alongside Left Checkout Products ($195 Price Tag!) -->
        <g transform="translate(216, 212)" filter="url(#s5CounterShadow)">
          <image href="/assets/kitchenaid-box.webp" x="0" y="0" width="110" height="113" />
          <g transform="translate(66, 50) rotate(-6)">
            <rect x="-28" y="-12" width="56" height="24" rx="4" fill="#ffde59" stroke="#0a2540" stroke-width="1.6" />
            <rect x="-26.5" y="-10.5" width="53" height="5" rx="1.5" fill="#ff1fa9" />
            <text x="0" y="7.5" text-anchor="middle" fill="#0a2540" font-family="'Paytone One', 'Bricolage Grotesque', sans-serif" font-size="12.5" font-weight="900">$195</text>
          </g>
        </g>

        <!-- 2. Mascot Standing Behind the Checkout Counter (Clipped at Counter Back Edge y=305.3!) -->
        <g clip-path="url(#s5BehindCounterClip)">
          <g id="s5MascotRoot" transform="translate(566, 0)">
            <g id="s5MascotTorsoPivot">
              <g transform="translate(0, ${s5BaseY.toFixed(2)}) scale(${s5Scale.toFixed(4)}) translate(-${COIN_CX}, -${COIN_CY})">
                <path d="${MASCOT_PATHS.torsoOuterSmooth}" fill="#0a2540" />
                <path d="${MASCOT_PATHS.torsoFill}" fill="#00d09c" />
                <path d="${MASCOT_PATHS.torsoHighlight}" fill="#00d09c" />
                <g clip-path="url(#s5TorsoClip)">
                  <path d="${MASCOT_PATHS.torsoShade}" fill="#059669" opacity="0.42" />
                </g>
                <path d="${MASCOT_PATHS.torsoHighlight}" fill="#7ef7d4" opacity="0.55" />

                <!-- STATE A: Warm Confident Cashier Smile -->
                <g id="s5FaceWarm">
                  <g id="s5WarmBrows" transform="translate(0, -3)">
                    <path d="${MASCOT_PATHS.leftBrow}" fill="#0a2540" />
                    <path d="${MASCOT_PATHS.rightBrow}" fill="#0a2540" />
                  </g>
                  <g id="s5WarmEyes" transform="translate(-2, 0)">
                    <path d="${MASCOT_PATHS.leftEyeDark}" fill="#0a2540" />
                    <path d="${MASCOT_PATHS.leftEyeSclera}" fill="#fefefd" />
                    <path d="${MASCOT_PATHS.leftEyeCatch}" fill="#fcfcfb" />
                    <path d="${MASCOT_PATHS.rightEyeDark}" fill="#0a2540" />
                    <path d="${MASCOT_PATHS.rightEyeSclera}" fill="#fefefd" />
                    <path d="${MASCOT_PATHS.rightEyeCatch}" fill="#fcfcfb" />
                  </g>
                  <path d="${MASCOT_PATHS.mouthSmile}" fill="#0a2540" />
                  <path d="${MASCOT_PATHS.mouthTongue}" fill="#ff1fa9" />
                  <path d="${MASCOT_PATHS.chinCrease}" fill="#0a2540" />
                </g>

                <!-- STATE B: Zero-Flinch, Cool Unbothered Confidence During Duck! -->
                <g id="s5FaceCoolDuck" opacity="0">
                  <!-- Cool Level Confident Brows -->
                  <path d="M1102,430 L1140,428" fill="none" stroke="#0a2540" stroke-width="11" stroke-linecap="round" />
                  <path d="M1164,428 L1204,424" fill="none" stroke="#0a2540" stroke-width="11" stroke-linecap="round" />
                  <!-- Calm Half-Lidded Confident Eyes -->
                  <g transform="translate(3, -2)">
                    <path d="${MASCOT_PATHS.leftEyeDark}" fill="#0a2540" />
                    <path d="${MASCOT_PATHS.leftEyeSclera}" fill="#fefefd" />
                    <path d="${MASCOT_PATHS.leftEyeCatch}" fill="#fcfcfb" />
                    <path d="${MASCOT_PATHS.rightEyeDark}" fill="#0a2540" />
                    <path d="${MASCOT_PATHS.rightEyeSclera}" fill="#fefefd" />
                    <path d="${MASCOT_PATHS.rightEyeCatch}" fill="#fcfcfb" />
                    <!-- Cool relaxed upper eyelids (zero flinch!) -->
                    <rect x="1096" y="432" width="108" height="22" fill="#00d09c" />
                    <line x1="1098" y1="454" x2="1142" y2="454" stroke="#0a2540" stroke-width="7" stroke-linecap="round" />
                    <line x1="1158" y1="454" x2="1202" y2="454" stroke="#0a2540" stroke-width="7" stroke-linecap="round" />
                  </g>
                  <!-- Effortless Confident Smirk -->
                  <path d="M1120,536 Q1154,548 1188,524" fill="none" stroke="#0a2540" stroke-width="10" stroke-linecap="round" />
                  <path d="M1185,518 L1193,529" fill="none" stroke="#0a2540" stroke-width="6.5" stroke-linecap="round" />
                </g>
              </g>
            </g>
          </g>
        </g>

        <!-- 3. Foreground Mascot Arms Over Counter Edge (Resting -> Ducking -> Gesturing "Keep Your Money!") -->
        <g id="s5MascotArmsOverCounter"></g>

        <!-- 4. Top-Right Hanging Steel I-Beam ("OVERHEAD") With Intact Ropes -> Swings Low & Out Left! -->
        <g id="s5OverheadRig">
          <!-- Two Intact Supporting Ropes Tied on Both Ends -->
          <line id="s5LeftRope" x1="664" y1="-20" x2="664" y2="36" stroke="#78350F" stroke-width="5" stroke-linecap="round" />
          <line id="s5RightRope" x1="916" y1="-20" x2="916" y2="36" stroke="#78350F" stroke-width="5" stroke-linecap="round" />

          <!-- Fast-Swing Motion Swoosh Arc -->
          <path id="s5BeamWhoosh" d="M820,85 Q540,185 180,120" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-dasharray="52 20" opacity="0" />

          <!-- Heavy Riveted Structural Steel I-Beam ("OVERHEAD") -->
          <g id="s5SteelBeamGroup" transform="translate(790, 56) rotate(0)" filter="url(#s5CounterShadow)">
            <!-- Main Steel Web -->
            <rect x="-156" y="-22" width="312" height="44" rx="2" fill="url(#s5BeamWeb)" stroke="#0F172A" stroke-width="2.4" />
            <!-- Top & Bottom Flanges of I-Beam -->
            <rect x="-160" y="-25" width="320" height="8" rx="2" fill="url(#s5BeamFlange)" stroke="#0F172A" stroke-width="2" />
            <rect x="-160" y="17" width="320" height="8" rx="2" fill="url(#s5BeamFlange)" stroke="#0F172A" stroke-width="2" />

            <!-- Structural End Plates & Steel Rivets -->
            <g fill="#94A3B8" stroke="#0F172A" stroke-width="1.2">
              <circle cx="-142" cy="-9" r="3" />
              <circle cx="-142" cy="9" r="3" />
              <circle cx="142" cy="-9" r="3" />
              <circle cx="142" cy="9" r="3" />
            </g>

            <!-- Intact Tied Rope Coil Wraps on Both Ends -->
            <g fill="#B45309" stroke="#451A03" stroke-width="1.5">
              <rect x="-131" y="-27" width="10" height="54" rx="3" />
              <rect x="121" y="-27" width="10" height="54" rx="3" />
            </g>

            <!-- Bold Stenciled Industrial "OVERHEAD" Lettering -->
            <text x="0" y="8.5" text-anchor="middle" fill="#FFDE59" font-family="'Paytone One', 'Arial Black', sans-serif" font-size="25" font-weight="900" letter-spacing="0.1em" data-i18n="how_s5_beam">OVERHEAD</text>
          </g>
        </g>

        <!-- 5. Customer POV Hands: Right Hand Holding Three $20 Bills + Left Hand Plucking One $20 Bill Out! -->
        <g id="s5CustomerHandsLayer" filter="url(#s5CounterShadow)">
          <!-- Removable 3rd $20 Bill (Starts nestled as leftmost bill of the 3-bill fan, then gets plucked out!) -->
          <g id="s5ThirdBillGroup" transform="translate(334, 244) rotate(-13)">
            <image href="/assets/how-step5-bill20.webp" x="0" y="0" width="54" height="114" />
          </g>

          <!-- Right Hand Holding the Remaining Two $20 Bills -->
          <g id="s5CustomerHandGroup" transform="translate(358, 234)">
            <image href="/assets/how-step5-cashhand-2bills.webp" x="0" y="0" width="126" height="260" />
          </g>

          <!-- Customer's Second (Left) Hand Rising Up to Pinch & Remove One $20 Bill (Full Sleeve Below Frame!) -->
          <g id="s5LeftPinchHandGroup" transform="translate(110, 470)">
            <image href="/assets/how-step5-lefthand.webp" x="0" y="0" width="204" height="292" />
          </g>
        </g>
      </svg>
    `;
  }

  function initStep5Animation() {
    const mount = document.getElementById('howStep5Stage');
    if (!mount) return;

    const COUNTER_BACK_Y = 305.3;
    const S5_SCALE = 0.64;
    const S5_BASE_Y = 398;
    const MASCOT_X = 566;

    mount.innerHTML = buildStep5StageSVG(S5_SCALE, S5_BASE_Y, COUNTER_BACK_Y);

    const svgEl = document.getElementById('s5OverheadSvg');
    const torsoPivotEl = document.getElementById('s5MascotTorsoPivot');
    const faceWarmEl = document.getElementById('s5FaceWarm');
    const warmEyesEl = document.getElementById('s5WarmEyes');
    const faceCoolDuckEl = document.getElementById('s5FaceCoolDuck');
    const armsOverCounterEl = document.getElementById('s5MascotArmsOverCounter');
    const leftRopeEl = document.getElementById('s5LeftRope');
    const rightRopeEl = document.getElementById('s5RightRope');
    const beamWhooshEl = document.getElementById('s5BeamWhoosh');
    const steelBeamGroupEl = document.getElementById('s5SteelBeamGroup');
    const customerHandEl = document.getElementById('s5CustomerHandGroup');
    const thirdBillEl = document.getElementById('s5ThirdBillGroup');
    const leftPinchHandEl = document.getElementById('s5LeftPinchHandGroup');

    // Step 5 Timeline (ms)
    const T_CASH_EXTEND = 1100;   // 0..1100: Customer right hand extends forward holding 3x $20 bills
    const T_SWING_START = 1400;   // 0..1400: OVERHEAD beam hangs in place in top-right (both ropes intact)
    const T_SWING_EXIT = 3050;    // 1400..3050: Swings low across mascot's head & all the way out left!
    const T_DUCK_RISE = 2900;     // 1550..2900: Mascot coolly ducks & rises back up with zero flinch
    const T_WAVE_START = 3120;    // 3120..5800: Mascot uses ONE hand only to gesture "keep your money!"
    const T_PINCH_REACH = 4350;   // 3650..4350: Second (left) hand comes up to pinch one $20 bill
    const T_PINCH_PULL = 6100;    // 4350..6100: Left hand pulls that single $20 bill out & down!
    const S5_ACT_END = 7200;      // 6100..7200: Two $20 bills remain as mascot smiles & nods

    function s5MascotPt(mx, my, duckY, headDeg) {
      const lx = (mx - COIN_CX) * S5_SCALE;
      const ly = S5_BASE_Y + (my - COIN_CY) * S5_SCALE + duckY;
      const pivotY = 290 + duckY;
      const rad = (headDeg * Math.PI) / 180;
      const dy = ly - pivotY;
      return {
        x: MASCOT_X + lx * Math.cos(rad) - dy * Math.sin(rad),
        y: pivotY + lx * Math.sin(rad) + dy * Math.cos(rad)
      };
    }

    function renderOpenPalmArm(sx, sy, cx, cy, hx, hy, palmRotDeg) {
      const p = `M${sx.toFixed(1)},${sy.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${hx.toFixed(1)},${hy.toFixed(1)}`;
      return `
        <path d="${p}" fill="none" stroke="#0a2540" stroke-width="19" stroke-linecap="round" />
        <path d="${p}" fill="none" stroke="#00d09c" stroke-width="12" stroke-linecap="round" />
        <g transform="translate(${hx.toFixed(1)}, ${hy.toFixed(1)}) rotate(${palmRotDeg.toFixed(1)})">
          <!-- Open Stop / Wave-Off Cartoon Glove Palm Facing Customer -->
          <ellipse cx="0" cy="12" rx="10" ry="7" fill="#ffde59" stroke="#0a2540" stroke-width="2.8" />
          <path d="M-13,8 C-16,-6 -11,-18 0,-18 C11,-18 16,-6 13,8 C10,14 -10,14 -13,8 Z" fill="#ffde59" stroke="#0a2540" stroke-width="3" stroke-linejoin="round" />
          <!-- Thumb & Finger Lines -->
          <path d="M-12,2 C-20,-1 -21,-10 -13,-10" fill="#ffde59" stroke="#0a2540" stroke-width="2.8" stroke-linecap="round" />
          <line x1="-5" y1="-15" x2="-4" y2="-3" stroke="#0a2540" stroke-width="2" stroke-linecap="round" />
          <line x1="0" y1="-16" x2="0" y2="-3" stroke="#0a2540" stroke-width="2" stroke-linecap="round" />
          <line x1="5" y1="-15" x2="4" y2="-3" stroke="#0a2540" stroke-width="2" stroke-linecap="round" />
        </g>
      `;
    }

    function renderAt(ms) {
      const t = Math.max(0, Math.min(S5_ACT_END, ms));
      svgEl.style.opacity = '1';

      // 1. Intact-Rope "OVERHEAD" Steel I-Beam: Hangs In Place -> Swings Low & Left Out of the Picture!
      let beamX = 790;
      let beamY = 56;
      let beamDeg = 0;

      if (t < T_SWING_START) {
        beamX = 790;
        beamY = 56;
        beamDeg = 0;
        beamWhooshEl.setAttribute('opacity', '0');
      } else if (t < T_SWING_EXIT) {
        const u = easeInOutCubic(clamp01((t - T_SWING_START) / (T_SWING_EXIT - T_SWING_START)));
        // Sweeps from (790, 56) LOW through (528, 162) right at mascot head height, then arcs out past x = -230!
        beamX = lerp(790, -240, u);
        beamY = 56 + Math.sin(u * Math.PI) * 116;
        beamDeg = Math.sin(u * Math.PI) * -8 + u * 6;
        beamWhooshEl.setAttribute('opacity', (Math.sin(u * Math.PI) * 0.72).toFixed(2));
      } else {
        beamX = -260;
        beamY = 56;
        beamDeg = 0;
        beamWhooshEl.setAttribute('opacity', '0');
      }

      steelBeamGroupEl.setAttribute(
        'transform',
        `translate(${beamX.toFixed(1)}, ${beamY.toFixed(1)}) rotate(${beamDeg.toFixed(2)})`
      );

      // Both ropes stay intact, pivoting from high overhead ceiling hoist points (340, -280) & (592, -280) when swinging!
      const radB = (beamDeg * Math.PI) / 180;
      const lKnotX = beamX + -126 * Math.cos(radB) - (-24) * Math.sin(radB);
      const lKnotY = beamY + -126 * Math.sin(radB) + (-24) * Math.cos(radB);
      const rKnotX = beamX + 126 * Math.cos(radB) - (-24) * Math.sin(radB);
      const rKnotY = beamY + 126 * Math.sin(radB) + (-24) * Math.cos(radB);

      const swingStarted = t >= T_SWING_START;
      const lAnchorX = swingStarted ? lerp(664, 240, clamp01((t - T_SWING_START) / (T_SWING_EXIT - T_SWING_START))) : 664;
      const rAnchorX = swingStarted ? lerp(916, 492, clamp01((t - T_SWING_START) / (T_SWING_EXIT - T_SWING_START))) : 916;
      const anchorY = swingStarted ? -180 : -10;

      leftRopeEl.setAttribute('x1', lAnchorX.toFixed(1));
      leftRopeEl.setAttribute('y1', anchorY.toFixed(1));
      leftRopeEl.setAttribute('x2', lKnotX.toFixed(1));
      leftRopeEl.setAttribute('y2', lKnotY.toFixed(1));

      rightRopeEl.setAttribute('x1', rAnchorX.toFixed(1));
      rightRopeEl.setAttribute('y1', anchorY.toFixed(1));
      rightRopeEl.setAttribute('x2', rKnotX.toFixed(1));
      rightRopeEl.setAttribute('y2', rKnotY.toFixed(1));

      // 2. Mascot Effortless, Zero-Flinch Cool Duck & Confident Rise
      let duckY = 0;
      let headDeg = 0;
      let isCoolDuck = false;

      if (t >= 1520 && t < T_DUCK_RISE) {
        isCoolDuck = t < 2680;
        if (t < 1840) {
          const du = easeInOutCubic(clamp01((t - 1520) / 320));
          duckY = 58 * du;
          headDeg = -4 * du;
        } else if (t < 2460) {
          duckY = 58;
          headDeg = -4;
        } else {
          const ru = easeOutBack(clamp01((t - 2460) / (T_DUCK_RISE - 2460)));
          duckY = lerp(58, 0, clamp01(ru));
          headDeg = lerp(-4, 0, clamp01(ru));
        }
      } else if (t >= T_WAVE_START && t < 4800) {
        headDeg = Math.sin((t - T_WAVE_START) * 0.012) * 3.2;
      } else if (t >= 5600 && t < 6400) {
        const nu = Math.sin(clamp01((t - 5600) / 800) * Math.PI);
        duckY = nu * 8;
        headDeg = nu * -2.5;
      }

      faceCoolDuckEl.setAttribute('opacity', isCoolDuck ? '1' : '0');
      faceWarmEl.setAttribute('opacity', isCoolDuck ? '0' : '1');

      if (!isCoolDuck) {
        const gx = t >= T_WAVE_START && t < 6200 ? -6 : -2;
        const gy = t >= T_WAVE_START && t < 6200 ? 4 : 0;
        warmEyesEl.setAttribute('transform', `translate(${gx}, ${gy})`);
      }

      torsoPivotEl.setAttribute(
        'transform',
        `translate(0, ${(290 + duckY).toFixed(2)}) rotate(${headDeg.toFixed(2)}) translate(0, -290)`
      );

      // 3. Mascot ONE-HANDED Gesture ("Keep Your Money!") — Right Hand Stays Relaxed on Counter!
      const lShoulder = s5MascotPt(1086, 558, duckY, headDeg);
      const rRestX = MASCOT_X + 58;
      const rightHandRestingMarkup = `
        <ellipse cx="${rRestX}" cy="307" rx="14" ry="9" fill="#ffde59" stroke="#0a2540" stroke-width="2.8" />
        <line x1="${rRestX - 4}" y1="301" x2="${rRestX - 4}" y2="312" stroke="#0a2540" stroke-width="2" />
        <line x1="${rRestX + 4}" y1="301" x2="${rRestX + 4}" y2="312" stroke="#0a2540" stroke-width="2" />
      `;

      if (t >= 1520 && t < 2760) {
        armsOverCounterEl.innerHTML = '';
      } else if (t >= T_WAVE_START && t < 5900) {
        // ONLY the left hand lifts & waves casually toward the customer's cash; right hand stays resting!
        const liftIn = easeOutBack(clamp01((t - T_WAVE_START) / 340));
        const lowerOut = 1 - easeInOutCubic(clamp01((t - 5400) / 500));
        const amt = clamp01(liftIn * lowerOut);
        const wave = Math.sin((t - T_WAVE_START) * 0.015) * 11 * amt;

        const lRest = { x: MASCOT_X - 58, y: 310 };
        const lWave = { x: MASCOT_X - 76 + wave * 0.7, y: 258 };
        const lx = lerp(lRest.x, lWave.x, amt);
        const ly = lerp(lRest.y, lWave.y, amt);

        armsOverCounterEl.innerHTML =
          renderOpenPalmArm(
            lShoulder.x,
            Math.min(304, lShoulder.y),
            lx - 18,
            304,
            lx,
            ly,
            -12 + wave * 0.8
          ) + rightHandRestingMarkup;
      } else {
        const lRestX = MASCOT_X - 58;
        armsOverCounterEl.innerHTML = `
          <ellipse cx="${lRestX}" cy="307" rx="14" ry="9" fill="#ffde59" stroke="#0a2540" stroke-width="2.8" />
          <line x1="${lRestX - 4}" y1="301" x2="${lRestX - 4}" y2="312" stroke="#0a2540" stroke-width="2" />
          <line x1="${lRestX + 4}" y1="301" x2="${lRestX + 4}" y2="312" stroke="#0a2540" stroke-width="2" />
          ${rightHandRestingMarkup}
        `;
      }

      // 4. Customer Right Hand (3x $20 Bills) + Second Left Hand Plucking Out One $20 Bill!
      let rHandX = 358;
      let rHandY = 234;
      let rHandDeg = -2;

      if (t < T_CASH_EXTEND) {
        const u = easeInOutCubic(clamp01(t / T_CASH_EXTEND));
        rHandX = lerp(328, 358, u);
        rHandY = lerp(452, 234, u);
        rHandDeg = lerp(8, -2, u);
      } else {
        const breathe = Math.sin((t - T_CASH_EXTEND) * 0.004) * 1.6;
        rHandX = 358;
        rHandY = 234 + breathe;
        rHandDeg = -2;
      }

      customerHandEl.setAttribute(
        'transform',
        `translate(${rHandX.toFixed(1)}, ${rHandY.toFixed(1)}) rotate(${rHandDeg.toFixed(1)})`
      );

      // Base position of the 3rd (leftmost) $20 bill while nestled in the right hand fan
      const baseBillX = rHandX - 24;
      const baseBillY = rHandY + 10;
      const baseBillDeg = -13 + rHandDeg;

      // Pinch point offset inside leftPinchHand sprite (204x292 scaled from 224x320 -> pinch at (202, 79))
      const PINCH_OFFSET_X = 200;
      const PINCH_OFFSET_Y = 80;
      // Target grab spot on upper-left edge of the 3rd $20 bill
      const grabWorldX = baseBillX + 4;
      const grabWorldY = baseBillY + 26;

      if (t < 3650) {
        // Left hand off-screen below; all three $20 bills nestled in right hand!
        thirdBillEl.setAttribute(
          'transform',
          `translate(${baseBillX.toFixed(1)}, ${baseBillY.toFixed(1)}) rotate(${baseBillDeg.toFixed(1)})`
        );
        leftPinchHandEl.setAttribute('transform', 'translate(120, 470)');
      } else if (t < T_PINCH_REACH) {
        // Second (left) hand rises smoothly up to pinch the leftmost $20 bill!
        const u = easeInOutCubic(clamp01((t - 3650) / (T_PINCH_REACH - 3650)));
        const lHx = lerp(120, grabWorldX - PINCH_OFFSET_X, u);
        const lHy = lerp(470, grabWorldY - PINCH_OFFSET_Y, u);
        leftPinchHandEl.setAttribute('transform', `translate(${lHx.toFixed(1)}, ${lHy.toFixed(1)})`);
        thirdBillEl.setAttribute(
          'transform',
          `translate(${baseBillX.toFixed(1)}, ${baseBillY.toFixed(1)}) rotate(${baseBillDeg.toFixed(1)})`
        );
      } else {
        // Left hand pinches & slides that single $20 bill UP-LEFT out of the fan, then pulls it DOWN into pocket!
        const u = clamp01((t - T_PINCH_REACH) / (T_PINCH_PULL - T_PINCH_REACH));
        let pullDx = 0;
        let pullDy = 0;
        let pullRot = 0;

        if (u < 0.36) {
          // Slide cleanly up-and-left free of the right hand's grip!
          const su = easeInOutCubic(u / 0.36);
          pullDx = lerp(0, -34, su);
          pullDy = lerp(0, -28, su);
          pullRot = lerp(0, -9, su);
        } else {
          // Pull the removed $20 bill smoothly down & left out of frame!
          const du = easeInOutCubic((u - 0.36) / 0.64);
          pullDx = lerp(-34, -82, du);
          pullDy = lerp(-28, 256, du);
          pullRot = lerp(-9, -22, du);
        }

        const lHx = grabWorldX - PINCH_OFFSET_X + pullDx;
        const lHy = grabWorldY - PINCH_OFFSET_Y + pullDy;
        const bX = baseBillX + pullDx;
        const bY = baseBillY + pullDy;
        const bDeg = baseBillDeg + pullRot;

        leftPinchHandEl.setAttribute('transform', `translate(${lHx.toFixed(1)}, ${lHy.toFixed(1)})`);
        thirdBillEl.setAttribute(
          'transform',
          `translate(${bX.toFixed(1)}, ${bY.toFixed(1)}) rotate(${bDeg.toFixed(1)})`
        );
      }
    }

    renderAt(0);
    return { mount, duration: S5_ACT_END, renderAt };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllHowAnimations);
  } else {
    initAllHowAnimations();
  }
})();
