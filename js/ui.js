/* =====================================================================
 * 5. UI RENDERING (CALENDAR, INSPECTOR TABS, INDEX)
 * ===================================================================== */

function selectAstro(id, switchToTab = true) {
  if (!CATALOG_MAP[id]) return;
  state.ui.selectedAstroId = id;
  pulseTargetId = id;
  pulseTimer = 2.0;
  if (switchToTab) setActiveTab("astro");
  renderAstroInspector();
  if (state.ui.activeTab === "index") renderIndexList();
}

function setActiveTab(tab) {
  state.ui.activeTab = tab;
  document.querySelectorAll(".inspector-tab").forEach(btn => {
    const active = btn.dataset.tab === tab;
    btn.className = active
      ? "inspector-tab py-3 px-2 text-xs font-bold tracking-wide transition border-b-2 border-amber-400 text-amber-200 bg-amber-500/10"
      : "inspector-tab py-3 px-2 text-xs font-bold tracking-wide transition border-b-2 border-transparent text-slate-400 hover:text-slate-200";
  });
  document.getElementById("tabPanelDay").classList.toggle("hidden", tab !== "day");
  document.getElementById("tabPanelAstro").classList.toggle("hidden", tab !== "astro");
  document.getElementById("tabPanelIndex").classList.toggle("hidden", tab !== "index");
  if (tab === "astro") renderAstroInspector();
  if (tab === "index") renderIndexList();
}

function renderSkyChrome() {
  const c = CYCLES[state.activeCycle - 1];
  const wCycle = getWeekOfCycle(state.selectedDay);
  const wYear = getWeekOfYear(state.activeCycle, state.selectedDay);
  const doy = getDayOfYear(state.activeCycle, state.selectedDay);
  const wStart = (wCycle - 1) * 6 + 1;
  const wEnd = wCycle * 6;

  document.getElementById("skyStatusSubtitle").textContent =
    `${c.season} • ${c.name} • Ora: ${formatHour(state.ui.hour)} • ${getMoonPhase(state.selectedDay).name}`;
  document.getElementById("scrubberLabel").textContent =
    `Ciclo ${c.id} • Settimana ${wCycle}/5 (G.${wStart}–${wEnd}) • Settimana dell'Anno ${wYear}/60`;
  document.getElementById("scrubberYearDay").textContent = `Giorno ${doy}/360`;
  document.getElementById("yearWeekSlider").value = wYear;
  document.getElementById("hourSlider").value = state.ui.hour;
  document.getElementById("hourReadout").textContent = formatHour(state.ui.hour);

  // Perspective buttons
  const isAstro = state.ui.view === "astrolabe";
  document.getElementById("viewAstrolabeBtn").className = isAstro
    ? "px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 bg-amber-500/20 text-amber-200 border border-amber-400/50"
    : "px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 text-slate-400 border border-transparent hover:text-slate-200";
  document.getElementById("viewDomeBtn").className = !isAstro
    ? "px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 bg-amber-500/20 text-amber-200 border border-amber-400/50"
    : "px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 text-slate-400 border border-transparent hover:text-slate-200";

  // Eclipse badge & X-ray button
  const ecl = isEclipseActive();
  document.getElementById("eclipseCanvasBadge").classList.toggle("hidden", !ecl);
  const xrayBtn = document.getElementById("xrayEclipseBtn");
  xrayBtn.classList.toggle("hidden", !ecl);
  xrayBtn.textContent = xrayEclipse ? "Ripristina Eclissi" : "Raggi X Astrali";
}

