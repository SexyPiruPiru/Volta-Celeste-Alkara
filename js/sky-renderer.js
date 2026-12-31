/* =====================================================================
 * 3. RENDERING ENGINE — ASTROLABIO CIRCOLARE & CUPOLA NOTTURNA (3D)
 * ===================================================================== */

const canvas = document.getElementById("skyCanvas");
const ctx = canvas.getContext("2d");
let canvasW = 800, canvasH = 530;

// Parametri camera Cupola Notturna (proiezione stereografica conforme)
const DOME_LATITUDE_DEG = 35;
// Rimappatura lineare r∈[0,1] -> rho∈[0°,145°] (dec da +90° a -55°):
// copre l'intera volta celeste visibile a 35°N fino all'orizzonte Sud.
const DOME_RHO_SCALE_DEG = 145;
const DOME_EDGE_MIN_ZC = -0.78;
const DOME_EDGE_MIN_ALT_DEG = -40;

// Campo stellare di fondo distribuito uniformemente sull'intera sfera 3D
// (cos(rho) ∈ [-1, 1]) per eliminare qualsiasi fascia vuota a Sud/basso orizzonte.
const DOME_SPHERE_STARS = (() => {
  let s = 20261230 >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < 960; i++) {
    const theta = rand() * 360;
    const cosRho = 2 * rand() - 1;
    const sinRho = Math.sqrt(Math.max(0, 1 - cosRho * cosRho));
    stars.push({
      theta,
      sinRho,
      cosRho,
      size: 0.45 + rand() * 1.35,
      alpha: 0.25 + rand() * 0.65,
      twinkleSpeed: 0.8 + rand() * 2.4,
      phase: rand() * Math.PI * 2,
      hue: rand() > 0.7 ? "#fde68a" : (rand() > 0.5 ? "#bae6fd" : "#e2e8f0")
    });
  }
  return stars;
})();
const DOME_DEFAULT_PITCH = 28;
const DOME_DEFAULT_AZ = 0;
const DOME_DEFAULT_FOV = 130;
const DOME_MIN_FOV = 65;
const DOME_MAX_FOV = 145;
const DOME_FOV_STEP = 12;

const ASTRO_DEFAULT_ZOOM = 1;
const ASTRO_MIN_ZOOM = 1;
const ASTRO_MAX_ZOOM = 4;
const ASTRO_ZOOM_STEP = 1.25;

const DOME_SAFE_TOP = 24;
const DOME_SAFE_BOTTOM = 52; // margine libero sopra la barra HTML inferiore (desktop)
const DOME_SAFE_BOTTOM_MOBILE = 74; // margine extra quando la barra può andare su 2 righe

function getDomeSafeBottom(w = canvasW) {
  return w < 540 ? DOME_SAFE_BOTTOM_MOBILE : DOME_SAFE_BOTTOM;
}

// Stato interazione drag / pan / zoom (Astrolabio e Cupola)
const activePointers = new Map();
let dragMode = "none"; // "none" | "dome" | "astro-pan" | "pinch"
let dragPointerId = null;
let dragStartX = 0;
let dragStartY = 0;
let dragStartAz = 0;
let dragStartPitch = 0;
let dragStartPanX = 0;
let dragStartPanY = 0;
let pinchStartDist = 0;
let pinchStartMidX = 0;
let pinchStartMidY = 0;
let pinchStartAstroZoom = ASTRO_DEFAULT_ZOOM;
let pinchStartPanX = 0;
let pinchStartPanY = 0;
let pinchStartDomeFov = DOME_DEFAULT_FOV;
let suppressNextClick = false;
let lastCanvasView = null;
let lastZoomSig = null;

function getAstrolabeBaseMetrics() {
  return {
    baseCx: canvasW / 2,
    baseCy: canvasH / 2,
    baseOuterR: Math.min(canvasW, canvasH) * 0.465
  };
}

function clampAstroZoom(z) {
  return Math.max(ASTRO_MIN_ZOOM, Math.min(ASTRO_MAX_ZOOM, z));
}

function clampAstroPan(zoom = state.ui.astroZoom ?? ASTRO_DEFAULT_ZOOM, baseOuterR = getAstrolabeBaseMetrics().baseOuterR) {
  const z = clampAstroZoom(zoom);
  if (z <= 1.001) {
    state.ui.astroPanX = 0;
    state.ui.astroPanY = 0;
    return;
  }
  const outerR = baseOuterR * z;
  const maxPanX = Math.max(0, outerR - canvasW / 2 + 28);
  const maxPanY = Math.max(0, outerR - canvasH / 2 + 28);
  const px = state.ui.astroPanX ?? 0;
  const py = state.ui.astroPanY ?? 0;
  state.ui.astroPanX = Math.max(-maxPanX, Math.min(maxPanX, px));
  state.ui.astroPanY = Math.max(-maxPanY, Math.min(maxPanY, py));
}

function getZoomHudSignature() {
  if (state.ui.view === "dome") {
    const fov = Math.max(DOME_MIN_FOV, Math.min(DOME_MAX_FOV, state.ui.domeFov ?? DOME_DEFAULT_FOV));
    return `d:${fov.toFixed(1)}`;
  }
  const z = clampAstroZoom(state.ui.astroZoom ?? ASTRO_DEFAULT_ZOOM);
  return `a:${z.toFixed(3)}`;
}

function updateCanvasCursorAndTouch() {
  canvas.style.touchAction = "none";
  if (state.ui.view === "dome") {
    canvas.style.cursor = dragMode === "dome" ? "grabbing" : "grab";
  } else {
    const z = clampAstroZoom(state.ui.astroZoom ?? ASTRO_DEFAULT_ZOOM);
    canvas.style.cursor = dragMode === "astro-pan" ? "grabbing" : (z > 1.001 ? "grab" : "crosshair");
  }
}

function updateZoomHud() {
  const readout = document.getElementById("zoomReadout");
  const outBtn = document.getElementById("zoomOutBtn");
  const inBtn = document.getElementById("zoomInBtn");
  const hintSpan = document.querySelector("#skyCanvasHint span");

  if (state.ui.view === "dome") {
    const fov = Math.max(DOME_MIN_FOV, Math.min(DOME_MAX_FOV, state.ui.domeFov ?? DOME_DEFAULT_FOV));
    const pct = Math.round((DOME_DEFAULT_FOV / fov) * 100);
    const atMin = fov >= DOME_MAX_FOV - 0.1;
    const atMax = fov <= DOME_MIN_FOV + 0.1;
    if (readout) readout.textContent = `${pct}%`;
    if (outBtn) {
      outBtn.disabled = atMin;
      outBtn.style.opacity = atMin ? "0.35" : "1";
      outBtn.style.cursor = atMin ? "default" : "pointer";
    }
    if (inBtn) {
      inBtn.disabled = atMax;
      inBtn.style.opacity = atMax ? "0.35" : "1";
      inBtn.style.cursor = atMax ? "default" : "pointer";
    }
    if (hintSpan) hintSpan.textContent = "Trascina: ruota • Rotella o pizzico: zoom";
  } else {
    const z = clampAstroZoom(state.ui.astroZoom ?? ASTRO_DEFAULT_ZOOM);
    const pct = Math.round(z * 100);
    const atMin = z <= ASTRO_MIN_ZOOM + 0.005;
    const atMax = z >= ASTRO_MAX_ZOOM - 0.005;
    if (readout) readout.textContent = `${pct}%`;
    if (outBtn) {
      outBtn.disabled = atMin;
      outBtn.style.opacity = atMin ? "0.35" : "1";
      outBtn.style.cursor = atMin ? "default" : "pointer";
    }
    if (inBtn) {
      inBtn.disabled = atMax;
      inBtn.style.opacity = atMax ? "0.35" : "1";
      inBtn.style.cursor = atMax ? "default" : "pointer";
    }
    if (hintSpan) {
      hintSpan.textContent = z > 1.001
        ? "Trascina: sposta • Rotella: zoom • Clicca: ispeziona"
        : "Clicca: ispeziona • Rotella o pizzico: zoom";
    }
  }
}

function setAstrolabeZoomAt(targetZoom, pivotX = canvasW / 2, pivotY = canvasH / 2) {
  const { baseCx, baseCy, baseOuterR } = getAstrolabeBaseMetrics();
  const prevZoom = clampAstroZoom(state.ui.astroZoom ?? ASTRO_DEFAULT_ZOOM);
  const clamped = clampAstroZoom(targetZoom);
  const nextZoom = clamped <= 1.01 ? 1 : clamped;

  if (nextZoom === 1) {
    state.ui.astroZoom = 1;
    state.ui.astroPanX = 0;
    state.ui.astroPanY = 0;
  } else {
    const prevPanX = state.ui.astroPanX ?? 0;
    const prevPanY = state.ui.astroPanY ?? 0;
    const ratio = nextZoom / prevZoom;
    state.ui.astroZoom = nextZoom;
    state.ui.astroPanX = (pivotX - baseCx) - (pivotX - baseCx - prevPanX) * ratio;
    state.ui.astroPanY = (pivotY - baseCy) - (pivotY - baseCy - prevPanY) * ratio;
    clampAstroPan(nextZoom, baseOuterR);
  }
  updateCanvasCursorAndTouch();
  updateZoomHud();
}

