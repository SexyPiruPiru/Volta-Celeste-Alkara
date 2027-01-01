/* =====================================================================
 * 6. EVENT LISTENERS & AUTO-SAVE
 * ===================================================================== */

function setWeekOfYear(wYear) {
  const clamped = Math.max(1, Math.min(60, wYear));
  state.activeCycle = Math.ceil(clamped / 5);
  const wInCycle = ((clamped - 1) % 5) + 1;
  state.selectedDay = (wInCycle - 1) * 6 + 1;
  saveState();
  renderAll();
}

function stepDays(delta) {
  let doy = getDayOfYear(state.activeCycle, state.selectedDay) + delta;
  while (doy < 1) { doy += 360; if (state.year > 1) state.year--; }
  while (doy > 360) { doy -= 360; state.year++; }
  state.activeCycle = Math.ceil(doy / 30);
  state.selectedDay = ((doy - 1) % 30) + 1;
  saveState();
  renderAll();
}

// Header navigation
document.getElementById("prevYearBtn").onclick = () => { if (state.year > 1) { state.year--; saveState(); renderAll(); } };
document.getElementById("nextYearBtn").onclick = () => { state.year++; saveState(); renderAll(); };
document.getElementById("yearInput").onchange = (e) => {
  const v = parseInt(e.target.value, 10);
  state.year = isNaN(v) || v < 1 ? 1 : v;
  saveState();
  renderAll();
};
document.getElementById("jumpCurrentBtn").onclick = () => {
  state.year = state.today.year;
  state.activeCycle = state.today.cycle;
  state.selectedDay = state.today.day;
  saveState();
  renderAll();
  showToast("Spostato al Giorno Attuale");
};
document.getElementById("jumpEclipseBtn").onclick = () => {
  state.activeCycle = 11;
  state.selectedDay = 4;
  xrayEclipse = false;
  saveState();
  renderAll();
  showToast("🌑 Notte Senza Stelle — Giorno delle Luci Divorate (11-4)");
};

// Data dropdown toggle
document.getElementById("dataMenuBtn").onclick = (e) => {
  e.stopPropagation();
  document.getElementById("dataMenuPanel").classList.toggle("hidden");
};
document.addEventListener("click", () => {
  document.getElementById("dataMenuPanel").classList.add("hidden");
});

// Perspective toggle
document.getElementById("viewAstrolabeBtn").onclick = () => { state.ui.view = "astrolabe"; renderSkyChrome(); };
document.getElementById("viewDomeBtn").onclick = () => { state.ui.view = "dome"; renderSkyChrome(); };

// Canvas quick buttons
document.getElementById("xrayEclipseBtn").onclick = () => { xrayEclipse = !xrayEclipse; renderSkyChrome(); };
document.getElementById("zoomInBtn").onclick = () => zoomCurrentView(1);
document.getElementById("zoomOutBtn").onclick = () => zoomCurrentView(-1);
document.getElementById("resetViewBtn").onclick = () => {
  state.ui.hour = 24;
  state.ui.domePitch = 28;
  state.ui.domeAz = 0;
  state.ui.domeFov = 130;
  resetAstrolabeView();
  xrayEclipse = false;
  renderSkyChrome();
  showToast(
    state.ui.view === "dome"
      ? "Vista centrata: Nord, Mezzanotte (00:00)"
      : "Vista centrata: 100%, Mezzanotte (00:00)"
  );
};

// Scrubber & step buttons
document.getElementById("yearWeekSlider").addEventListener("input", (e) => setWeekOfYear(parseInt(e.target.value, 10)));
document.getElementById("stepPrevWeekBtn").onclick = () => stepDays(-6);
document.getElementById("stepNextWeekBtn").onclick = () => stepDays(6);
document.getElementById("stepPrevDayBtn").onclick = () => stepDays(-1);
document.getElementById("stepNextDayBtn").onclick = () => stepDays(1);
document.getElementById("hourSlider").addEventListener("input", (e) => {
  state.ui.hour = parseFloat(e.target.value);
  renderSkyChrome();
  if (state.ui.activeTab === "astro") renderAstroInspector();
});