function renderAll() {
  const c = CYCLES[state.activeCycle - 1];
  document.getElementById("yearInput").value = state.year;

  // Cycle header
  const sb = document.getElementById("seasonBadge");
  sb.textContent = c.season;
  sb.className = c.season === "Stagione Umida"
    ? "text-[10px] sm:text-[11px] uppercase tracking-widest px-2.5 py-0.5 rounded-full font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/35"
    : "text-[10px] sm:text-[11px] uppercase tracking-widest px-2.5 py-0.5 rounded-full font-semibold bg-orange-500/15 text-orange-300 border border-orange-500/35";
  document.getElementById("cycleDegBadge").textContent = `${c.startDeg}°–${c.endDeg}°`;
  document.getElementById("cycleTitle").textContent = `${c.id}. ${c.name}`;

  // 12 Cycle Pills
  const pills = document.getElementById("cyclePills");
  pills.innerHTML = "";
  CYCLES.forEach(item => {
    const isActive = item.id === state.activeCycle;
    const isTodayC = state.today.year === state.year && state.today.cycle === item.id;
    const btn = document.createElement("button");
    btn.className = `px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition text-left flex items-center justify-between gap-1 ${
      isActive
        ? "bg-amber-400/20 border-amber-400 text-[#fffbeb] shadow-sm"
        : "bg-slate-900/85 border-slate-800 text-slate-300 hover:border-slate-600 hover:bg-slate-800"
    }`;
    btn.innerHTML = `<span class="truncate"><span class="text-amber-400 mr-1">${item.id}.</span>${item.name}</span>${isTodayC ? '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>' : ""}`;
    btn.title = `${item.id}. ${item.name} (${item.season})`;
    btn.onclick = () => {
      state.activeCycle = item.id;
      saveState();
      renderAll();
    };
    pills.appendChild(btn);
  });

  // 5-Week Grid (5 rows × 6 days)
  const container = document.getElementById("weeksGridContainer");
  container.innerHTML = "";
  const activeWeek = getWeekOfCycle(state.selectedDay);

  for (let w = 1; w <= 5; w++) {
    const startD = (w - 1) * 6 + 1;
    const endD = w * 6;
    const isActiveWeek = w === activeWeek;

    const rowWrap = document.createElement("div");
    rowWrap.className = `rounded-xl p-2 border transition ${
      isActiveWeek
        ? "bg-amber-500/[0.06] border-amber-500/35"
        : "bg-[#0b0f1a]/60 border-slate-800/80"
    }`;

    const header = document.createElement("div");
    header.className = "flex items-center justify-between px-1 mb-1.5 text-[11px]";
    header.innerHTML = `
      <span class="font-bold tracking-wider uppercase ${isActiveWeek ? "text-amber-300" : "text-slate-400"}">
        Settimana ${w} <span class="font-normal opacity-80">(G.${startD}–${endD})</span>
      </span>
      <span class="font-mono text-[10px] ${isActiveWeek ? "text-amber-200/80" : "text-slate-500"}">
        Sett. Anno ${(state.activeCycle - 1) * 5 + w}/60
      </span>`;
    rowWrap.appendChild(header);

    const grid = document.createElement("div");
    grid.className = "grid grid-cols-3 sm:grid-cols-6 gap-2";

    for (let d = startD; d <= endD; d++) {
      const entry = state.entries[entryKey(state.year, state.activeCycle, d)];
      const hasContent = entry && (entry.title?.trim() || entry.note?.trim() || entry.weather?.trim());
      const fixedEv = getFixedEvent(state.activeCycle, d);
      const isSelected = d === state.selectedDay;
      const isToday = state.today.year === state.year && state.today.cycle === state.activeCycle && state.today.day === d;
      const phase = getMoonPhase(d);

      let borderCls = "border-slate-800 bg-[#0c101b]";
      if (isSelected) borderCls = "border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/60";
      else if (fixedEv) borderCls = "border-indigo-500/70 bg-indigo-950/35";
      else if (isToday) borderCls = "border-emerald-500/70 bg-emerald-950/20";

      const cell = document.createElement("button");
      cell.className = `day-cell rounded-xl border ${borderCls} p-2 flex flex-col justify-between min-h-[82px] text-left`;
      cell.onclick = () => {
        state.selectedDay = d;
        saveState();
        renderAll();
      };

      let bottomHtml = `<div class="text-[10px] text-slate-400 truncate">${phase.short}</div>`;
      if (hasContent && entry.title) {
        bottomHtml = `<div class="text-[10px] font-medium text-slate-100 truncate">${escapeHtml(entry.title)}</div>`;
      } else if (fixedEv) {
        bottomHtml = `<div class="text-[10px] font-semibold text-indigo-300 truncate">🌑 ${fixedEv.shortLabel}</div>`;
      }

      cell.innerHTML = `
        <div class="flex items-center justify-between w-full">
          <span class="text-xs font-bold ${isToday ? "text-emerald-400" : isSelected ? "text-amber-300" : fixedEv ? "text-indigo-200" : "text-slate-100"}">${d}</span>
          <div class="flex items-center gap-1">
            ${fixedEv ? '<span class="w-1.5 h-1.5 rounded-full bg-indigo-400 ring-1 ring-indigo-300"></span>' : ""}
            ${isToday ? '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>' : ""}
            ${hasContent ? '<span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span>' : ""}
          </div>
        </div>
        <div class="my-0.5 flex items-center justify-center">${renderMoonSVG(phase.openness, 22)}</div>
        <div class="w-full">${bottomHtml}</div>`;
      grid.appendChild(cell);
    }

    rowWrap.appendChild(grid);
    container.appendChild(rowWrap);
  }

  document.getElementById("globalNotes").value = state.globalNotes || "";

  renderSkyChrome();
  renderDayInspector();
  renderAstroInspector();
  if (state.ui.activeTab === "index") renderIndexList();
}

