/* =====================================================================
 * 2. STATE & PERSISTENCE (localStorage key: alkara_codex_astra_v2)
 * ===================================================================== */

let state = {
  year: 1,
  activeCycle: 1,
  selectedDay: 1,
  today: { year: 1, cycle: 1, day: 1 },
  globalNotes: "",
  entries: {},         // "Y-C-D" => { title, tag, weather, note }
  celestialNotes: {},  // objectId => { alias, category, lore, notes }
  ui: {
    view: "astrolabe", // "astrolabe" | "dome"
    hour: 24,          // 18..30 (24 = 00:00)
    layers: { nebulae: true, lines: true, labels: true, grid: true },
    animating: true,
    selectedAstroId: "stella-61-c9e",
    activeTab: "day"
  }
};

// Runtime transient state
let hoveredObj = null;
let pulseTargetId = null;
let pulseTimer = 0;
let xrayEclipse = false;
let hitCache = []; // { id, x, y, hitRadius, type, obj }
let shootingStar = null;
let nextShootIn = 4 + Math.random() * 6;
let lastFrameTime = performance.now();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = {
        ...state,
        ...parsed,
        ui: { ...state.ui, ...(parsed.ui || {}), layers: { ...state.ui.layers, ...(parsed.ui?.layers || {}) } }
      };
    }
  } catch (err) {
    console.error("Errore nel caricamento di alkara_codex_astra_v2:", err);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      year: state.year,
      activeCycle: state.activeCycle,
      selectedDay: state.selectedDay,
      today: state.today,
      globalNotes: state.globalNotes,
      entries: state.entries,
      celestialNotes: state.celestialNotes
    }));
  } catch (err) {
    console.error("Errore nel salvataggio:", err);
  }
}

function entryKey(y, c, d) { return `${y}-${c}-${d}`; }
function getDayOfYear(c, d) { return (c - 1) * 30 + d; } // 1..360
function getWeekOfCycle(d) { return Math.ceil(d / 6); } // 1..5
function getWeekOfYear(c, d) { return (c - 1) * 5 + getWeekOfCycle(d); } // 1..60
function getFixedEvent(c, d) { return FIXED_EVENTS[`${c}-${d}`] || null; }

function isEclipseActive() {
  return state.activeCycle === 11 && state.selectedDay === 4;
}

function hasAstroNote(id) {
  const n = state.celestialNotes[id];
  return Boolean(n && (n.alias?.trim() || n.lore?.trim() || n.notes?.trim()));
}

function formatHour(h) {
  const norm = ((h % 24) + 24) % 24;
  const hh = Math.floor(norm);
  const mm = Math.round((norm - hh) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function getMoonPhase(day) {
  if (day === 1) {
    return { name: "Occhio Assopito", short: "Assopito", openness: 0.06, desc: "Sottile linea luminosa: il cielo è al massimo del buio, ideale per osservare astri deboli e nebulose." };
  }
  if (day >= 2 && day <= 15) {
    const p = (day - 1) / 14;
    return { name: `Il Risveglio (${day - 1}/14)`, short: "Risveglio", openness: 0.08 + p * 0.84, desc: "La fessura dell'Occhio Lunare si allarga progressivamente verso la pienezza." };
  }
  if (day === 16) {
    return { name: "Occhio Vigile", short: "Vigile", openness: 1.0, desc: "Disco pieno e lattiginoso: il bagliore vela leggermente le polveri più tenui." };
  }
  const step = day - 16;
  return { name: `La Richiusura (${step}/14)`, short: "Richiusura", openness: Math.max(0.09, 1 - (step / 14) * 0.91), desc: "Lo sguardo della luna si richiude lentamente fino all'Occhio Assopito." };
}

function renderMoonSVG(openness, size = 36) {
  const ry = Math.max(1.2, openness * 13.5);
  const glow = openness > 0.82 ? 'style="filter: drop-shadow(0 0 5px rgba(253,230,138,0.65));"' : "";
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 36 36" ${glow}>
      <circle cx="18" cy="18" r="14" fill="#0d1324" stroke="#3b455e" stroke-width="1" />
      <ellipse cx="18" cy="18" rx="13.2" ry="${ry.toFixed(2)}" fill="#fef3c7" fill-opacity="${(0.55 + openness * 0.45).toFixed(2)}" />
      ${openness > 0.3 ? `<circle cx="18" cy="18" r="${Math.min(4.6, ry * 0.42).toFixed(1)}" fill="#d97706" fill-opacity="0.32" />` : ""}
    </svg>`;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(msg) {
  const el = document.getElementById("toastBanner");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
}

// Custom non-blocking modal dialog
let modalResolve = null;
function showConfirmModal(title, message, confirmText = "Conferma") {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalMessage").textContent = message;
  document.getElementById("modalConfirmBtn").textContent = confirmText;
  document.getElementById("customModal").classList.remove("hidden");
  return new Promise(res => { modalResolve = res; });
}
document.getElementById("modalCancelBtn").onclick = () => {
  document.getElementById("customModal").classList.add("hidden");
  if (modalResolve) modalResolve(false);
};
document.getElementById("modalConfirmBtn").onclick = () => {
  document.getElementById("customModal").classList.add("hidden");
  if (modalResolve) modalResolve(true);
};