function resetAstrolabeView() {
  state.ui.astroZoom = ASTRO_DEFAULT_ZOOM;
  state.ui.astroPanX = 0;
  state.ui.astroPanY = 0;
  updateCanvasCursorAndTouch();
  updateZoomHud();
}

function centerAstrolabeOnObject(obj) {
  if (!obj || typeof obj.theta !== "number") return;
  const { baseOuterR } = getAstrolabeBaseMetrics();
  const zoom = clampAstroZoom(state.ui.astroZoom ?? ASTRO_DEFAULT_ZOOM);
  if (zoom <= 1.001) {
    state.ui.astroPanX = 0;
    state.ui.astroPanY = 0;
    return;
  }
  const skyR = baseOuterR * zoom * 0.79;
  const objR = typeof obj.r === "number" ? obj.r : 0.865 / 0.79;
  const rad = (obj.theta - 90) * Math.PI / 180;
  const dist = objR * skyR;
  state.ui.astroPanX = -Math.cos(rad) * dist;
  state.ui.astroPanY = -Math.sin(rad) * dist;
  clampAstroPan(zoom, baseOuterR);
}

function zoomCurrentView(direction) {
  if (state.ui.view === "dome") {
    const cur = state.ui.domeFov ?? DOME_DEFAULT_FOV;
    state.ui.domeFov = Math.max(DOME_MIN_FOV, Math.min(DOME_MAX_FOV, cur - direction * DOME_FOV_STEP));
  } else {
    const cur = clampAstroZoom(state.ui.astroZoom ?? ASTRO_DEFAULT_ZOOM);
    const next = direction > 0 ? cur * ASTRO_ZOOM_STEP : cur / ASTRO_ZOOM_STEP;
    setAstrolabeZoomAt(next, canvasW / 2, canvasH / 2);
  }
  updateZoomHud();
}

function resizeCanvas() {
  const wrap = document.getElementById("skyCanvasWrap");
  const rect = wrap.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvasW = Math.max(300, rect.width);
  canvasH = Math.max(260, rect.height);
  canvas.width = Math.round(canvasW * dpr);
  canvas.height = Math.round(canvasH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// Vector glyphs for the 12 Codex Astra cycles
function drawCycleGlyph(glyph, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  switch (glyph) {
    case "vascello":
      ctx.strokeRect(-r * 0.55, -r * 0.55, r * 1.1, r * 1.1);
      ctx.beginPath(); ctx.moveTo(0, -r * 0.9); ctx.lineTo(0, r * 0.9); ctx.stroke();
      break;
    case "ramesh":
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, -r * 0.45); ctx.lineTo(r * 0.7, -r * 0.45); ctx.lineTo(0, r * 0.75); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.4, 0.05 * r); ctx.lineTo(r * 0.4, 0.05 * r); ctx.stroke();
      break;
    case "sciacallo":
      ctx.beginPath();
      ctx.moveTo(0, r * 0.75); ctx.lineTo(0, -r * 0.1);
      ctx.moveTo(0, -r * 0.1); ctx.lineTo(-r * 0.65, -r * 0.7);
      ctx.moveTo(0, -r * 0.1); ctx.lineTo(r * 0.65, -r * 0.7);
      ctx.stroke();
      break;
    case "stele":
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.45); ctx.lineTo(r * 0.65, -r * 0.45);
      ctx.moveTo(-r * 0.65, 0); ctx.lineTo(r * 0.65, 0);
      ctx.moveTo(-r * 0.65, r * 0.45); ctx.lineTo(r * 0.65, r * 0.45);
      ctx.stroke();
      break;
    case "grifone":
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, -r * 0.3); ctx.quadraticCurveTo(-r * 0.2, -r * 0.85, 0, r * 0.15);
      ctx.quadraticCurveTo(r * 0.2, -r * 0.85, r * 0.7, -r * 0.3);
      ctx.stroke();
      break;
    case "re_caduto":
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, r * 0.5); ctx.lineTo(-r * 0.5, -r * 0.5); ctx.lineTo(0, 0.1 * r); ctx.lineTo(r * 0.5, -r * 0.5); ctx.lineTo(r * 0.75, r * 0.5);
      ctx.stroke();
      break;
    case "furia":
      ctx.beginPath();
      ctx.moveTo(r * 0.25, -r * 0.8); ctx.lineTo(-r * 0.35, -r * 0.05); ctx.lineTo(r * 0.2, -r * 0.05); ctx.lineTo(-r * 0.3, r * 0.8);
      ctx.stroke();
      break;
    case "condannata":
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.8); ctx.lineTo(0, r * 0.75);
      ctx.moveTo(-r * 0.45, r * 0.2); ctx.lineTo(0, r * 0.75); ctx.lineTo(r * 0.45, r * 0.2);
      ctx.stroke();
      break;
    case "akemantes":
      ctx.beginPath(); ctx.arc(0, -r * 0.35, r * 0.38, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, r * 0.03); ctx.lineTo(0, r * 0.8); ctx.moveTo(0, r * 0.5); ctx.lineTo(r * 0.38, r * 0.5); ctx.stroke();
      break;
    case "dragone":
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, r * 0.55); ctx.lineTo(-r * 0.25, -r * 0.55); ctx.lineTo(0, r * 0.2); ctx.lineTo(r * 0.25, -r * 0.55); ctx.lineTo(r * 0.7, r * 0.55);
      ctx.stroke();
      break;
    case "calice":
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r * 0.5, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.moveTo(0, r * 0.3); ctx.lineTo(0, r * 0.75);
      ctx.moveTo(-r * 0.4, r * 0.75); ctx.lineTo(r * 0.4, r * 0.75);
      ctx.stroke();
      break;
    case "serpente":
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
      ctx.moveTo(r * 0.2, 0);
      for (let a = 0; a < Math.PI * 3.1; a += 0.25) {
        const sr = r * (0.2 + a / (Math.PI * 3.1) * 0.58);
        ctx.lineTo(Math.cos(a) * sr, Math.sin(a) * sr);
      }
      ctx.stroke();
      break;
  }
  ctx.restore();
}