function renderDayInspector() {
  const c = CYCLES[state.activeCycle - 1];
  const d = state.selectedDay;
  const w = getWeekOfCycle(d);
  const entry = state.entries[entryKey(state.year, state.activeCycle, d)] || { title: "", weather: "", note: "" };
  const fixedEv = getFixedEvent(state.activeCycle, d);
  const phase = getMoonPhase(d);

  document.getElementById("selectedCycleLabel").textContent = `Anno ${state.year} N.E. • ${c.name}`;
  document.getElementById("selectedDayTitle").textContent = `Giorno ${d} di 30`;
  document.getElementById("selectedWeekLabel").textContent = `Settimana ${w} di 5 • Sett. Anno ${getWeekOfYear(state.activeCycle, d)}/60`;

  const isToday = state.today.year === state.year && state.today.cycle === state.activeCycle && state.today.day === d;
  const stb = document.getElementById("setTodayBtn");
  stb.textContent = isToday ? "✓ Giorno Attuale" : "Segna come Oggi";
  stb.className = isToday
    ? "px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0"
    : "px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700 hover:border-emerald-400 hover:text-emerald-300 transition shrink-0";

  document.getElementById("moonGraphic").innerHTML = renderMoonSVG(phase.openness, 42);
  document.getElementById("moonPhaseName").textContent = phase.name;
  document.getElementById("moonPhaseDesc").textContent = phase.desc;

  const fb = document.getElementById("fixedEventBanner");
  if (fixedEv) {
    fb.classList.remove("hidden");
    document.getElementById("fixedEventTitle").textContent = fixedEv.title;
    document.getElementById("fixedEventDesc").textContent = fixedEv.desc;
  } else {
    fb.classList.add("hidden");
  }

  document.getElementById("dayTitleInput").value = entry.title || "";
  document.getElementById("dayWeatherInput").value = entry.weather || "";
  document.getElementById("dayNoteInput").value = entry.note || "";

  renderCycleNotesList();
}