// Layer chips
document.querySelectorAll("[data-layer]").forEach(btn => {
  btn.onclick = () => {
    const key = btn.dataset.layer;
    state.ui.layers[key] = !state.ui.layers[key];
    btn.classList.toggle("active", state.ui.layers[key]);
  };
});
document.getElementById("toggleAnimBtn").onclick = (e) => {
  state.ui.animating = !state.ui.animating;
  e.currentTarget.classList.toggle("active", state.ui.animating);
  document.getElementById("animDot").className = state.ui.animating
    ? "w-1.5 h-1.5 rounded-full bg-emerald-400"
    : "w-1.5 h-1.5 rounded-full bg-slate-500";
};

// Cycle prev/next
document.getElementById("prevCycleBtn").onclick = () => {
  if (state.activeCycle > 1) state.activeCycle--;
  else { state.activeCycle = 12; if (state.year > 1) state.year--; }
  saveState(); renderAll();
};
document.getElementById("nextCycleBtn").onclick = () => {
  if (state.activeCycle < 12) state.activeCycle++;
  else { state.activeCycle = 1; state.year++; }
  saveState(); renderAll();
};

// Tabs
document.querySelectorAll(".inspector-tab").forEach(btn => {
  btn.onclick = () => setActiveTab(btn.dataset.tab);
});

// Today & Inspect Divoratrice
document.getElementById("setTodayBtn").onclick = () => {
  state.today = { year: state.year, cycle: state.activeCycle, day: state.selectedDay };
  saveState(); renderAll();
  showToast(`Oggi impostato: Anno ${state.year}, ${CYCLES[state.activeCycle - 1].name} G.${state.selectedDay}`);
};
document.getElementById("inspectDivoratriceBtn").onclick = () => selectAstro("special-divoratrice", true);

// Day note auto-save
let daySaveT;
function saveDayForm() {
  const k = entryKey(state.year, state.activeCycle, state.selectedDay);
  const title = document.getElementById("dayTitleInput").value;
  const weather = document.getElementById("dayWeatherInput").value;
  const note = document.getElementById("dayNoteInput").value;
  if (!title.trim() && !weather.trim() && !note.trim()) delete state.entries[k];
  else state.entries[k] = { title, weather, note };
  saveState();
  renderCycleNotesList();
  const fb = document.getElementById("daySaveFeedback");
  fb.style.opacity = "1";
  clearTimeout(daySaveT);
  daySaveT = setTimeout(() => { fb.style.opacity = "0"; }, 1300);
}
["dayTitleInput", "dayWeatherInput", "dayNoteInput"].forEach(id => {
  document.getElementById(id).addEventListener("input", saveDayForm);
});
document.getElementById("clearDayBtn").onclick = () => {
  delete state.entries[entryKey(state.year, state.activeCycle, state.selectedDay)];
  saveState(); renderAll();
  showToast("Appunti del giorno rimossi");
};

