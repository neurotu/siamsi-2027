// ระบบแผนที่ประเทศไทยปักหมุด 15 สถานที่เซียมซีดัง + ภาพวาด Cozy Illustration + การ์ดคำกลอนวัดจริง
(function () {
  "use strict";

  const shrines = window.THAI_SHRINES || [];
  const bridge = window.SiamsiBridge;
  if (!shrines.length || !bridge) return;

  const STORAGE_WORLD_USED_KEY = "siamsi2027_world_slips_v1";

  let activeRegion = "all";
  let activeShrine = null;
  let currentWorldResult = null; // { shrine, slip, whisperLine, wToken }

  // Per-shrine non-repeating slip memory
  let usedShrineSlips = {};
  try {
    const raw = localStorage.getItem(STORAGE_WORLD_USED_KEY);
    if (raw) usedShrineSlips = JSON.parse(raw) || {};
  } catch (_) {}

  function drawShrineSlip(shrine) {
    const key = shrine.id;
    const usedArr = Array.isArray(usedShrineSlips[key]) ? usedShrineSlips[key] : [];
    const usedSet = new Set(usedArr);

    let avail = shrine.slips.filter((s) => !usedSet.has(s.no));
    if (avail.length === 0) {
      usedSet.clear();
      avail = shrine.slips.slice();
    }

    const chosen = avail[Math.floor(Math.random() * avail.length)];
    usedSet.add(chosen.no);
    usedShrineSlips[key] = Array.from(usedSet);
    try {
      localStorage.setItem(STORAGE_WORLD_USED_KEY, JSON.stringify(usedShrineSlips));
    } catch (_) {}
    return chosen;
  }

  // ==================== COZY ARCHITECTURAL SVG ILLUSTRATIONS ====================
  function getCozyIllustrationSVG(shrine, isMiniSquare) {
    const vb = isMiniSquare ? "115 10 150 120" : "0 0 380 140";
    const type = shrine.artType;
    const isSeaside = shrine.id === "east-naja" || shrine.id === "central-phantai";

    let skyTop = "#FFE5C4";
    let skyBot = "#FFF7EA";
    let artBody = "";

    if (type === "chinese") {
      skyTop = "#FFD9CC";
      skyBot = "#FFF3E4";
      artBody = `
        ${isSeaside ? `<path d="M0 116 Q95 108 190 116 T380 116 L380 140 L0 140 Z" fill="#BCE3F0"/>` : `<ellipse cx="190" cy="134" rx="170" ry="22" fill="#F5DFC6"/>`}
        <!-- Hanging Red Lanterns -->
        <line x1="88" y1="0" x2="88" y2="26" stroke="#D94B38" stroke-width="2"/>
        <ellipse cx="88" cy="34" rx="11" ry="13" fill="#EE4E3E" stroke="#FFD778" stroke-width="2"/>
        <line x1="292" y1="0" x2="292" y2="26" stroke="#D94B38" stroke-width="2"/>
        <ellipse cx="292" cy="34" rx="11" ry="13" fill="#EE4E3E" stroke="#FFD778" stroke-width="2"/>
        <!-- Multi-tier Chinese Dragon Shrine -->
        <rect x="132" y="74" width="116" height="50" rx="4" fill="#E34738" stroke="#F8CE70" stroke-width="2.5"/>
        <rect x="148" y="86" width="24" height="38" rx="3" fill="#9E251B"/>
        <rect x="178" y="84" width="24" height="40" rx="12" fill="#7D1A12" stroke="#FFD97D" stroke-width="2"/>
        <rect x="208" y="86" width="24" height="38" rx="3" fill="#9E251B"/>
        <!-- Curved Roof Tier 1 -->
        <path d="M112 76 Q190 54 268 76 L256 64 Q190 46 124 64 Z" fill="#F3A82A" stroke="#B83326" stroke-width="2"/>
        <!-- Upper Tier -->
        <rect x="150" y="48" width="80" height="20" fill="#D93B2E" stroke="#FFD97D" stroke-width="2"/>
        <path d="M132 50 Q190 28 248 50 L236 38 Q190 22 144 38 Z" fill="#F5B638" stroke="#B83326" stroke-width="2"/>
        <circle cx="190" cy="28" r="6" fill="#FFE07D" stroke="#D94832" stroke-width="1.8"/>
      `;
    } else if (type === "hindu") {
      skyTop = "#FFE0EC";
      skyBot = "#FFF6E8";
      artBody = `
        <ellipse cx="190" cy="136" rx="175" ry="22" fill="#F5E0C8"/>
        <!-- Colorful Cozy Gopuram Tower (Wat Khaek Silom) -->
        <rect x="142" y="96" width="96" height="30" rx="3" fill="#F4A28C" stroke="#C9644A" stroke-width="2"/>
        <rect x="177" y="102" width="26" height="24" rx="12" fill="#7A3126" stroke="#FFD97D" stroke-width="2"/>
        <rect x="150" y="74" width="80" height="22" rx="3" fill="#89C9B8" stroke="#4D9483" stroke-width="2"/>
        <rect x="158" y="54" width="64" height="20" rx="3" fill="#F7C96E" stroke="#CE8B28" stroke-width="2"/>
        <rect x="166" y="36" width="48" height="18" rx="3" fill="#F29BB2" stroke="#C85D7A" stroke-width="2"/>
        <path d="M172 36 Q190 16 208 36 Z" fill="#F5B638" stroke="#C97E20" stroke-width="2"/>
        <circle cx="178" cy="24" r="3" fill="#FFF2B2"/>
        <circle cx="190" cy="20" r="3.5" fill="#FFF2B2"/>
        <circle cx="202" cy="24" r="3" fill="#FFF2B2"/>
      `;
    } else if (type === "lanna") {
      skyTop = "#FFE9C8";
      skyBot = "#EFF8EE";
      artBody = `
        <!-- Misty Northern Mountains -->
        <path d="M0 130 Q80 76 170 112 T380 96 L380 140 L0 140 Z" fill="#B9DFC4"/>
        <path d="M30 140 Q190 74 350 140 Z" fill="#8CC49E"/>
        <!-- Golden Lanna Chedi (Doi Suthep / Hariphunchai) -->
        <rect x="152" y="96" width="76" height="14" rx="3" fill="#F4B63A" stroke="#C47D1B" stroke-width="2"/>
        <rect x="160" y="82" width="60" height="14" rx="3" fill="#F9C957" stroke="#C47D1B" stroke-width="2"/>
        <path d="M166 82 Q190 48 214 82 Z" fill="#FFD86B" stroke="#C47D1B" stroke-width="2"/>
        <path d="M186 48 L190 16 L194 48 Z" fill="#F3A622" stroke="#B87114" stroke-width="1.6"/>
        <circle cx="190" cy="15" r="4" fill="#FFF6CC" stroke="#E0941B" stroke-width="1.5"/>
        <!-- Lanna Tiered Umbrellas (Chatra) -->
        <line x1="138" y1="70" x2="138" y2="110" stroke="#C47D1B" stroke-width="2.2"/>
        <polygon points="131,74 145,74 138,63" fill="#FFD66B" stroke="#C47D1B" stroke-width="1.4"/>
        <line x1="242" y1="70" x2="242" y2="110" stroke="#C47D1B" stroke-width="2.2"/>
        <polygon points="235,74 249,74 242,63" fill="#FFD66B" stroke="#C47D1B" stroke-width="1.4"/>
      `;
    } else if (type === "isan_that") {
      skyTop = "#FFE8CE";
      skyBot = "#FFF9EF";
      artBody = `
        <path d="M0 120 Q120 112 240 120 T380 118 L380 140 L0 140 Z" fill="#CBE5EE"/>
        <ellipse cx="190" cy="126" rx="135" ry="16" fill="#F4DFC4"/>
        <!-- Iconic Phra That Phanom White & Gold Lotus Spire -->
        <rect x="160" y="96" width="60" height="24" rx="2" fill="#FFFDF8" stroke="#D99B38" stroke-width="2.2"/>
        <rect x="168" y="74" width="44" height="22" rx="2" fill="#FFF9EC" stroke="#D99B38" stroke-width="2.2"/>
        <rect x="173" y="52" width="34" height="22" rx="2" fill="#FFE6A8" stroke="#D99B38" stroke-width="2"/>
        <path d="M175 52 L190 18 L205 52 Z" fill="#FFD56B" stroke="#C7821E" stroke-width="2"/>
        <circle cx="190" cy="15" r="4.5" fill="#FFF6C4" stroke="#D98B1C" stroke-width="1.8"/>
      `;
    } else if (type === "giant_buddha") {
      skyTop = "#FFE4C2";
      skyBot = "#FFF6E8";
      artBody = `
        <path d="M15 140 Q110 86 210 122 T375 110 L380 140 L0 140 Z" fill="#C7E2C2"/>
        <!-- Radiant Halo -->
        <circle cx="190" cy="64" r="44" fill="rgba(255, 214, 102, 0.45)"/>
        <!-- Giant Golden Seated Buddha -->
        <ellipse cx="190" cy="114" rx="52" ry="11" fill="#E89A38" stroke="#B66A18" stroke-width="2"/>
        <path d="M150 110 Q162 72 190 72 Q218 72 230 110 Z" fill="#FFD15C" stroke="#C47D1B" stroke-width="2.2"/>
        <circle cx="190" cy="54" r="16" fill="#FFE082" stroke="#C47D1B" stroke-width="2.2"/>
        <path d="M184 40 L190 25 L196 40 Z" fill="#F5B02E" stroke="#C47D1B" stroke-width="1.8"/>
      `;
    } else if (type === "pillar") {
      skyTop = "#FFE3CC";
      skyBot = "#FFF7EC";
      artBody = `
        <ellipse cx="190" cy="134" rx="165" ry="20" fill="#F4DFC5"/>
        <!-- Thai Prasat / City Pillar Shrine -->
        <rect x="138" y="84" width="104" height="40" rx="3" fill="#FFFBF2" stroke="#D79A3B" stroke-width="2.2"/>
        <rect x="176" y="88" width="28" height="36" rx="12" fill="#FFF0C8" stroke="#D79A3B" stroke-width="2"/>
        <line x1="190" y1="93" x2="190" y2="120" stroke="#D96B2B" stroke-width="5" stroke-linecap="round"/>
        <circle cx="190" cy="92" r="4" fill="#F4B233"/>
        <polygon points="126,84 190,54 254,84" fill="#EE5D48" stroke="#F6C868" stroke-width="2.2"/>
        <polygon points="148,66 190,38 232,66" fill="#F3A72B" stroke="#C87919" stroke-width="2"/>
        <path d="M185 40 L190 16 L195 40 Z" fill="#FFD970" stroke="#C87919" stroke-width="1.8"/>
      `;
    } else if (type === "southern") {
      skyTop = "#FFE3CA";
      skyBot = "#E8F6F8";
      artBody = `
        <path d="M0 118 Q130 110 260 118 T380 116 L380 140 L0 140 Z" fill="#C2E6EC"/>
        <ellipse cx="190" cy="128" rx="145" ry="16" fill="#F6E2C8"/>
        <!-- Southern Pavilion & Auspicious Golden Rooster Emblem (Wat Chedi Ai Khai) -->
        <rect x="138" y="78" width="104" height="42" rx="3" fill="#FFFBF2" stroke="#D69537" stroke-width="2.2"/>
        <polygon points="124,78 190,42 256,78" fill="#E8533F" stroke="#F8CE70" stroke-width="2.2"/>
        <path d="M185 43 L190 20 L195 43 Z" fill="#FFD66B" stroke="#C87B19" stroke-width="1.8"/>
        <!-- Cute Golden Rooster Silhouette Badge -->
        <circle cx="190" cy="98" r="14" fill="#FFF0C4" stroke="#E59E2D" stroke-width="1.8"/>
        <path d="M184 102 Q188 90 194 93 Q198 89 198 96 Q196 104 185 104 Z" fill="#E2513E"/>
      `;
    } else {
      // thai_chedi (Wat Rakhang / Luang Pho Sothon)
      skyTop = "#FFE6C9";
      skyBot = "#EFF7FA";
      artBody = `
        <path d="M0 118 Q110 112 220 118 T380 116 L380 140 L0 140 Z" fill="#C6E4F0"/>
        <ellipse cx="190" cy="124" rx="150" ry="15" fill="#F5DFC3"/>
        <!-- Thai Ubosot & Golden Bell Chedi -->
        <rect x="128" y="80" width="84" height="38" rx="2" fill="#FFFDF7" stroke="#D79938" stroke-width="2"/>
        <polygon points="118,80 170,48 222,80" fill="#EA5A47" stroke="#F7CA68" stroke-width="2.2"/>
        <!-- Golden Bell Chedi on Right -->
        <path d="M226 118 L266 118 L258 96 Q246 72 246 42 Q246 72 234 96 Z" fill="#FFD363" stroke="#C47D1B" stroke-width="2"/>
        <circle cx="246" cy="38" r="4" fill="#FFF4C2" stroke="#C47D1B" stroke-width="1.5"/>
      `;
    }

    return `
      <svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sky_${shrine.order}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${skyTop}" />
            <stop offset="100%" stop-color="${skyBot}" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="380" height="140" fill="url(#sky_${shrine.order})" />
        <circle cx="64" cy="34" r="18" fill="rgba(255, 245, 210, 0.78)" />
        <path d="M280 32 Q292 24 304 32 Q314 28 322 35 L274 35 Z" fill="rgba(255,255,255,0.7)" />
        <path d="M42 58 Q52 51 62 58 Q70 55 76 60 L36 60 Z" fill="rgba(255,255,255,0.65)" />
        ${artBody}
      </svg>
    `;
  }

  // ==================== PRECISION THAILAND MAP & REGION ZOOM ====================
  // Projection: lat (5.6..20.6) & lng (97.2..105.7) -> viewBox (0 0 360 600)
  function proj(lat, lng) {
    const x = 22 + (lng - 97.2) * 37.5;
    const y = 18 + (20.6 - lat) * 37.6;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  }

  const THAILAND_REGIONS_GEO = [
    {
      id: "north",
      label: "ภาคเหนือ",
      fill: "#FFE4CC",
      labelPos: [18.4, 99.6],
      coords: [
        [20.45, 99.88], [20.15, 100.45], [19.55, 100.90], [19.10, 101.25],
        [18.20, 101.05], [17.65, 100.95], [16.80, 100.85], [15.85, 100.75],
        [15.40, 100.15], [15.65, 99.15], [16.10, 98.85], [16.75, 98.52],
        [17.65, 97.95], [18.55, 97.40], [19.45, 97.80], [19.85, 98.95]
      ]
    },
    {
      id: "isan",
      label: "ภาคอีสาน",
      fill: "#FFF0C4",
      labelPos: [16.1, 103.3],
      coords: [
        [17.85, 101.55], [17.90, 102.60], [18.35, 103.40], [18.00, 104.15],
        [17.40, 104.78], [16.90, 104.75], [16.05, 105.05], [15.60, 105.55],
        [14.60, 105.45], [14.40, 104.50], [14.30, 103.10], [14.25, 102.05],
        [14.55, 101.30], [15.45, 101.10], [15.85, 100.75], [16.80, 100.85],
        [17.65, 100.95]
      ]
    },
    {
      id: "central",
      label: "ภาคกลาง/ตต.",
      fill: "#FFDED8",
      labelPos: [14.6, 99.8],
      coords: [
        [15.65, 99.15], [15.40, 100.15], [15.85, 100.75], [15.45, 101.10],
        [14.55, 101.30], [14.05, 101.15], [13.65, 100.80], [13.52, 100.62],
        [13.48, 100.10], [13.05, 100.02], [12.55, 99.98], [11.80, 99.82],
        [11.05, 99.50], [10.90, 99.05], [11.65, 99.55], [12.55, 99.40],
        [13.45, 99.15], [14.15, 98.98], [14.85, 98.30], [15.30, 98.35],
        [16.10, 98.85]
      ]
    },
    {
      id: "east",
      label: "ตะวันออก",
      fill: "#D9F2E6",
      labelPos: [13.3, 101.8],
      coords: [
        [14.25, 102.05], [14.10, 102.60], [13.60, 102.55], [12.80, 102.50],
        [12.05, 102.82], [11.75, 102.90], [12.18, 102.52], [12.55, 102.05],
        [12.65, 101.40], [12.66, 100.90], [13.15, 100.92], [13.48, 100.98],
        [13.52, 100.62], [13.65, 100.80], [14.05, 101.15], [14.55, 101.30]
      ]
    },
    {
      id: "south",
      label: "ภาคใต้",
      fill: "#DCEEFB",
      labelPos: [8.4, 99.4],
      coords: [
        [11.05, 99.50], [10.50, 99.28], [9.95, 99.18], [9.30, 99.32],
        [9.25, 99.78], [8.95, 99.95], [8.40, 100.22], [7.80, 100.40],
        [7.15, 100.60], [6.88, 101.30], [6.22, 102.08], [5.80, 101.85],
        [5.75, 101.05], [6.40, 100.80], [6.52, 100.12], [7.15, 99.62],
        [7.55, 99.32], [8.05, 98.88], [8.25, 98.32], [7.80, 98.32],
        [8.35, 98.25], [9.05, 98.28], [9.95, 98.60], [10.60, 98.90],
        [10.90, 99.05]
      ]
    }
  ];

  // Target viewBox [x, y, w, h] for smooth zoom per region
  const REGION_VIEWBOXES = {
    all: [0, 0, 360, 600],
    bkk: [108, 244, 78, 66],
    east: [130, 246, 125, 118],
    central: [74, 214, 126, 145],
    north: [20, 14, 165, 185],
    isan: [152, 74, 198, 185],
    south: [45, 368, 185, 224]
  };

  let currentVB = [0, 0, 360, 600];
  let vbAnimId = null;

  const btnWorldEntry = document.getElementById("btnWorldEntry");
  const btnBackMainApp = document.getElementById("btnBackMainApp");
  const screenIntro = document.getElementById("screenIntro");
  const screenWorldMap = document.getElementById("screenWorldMap");
  const screenWorldResult = document.getElementById("screenWorldResult");

  const thailandMapSvg = document.getElementById("thailandMapSvg");
  const mapRegionsLayer = document.getElementById("mapRegionsLayer");
  const mapLabelsLayer = document.getElementById("mapLabelsLayer");
  const mapPinsLayer = document.getElementById("mapPinsLayer");
  const btnResetMapZoom = document.getElementById("btnResetMapZoom");
  const regionChips = document.querySelectorAll(".region-chip");
  const shrineQuickStrip = document.getElementById("shrineQuickStrip");

  // Bottom Sheet Elements
  const shrineSheetModal = document.getElementById("shrineSheetModal");
  const shrineModalBackdrop = document.getElementById("shrineModalBackdrop");
  const btnCloseShrineSheet = document.getElementById("btnCloseShrineSheet");
  const sheetIllustration = document.getElementById("sheetIllustration");
  const sheetRegionBadge = document.getElementById("sheetRegionBadge");
  const sheetSlipBadge = document.getElementById("sheetSlipBadge");
  const sheetShrineName = document.getElementById("sheetShrineName");
  const sheetHighlight = document.getElementById("sheetHighlight");
  const sheetDesc = document.getElementById("sheetDesc");
  const btnSheetStartShake = document.getElementById("btnSheetStartShake");
  const btnSheetMaps = document.getElementById("btnSheetMaps");
  const btnSheetWebsite = document.getElementById("btnSheetWebsite");
  const sheetWebBtnText = document.getElementById("sheetWebBtnText");

  // World Result Card Elements
  const worldCardStage = document.getElementById("worldCardStage");
  const worldCardFlipper = document.getElementById("worldCardFlipper");
  const worldFortuneCard = document.getElementById("worldFortuneCard");
  const worldHoloGlare = document.getElementById("worldHoloGlare");
  const worldBackShrineName = document.getElementById("worldBackShrineName");
  const wResSlipNo = document.getElementById("wResSlipNo");
  const wResGradeBadge = document.getElementById("wResGradeBadge");
  const wResMiniArt = document.getElementById("wResMiniArt");
  const wResRegionProv = document.getElementById("wResRegionProv");
  const wResShrineTitle = document.getElementById("wResShrineTitle");
  const wResPoem = document.getElementById("wResPoem");
  const wResWorkMoney = document.getElementById("wResWorkMoney");
  const wResHealthLove = document.getElementById("wResHealthLove");
  const wResMeritTip = document.getElementById("wResMeritTip");
  const wResWhisperLine = document.getElementById("wResWhisperLine");
  const btnSaveWorldImage = document.getElementById("btnSaveWorldImage");
  const btnWorldShakeAgain = document.getElementById("btnWorldShakeAgain");
  const btnWorldPickOther = document.getElementById("btnWorldPickOther");

  function buildThailandBaseMap() {
    const ns = "http://www.w3.org/2000/svg";
    mapRegionsLayer.innerHTML = "";
    mapLabelsLayer.innerHTML = "";

    THAILAND_REGIONS_GEO.forEach((reg) => {
      const pts = reg.coords.map(([lat, lng]) => proj(lat, lng).join(",")).join(" ");
      const poly = document.createElementNS(ns, "polygon");
      poly.setAttribute("points", pts);
      poly.setAttribute("fill", reg.fill);
      poly.setAttribute("class", "map-region-path");
      poly.dataset.region = reg.id;
      poly.addEventListener("click", () => {
        bridge.playTapSound();
        selectRegion(reg.id);
      });
      mapRegionsLayer.appendChild(poly);

      const [lx, ly] = proj(reg.labelPos[0], reg.labelPos[1]);
      const txt = document.createElementNS(ns, "text");
      txt.setAttribute("x", lx);
      txt.setAttribute("y", ly);
      txt.setAttribute("font-size", "10.5");
      txt.textContent = reg.label;
      mapLabelsLayer.appendChild(txt);
    });

    // Soft Bangkok highlight circle
    const [bx, by] = proj(13.745, 100.505);
    const bkkRing = document.createElementNS(ns, "circle");
    bkkRing.setAttribute("cx", bx);
    bkkRing.setAttribute("cy", by);
    bkkRing.setAttribute("r", "12");
    bkkRing.setAttribute("fill", "rgba(255, 138, 112, 0.22)");
    bkkRing.setAttribute("stroke", "#EE6B55");
    bkkRing.setAttribute("stroke-dasharray", "2,2");
    bkkRing.setAttribute("stroke-width", "1");
    bkkRing.style.cursor = "pointer";
    bkkRing.addEventListener("click", () => {
      bridge.playTapSound();
      selectRegion("bkk");
    });
    mapRegionsLayer.appendChild(bkkRing);
  }

  function getPinPosition(shrine, regionZoom) {
    const [baseX, baseY] = proj(shrine.lat, shrine.lng);
    const off = shrine.pinOffset || { dx: 0, dy: 0 };
    // When zoomed into Bangkok, use gentle spacing so 5 pins sit clearly apart with labels
    const scale = regionZoom === "bkk" ? 0.95 : regionZoom === "all" ? 1.05 : 0.7;
    return [baseX + off.dx * scale, baseY + off.dy * scale];
  }

  function renderMapPins() {
    const ns = "http://www.w3.org/2000/svg";
    mapPinsLayer.innerHTML = "";

    const isZoomed = activeRegion !== "all";
    const pinScale = activeRegion === "bkk" ? 0.42 : isZoomed ? 0.65 : 1.0;

    shrines.forEach((shrine) => {
      const matches = activeRegion === "all" || shrine.region === activeRegion;
      const [px, py] = getPinPosition(shrine, activeRegion);
      const [trueX, trueY] = proj(shrine.lat, shrine.lng);

      const g = document.createElementNS(ns, "g");
      g.setAttribute("class", "shrine-pin-group");
      g.style.opacity = matches ? "1" : "0.24";

      // Subtle leader line if offset from exact GPS center
      if (Math.hypot(px - trueX, py - trueY) > 4) {
        const line = document.createElementNS(ns, "line");
        line.setAttribute("x1", trueX);
        line.setAttribute("y1", trueY);
        line.setAttribute("x2", px);
        line.setAttribute("y2", py);
        line.setAttribute("stroke", "rgba(180, 92, 52, 0.45)");
        line.setAttribute("stroke-width", (1 * pinScale).toFixed(2));
        g.appendChild(line);
      }

      const marker = document.createElementNS(ns, "g");
      marker.setAttribute("transform", `translate(${px}, ${py}) scale(${pinScale})`);

      if (matches) {
        const pulse = document.createElementNS(ns, "circle");
        pulse.setAttribute("cx", "0");
        pulse.setAttribute("cy", "0");
        pulse.setAttribute("r", "11");
        pulse.setAttribute("class", "pin-pulse");
        marker.appendChild(pulse);
      }

      // Pin Drop Circle
      const circle = document.createElementNS(ns, "circle");
      circle.setAttribute("cx", "0");
      circle.setAttribute("cy", "0");
      circle.setAttribute("r", "9.5");
      circle.setAttribute("fill", matches ? "#EE5242" : "#C9A892");
      circle.setAttribute("stroke", "#FFFDF8");
      circle.setAttribute("stroke-width", "2");
      marker.appendChild(circle);

      const numTxt = document.createElementNS(ns, "text");
      numTxt.setAttribute("x", "0");
      numTxt.setAttribute("y", "3.3");
      numTxt.setAttribute("text-anchor", "middle");
      numTxt.setAttribute("fill", "#FFFFFF");
      numTxt.setAttribute("font-size", "9");
      numTxt.setAttribute("font-weight", "700");
      numTxt.setAttribute("font-family", "Kanit, sans-serif");
      numTxt.textContent = String(shrine.order);
      marker.appendChild(numTxt);

      // Show short label tag directly on map when zoomed into a specific region
      if (isZoomed && matches) {
        const lblBg = document.createElementNS(ns, "rect");
        const textLen = shrine.shortName.length * 5.2 + 10;
        lblBg.setAttribute("x", String(-textLen / 2));
        lblBg.setAttribute("y", "11.5");
        lblBg.setAttribute("width", String(textLen));
        lblBg.setAttribute("height", "13");
        lblBg.setAttribute("rx", "6");
        lblBg.setAttribute("fill", "rgba(255, 253, 248, 0.92)");
        lblBg.setAttribute("stroke", "#E7BC8E");
        lblBg.setAttribute("stroke-width", "1");
        marker.appendChild(lblBg);

        const lbl = document.createElementNS(ns, "text");
        lbl.setAttribute("x", "0");
        lbl.setAttribute("y", "20.5");
        lbl.setAttribute("text-anchor", "middle");
        lbl.setAttribute("fill", "#4A2B1D");
        lbl.setAttribute("font-size", "7.8");
        lbl.setAttribute("font-weight", "700");
        lbl.setAttribute("font-family", "Kanit, sans-serif");
        lbl.textContent = shrine.shortName;
        marker.appendChild(lbl);
      }

      g.appendChild(marker);
      g.addEventListener("click", (e) => {
        e.stopPropagation();
        bridge.playTapSound();
        openShrineSheet(shrine);
      });

      mapPinsLayer.appendChild(g);
    });
  }

  function animateViewBoxTo(targetVB) {
    cancelAnimationFrame(vbAnimId);
    const startVB = currentVB.slice();
    const startTime = performance.now();
    const duration = 360;

    function step(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      currentVB = startVB.map((v, i) => v + (targetVB[i] - v) * ease);
      thailandMapSvg.setAttribute(
        "viewBox",
        currentVB.map((n) => n.toFixed(2)).join(" ")
      );
      if (t < 1) {
        vbAnimId = requestAnimationFrame(step);
      }
    }
    vbAnimId = requestAnimationFrame(step);
  }

  function renderQuickStrip() {
    shrineQuickStrip.innerHTML = "";
    const filtered = activeRegion === "all"
      ? shrines
      : shrines.filter((s) => s.region === activeRegion);

    filtered.forEach((shrine) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quick-shrine-pill";
      btn.innerHTML = `<span class="q-num">${shrine.order}</span><span>${shrine.shortName}</span>`;
      btn.addEventListener("click", () => {
        bridge.playTapSound();
        openShrineSheet(shrine);
      });
      shrineQuickStrip.appendChild(btn);
    });
  }

  function selectRegion(regionId) {
    activeRegion = REGION_VIEWBOXES[regionId] ? regionId : "all";
    regionChips.forEach((c) => {
      c.classList.toggle("active", c.dataset.region === activeRegion);
    });
    btnResetMapZoom.classList.toggle("hidden", activeRegion === "all");
    animateViewBoxTo(REGION_VIEWBOXES[activeRegion]);
    renderMapPins();
    renderQuickStrip();
  }

  regionChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      bridge.playTapSound();
      selectRegion(chip.dataset.region || "all");
    });
  });

  btnResetMapZoom.addEventListener("click", () => {
    bridge.playTapSound();
    selectRegion("all");
  });

  // ==================== LOCATION PREVIEW BOTTOM SHEET ====================
  function openShrineSheet(shrine) {
    activeShrine = shrine;
    sheetIllustration.innerHTML = getCozyIllustrationSVG(shrine, false);
    sheetRegionBadge.textContent = `${shrine.regionLabel} • จ.${shrine.province}`;
    sheetSlipBadge.textContent = `📜 ${shrine.slipCountLabel}`;
    sheetShrineName.textContent = `${shrine.order}. ${shrine.name}`;
    sheetHighlight.textContent = shrine.highlight;
    sheetDesc.textContent = shrine.desc;

    btnSheetMaps.href = shrine.mapsUrl;
    btnSheetWebsite.href = shrine.webUrl;
    sheetWebBtnText.textContent = shrine.webLabel || "เว็บไซต์ทางการ";

    shrineSheetModal.classList.remove("hidden");
  }

  function closeShrineSheet() {
    shrineSheetModal.classList.add("hidden");
  }

  btnCloseShrineSheet.addEventListener("click", closeShrineSheet);
  shrineModalBackdrop.addEventListener("click", closeShrineSheet);

  // Entry & Navigation Buttons
  btnWorldEntry.addEventListener("click", () => {
    bridge.playTapSound();
    closeShrineSheet();
    bridge.showScreen(screenWorldMap);
  });

  btnBackMainApp.addEventListener("click", () => {
    bridge.playTapSound();
    bridge.showScreen(screenIntro);
  });

  // Choice #1 (Hero CTA): Start Esiimsi Shake for Selected Shrine!
  function beginShrineFortuneFlow(shrine) {
    closeShrineSheet();
    const slip = drawShrineSlip(shrine);
    const whisper = bridge.drawUniqueWhisperLine();
    const wToken = `${shrine.order}.${slip.no}.${whisper.isCode}.${whisper.tplIdx}.${whisper.secretNumber}`;

    currentWorldResult = {
      shrine,
      slip,
      whisperLine: whisper.whisperLine,
      wToken
    };

    bridge.startWorldShake(shrine, slip, () => {
      presentWorldResult(currentWorldResult, true);
    });
  }

  btnSheetStartShake.addEventListener("click", () => {
    if (!activeShrine) return;
    bridge.playTapSound();
    beginShrineFortuneFlow(activeShrine);
  });

  // ==================== AUTHENTIC TEMPLE RESULT CARD & 3D TILT ====================
  function presentWorldResult(res, animateFlip) {
    const { shrine, slip, whisperLine } = res;
    worldFortuneCard.dataset.rarity = slip.tier || "SSR";
    worldBackShrineName.textContent = shrine.shortName;

    wResSlipNo.textContent = `เซียมซีใบที่ ${slip.no}`;
    wResGradeBadge.textContent = slip.grade;
    const badgeClass =
      slip.tier === "UR" ? "rarity-ur" : slip.tier === "SSR" ? "rarity-ssr" : "rarity-sr";
    wResGradeBadge.className = `rarity-badge ${badgeClass}`;

    wResMiniArt.innerHTML = getCozyIllustrationSVG(shrine, true);
    wResRegionProv.textContent = `${shrine.regionLabel} • จ.${shrine.province}`;
    wResShrineTitle.textContent = shrine.name;
    wResPoem.textContent = slip.poem;
    wResWorkMoney.textContent = slip.workMoney;
    wResHealthLove.textContent = slip.healthLove;
    wResMeritTip.textContent = shrine.meritTip;
    wResWhisperLine.textContent = whisperLine;

    bridge.showScreen(screenWorldResult);

    worldCardFlipper.style.transform = "";
    worldCardFlipper.classList.remove("flip-entrance");
    if (animateFlip) {
      void worldCardFlipper.offsetWidth;
      worldCardFlipper.classList.add("flip-entrance");
    }
  }

  btnWorldShakeAgain.addEventListener("click", () => {
    if (!currentWorldResult) return;
    bridge.playTapSound();
    beginShrineFortuneFlow(currentWorldResult.shrine);
  });

  btnWorldPickOther.addEventListener("click", () => {
    bridge.playTapSound();
    bridge.showScreen(screenWorldMap);
  });

  // 3D Tilt on Authentic Shrine Card
  worldCardStage.addEventListener("pointermove", (e) => {
    const rect = worldCardStage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    worldCardFlipper.classList.remove("flip-entrance");
    worldCardFlipper.style.transform = `rotateX(${((0.5 - y) * 12).toFixed(2)}deg) rotateY(${((x - 0.5) * 16).toFixed(2)}deg)`;
    worldHoloGlare.style.setProperty("--glare-x", `${(x * 100).toFixed(1)}%`);
    worldHoloGlare.style.setProperty("--glare-y", `${(y * 100).toFixed(1)}%`);
  });

  function resetWorldTilt() {
    worldCardFlipper.style.transform = "rotateX(0deg) rotateY(0deg)";
  }
  worldCardStage.addEventListener("pointerleave", resetWorldTilt);
  worldCardStage.addEventListener("touchend", resetWorldTilt, { passive: true });

  // ==================== HIGH-DPI PNG POSTER FOR AUTHENTIC TEMPLE SLIP ====================
  async function renderWorldCardCanvas(res) {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const { shrine, slip, whisperLine } = res;
    const W = 1080;
    const cardX = 64;
    const cardY = 122;
    const cardW = W - 128;
    const boxW = cardW - 120;

    const mCanv = document.createElement("canvas");
    const mCtx = mCanv.getContext("2d");

    mCtx.font = "700 42px 'Mali', 'Kanit', sans-serif";
    const shrineTitleLines = bridge.wrapThaiText(mCtx, shrine.name, cardW - 130);

    mCtx.font = "500 31px 'Kanit', sans-serif";
    const rawPoemLines = slip.poem.split("\n");
    const poemLines = [];
    rawPoemLines.forEach((pl) => {
      bridge.wrapThaiText(mCtx, pl, boxW - 70).forEach((l) => poemLines.push(l));
    });

    mCtx.font = "400 28px 'Kanit', sans-serif";
    const wmLines = bridge.wrapThaiText(mCtx, slip.workMoney, boxW - 64);
    const hlLines = bridge.wrapThaiText(mCtx, slip.healthLove, boxW - 64);
    const mtLines = bridge.wrapThaiText(mCtx, shrine.meritTip, boxW - 64);

    const poemBoxH = poemLines.length * 46 + 56;
    const wmBoxH = wmLines.length * 40 + 78;
    const hlBoxH = hlLines.length * 40 + 78;
    const mtBoxH = mtLines.length * 40 + 78;

    const cardH =
      235 +
      shrineTitleLines.length * 52 +
      poemBoxH +
      22 +
      wmBoxH +
      16 +
      hlBoxH +
      16 +
      mtBoxH +
      240;
    const H = cardY + cardH + 74;

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#FFF9F0");
    bg.addColorStop(0.5, "#FFEBD9");
    bg.addColorStop(1, "#FFE0D4");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#D23F31";
    ctx.font = "700 29px 'Kanit', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✨ SSCH Happy New Year 2027 • ตะลุยโลกเซียมซีทั่วไทย ✨", W / 2, 64);
    ctx.fillStyle = "#8E4B2A";
    ctx.font = "600 25px 'Mali', 'Kanit', sans-serif";
    ctx.fillText("“ตัวไกล แต่ใจถึง ก็เซียมซีได้ทั่วไทย”", W / 2, 102);

    // Card Shell
    ctx.save();
    ctx.shadowColor = "rgba(154, 72, 38, 0.18)";
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 16;
    bridge.drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 46);
    ctx.fillStyle = "#FFFDF9";
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 6;
    ctx.strokeStyle = slip.tier === "UR" ? "#F2A922" : "#EBBF8B";
    bridge.drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 46);
    ctx.stroke();

    bridge.drawRoundedRect(ctx, cardX + 24, cardY + 24, cardW - 48, cardH - 48, 32);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#E9C49A";
    ctx.stroke();

    // Header Row: Slip Number & Grade
    bridge.drawRoundedRect(ctx, cardX + 60, cardY + 62, 290, 66, 33);
    ctx.fillStyle = "#FFF1DC";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#EBBF88";
    ctx.stroke();

    ctx.fillStyle = "#8E461E";
    ctx.font = "700 31px 'Kanit', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`🎋 เซียมซีใบที่ ${slip.no}`, cardX + 60 + 145, cardY + 105);

    const badgeW = 350;
    const badgeX = cardX + cardW - 60 - badgeW;
    bridge.drawRoundedRect(ctx, badgeX, cardY + 62, badgeW, 66, 33);
    ctx.fillStyle = slip.tier === "UR" ? "#EE5A42" : slip.tier === "SSR" ? "#EE4C3F" : "#E39222";
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 27px 'Kanit', sans-serif";
    ctx.fillText(slip.grade, badgeX + badgeW / 2, cardY + 105);

    // Shrine Title & Province
    ctx.fillStyle = "#EE5847";
    ctx.font = "600 27px 'Kanit', sans-serif";
    ctx.fillText(`📍 ${shrine.regionLabel} • จ.${shrine.province}`, W / 2, cardY + 184);

    ctx.fillStyle = "#3B231A";
    ctx.font = "700 42px 'Mali', 'Kanit', sans-serif";
    let curY = cardY + 238;
    shrineTitleLines.forEach((l) => {
      ctx.fillText(l, W / 2, curY);
      curY += 52;
    });

    // Authentic Poem Parchment Box
    const boxX = cardX + 60;
    bridge.drawRoundedRect(ctx, boxX, curY - 8, boxW, poemBoxH, 26);
    ctx.fillStyle = "#FFF7E8";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#E4B57E";
    ctx.stroke();

    ctx.fillStyle = "#4E2F21";
    ctx.font = "500 31px 'Kanit', sans-serif";
    let py = curY + 42;
    poemLines.forEach((l) => {
      ctx.fillText(l, W / 2, py);
      py += 46;
    });
    curY = curY - 8 + poemBoxH + 22;

    // 3 Interpretation & Healing Boxes
    function drawInfoBlock(title, lines, boxH, bgFill, dashed) {
      bridge.drawRoundedRect(ctx, boxX, curY, boxW, boxH, 22);
      ctx.fillStyle = bgFill;
      ctx.fill();
      ctx.lineWidth = 2;
      if (dashed) ctx.setLineDash([10, 8]);
      ctx.strokeStyle = dashed ? "#E5AE7E" : "#EFE0CC";
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.textAlign = "left";
      ctx.fillStyle = "#B44525";
      ctx.font = "700 26px 'Kanit', sans-serif";
      ctx.fillText(title, boxX + 32, curY + 40);

      ctx.fillStyle = "#3B231A";
      ctx.font = "400 28px 'Kanit', sans-serif";
      let ly = curY + 80;
      lines.forEach((l) => {
        ctx.fillText(l, boxX + 32, ly);
        ly += 40;
      });
      ctx.textAlign = "center";
      curY += boxH + 16;
    }

    drawInfoBlock("💼 การงาน & โชคลาภ", wmLines, wmBoxH, "#FFFFFF", false);
    drawInfoBlock("❤️ สุขภาพ & คนรอบข้าง", hlLines, hlBoxH, "#FFFFFF", false);
    drawInfoBlock("🙏 เคล็ดทำบุญเสริมสิริมงคลประจำวัด", mtLines, mtBoxH, "#FFF2E0", true);

    // Subtle Single-Line Number Whisper
    const whisperY = cardY + cardH - 204;
    bridge.drawRoundedRect(ctx, boxX, whisperY, boxW, 64, 18);
    ctx.fillStyle = "rgba(255, 241, 214, 0.85)";
    ctx.fill();
    ctx.fillStyle = "#7F503B";
    ctx.font = "500 26px 'Kanit', sans-serif";
    ctx.fillText(whisperLine, W / 2, whisperY + 42);

    // SSCH Hospital Greeting Footer
    ctx.fillStyle = "#D23F31";
    ctx.font = "700 28px 'Kanit', sans-serif";
    ctx.fillText("✿ สวัสดีปีใหม่ 2027 แด่คนสู้งานชาว ✿", W / 2, cardY + cardH - 92);
    ctx.fillText(bridge.HOSPITAL_LABEL, W / 2, cardY + cardH - 50);

    return canvas;
  }

  btnSaveWorldImage.addEventListener("click", async () => {
    if (!currentWorldResult) return;
    bridge.playTapSound();
    const orig = btnSaveWorldImage.innerHTML;
    btnSaveWorldImage.innerHTML = "<span>⏳ กำลังสร้างรูป...</span>";
    btnSaveWorldImage.disabled = true;

    try {
      const canvas = await renderWorldCardCanvas(currentWorldResult);
      const fileName = `siamsi-${currentWorldResult.shrine.id}-no${currentWorldResult.slip.no}.png`;
      const inviteUrl = bridge.getExternalInviteUrl(null);
      await bridge.executeSaveOrShareCanvas(
        canvas,
        fileName,
        `เซียมซี ${currentWorldResult.shrine.shortName} | SSCH 2027`,
        `✨ เสี่ยงเซียมซีออนไลน์ "${currentWorldResult.shrine.name}" (ใบที่ ${currentWorldResult.slip.no})\nลองตะลุยโลกเซียมซี 15 วัดดังทั่วไทยกัน 👉 ${inviteUrl}`,
        "wcard",
        currentWorldResult.wToken
      );
    } catch (_) {
      bridge.showToast("ไม่สามารถสร้างรูปอัตโนมัติได้ กรุณาแคปหน้าจอแทนครับ ✨");
    } finally {
      btnSaveWorldImage.innerHTML = orig;
      btnSaveWorldImage.disabled = false;
    }
  });

  // Restore exact Authentic Shrine Card if jumped from LINE WebView -> Safari/Chrome via ?wcard=...
  (function restoreWorldCardIfPresent() {
    try {
      const url = new URL(window.location.href);
      const token = url.searchParams.get("wcard");
      if (!token) return;
      const parts = token.split(".");
      if (parts.length < 5) return;

      const order = parseInt(parts[0], 10);
      const slipNo = parseInt(parts[1], 10);
      const isCode = parts[2] === "1" ? 1 : 0;
      const tplIdx = parseInt(parts[3], 10);
      const secretNum = parts[4].replace(/[^0-9]/g, "").slice(0, 3);

      const shrine = shrines.find((s) => s.order === order);
      if (!shrine) return;
      const slip = shrine.slips.find((sl) => sl.no === slipNo) || shrine.slips[0];
      const templates = isCode
        ? window.WHISPER_TEMPLATES_CODE
        : window.WHISPER_TEMPLATES_GENERAL;
      const safeIdx = Math.abs(tplIdx) % templates.length;
      const whisperLine = `✦ ${templates[safeIdx].replace("{n}", secretNum)} ✦`;

      currentWorldResult = { shrine, slip, whisperLine, wToken: token };
      presentWorldResult(currentWorldResult, false);

      url.searchParams.delete("wcard");
      window.history.replaceState({}, "", url.toString());
    } catch (_) {}
  })();

  // Initialize Map on Load
  buildThailandBaseMap();
  renderMapPins();
  renderQuickStrip();
})();