function renderCycleNotesList() {
  const list = document.getElementById("cycleNotesList");
  list.innerHTML = "";
  let count = 0;
  for (let d = 1; d <= 30; d++) {
    const entry = state.entries[entryKey(state.year, state.activeCycle, d)];
    const fixedEv = getFixedEvent(state.activeCycle, d);
    const hasE = entry && (entry.title?.trim() || entry.note?.trim());
    if (fixedEv || hasE) {
      count++;
      const meta = hasE
        ? { label: "Nota", badge: "bg-amber-500/20 text-amber-300 border-amber-500/40" }
        : { label: "Evento Astrale", badge: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40" };
      const title = hasE ? (entry.title || entry.note.slice(0, 32)) : `🌑 ${fixedEv.title}`;
      const btn = document.createElement("button");
      btn.className = "w-full text-left p-2 rounded-lg bg-[#0a0d16] hover:bg-slate-800/80 border border-slate-800 flex items-center justify-between gap-2 transition";
      btn.onclick = () => { state.selectedDay = d; saveState(); renderAll(); };
      btn.innerHTML = `<div class="truncate"><span class="font-bold text-amber-300 mr-1.5">G.${d}</span><span class="text-slate-100">${escapeHtml(title)}</span></div><span class="text-[10px] px-1.5 py-0.5 rounded border shrink-0 ${meta.badge}">${meta.label}</span>`;
      list.appendChild(btn);
    }
  }
  if (count === 0) {
    list.innerHTML = `<p class="text-slate-500 italic py-2">Nessun appunto registrato in questo ciclo.</p>`;
  }
}

function renderAstroInspector() {
  const obj = CATALOG_MAP[state.ui.selectedAstroId];
  if (!obj) {
    document.getElementById("astroEmptyState").classList.remove("hidden");
    document.getElementById("astroDetailContent").classList.add("hidden");
    return;
  }
  document.getElementById("astroEmptyState").classList.add("hidden");
  document.getElementById("astroDetailContent").classList.remove("hidden");

  const tBadge = document.getElementById("astroTypeBadge");
  tBadge.textContent = obj.typeLabel;
  tBadge.className = obj.type === "nebula"
    ? "text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full border bg-amber-500/20 text-amber-300 border-amber-500/40"
    : obj.type === "constellation"
      ? "text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full border bg-sky-500/20 text-sky-300 border-sky-500/40"
      : obj.type === "fenomeno"
        ? "text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full border bg-indigo-500/20 text-indigo-300 border-indigo-500/40"
        : "text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full border bg-emerald-500/20 text-emerald-300 border-emerald-500/40";

  const sBadge = document.getElementById("astroSeasonBadge");
  sBadge.textContent = obj.season;
  sBadge.className = obj.season === "Stagione Umida"
    ? "text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border bg-cyan-500/15 text-cyan-300 border-cyan-500/35"
    : "text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border bg-orange-500/15 text-orange-300 border-orange-500/35";

  document.getElementById("astroNameTitle").textContent = obj.name;
  document.getElementById("astroCoordsMeta").textContent = `Settore Ciclo ${obj.cycleId} (${CYCLES[obj.cycleId - 1].name}) • Azimut ${Math.round(obj.theta)}° • R ${obj.r.toFixed(2)}`;

  // Visibility check for active week
  const z = getCurrentZenithTheta();
  const dTheta = Math.abs(((obj.theta - z + 540) % 360) - 180);
  if (isEclipseActive() && obj.id !== "special-divoratrice") {
    document.getElementById("astroVisIcon").textContent = "🌑";
    document.getElementById("astroVisTitle").textContent = "Oscurato da La Divoratrice";
    document.getElementById("astroVisDesc").textContent = "Durante la Notte Senza Stelle (11-4) nessun astro è visibile a occhio nudo.";
  } else if (dTheta <= 45) {
    document.getElementById("astroVisIcon").textContent = "🌟";
    document.getElementById("astroVisTitle").textContent = "Alto allo Zenit questa settimana";
    document.getElementById("astroVisDesc").textContent = `Condizioni ottimali alle ${formatHour(state.ui.hour)} (scarto ${Math.round(dTheta)}° dal meridiano notturno).`;
  } else if (dTheta <= 90) {
    document.getElementById("astroVisIcon").textContent = "✨";
    document.getElementById("astroVisTitle").textContent = "Visibile sull'orizzonte notturno";
    document.getElementById("astroVisDesc").textContent = `Raggiungibile nella finestra attuale (${Math.round(dTheta)}° dallo zenit).`;
  } else {
    document.getElementById("astroVisIcon").textContent = "☾";
    document.getElementById("astroVisTitle").textContent = "Sotto l'orizzonte";
    document.getElementById("astroVisDesc").textContent = `Sorgerà nei prossimi cicli (attualmente a ${Math.round(dTheta)}° dal meridiano).`;
  }

  // Codex description
  const cb = document.getElementById("astroCodexBox");
  if (obj.codexDesc && obj.type !== "nebula") {
    cb.classList.remove("hidden");
    document.getElementById("astroCodexText").textContent = obj.codexDesc;
  } else {
    cb.classList.add("hidden");
  }

  // Editable notes
  const note = state.celestialNotes[obj.id] || { alias: "", lore: "", notes: "" };
  document.getElementById("astroAliasInput").value = note.alias || "";
  document.getElementById("astroLoreInput").value = note.lore || "";
  document.getElementById("astroNotesInput").value = note.notes || "";
}

let currentIndexFilter = "all";
function renderIndexList() {
  const q = document.getElementById("indexSearchInput").value.trim().toLowerCase();
  const list = document.getElementById("indexList");
  list.innerHTML = "";

  const filtered = CELESTIAL_CATALOG.filter(it => {
    if (currentIndexFilter === "annotated" && !hasAstroNote(it.id)) return false;
    if (currentIndexFilter !== "all" && currentIndexFilter !== "annotated" && it.type !== currentIndexFilter) return false;
    if (q) {
      const n = state.celestialNotes[it.id];
      const hay = `${it.name} ${it.typeLabel} ${it.season} ${CYCLES[it.cycleId - 1].name} ${n?.alias || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  document.getElementById("indexCountLabel").textContent = `${filtered.length} oggetti`;

  if (filtered.length === 0) {
    list.innerHTML = `<p class="text-xs text-slate-500 italic py-4 text-center">Nessun oggetto celeste corrisponde ai filtri.</p>`;
    return;
  }

  filtered.forEach(it => {
    const isSel = state.ui.selectedAstroId === it.id;
    const annotated = hasAstroNote(it.id);
    const btn = document.createElement("button");
    btn.className = `w-full text-left px-3 py-2 rounded-xl border transition flex items-center justify-between gap-2 ${
      isSel
        ? "bg-amber-500/15 border-amber-400/60 text-amber-100"
        : "bg-[#0a0d16] border-slate-800/90 hover:border-slate-600 text-slate-200"
    }`;
    btn.onclick = () => selectAstro(it.id, true);
    btn.innerHTML = `
      <div class="min-w-0">
        <div class="text-xs font-semibold flex items-center gap-1.5 truncate">
          <span class="w-2 h-2 rounded-full shrink-0" style="background:${it.color}"></span>
          <span class="truncate">${escapeHtml(it.name)}</span>
          ${annotated ? '<span class="text-amber-400 text-[10px]" title="Con appunti">◆</span>' : ""}
        </div>
        <div class="text-[10px] text-slate-400 truncate">${it.typeLabel} • C.${it.cycleId} ${CYCLES[it.cycleId - 1].name}</div>
      </div>
      <span class="text-[10px] font-mono text-slate-500 shrink-0">${Math.round(it.theta)}°</span>`;
    list.appendChild(btn);
  });
}