// Astro note auto-save
let astroSaveT;
function saveAstroForm() {
  const id = state.ui.selectedAstroId;
  if (!id) return;
  const alias = document.getElementById("astroAliasInput").value;
  const lore = document.getElementById("astroLoreInput").value;
  const notes = document.getElementById("astroNotesInput").value;
  if (!alias.trim() && !lore.trim() && !notes.trim()) delete state.celestialNotes[id];
  else state.celestialNotes[id] = { alias, lore, notes };
  saveState();
  const fb = document.getElementById("astroSaveFeedback");
  fb.style.opacity = "1";
  clearTimeout(astroSaveT);
  astroSaveT = setTimeout(() => { fb.style.opacity = "0"; }, 1300);
}
["astroAliasInput", "astroLoreInput", "astroNotesInput"].forEach(id => {
  document.getElementById(id).addEventListener("input", saveAstroForm);
});
document.getElementById("highlightAstroBtn").onclick = () => {
  const obj = CATALOG_MAP[state.ui.selectedAstroId];
  if (!obj) return;
  state.activeCycle = obj.cycleId;
  state.selectedDay = Math.max(1, Math.min(30, Math.round(((obj.theta - CYCLES[obj.cycleId - 1].startDeg) / 30) * 30) || 1));
  state.ui.hour = 24;
  state.ui.domeAz = 0;
  state.ui.domePitch = 40;
  centerAstrolabeOnObject(obj);
  pulseTargetId = obj.id;
  pulseTimer = 2.5;
  saveState();
  renderAll();
  showToast(`${obj.name} centrato allo zenit notturno`);
};
document.getElementById("clearAstroBtn").onclick = () => {
  if (!state.ui.selectedAstroId) return;
  delete state.celestialNotes[state.ui.selectedAstroId];
  saveState();
  renderAstroInspector();
  if (state.ui.activeTab === "index") renderIndexList();
  showToast("Appunti dell'astro svuotati");
};

// Index search & filter chips
document.getElementById("indexSearchInput").addEventListener("input", renderIndexList);
document.querySelectorAll("#indexFilterChips [data-filter]").forEach(btn => {
  btn.onclick = () => {
    currentIndexFilter = btn.dataset.filter;
    document.querySelectorAll("#indexFilterChips [data-filter]").forEach(b => b.classList.toggle("active", b === btn));
    renderIndexList();
  };
});

// Global notes auto-save
document.getElementById("globalNotes").addEventListener("input", (e) => {
  state.globalNotes = e.target.value;
  saveState();
  const s = document.getElementById("globalSaveStatus");
  s.textContent = "Salvataggio...";
  clearTimeout(saveDayForm._gt);
  saveDayForm._gt = setTimeout(() => { s.textContent = "Salvato automaticamente"; }, 650);
});

// Export / Import / Reset
document.getElementById("exportBtn").onclick = () => {
  const payload = {
    year: state.year,
    activeCycle: state.activeCycle,
    selectedDay: state.selectedDay,
    today: state.today,
    globalNotes: state.globalNotes,
    entries: state.entries,
    celestialNotes: state.celestialNotes
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `lunario_alkara_codex_astra_anno_${state.year}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Backup JSON esportato");
};

document.getElementById("importInput").onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const imported = JSON.parse(ev.target.result);
      if (imported && typeof imported === "object") {
        state.year = imported.year || 1;
        state.activeCycle = imported.activeCycle || 1;
        state.selectedDay = imported.selectedDay || 1;
        state.today = imported.today || { year: 1, cycle: 1, day: 1 };
        state.globalNotes = imported.globalNotes || "";
        state.entries = imported.entries || {};
        state.celestialNotes = imported.celestialNotes || {};
        saveState();
        renderAll();
        showToast("Backup importato con successo!");
      }
    } catch {
      showToast("Errore: file JSON non valido.");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
};

document.getElementById("resetBtn").onclick = async () => {
  const ok = await showConfirmModal(
    "Cancella tutti i dati",
    "Vuoi davvero eliminare tutti gli appunti dei giorni, le note sulle costellazioni e il diario di campagna? L'operazione non è reversibile.",
    "Cancella tutto"
  );
  if (!ok) return;
  localStorage.removeItem(STORAGE_KEY);
  state.year = 1;
  state.activeCycle = 1;
  state.selectedDay = 1;
  state.today = { year: 1, cycle: 1, day: 1 };
  state.globalNotes = "";
  state.entries = {};
  state.celestialNotes = {};
  renderAll();
  showToast("Tutti i dati sono stati azzerati");
};

// Init & ResizeObserver
window.addEventListener("load", () => {
  loadState();
  resizeCanvas();
  renderAll();
  requestAnimationFrame(animationLoop);

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resizeCanvas).observe(document.getElementById("skyCanvasWrap"));
  }
  window.addEventListener("resize", resizeCanvas);
});