// Draw curved text along a circular arc
function drawCurvedText(text, cx, cy, radius, startDeg, endDeg, font, color, flipBottom = false) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const midRad = ((startDeg + endDeg) / 2 - 90) * Math.PI / 180;
  const totalChars = text.length;
  const charAngle = Math.min(0.052, ((endDeg - startDeg - 4) * Math.PI / 180) / Math.max(1, totalChars));
  const direction = flipBottom ? -1 : 1;
  const startAngle = midRad - (direction * charAngle * (totalChars - 1)) / 2;

  for (let i = 0; i < totalChars; i++) {
    const angle = startAngle + direction * i * charAngle;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.rotate(angle + (flipBottom ? -Math.PI / 2 : Math.PI / 2));
    ctx.fillText(text[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

// Draw Moon-Eye icon on Canvas
function drawCanvasMoonEye(x, y, r, openness) {
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.2);
  glow.addColorStop(0, `rgba(254, 243, 199, ${0.28 + openness * 0.25})`);
  glow.addColorStop(1, "rgba(254, 243, 199, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = "#0b1120";
  ctx.strokeStyle = "rgba(212, 175, 55, 0.7)";
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  const ry = Math.max(1.2, openness * r * 0.94);
  ctx.fillStyle = "#fef3c7";
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.92, ry, 0, 0, Math.PI * 2); ctx.fill();

  if (openness > 0.32) {
    ctx.fillStyle = "rgba(217, 119, 6, 0.35)";
    ctx.beginPath(); ctx.arc(0, 0, Math.min(r * 0.32, ry * 0.45), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Polar (theta°, r 0..1) -> Astrolabe Canvas (x, y)
function polarToAstrolabe(thetaDeg, rNorm, cx, cy, skyRadius) {
  const rad = (thetaDeg - 90) * Math.PI / 180;
  const dist = rNorm * skyRadius;
  return {
    x: cx + Math.cos(rad) * dist,
    y: cy + Math.sin(rad) * dist
  };
}

/* ---------------------------------------------------------------------
 * MATEMATICA CUPOLA 3D (Proiezione Stereografica Emisferica Adattiva)
 * Transizione fluida tra:
 *  - vista panoramica sul deserto (pitch <= 32°): cielo pieno edge-to-edge + dune
 *  - vista cupola planetaria (pitch >= 68°): intero cerchio 360° centrato nell'area sicura
 * --------------------------------------------------------------------- */

function createDomeCamera(w, h, viewAzDeg, viewPitchDeg, fovDeg, latDeg = DOME_LATITUDE_DEG) {
  const pitch = Math.max(12, Math.min(88, viewPitchDeg));
  const fov = Math.max(65, Math.min(145, fovDeg));
  const safeBottom = getDomeSafeBottom(w);
  const usableH = Math.max(180, h - DOME_SAFE_TOP - safeBottom);
  const tFov = Math.tan((fov * 0.25) * Math.PI / 180);

  // Scala panoramica (riempie l'altezza utile fino allo zenit mantenendo ~180° orizzontali)
  let panoScale = (usableH * 0.54) / tFov;
  if (w >= h) {
    panoScale = Math.max(panoScale, Math.min(w * 0.40, usableH * 1.04)) * 1.14;
  } else {
    panoScale = Math.min(panoScale, (w * 0.54) / tFov) * 1.08;
  }

  // Scala planetario zenith (inquadra l'intero orizzonte + N/S/E/O nell'area sicura)
  const pitchRad = pitch * Math.PI / 180;
  const sinP = Math.sin(pitchRad);
  const cosP = Math.cos(pitchRad);
  const maxR = Math.min(w * 0.44, usableH * 0.435);
  const zoomFactor = Math.max(0.90, Math.min(2.2, Math.tan((DOME_DEFAULT_FOV * 0.25) * Math.PI / 180) / tFov));
  const domeFitScale = maxR * sinP * zoomFactor;

  // Transizione smoothstep tra vista orizzonte (<= 32°) e vista cupola completa (>= 68°)
  const rawB = Math.max(0, Math.min(1, (pitch - 32) / 36));
  const blend = rawB * rawB * (3 - 2 * rawB);
  const scale = panoScale * (1 - blend) + domeFitScale * blend;
  const hR = scale / sinP;

  // Ancora l'arco dell'orizzonte subito sopra la barra inferiore (+25px per i punti cardinali)
  const targetBot = h - safeBottom - 25;
  const cyPano = targetBot - scale * Math.tan(pitchRad * 0.5);
  const cyDomeCenter = DOME_SAFE_TOP + usableH * 0.50;
  const cyFit = cyDomeCenter + scale * (cosP / sinP);
  let cy = cyPano * (1 - blend) + cyFit * blend;

  // Evita che l'orizzonte scenda dietro la barra inferiore in vista panoramica o di transizione,
  // lasciando centrato lo Zenit quando si esegue lo zoom in vista Cupola completa.
  if (blend < 0.85 || fov >= 118) {
    const maxBot = h - safeBottom - 22;
    const curBot = cy - scale * (cosP / sinP) + hR;
    if (curBot > maxBot) {
      cy -= (curBot - maxBot);
    }
  }

  const cx = w * 0.5;
  const hCy = cy - scale * (cosP / sinP);
  const latRad = latDeg * Math.PI / 180;
  const yawRad = (-viewAzDeg) * Math.PI / 180;

  return {
    W: w, H: h, cx, cy, scale, hCy, hR,
    safeBottom, pitch, fov, blend,
    sinP, cosP,
    sinY: Math.sin(yawRad), cosY: Math.cos(yawRad),
    sinLat: Math.sin(latRad), cosLat: Math.cos(latRad)
  };
}

function projectWorldToDome(wx, wy, wz, cam, minZc = -0.68) {
  const x1 = wx * cam.cosY + wz * cam.sinY;
  const z1 = -wx * cam.sinY + wz * cam.cosY;
  const xc = x1;
  const yc = wy * cam.cosP - z1 * cam.sinP;
  const zc = wy * cam.sinP + z1 * cam.cosP;
  if (zc <= minZc) return null;

  const inv = cam.scale / (1 + zc);
  const altDeg = Math.asin(Math.max(-1, Math.min(1, wy))) * 180 / Math.PI;
  return {
    x: cam.cx + xc * inv,
    y: cam.cy - yc * inv,
    zc,
    altDeg
  };
}

function projectAltAzToDome(azDeg, altDeg, cam, minZc = -0.68) {
  const az = azDeg * Math.PI / 180;
  const alt = altDeg * Math.PI / 180;
  const ca = Math.cos(alt);
  return projectWorldToDome(ca * Math.sin(az), Math.sin(alt), ca * Math.cos(az), cam, minZc);
}

function equatorialToDome(sinRho, cosRho, thetaDeg, cam, zenithTheta) {
  const dTheta = ((thetaDeg - zenithTheta + 540) % 360) - 180;
  const dth = dTheta * Math.PI / 180;

  const xe = sinRho * Math.sin(dth);
  const ye = sinRho * Math.cos(dth);
  const ze = cosRho;

  const wx = xe;
  const wy = ye * cam.cosLat + ze * cam.sinLat;
  const wz = -ye * cam.sinLat + ze * cam.cosLat;

  const p = projectWorldToDome(wx, wy, wz, cam, DOME_EDGE_MIN_ZC);
  if (!p || p.altDeg < DOME_EDGE_MIN_ALT_DEG) {
    return { x: 0, y: 0, visible: false, alpha: 0, altDeg: -90, zc: -1 };
  }

  const horizonFade = p.altDeg <= 0 ? 0 : Math.min(1, p.altDeg / 6.5);
  return {
    x: p.x,
    y: p.y,
    visible: true,
    alpha: horizonFade,
    altDeg: p.altDeg,
    zc: p.zc
  };
}

function polarToDome(thetaDeg, rNorm, cam, zenithTheta) {
  const rho = rNorm * DOME_RHO_SCALE_DEG * Math.PI / 180;
  return equatorialToDome(Math.sin(rho), Math.cos(rho), thetaDeg, cam, zenithTheta);
}

function sphereToDome(sinRho, cosRho, thetaDeg, cam, zenithTheta) {
  return equatorialToDome(sinRho, cosRho, thetaDeg, cam, zenithTheta);
}

// Profili continui delle dune desertiche (sempre sopra alt 0°)
function duneFarAltDeg(azDeg) {
  const a = azDeg * Math.PI / 180;
  return Math.max(
    1.1,
    3.6 + 1.35 * Math.sin(a * 2.0 + 1.2) + 0.8 * Math.cos(a * 4.0 - 0.5) + 0.45 * Math.sin(a * 9.0 + 0.8)
  );
}

function duneAltDeg(azDeg) {
  const a = azDeg * Math.PI / 180;
  return Math.max(
    0.45,
    2.35 +
      1.05 * Math.sin(a * 3.0 + 0.4) +
      0.65 * Math.cos(a * 5.0 - 1.1) +
      0.35 * Math.sin(a * 11.0 + 2.0)
  );
}

function azToCardinal(azDeg) {
  const dirs = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
  return dirs[Math.floor((((azDeg % 360) + 360 + 22.5) / 45)) % 8];
}

// Current zenith angle synchronized to active cycle/day + hour of night
function getCurrentZenithTheta() {
  const dayOfYear = getDayOfYear(state.activeCycle, state.selectedDay); // 1..360
  const hourOffset = (state.ui.hour - 24) * 12; // ±72° across the night
  return ((dayOfYear - 0.5) + hourOffset + 360) % 360;
}

function drawGoldenHalo(x, y, radius, isSelected, isHovered, timeSec) {
  ctx.save();
  const pulse = 1 + Math.sin(timeSec * 3.5) * 0.12;
  ctx.strokeStyle = isSelected ? "rgba(253, 224, 71, 0.95)" : (isHovered ? "rgba(253, 230, 138, 0.85)" : "rgba(212, 175, 55, 0.72)");
  ctx.lineWidth = isSelected ? 1.8 : 1.25;
  if (isSelected) {
    ctx.beginPath();
    ctx.arc(x, y, radius * pulse, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const d = radius;
    ctx.beginPath();
    ctx.moveTo(x, y - d); ctx.lineTo(x + d, y); ctx.lineTo(x, y + d); ctx.lineTo(x - d, y);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawLaDivoratriceOverlay(cx, cy, radius, timeSec, eclipseStrength) {
  if (eclipseStrength <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-timeSec * 0.12);

  const rim = ctx.createRadialGradient(0, 0, radius * 0.35, 0, 0, radius * 1.05);
  rim.addColorStop(0, `rgba(4, 5, 11, ${0.94 * eclipseStrength})`);
  rim.addColorStop(0.76, `rgba(9, 10, 22, ${0.92 * eclipseStrength})`);
  rim.addColorStop(0.92, `rgba(67, 56, 202, ${0.42 * eclipseStrength})`);
  rim.addColorStop(1, "rgba(67, 56, 202, 0)");
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.05, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    const a0 = i * Math.PI / 3;
    for (let t = 0; t <= 1; t += 0.05) {
      const ang = a0 + t * 2.2;
      const dist = t * radius * 0.9;
      const px = Math.cos(ang) * dist;
      const py = Math.sin(ang) * dist;
      if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = `rgba(99, 102, 241, ${0.14 * eclipseStrength})`;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  ctx.restore();
}

function updateAndDrawShootingStar(dt) {
  if (!state.ui.animating) return;
  nextShootIn -= dt;
  if (!shootingStar && nextShootIn <= 0) {
    const sx = canvasW * (0.15 + Math.random() * 0.7);
    const sy = canvasH * (0.08 + Math.random() * 0.35);
    const ang = (20 + Math.random() * 55) * Math.PI / 180;
    const speed = 260 + Math.random() * 140;
    shootingStar = {
      x: sx, y: sy,
      vx: Math.cos(ang) * speed * (Math.random() > 0.5 ? 1 : -1),
      vy: Math.sin(ang) * speed,
      life: 0, maxLife: 0.75 + Math.random() * 0.45
    };
    nextShootIn = 7 + Math.random() * 10;
  }

  if (shootingStar) {
    shootingStar.life += dt;
    shootingStar.x += shootingStar.vx * dt;
    shootingStar.y += shootingStar.vy * dt;
    const p = shootingStar.life / shootingStar.maxLife;
    if (p >= 1) { shootingStar = null; return; }
    const alpha = Math.sin(p * Math.PI) * 0.85;
    const tx = shootingStar.x - shootingStar.vx * 0.14;
    const ty = shootingStar.y - shootingStar.vy * 0.14;
    const g = ctx.createLinearGradient(shootingStar.x, shootingStar.y, tx, ty);
    g.addColorStop(0, `rgba(255, 251, 235, ${alpha})`);
    g.addColorStop(0.4, `rgba(251, 191, 36, ${alpha * 0.55})`);
    g.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.save();
    ctx.strokeStyle = g;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(shootingStar.x, shootingStar.y); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.restore();
  }
}

function renderAstrolabe(timeSec) {
  hitCache = [];
  const { baseCx, baseCy, baseOuterR } = getAstrolabeBaseMetrics();
  const zoom = clampAstroZoom(state.ui.astroZoom ?? ASTRO_DEFAULT_ZOOM);
  clampAstroPan(zoom, baseOuterR);
  const cx = baseCx + (state.ui.astroPanX ?? 0);
  const cy = baseCy + (state.ui.astroPanY ?? 0);
  const outerR = baseOuterR * zoom;
  const skyR = outerR * 0.79;
  const ringInnerR = skyR;
  const ringOuterR = outerR * 0.94;
  const dustScale = 1 + Math.min(0.55, (zoom - 1) * 0.18);
  const lineScale = 1 + Math.min(0.45, (zoom - 1) * 0.14);
  const labelScale = 1 + Math.min(0.35, (zoom - 1) * 0.11);
  const iconScale = 1 + Math.min(0.45, (zoom - 1) * 0.15);
  const zenithTheta = getCurrentZenithTheta();
  const moon = getMoonPhase(state.selectedDay);
  const eclipseOn = isEclipseActive() && !xrayEclipse;
  const dustVis = Math.max(0.42, 1 - moon.openness * 0.36);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, skyR, 0, Math.PI * 2);
  ctx.clip();

  const bg = ctx.createRadialGradient(cx, cy, skyR * 0.05, cx, cy, skyR);
  bg.addColorStop(0, "#10172b");
  bg.addColorStop(0.65, "#090d1a");
  bg.addColorStop(1, "#05070e");
  ctx.fillStyle = bg;
  ctx.fillRect(cx - skyR, cy - skyR, skyR * 2, skyR * 2);

  if (state.ui.layers.nebulae) {
    NEBULA_CLOUDS.forEach(cl => {
      const pos = polarToAstrolabe(cl.theta, cl.r, cx, cy, skyR);
      const rad = cl.radius * skyR;
      const g = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, rad);
      g.addColorStop(0, `rgba(${cl.color}, ${cl.alpha * dustVis})`);
      g.addColorStop(0.55, `rgba(${cl.color}, ${cl.alpha * 0.42 * dustVis})`);
      g.addColorStop(1, `rgba(${cl.color}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, rad, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const wStart = (zenithTheta - 90 - 90) * Math.PI / 180;
  const wEnd = (zenithTheta + 90 - 90) * Math.PI / 180;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, skyR, wStart, wEnd);
  ctx.closePath();
  ctx.fillStyle = "rgba(253, 230, 138, 0.045)";
  ctx.fill();
  ctx.strokeStyle = "rgba(212, 175, 55, 0.24)";
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.restore();

  if (state.ui.layers.grid) {
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
    ctx.lineWidth = 0.8;
    [0.25, 0.45, 0.65, 0.85].forEach(rf => {
      ctx.beginPath(); ctx.arc(cx, cy, skyR * rf, 0, Math.PI * 2); ctx.stroke();
    });
    for (let i = 0; i < 12; i++) {
      const rad = (i * 30 - 90) * Math.PI / 180;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(rad) * skyR, cy + Math.sin(rad) * skyR);
      ctx.stroke();
    }
    ctx.restore();
  }

  DUST_STARS.forEach(st => {
    const p = polarToAstrolabe(st.theta, st.r, cx, cy, skyR);
    const twinkle = state.ui.animating ? (0.68 + 0.32 * Math.sin(timeSec * st.twinkleSpeed + st.phase)) : 1;
    ctx.globalAlpha = st.alpha * twinkle * dustVis;
    ctx.fillStyle = st.hue;
    ctx.beginPath();
    ctx.arc(p.x, p.y, st.size * dustScale, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  CONSTELLATIONS.forEach(cn => {
    const isSel = state.ui.selectedAstroId === cn.id;
    const isHov = hoveredObj?.id === cn.id;
    const annotated = hasAstroNote(cn.id);
    const pts = cn.nodes.map(n => ({ ...polarToAstrolabe(n[0], n[1], cx, cy, skyR), mag: n[2] }));

    if (state.ui.layers.lines) {
      ctx.save();
      ctx.strokeStyle = isSel ? "#fde047" : (isHov ? "#fef08a" : cn.color);
      ctx.globalAlpha = isSel || isHov ? 0.95 : 0.56;
      ctx.lineWidth = (isSel ? 2.1 : (isHov ? 1.7 : 1.05)) * lineScale;
      ctx.beginPath();
      cn.edges.forEach(([a, b]) => {
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
      });
      ctx.stroke();
      ctx.restore();
    }

    pts.forEach(p => {
      ctx.fillStyle = isSel ? "#fffbeb" : cn.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (p.mag * 1.15) * iconScale + (isSel ? 0.7 : 0), 0, Math.PI * 2);
      ctx.fill();
    });

    const obj = CATALOG_MAP[cn.id];
    const lp = polarToAstrolabe(obj.theta, obj.r, cx, cy, skyR);
    hitCache.push({ id: cn.id, x: lp.x, y: lp.y, hitRadius: 18, type: "constellation", obj });

    if (annotated || isSel || isHov) {
      drawGoldenHalo(lp.x, lp.y, isSel ? 13 : 9.5, isSel, isHov, timeSec);
    }

    if (state.ui.layers.labels) {
      ctx.save();
      ctx.font = isSel || isHov ? `600 ${(10.5 * labelScale).toFixed(1)}px 'Plus Jakarta Sans', sans-serif` : `500 ${(9 * labelScale).toFixed(1)}px 'Plus Jakarta Sans', sans-serif`;
      ctx.fillStyle = isSel ? "#fef08a" : (isHov ? "#fffbeb" : "rgba(226, 232, 240, 0.85)");
      ctx.textAlign = "center";
      ctx.fillText(cn.name.toUpperCase(), lp.x, lp.y - 8 * iconScale);
      ctx.restore();
    }
  });

  NAMED_STARS.forEach(st => {
    const p = polarToAstrolabe(st.theta, st.r, cx, cy, skyR);
    const isSel = state.ui.selectedAstroId === st.id;
    const isHov = hoveredObj?.id === st.id;
    const annotated = hasAstroNote(st.id);
    const obj = CATALOG_MAP[st.id];

    hitCache.push({ id: st.id, x: p.x, y: p.y, hitRadius: 10, type: "star", obj });

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = isSel ? "#fef08a" : st.color;
    const sr = st.mag * 1.45 * iconScale + (isSel || isHov ? 1.4 : 0);
    ctx.beginPath();
    ctx.moveTo(0, -sr * 1.7); ctx.lineTo(sr * 0.45, -sr * 0.45);
    ctx.lineTo(sr * 1.7, 0); ctx.lineTo(sr * 0.45, sr * 0.45);
    ctx.lineTo(0, sr * 1.7); ctx.lineTo(-sr * 0.45, sr * 0.45);
    ctx.lineTo(-sr * 1.7, 0); ctx.lineTo(-sr * 0.45, -sr * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (annotated || isSel || isHov) {
      drawGoldenHalo(p.x, p.y, isSel ? 10 : 7.5, isSel, isHov, timeSec);
    }

    if (state.ui.layers.labels && (isSel || isHov || skyR >= 165)) {
      ctx.save();
      ctx.font = isSel || isHov ? `600 ${(9.5 * labelScale).toFixed(1)}px 'Plus Jakarta Sans', sans-serif` : `400 ${(7.6 * labelScale).toFixed(1)}px 'Plus Jakarta Sans', sans-serif`;
      ctx.fillStyle = isSel ? "#fef08a" : "rgba(226, 232, 240, 0.78)";
      ctx.textAlign = "left";
      ctx.fillText(st.name, p.x + 5 * iconScale, p.y + 3 * iconScale);
      ctx.restore();
    }
  });

  const moonTheta = (zenithTheta + (state.selectedDay - 1) * 12) % 360;
  const moonPos = polarToAstrolabe(moonTheta, 0.86, cx, cy, skyR);
  drawCanvasMoonEye(moonPos.x, moonPos.y, 9.5 * iconScale, moon.openness);

  const sunPos = polarToAstrolabe((moonTheta + 180) % 360, 0.86, cx, cy, skyR);
  ctx.save();
  ctx.translate(sunPos.x, sunPos.y);
  ctx.strokeStyle = "rgba(251, 191, 36, 0.75)";
  ctx.fillStyle = "rgba(245, 158, 11, 0.45)";
  ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.ellipse(0, 0, 7 * iconScale, 3.8 * iconScale, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  if (eclipseOn) {
    drawLaDivoratriceOverlay(cx, cy, skyR, timeSec, 1);
  }

  ctx.restore();

  updateAndDrawShootingStar(0.016);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, ringOuterR, 0, Math.PI * 2);
  ctx.arc(cx, cy, ringInnerR, 0, Math.PI * 2, true);
  ctx.fillStyle = "#0b0f1b";
  ctx.fill();

  CYCLES.forEach(c => {
    const a0 = (c.startDeg - 90) * Math.PI / 180;
    const a1 = (c.endDeg - 90) * Math.PI / 180;
    const midDeg = (c.startDeg + c.endDeg) / 2;
    const isActiveCycle = state.activeCycle === c.id;
    const isSelObj = state.ui.selectedAstroId === `nebula-${c.id}`;
    const isHovObj = hoveredObj?.id === `nebula-${c.id}`;

    if (isActiveCycle || isSelObj || isHovObj) {
      ctx.beginPath();
      ctx.arc(cx, cy, ringOuterR, a0, a1);
      ctx.arc(cx, cy, ringInnerR, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = isSelObj
        ? "rgba(212, 175, 55, 0.28)"
        : isActiveCycle
          ? "rgba(212, 175, 55, 0.16)"
          : "rgba(253, 230, 138, 0.10)";
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(212, 175, 55, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a0) * ringInnerR, cy + Math.sin(a0) * ringInnerR);
    ctx.lineTo(cx + Math.cos(a0) * ringOuterR, cy + Math.sin(a0) * ringOuterR);
    ctx.stroke();

    const gPos = polarToAstrolabe(midDeg, 0.87, cx, cy, outerR * 0.96);
    drawCycleGlyph(c.glyph, gPos.x, gPos.y, Math.max(5.5, outerR * 0.025), isActiveCycle ? "#fde047" : "#cbd5e1");

    const hPos = polarToAstrolabe(midDeg, 0.92, cx, cy, outerR * 0.96);
    hitCache.push({ id: `nebula-${c.id}`, x: hPos.x, y: hPos.y, hitRadius: Math.round(20 * (1 + Math.min(1.0, (zoom - 1) * 0.35))), type: "nebula", obj: CATALOG_MAP[`nebula-${c.id}`] });

    const flip = midDeg > 95 && midDeg < 265;
    const shortName = c.name.length > 18 ? c.name.split(" o ")[0] : c.name;
    drawCurvedText(
      shortName.toUpperCase(),
      cx, cy, (ringInnerR + ringOuterR) * 0.505,
      c.startDeg + 2, c.endDeg - 2,
      `${isActiveCycle ? "700" : "500"} ${Math.max(7.2, Math.round(outerR * 0.031))}px 'Cinzel', serif`,
      isActiveCycle ? "#fef08a" : (isSelObj ? "#fde047" : "rgba(226,232,240,0.82)"),
      flip
    );
  });

  for (let d = 0; d < 360; d += 3) {
    const rad = (d - 90) * Math.PI / 180;
    const isDot = d % 6 === 0;
    const tickScale = 1 + (zoom - 1) * 0.45;
    const rA = skyR + 2 * tickScale;
    const rB = skyR + (isDot ? 3 : 6) * tickScale;
    if (isDot) {
      ctx.fillStyle = "rgba(253, 230, 138, 0.55)";
      ctx.beginPath();
      ctx.arc(cx + Math.cos(rad) * (skyR + 3 * tickScale), cy + Math.sin(rad) * (skyR + 3 * tickScale), Math.min(2.2, 1.05 * tickScale), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * rA, cy + Math.sin(rad) * rA);
      ctx.lineTo(cx + Math.cos(rad) * rB, cy + Math.sin(rad) * rB);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = "rgba(212, 175, 55, 0.65)";
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, ringOuterR, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(cx, cy, ringInnerR, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(212, 175, 55, 0.28)";
  ctx.lineWidth = 1;
  const bezelGap = 4 + (zoom - 1) * 1.2;
  const seasonOffset = 13 + (zoom - 1) * 4;
  const seasonFontPx = Math.round(9 + (zoom - 1) * 2.5);
  ctx.beginPath(); ctx.arc(cx, cy, ringOuterR + bezelGap, 0, Math.PI * 2); ctx.stroke();

  drawCurvedText("STAGIONE UMIDA", cx, cy, ringOuterR + seasonOffset, 15, 165, `700 ${seasonFontPx}px 'Cinzel', serif`, "rgba(103, 232, 249, 0.78)", false);
  drawCurvedText("STAGIONE SECCA", cx, cy, ringOuterR + seasonOffset, 195, 345, `700 ${seasonFontPx}px 'Cinzel', serif`, "rgba(253, 186, 116, 0.78)", true);

  ctx.fillStyle = "#fbbf24";
  ctx.beginPath(); ctx.arc(cx, cy, 3 * iconScale, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
}

/* ---------------------------------------------------------------------
 * HELPER ANTI-COLLISIONE ETICHETTE & DISEGNO CUPOLA NOTTURNA
 * --------------------------------------------------------------------- */

function tryReserveRect(placed, x1, y1, x2, y2, pad, force) {
  const bx1 = x1 - pad, by1 = y1 - pad, bx2 = x2 + pad, by2 = y2 + pad;
  if (!force) {
    for (let i = 0; i < placed.length; i++) {
      const r = placed[i];
      if (bx1 < r.x2 && bx2 > r.x1 && by1 < r.y2 && by2 > r.y1) return false;
    }
  }
  placed.push({ x1: bx1, y1: by1, x2: bx2, y2: by2 });
  return true;
}

function drawOutlinedText(text, x, y, font, fillStyle, align, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(5, 7, 13, 0.88)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fillStyle;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawDomeGrid(cam) {
  ctx.save();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.13)";
  ctx.lineWidth = 0.8;

  [15, 30, 45, 60, 75].forEach(alt => {
    ctx.beginPath();
    let penDown = false;
    for (let az = 0; az <= 360; az += 6) {
      const p = projectAltAzToDome(az, alt, cam, -0.68);
      if (!p) { penDown = false; continue; }
      if (!penDown) { ctx.moveTo(p.x, p.y); penDown = true; }
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  });

  for (let az = 0; az < 360; az += 30) {
    ctx.beginPath();
    let penDown = false;
    for (let alt = 0; alt <= 90; alt += 6) {
      const p = projectAltAzToDome(az, alt, cam, -0.68);
      if (!p) { penDown = false; continue; }
      if (!penDown) { ctx.moveTo(p.x, p.y); penDown = true; }
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }

  // Solo mirino discreto allo Zenit (niente testo che collide con stelle o Luna)
  const zen = projectAltAzToDome(0, 90, cam, -0.68);
  if (zen && zen.x > 10 && zen.x < canvasW - 10 && zen.y > DOME_SAFE_TOP && zen.y < canvasH - cam.safeBottom) {
    ctx.strokeStyle = "rgba(253, 230, 138, 0.30)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(zen.x - 5, zen.y); ctx.lineTo(zen.x + 5, zen.y);
    ctx.moveTo(zen.x, zen.y - 5); ctx.lineTo(zen.x, zen.y + 5);
    ctx.stroke();
  }

  // Mirino discreto per il Polo Celeste (distinto dallo Zenit a latitudini intermedie)
  if (DOME_LATITUDE_DEG < 89) {
    const pole = projectAltAzToDome(0, DOME_LATITUDE_DEG, cam, -0.68);
    if (pole && pole.x > 10 && pole.x < canvasW - 10 && pole.y > DOME_SAFE_TOP && pole.y < canvasH - cam.safeBottom) {
      ctx.strokeStyle = "rgba(186, 230, 253, 0.34)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(pole.x, pole.y, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pole.x - 2.5, pole.y); ctx.lineTo(pole.x + 2.5, pole.y);
      ctx.moveTo(pole.x, pole.y - 2.5); ctx.lineTo(pole.x, pole.y + 2.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawDuneBand(cam, viewAzDeg, crestFn, fillStyle, strokeStyle, lineWidth) {
  const flushRun = (crest, base) => {
    if (crest.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(crest[0].x, crest[0].y);
    for (let i = 1; i < crest.length; i++) ctx.lineTo(crest[i].x, crest[i].y);
    for (let i = base.length - 1; i >= 0; i--) ctx.lineTo(base[i].x, base[i].y);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();

    if (strokeStyle) {
      ctx.beginPath();
      ctx.moveTo(crest[0].x, crest[0].y);
      for (let i = 1; i < crest.length; i++) ctx.lineTo(crest[i].x, crest[i].y);
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  };

  let crestPts = [];
  let basePts = [];
  for (let dAz = -180; dAz <= 180; dAz += 2.5) {
    const az = viewAzDeg + dAz;
    const pc = projectAltAzToDome(az, crestFn(az), cam, -0.60);
    const pb = projectAltAzToDome(az, -1.2, cam, -0.60);
    if (!pc || !pb) {
      flushRun(crestPts, basePts);
      crestPts = [];
      basePts = [];
      continue;
    }
    crestPts.push(pc);
    basePts.push(pb);
  }
  flushRun(crestPts, basePts);
}

function drawDesertHorizon(cam, viewAzDeg, eclipseOn, distFromMidnight) {
  // 1. Terreno esterno al cerchio dell'orizzonte (sfumatura deserto profonda)
  ctx.save();
  const groundGrad = ctx.createLinearGradient(0, Math.max(0, canvasH * 0.72), 0, canvasH);
  if (cam.blend > 0.65) {
    groundGrad.addColorStop(0, "#05070d");
    groundGrad.addColorStop(1, "#04060b");
  } else {
    groundGrad.addColorStop(0, "#080c16");
    groundGrad.addColorStop(1, "#030408");
  }
  ctx.fillStyle = groundGrad;
  ctx.beginPath();
  ctx.rect(-2, -2, canvasW + 4, canvasH + 4);
  ctx.arc(cam.cx, cam.hCy, cam.hR, 0, Math.PI * 2, true);
  ctx.fill("evenodd");
  ctx.restore();

  // 2. Dune desertiche a doppio strato ritagliate pulite dentro la ghiera dell'orizzonte
  ctx.save();
  ctx.beginPath();
  ctx.arc(cam.cx, cam.hCy, cam.hR, 0, Math.PI * 2);
  ctx.clip();

  const farColor = eclipseOn ? "rgba(18, 16, 38, 0.72)" : "rgba(14, 20, 36, 0.78)";
  drawDuneBand(cam, viewAzDeg, duneFarAltDeg, farColor, null, 0);

  const rimColor = eclipseOn
    ? "rgba(99, 102, 241, 0.30)"
    : (distFromMidnight > 0.70 ? "rgba(251, 146, 60, 0.28)" : "rgba(212, 175, 55, 0.22)");
  drawDuneBand(cam, viewAzDeg, duneAltDeg, "#05070d", rimColor, 1.15);
  ctx.restore();

  // 3. Ghiera dorata dell'orizzonte + tacche graduate ogni 15°
  ctx.save();
  ctx.strokeStyle = "rgba(212, 175, 55, 0.32)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(cam.cx, cam.hCy, cam.hR, 0, Math.PI * 2);
  ctx.stroke();

  for (let az = 0; az < 360; az += 15) {
    const p = projectAltAzToDome(az, 0, cam, -0.55);
    if (!p) continue;
    if (p.x < -12 || p.x > canvasW + 12 || p.y < -12 || p.y > canvasH + 12) continue;
    const rx = p.x - cam.cx;
    const ry = p.y - cam.hCy;
    const d = Math.hypot(rx, ry) || 1;
    const nx = rx / d, ny = ry / d;
    const isMajor = az % 45 === 0;
    const len = isMajor ? 7 : 3.5;
    ctx.strokeStyle = isMajor ? "rgba(253, 230, 138, 0.58)" : "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = isMajor ? 1.2 : 0.8;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + nx * len, p.y + ny * len);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Punti cardinali ancorati alla ghiera (visibili e mai sovrapposti alla barra HUD)
  const cardinals = [
    { label: "N", az: 0, main: true },
    { label: "NE", az: 45, main: false },
    { label: "E", az: 90, main: true },
    { label: "SE", az: 135, main: false },
    { label: "S", az: 180, main: true },
    { label: "SO", az: 225, main: false },
    { label: "O", az: 270, main: true },
    { label: "NO", az: 315, main: false }
  ];

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  cardinals.forEach(c => {
    const p = projectAltAzToDome(c.az, 0, cam, -0.55);
    if (!p) return;
    const rx = p.x - cam.cx;
    const ry = p.y - cam.hCy;
    const dist = Math.hypot(rx, ry) || 1;
    const lx = p.x + (rx / dist) * 18;
    const ly = p.y + (ry / dist) * 18;
    if (lx < 14 || lx > canvasW - 14 || ly < 14 || ly > canvasH - cam.safeBottom + 10) return;

    ctx.font = c.main ? "700 10.5px 'Cinzel', serif" : "600 8px 'Cinzel', serif";
    ctx.fillStyle = c.main ? "rgba(253, 230, 138, 0.90)" : "rgba(148, 163, 184, 0.62)";
    ctx.fillText(c.label, lx, ly);
  });
  ctx.restore();
}

function drawDomeTopHud(zenithTheta, viewAz, pitch) {
  const cycleIdx = Math.min(11, Math.floor(zenithTheta / 30));
  const dirLabel = azToCardinal(viewAz);
  const modeLabel = pitch >= 66 ? "Cupola Zenit" : "Orizzonte";

  ctx.save();
  ctx.font = "500 10px 'Plus Jakarta Sans', sans-serif";
  ctx.textBaseline = "middle";

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(203, 213, 225, 0.78)";
  ctx.fillText(
    `Lat ${DOME_LATITUDE_DEG}°N • Zenit ${Math.round(zenithTheta)}° • ${CYCLES[cycleIdx].name} • ${modeLabel} ${Math.round(pitch)}° (${dirLabel})`,
    14,
    14
  );

  if (canvasW >= 540) {
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(148, 163, 184, 0.56)";
    ctx.fillText("Trascina: ruota • Rotella: zoom", canvasW - 14, 14);
  }
  ctx.restore();
}

function renderDome(timeSec) {
  hitCache = [];
  const pitch = state.ui.domePitch ?? DOME_DEFAULT_PITCH;
  const viewAz = state.ui.domeAz ?? DOME_DEFAULT_AZ;
  const fov = state.ui.domeFov ?? DOME_DEFAULT_FOV;
  const cam = createDomeCamera(canvasW, canvasH, viewAz, pitch, fov, DOME_LATITUDE_DEG);

  const zenithTheta = getCurrentZenithTheta();
  const moon = getMoonPhase(state.selectedDay);
  const eclipseOn = isEclipseActive() && !xrayEclipse;

  const distFromMidnight = Math.abs(state.ui.hour - 24) / 6;
  const dustVis = Math.max(0.32, (1 - moon.openness * 0.34) * (1 - distFromMidnight * 0.48));

  ctx.fillStyle = "#05070d";
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Clip emisferico esatto all'orizzonte alt >= 0°
  ctx.save();
  ctx.beginPath();
  ctx.arc(cam.cx, cam.hCy, cam.hR, 0, Math.PI * 2);
  ctx.clip();

  // Gradiente atmosferico: blu profondo allo zenit + lieve foschia vicino all'orizzonte
  const skyGrad = ctx.createRadialGradient(
    cam.cx, cam.hCy, cam.hR * 0.14,
    cam.cx, cam.hCy, cam.hR
  );
  if (eclipseOn) {
    skyGrad.addColorStop(0, "#05050d");
    skyGrad.addColorStop(0.76, "#0d0b1e");
    skyGrad.addColorStop(1, "#1e1642");
  } else {
    const midCol = distFromMidnight > 0.70 ? "#141d36" : "#0b1123";
    const horCol = distFromMidnight > 0.70
      ? "#4e2e3d"
      : (moon.openness > 0.75 ? "#1b294a" : "#121b33");
    skyGrad.addColorStop(0, "#060914");
    skyGrad.addColorStop(0.72, midCol);
    skyGrad.addColorStop(0.93, "#101930");
    skyGrad.addColorStop(1, horCol);
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Pool scuro morbido intorno allo zenit proiettato (evita fasce simmetriche in alto)
  const zenPt = projectAltAzToDome(0, 90, cam, -0.8);
  if (zenPt && !eclipseOn) {
    const zGlowR = Math.max(120, cam.hR * 0.75);
    const zGrad = ctx.createRadialGradient(zenPt.x, zenPt.y, 0, zenPt.x, zenPt.y, zGlowR);
    zGrad.addColorStop(0, "rgba(4, 6, 14, 0.55)");
    zGrad.addColorStop(1, "rgba(4, 6, 14, 0)");
    ctx.fillStyle = zGrad;
    ctx.fillRect(0, 0, canvasW, canvasH);
  }

  // 1. Nebulose
  if (state.ui.layers.nebulae) {
    NEBULA_CLOUDS.forEach(cl => {
      const p = polarToDome(cl.theta, cl.r, cam, zenithTheta);
      if (!p.visible) return;
      const nebAlpha = Math.max(0, Math.min(1, (p.altDeg + 8) / 14.5));
      if (nebAlpha <= 0.01) return;
      const rad = Math.max(12, cl.radius * cam.scale * 0.78);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
      g.addColorStop(0, `rgba(${cl.color}, ${cl.alpha * nebAlpha * dustVis})`);
      g.addColorStop(1, `rgba(${cl.color}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
    });
  }

  // 2. Griglia altazimutale 3D
  if (state.ui.layers.grid) {
    drawDomeGrid(cam);
  }

  // 3. Stelle di fondo uniformi su tutta la sfera 3D (Nord, Zenit e Sud fino alle dune)
  DOME_SPHERE_STARS.forEach(st => {
    const p = sphereToDome(st.sinRho, st.cosRho, st.theta, cam, zenithTheta);
    if (!p.visible || p.altDeg <= 0) return;
    if (p.x < -8 || p.x > canvasW + 8 || p.y < -8 || p.y > canvasH + 8) return;
    const tw = state.ui.animating ? (0.65 + 0.35 * Math.sin(timeSec * st.twinkleSpeed + st.phase)) : 1;
    ctx.globalAlpha = st.alpha * p.alpha * tw * dustVis;
    ctx.fillStyle = st.hue;
    ctx.beginPath(); ctx.arc(p.x, p.y, st.size, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;

  // Raccolta etichette per il risolutore anti-collisione
  const placedLabels = [];
  const labelCandidates = [];
  const labelMaxY = canvasH - cam.safeBottom - 4;

  // 4. Costellazioni (linee + nodi + coda etichette)
  CONSTELLATIONS.forEach(cn => {
    const pts = cn.nodes.map(n => ({ ...polarToDome(n[0], n[1], cam, zenithTheta), mag: n[2] }));
    if (pts.every(pt => !pt.visible || pt.altDeg <= 0)) return;
    const isSel = state.ui.selectedAstroId === cn.id;
    const isHov = hoveredObj?.id === cn.id;
    const annotated = hasAstroNote(cn.id);

    if (state.ui.layers.lines) {
      ctx.save();
      ctx.strokeStyle = isSel ? "#fde047" : (isHov ? "#fef08a" : cn.color);
      ctx.lineWidth = isSel ? 2.1 : (isHov ? 1.7 : 1.15);
      cn.edges.forEach(([a, b]) => {
        if (!pts[a].visible || !pts[b].visible) return;
        if (pts[a].altDeg <= 0 && pts[b].altDeg <= 0) return;
        const lineAlpha = Math.max(0.24, Math.min(Math.max(pts[a].alpha, pts[b].alpha), 1));
        ctx.globalAlpha = lineAlpha * (isSel || isHov ? 0.95 : 0.62);
        ctx.beginPath();
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
        ctx.stroke();
      });
      ctx.restore();
    }

    pts.forEach(pt => {
      if (!pt.visible || pt.altDeg <= 0) return;
      ctx.globalAlpha = pt.alpha;
      ctx.fillStyle = isSel ? "#fffbeb" : cn.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.mag * 1.2 + (isSel ? 0.7 : 0), 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    const obj = CATALOG_MAP[cn.id];
    const lp = polarToDome(obj.theta, obj.r, cam, zenithTheta);
    if (lp.visible && lp.altDeg >= 0.8 && lp.x > 8 && lp.x < canvasW - 8 && lp.y > DOME_SAFE_TOP - 4 && lp.y < labelMaxY + 8) {
      hitCache.push({ id: cn.id, x: lp.x, y: lp.y, hitRadius: 18, type: "constellation", obj });
      if (annotated || isSel || isHov) drawGoldenHalo(lp.x, lp.y, isSel ? 13 : 9.5, isSel, isHov, timeSec);

      if (state.ui.layers.labels && lp.altDeg >= 2.2) {
        const isPriority = isSel || isHov;
        labelCandidates.push({
          text: cn.name.toUpperCase(),
          x: lp.x,
          y: lp.y - 11,
          align: "center",
          font: isPriority ? "700 10.5px 'Plus Jakarta Sans', sans-serif" : "600 9px 'Plus Jakarta Sans', sans-serif",
          color: isSel ? "#fef08a" : (isHov ? "#fffbeb" : "rgba(226, 232, 240, 0.94)"),
          alpha: Math.min(1, lp.alpha * 1.15),
          priority: isPriority ? 100 : (annotated ? 80 : 60),
          force: isPriority,
          height: 11,
          pad: 2.5
        });
      }
    }
  });

  // 5. Stelle principali nominate (punti sempre cliccabili, nomi solo senza sovrapposizioni)
  NAMED_STARS.forEach(st => {
    const p = polarToDome(st.theta, st.r, cam, zenithTheta);
    if (!p.visible || p.altDeg <= 0.8) return;
    if (p.x < 4 || p.x > canvasW - 4 || p.y < DOME_SAFE_TOP - 4 || p.y > labelMaxY + 8) return;
    const isSel = state.ui.selectedAstroId === st.id;
    const isHov = hoveredObj?.id === st.id;
    const annotated = hasAstroNote(st.id);
    const obj = CATALOG_MAP[st.id];
    hitCache.push({ id: st.id, x: p.x, y: p.y, hitRadius: 11, type: "star", obj });

    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = isSel ? "#fef08a" : st.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, st.mag * 1.3 + (isSel ? 1.2 : 0), 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    if (annotated || isSel || isHov) drawGoldenHalo(p.x, p.y, isSel ? 10 : 7.5, isSel, isHov, timeSec);

    if (state.ui.layers.labels && p.altDeg >= 2.5) {
      const isPriority = isSel || isHov;
      labelCandidates.push({
        text: st.name,
        x: p.x + 6,
        y: p.y + 1,
        align: "left",
        font: isPriority ? "600 10px 'Plus Jakarta Sans', sans-serif" : "400 8px 'Plus Jakarta Sans', sans-serif",
        color: isSel ? "#fef08a" : (isHov ? "#fffbeb" : "rgba(203, 213, 225, 0.84)"),
        alpha: p.alpha,
        priority: isPriority ? 95 : (annotated ? 75 : (20 + (st.mag || 1) * 8)),
        force: isPriority,
        height: 9,
        pad: 2.5
      });
    }
  });

  // 6. Occhio Lunare (riserva un rettangolo così nessun nome ci passa sopra)
  const moonArcTheta = (zenithTheta + 55 - (state.ui.hour - 18) * 9 + 360) % 360;
  const moonPos = polarToDome(moonArcTheta, 0.56, cam, zenithTheta);
  if (moonPos.visible && moonPos.altDeg > 0.5) {
    ctx.save();
    ctx.globalAlpha = Math.max(0.35, moonPos.alpha);
    drawCanvasMoonEye(moonPos.x, moonPos.y, 13.5, moon.openness);
    ctx.restore();
    placedLabels.push({
      x1: moonPos.x - 19, y1: moonPos.y - 19,
      x2: moonPos.x + 19, y2: moonPos.y + 19
    });
  }

  // 7. Rendering etichette ordinate per priorità (zero sovrapposizioni)
  if (state.ui.layers.labels && labelCandidates.length > 0) {
    labelCandidates.sort((a, b) => b.priority - a.priority);
    for (let i = 0; i < labelCandidates.length; i++) {
      const lbl = labelCandidates[i];
      ctx.font = lbl.font;
      const w = ctx.measureText(lbl.text).width;
      const x1 = lbl.align === "center" ? lbl.x - w * 0.5 : lbl.x;
      const x2 = x1 + w;
      const y1 = lbl.y - lbl.height * 0.5;
      const y2 = lbl.y + lbl.height * 0.5;

      // Evita bordi fuori area sicura (tranne se selezionato o in hover)
      if (!lbl.force && (x1 < 6 || x2 > canvasW - 6 || y1 < DOME_SAFE_TOP || y2 > labelMaxY)) {
        continue;
      }
      if (tryReserveRect(placedLabels, x1, y1, x2, y2, lbl.pad, lbl.force)) {
        drawOutlinedText(lbl.text, lbl.x, lbl.y, lbl.font, lbl.color, lbl.align, lbl.alpha);
      }
    }
  }

  // 8. Eclissi "La Divoratrice"
  if (eclipseOn) {
    const ecX = zenPt ? zenPt.x : cam.cx;
    const ecY = zenPt ? zenPt.y : cam.hCy;
    drawLaDivoratriceOverlay(ecX, ecY, cam.hR * 0.85, timeSec, 1);
  }

  updateAndDrawShootingStar(0.016);
  ctx.restore(); // Fine clip orizzonte celeste

  // 9. Maschera terreno desertico, dune a doppio strato, ghiera e cardinali
  drawDesertHorizon(cam, viewAz, eclipseOn, distFromMidnight);

  // 10. Readout pulito in alto (nessuna sovrapposizione con la barra HTML in basso)
  drawDomeTopHud(zenithTheta, viewAz, pitch);
}

function animationLoop(now) {
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;
  if (pulseTimer > 0) pulseTimer = Math.max(0, pulseTimer - dt);

  const zoomSig = getZoomHudSignature();
  if (lastCanvasView !== state.ui.view || lastZoomSig !== zoomSig) {
    lastCanvasView = state.ui.view;
    lastZoomSig = zoomSig;
    updateCanvasCursorAndTouch();
    updateZoomHud();
  }

  const tSec = now / 1000;
  ctx.clearRect(0, 0, canvasW, canvasH);

  if (state.ui.view === "astrolabe") {
    renderAstrolabe(tSec);
  } else {
    renderDome(tSec);
  }
  requestAnimationFrame(animationLoop);
}

/* =====================================================================
 * 4. CANVAS HIT-TESTING, DRAG, PAN & ZOOM (ASTROLABIO E CUPOLA 3D)
 * ===================================================================== */

function findHitObject(mx, my) {
  let best = null;
  let bestDist = Infinity;
  for (const h of hitCache) {
    const d = Math.hypot(mx - h.x, my - h.y);
    if (d <= h.hitRadius && d < bestDist) {
      bestDist = d;
      best = h;
    }
  }
  return best;
}

const tooltip = document.getElementById("skyTooltip");

function beginPinchGesture() {
  const pts = Array.from(activePointers.values());
  if (pts.length < 2) return;
  const [p1, p2] = pts;
  dragMode = "pinch";
  dragPointerId = null;
  suppressNextClick = true;
  pinchStartDist = Math.max(12, Math.hypot(p2.x - p1.x, p2.y - p1.y));
  pinchStartMidX = (p1.x + p2.x) / 2;
  pinchStartMidY = (p1.y + p2.y) / 2;
  pinchStartAstroZoom = clampAstroZoom(state.ui.astroZoom ?? ASTRO_DEFAULT_ZOOM);
  pinchStartPanX = state.ui.astroPanX ?? 0;
  pinchStartPanY = state.ui.astroPanY ?? 0;
  pinchStartDomeFov = state.ui.domeFov ?? DOME_DEFAULT_FOV;
  hoveredObj = null;
  tooltip.style.opacity = "0";
}

canvas.addEventListener("pointerdown", (e) => {
  if (e.pointerType === "mouse" && e.button !== 0) return;

  if (activePointers.size === 0) suppressNextClick = false;
  const rect = canvas.getBoundingClientRect();
  activePointers.set(e.pointerId, { x: e.clientX - rect.left, y: e.clientY - rect.top });
  try { canvas.setPointerCapture(e.pointerId); } catch {}

  if (activePointers.size >= 2) {
    beginPinchGesture();
    updateCanvasCursorAndTouch();
    return;
  }

  dragPointerId = e.pointerId;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  tooltip.style.opacity = "0";

  if (state.ui.view === "dome") {
    dragMode = "dome";
    dragStartAz = state.ui.domeAz ?? DOME_DEFAULT_AZ;
    dragStartPitch = state.ui.domePitch ?? DOME_DEFAULT_PITCH;
  } else if (clampAstroZoom(state.ui.astroZoom ?? ASTRO_DEFAULT_ZOOM) > 1.001) {
    dragMode = "astro-pan";
    dragStartPanX = state.ui.astroPanX ?? 0;
    dragStartPanY = state.ui.astroPanY ?? 0;
  } else {
    dragMode = "none";
  }
  updateCanvasCursorAndTouch();
});

canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: mx, y: my });
  }

  if (dragMode === "pinch" && activePointers.size >= 2) {
    const [p1, p2] = Array.from(activePointers.values());
    const dist = Math.max(12, Math.hypot(p2.x - p1.x, p2.y - p1.y));
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;

    if (state.ui.view === "dome") {
      const scale = dist / pinchStartDist;
      state.ui.domeFov = Math.max(DOME_MIN_FOV, Math.min(DOME_MAX_FOV, pinchStartDomeFov / scale));
    } else {
      const { baseCx, baseCy, baseOuterR } = getAstrolabeBaseMetrics();
      const rawZoom = clampAstroZoom(pinchStartAstroZoom * (dist / pinchStartDist));
      const nextZoom = rawZoom <= 1.01 ? 1 : rawZoom;
      if (nextZoom === 1) {
        state.ui.astroZoom = 1;
        state.ui.astroPanX = 0;
        state.ui.astroPanY = 0;
      } else {
        const ratio = nextZoom / pinchStartAstroZoom;
        state.ui.astroZoom = nextZoom;
        state.ui.astroPanX = (midX - baseCx) - (pinchStartMidX - baseCx - pinchStartPanX) * ratio;
        state.ui.astroPanY = (midY - baseCy) - (pinchStartMidY - baseCy - pinchStartPanY) * ratio;
        clampAstroPan(nextZoom, baseOuterR);
      }
    }
    hoveredObj = null;
    tooltip.style.opacity = "0";
    updateCanvasCursorAndTouch();
    updateZoomHud();
    return;
  }

  if (dragMode === "dome" && e.pointerId === dragPointerId) {
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (Math.hypot(dx, dy) >= 5) suppressNextClick = true;

    const fov = state.ui.domeFov ?? DOME_DEFAULT_FOV;
    const degPerPx = (fov / Math.max(280, Math.min(canvasW, canvasH))) * 0.32;
    state.ui.domeAz = (((dragStartAz - dx * degPerPx) % 360) + 360) % 360;
    state.ui.domePitch = Math.max(12, Math.min(88, dragStartPitch + dy * degPerPx));
    hoveredObj = null;
    tooltip.style.opacity = "0";
    return;
  }

  if (dragMode === "astro-pan" && e.pointerId === dragPointerId) {
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (Math.hypot(dx, dy) >= 5) suppressNextClick = true;

    state.ui.astroPanX = dragStartPanX + dx;
    state.ui.astroPanY = dragStartPanY + dy;
    clampAstroPan();
    hoveredObj = null;
    tooltip.style.opacity = "0";
    return;
  }

  if (e.pointerType === "touch") return;

  const hit = findHitObject(mx, my);
  if (hit) {
    hoveredObj = hit.obj;
    canvas.style.cursor = "pointer";
    document.getElementById("ttName").textContent = hit.obj.name;
    document.getElementById("ttNoteIcon").classList.toggle("hidden", !hasAstroNote(hit.id));
    document.getElementById("ttMeta").textContent = hit.obj.typeLabel;
    document.getElementById("ttSector").textContent = `${hit.obj.season} • Ciclo ${hit.obj.cycleId} (${CYCLES[hit.obj.cycleId - 1].name})`;
    tooltip.style.left = `${Math.min(canvasW - 110, Math.max(110, mx))}px`;
    tooltip.style.top = `${Math.max(60, my)}px`;
    tooltip.style.opacity = "1";
  } else {
    hoveredObj = null;
    updateCanvasCursorAndTouch();
    tooltip.style.opacity = "0";
  }
});

function endPointerDrag(e) {
  if (e) {
    activePointers.delete(e.pointerId);
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
  }
  if (dragMode === "pinch") {
    if (activePointers.size < 2) {
      dragMode = "none";
      dragPointerId = null;
    }
    updateCanvasCursorAndTouch();
    return;
  }
  if (!e || e.pointerId === dragPointerId || activePointers.size === 0) {
    dragMode = "none";
    dragPointerId = null;
    updateCanvasCursorAndTouch();
  }
}
canvas.addEventListener("pointerup", endPointerDrag);
canvas.addEventListener("pointercancel", endPointerDrag);

window.addEventListener("blur", () => {
  activePointers.clear();
  dragMode = "none";
  dragPointerId = null;
  updateCanvasCursorAndTouch();
});

canvas.addEventListener("mouseleave", () => {
  if (dragMode === "none") {
    hoveredObj = null;
    tooltip.style.opacity = "0";
  }
});

canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  if (state.ui.view === "dome") {
    const cur = state.ui.domeFov ?? DOME_DEFAULT_FOV;
    state.ui.domeFov = Math.max(DOME_MIN_FOV, Math.min(DOME_MAX_FOV, cur + e.deltaY * 0.06));
    updateZoomHud();
  } else {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = Math.exp(-e.deltaY * 0.0015);
    const cur = clampAstroZoom(state.ui.astroZoom ?? ASTRO_DEFAULT_ZOOM);
    setAstrolabeZoomAt(cur * factor, mx, my);
  }
}, { passive: false });

canvas.addEventListener("click", (e) => {
  if (suppressNextClick) {
    suppressNextClick = false;
    return;
  }
  const rect = canvas.getBoundingClientRect();
  const hit = findHitObject(e.clientX - rect.left, e.clientY - rect.top);
  if (hit) {
    selectAstro(hit.id, true);
  }
});