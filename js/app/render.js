// js/render-views.js — Vistas Dinámicas, Buscador de Ciudades, CRUD y Modales
let addDestSearchResults = [];

function renderAll() {
  injectTripToolbarControls();
  renderHeaderAndAlerts();
  renderDashboard();
  renderExploreView();
  window.renderCompareView?.();
  renderDestinationsGrid();
  renderTransfersView();
  renderCalendarMonthPills();
  renderCalendar();
  renderFinanceView();
  if (openModalDestId) renderModalContent(openModalDestId);
  if (typeof lucide !== "undefined") lucide.createIcons();
}

// Inyecta selector de viajes, "+ Nuevo Viaje" e "Importar JSON" en el header sin tocar index.html
function injectTripToolbarControls() {
  const desktopBar = document.querySelector("header .xl\\:flex.items-center.gap-1\\.5");
  if (desktopBar && !document.getElementById("trip-switcher-select")) {
    const wrap = document.createElement("div");
    wrap.className = "flex items-center gap-1.5 mr-1 pr-2 border-r border-slate-200";
    wrap.innerHTML = `
      <select id="trip-switcher-select" onchange="switchTrip(this.value)" class="text-xs font-bold bg-slate-100 border border-slate-200 rounded-lg px-2 py-1.5 text-slate-800 max-w-[140px]"></select>
      <button type="button" onclick="openNewTripModal()" title="Crear nuevo viaje desde cero" class="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition">+ Viaje</button>
      <button type="button" onclick="document.getElementById('import-json-input')?.click()" title="Importar viaje JSON" class="px-2 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold">Importar</button>
    `;
    desktopBar.prepend(wrap);
  }
  const sel = document.getElementById("trip-switcher-select");
  if (sel) {
    const trips = TripRepository.listTrips();
    sel.innerHTML = trips.map(t => `<option value="${t.id}" ${t.id === STATE.meta.id ? "selected" : ""}>${t.name}</option>`).join("");
  }
}

function renderHeaderAndAlerts() {
  const m = STATE.meta;
  const sub = document.getElementById("header-dynamic-subtitle");
  if (sub) {
    sub.textContent = MODEL.isEmpty
      ? `${m.name} · ${m.travelers} viajero(s) · ${m.currency} · Sin destinos aún`
      : `${m.name} · ${fmtShortDate(MODEL.tripStartDate)} – ${fmtShortDate(MODEL.tripEndDate)} · ${MODEL.totalNights} noches · ${MODEL.computedDestinations.length} destinos`;
  }
  document.getElementById("nav-dest-count").textContent = `${MODEL.computedDestinations.length} Destinos`;
  document.getElementById("nav-cal-count").textContent = `Calendario (${MODEL.totalDaysCount}d)`;

  const anyReview = MODEL.allTransfers.some(t => t.needsReview);
  document.getElementById("nav-transfer-alert").classList.toggle("hidden", !anyReview);

  const alerts = [];
  if (MODEL.milestoneCheck.enabled && !MODEL.isEmpty) {
    if (!MODEL.milestoneCheck.inRange) {
      alerts.push(`<div class="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold">⚠️ <strong>Hito fijo (${STATE.financialAssumptions.fixedMilestone.date}):</strong> La fecha está fuera del rango actual del viaje (${MODEL.tripStartDate} → ${MODEL.tripEndDate}).</div>`);
    } else if (!MODEL.milestoneCheck.matchesCountry) {
      alerts.push(`<div class="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-semibold">⚠️ <strong>Alerta Hito Fijo (${STATE.financialAssumptions.fixedMilestone.date}):</strong> Estarías en <strong>${MODEL.milestoneCheck.actualCity}</strong> en lugar de ${STATE.financialAssumptions.fixedMilestone.requiredCountry}.</div>`);
    }
  }
  if (m.schengenEnabled && MODEL.schengen.exceeded) {
    alerts.push(`<div class="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-semibold">🚨 <strong>Exceso límite Schengen:</strong> ${MODEL.schengen.maxRolling180} / 90 días en ventana móvil de 180 días.</div>`);
  }
  if (anyReview) {
    alerts.push(`<div class="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-medium flex items-center justify-between gap-2"><span>🔄 Hay traslados nuevos o reordenados marcados para revisión.</span><button onclick="switchTab('transfers')" class="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-semibold">Revisar traslados</button></div>`);
  }
  if (!MODEL.isEmpty && MODEL.totals.minBalanceDay.closingBalance < 0) {
    alerts.push(`<div class="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-semibold">💸 <strong>Déficit de liquidez:</strong> El saldo baja a ${fmtMoney(MODEL.totals.minBalanceDay.closingBalance)} el ${MODEL.totals.minBalanceDay.iso}.</div>`);
  }
  document.getElementById("global-alerts-container").innerHTML = alerts.join("");
}

function renderDashboard() {
  const t = MODEL.totals;
  const sch = MODEL.schengen;
  const m = STATE.meta;
  const fm = STATE.financialAssumptions.fixedMilestone || {};

  document.getElementById("hero-pills").innerHTML = `
    <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 border border-white/10">👥 ${m.travelers} Viajero(s) · ${m.currency}</span>
    <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 border border-white/10">📅 Inicio: ${fmtShortDate(MODEL.tripStartDate)}</span>
    ${fm.enabled ? `<span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/30 text-amber-200">📌 ${fm.label} (${fmtShortDate(fm.date)})</span>` : ""}
    <button onclick="openAddDestinationModal()" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-bold shadow transition">+ Agregar Destino</button>
    <button onclick="openNewTripModal()" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold transition">✨ Nuevo Viaje</button>
  `;

  const pctBar = Math.min(100, Math.round((sch.maxRolling180 / 90) * 100));
  const barColor = sch.exceeded ? "from-rose-500 to-red-400" : sch.remainingMargin <= 8 ? "from-amber-400 to-emerald-400" : "from-emerald-400 to-teal-300";
  document.getElementById("hero-schengen-card").innerHTML = m.schengenEnabled ? `
    <div class="flex items-center justify-between gap-2">
      <span class="text-xs uppercase tracking-wider font-semibold text-indigo-200">Control Schengen</span>
      <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${sch.exceeded ? 'bg-rose-500/30 text-rose-200' : 'bg-emerald-400/20 text-emerald-200'}">${sch.exceeded ? 'EXCEDIDO' : `Margen: ${sch.remainingMargin}d`}</span>
    </div>
    <div><span class="text-3xl font-extrabold text-white">${sch.totalPresenceDays}</span><span class="text-sm text-slate-300"> / 90 días (máx 180d: ${sch.maxRolling180}d)</span></div>
    <div class="w-full bg-white/15 h-2.5 rounded-full overflow-hidden"><div class="bg-gradient-to-r ${barColor} h-full rounded-full" style="width:${pctBar}%"></div></div>
    <p class="text-[11px] text-slate-300">Detección automática editable por país. Verificar siempre bajo regla móvil 90/180.</p>
  ` : `
    <div class="flex items-center justify-between"><span class="text-xs uppercase font-semibold text-indigo-200">Control Schengen</span><span class="text-xs text-slate-300">Desactivado</span></div>
    <p class="text-xs text-slate-300">Este viaje no aplica control de días Schengen. Puedes activarlo en la barra de configuración inferior.</p>
  `;

  document.getElementById("dashboard-kpi-grid").innerHTML = `
    <div class="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow">
      <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Recursos Totales</span>
      <div class="text-2xl font-extrabold text-slate-900 mt-1">${fmtMoney(t.totalResources)}</div>
      <div class="mt-2 flex justify-between text-xs text-slate-500"><span>Inicial: <strong>${fmtMoney(t.initialSavings)}</strong></span><span>Ingresos: <strong class="text-emerald-600">+${fmtMoney(t.totalIncome)}</strong></span></div>
    </div>
    <div class="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow">
      <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Gasto Total Proyectado</span>
      <div class="text-2xl font-extrabold text-slate-900 mt-1">${fmtMoney(t.totalExpenses)}</div>
      <div class="mt-2 flex justify-between text-xs text-slate-500"><span>Estadías: <strong>${fmtMoney(t.catStaysBase)}</strong></span><span>Trasl.: <strong>${fmtMoney(t.catInterTransfers + t.catReturnFlight)}</strong></span></div>
    </div>
    <div class="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow">
      <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Colchón Final</span>
      <div class="text-2xl font-extrabold ${t.finalBalance >= 0 ? 'text-emerald-600' : 'text-rose-600'} mt-1">${fmtMoney(t.finalBalance)}</div>
      <div class="mt-2 flex justify-between text-xs text-slate-500"><span>Ahorros usados:</span><strong>${fmtMoney(t.savingsUsed)}</strong></div>
    </div>
    <div class="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow">
      <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Mínimo de Caja</span>
      <div class="text-2xl font-extrabold ${t.minBalanceDay.closingBalance >= 0 ? 'text-slate-900' : 'text-rose-600'} mt-1">${fmtMoney(t.minBalanceDay.closingBalance)}</div>
      <div class="mt-2 flex justify-between text-xs text-slate-500"><span>Fecha:</span><strong>${fmtShortDate(t.minBalanceDay.iso)} (${t.minBalanceDay.stayDest.city})</strong></div>
    </div>
  `;

  document.getElementById("dash-scenario-select").value = String(STATE.financialAssumptions.contingencyPct);
  document.getElementById("trip-start-date-input").value = STATE.financialAssumptions.tripStartDate;
  document.getElementById("table-schengen-pill").innerHTML = `
    <button onclick="openAddDestinationModal()" class="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold">+ Agregar Destino</button>
  `;

  document.getElementById("dash-category-footer").innerHTML = MODEL.isEmpty ? "" : `
    <div class="p-2.5 rounded-xl bg-slate-50"><span class="text-slate-500 block">Promedio Diario</span><span class="font-bold text-sm">${fmtMoney(Math.round(t.totalExpenses / MODEL.totalDaysCount))} / día</span></div>
    <div class="p-2.5 rounded-xl bg-slate-50"><span class="text-slate-500 block">Solo Estadías</span><span class="font-bold text-sm">${fmtMoney(Math.round(t.catStaysBase / MODEL.totalNights))} / noche</span></div>
  `;

  const tbody = document.getElementById("summary-table-body");
  if (MODEL.isEmpty) {
    tbody.innerHTML = `
      <tr>
        <td colspan="14" class="py-12 px-6 text-center space-y-3">
          <div class="text-3xl">🗺️</div>
          <div class="text-base font-bold text-slate-900">Tu viaje "${m.name}" está listo para construirse desde cero</div>
          <p class="text-xs text-slate-500 max-w-md mx-auto">Busca cualquier ciudad del mundo para agregar tu primera parada. La app traerá automáticamente su ubicación, fotos, atractivos turísticos y sugerirá traslados.</p>
          <button onclick="openAddDestinationModal()" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow">+ Agregar Primer Destino</button>
        </td>
      </tr>
    `;
    document.getElementById("summary-table-foot").innerHTML = "";
  } else {
    tbody.innerHTML = MODEL.computedDestinations.map((d, idx) => `
      <tr class="hover:bg-indigo-50/40 transition-colors">
        <td class="py-2.5 px-3 whitespace-nowrap">
          <div class="flex items-center gap-1">
            <span class="font-bold text-slate-700 w-5">${d.order}</span>
            <button onclick="moveDestination(${idx}, -1)" ${idx === 0 ? 'disabled class="opacity-25 px-1"' : 'class="px-1 py-0.5 rounded hover:bg-slate-200"'}>↑</button>
            <button onclick="moveDestination(${idx}, 1)" ${idx === MODEL.computedDestinations.length - 1 ? 'disabled class="opacity-25 px-1"' : 'class="px-1 py-0.5 rounded hover:bg-slate-200"'}>↓</button>
          </div>
        </td>
        <td onclick="openDestinationModal('${d.id}')" class="py-2.5 px-3 cursor-pointer">
          <div class="flex items-center gap-2"><span class="text-base">${d.flag}</span><div><div class="font-semibold text-slate-900 hover:text-indigo-600">${d.city}</div><div class="text-[11px] text-slate-500">${d.country}</div></div></div>
        </td>
        <td class="py-2.5 px-2.5"><span class="px-2 py-0.5 rounded-full text-[10px] font-semibold border ${d.schengen ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}">${d.schengen ? 'Schengen' : 'No-Sch'}</span></td>
        <td class="py-2.5 px-2.5 text-xs text-slate-700 whitespace-nowrap">${fmtShortDate(d.arrivalDate)} → ${fmtShortDate(d.checkoutDate)}</td>
        <td class="py-2.5 px-2.5 text-center"><input type="number" min="1" max="180" value="${d.nights}" onchange="updateDestinationNights('${d.id}', this.value)" class="w-14 text-center font-bold bg-slate-50 border border-slate-300 rounded-lg py-1" /></td>
        <td onclick="openDestinationModal('${d.id}')" class="py-2.5 px-2.5 text-xs cursor-pointer">${d.mode}</td>
        <td onclick="openDestinationModal('${d.id}')" class="py-2.5 px-2.5 text-right cursor-pointer">${fmtMoney(d.budget.aloj)}</td>
        <td onclick="openDestinationModal('${d.id}')" class="py-2.5 px-2.5 text-right cursor-pointer">${fmtMoney(d.budget.vida)}</td>
        <td onclick="openDestinationModal('${d.id}')" class="py-2.5 px-2.5 text-right cursor-pointer">${fmtMoney(d.budget.transp)}</td>
        <td onclick="openDestinationModal('${d.id}')" class="py-2.5 px-2.5 text-right cursor-pointer">${fmtMoney(d.budget.ocio)}</td>
        <td onclick="openDestinationModal('${d.id}')" class="py-2.5 px-2.5 text-right text-emerald-700 cursor-pointer">${fmtMoney(d.activeExcursionsCost)}</td>
        <td onclick="openDestinationModal('${d.id}')" class="py-2.5 px-3 text-right font-bold cursor-pointer">${fmtMoney(d.totalWithExcursions)}</td>
        <td class="py-2.5 px-2.5 text-right text-xs text-slate-500">${fmtMoney(d.costPerNight)}</td>
        <td class="py-2.5 px-3 text-center"><button onclick="deleteDestination('${d.id}')" title="Eliminar destino" class="px-2 py-1 rounded hover:bg-rose-100 text-rose-600 text-xs font-bold">✕</button></td>
      </tr>
    `).join("");

    document.getElementById("summary-table-foot").innerHTML = `
      <tr>
        <td colspan="4" class="py-3.5 px-3">TOTALES (${MODEL.computedDestinations.length} DESTINOS)</td>
        <td class="py-3.5 px-2.5 text-center text-emerald-300 font-extrabold">${MODEL.totalNights}</td>
        <td class="py-3.5 px-2.5">${m.travelers} pax</td>
        <td class="py-3.5 px-2.5 text-right">${fmtMoney(t.catAloj)}</td>
        <td class="py-3.5 px-2.5 text-right">${fmtMoney(t.catVida)}</td>
        <td class="py-3.5 px-2.5 text-right">${fmtMoney(t.catTranspLocal)}</td>
        <td class="py-3.5 px-2.5 text-right">${fmtMoney(t.catOcio)}</td>
        <td class="py-3.5 px-2.5 text-right text-emerald-300">${fmtMoney(t.catExcursions)}</td>
        <td class="py-3.5 px-3 text-right text-amber-300 font-extrabold">${fmtMoney(t.catStaysBase + t.catExcursions)}</td>
        <td class="py-3.5 px-2.5 text-right">${fmtMoney(Math.round(t.catStaysBase / MODEL.totalNights))}</td>
        <td class="py-3.5 px-3 text-center">—</td>
      </tr>
    `;
  }

  if (typeof updateCharts === "function") updateCharts();
}

// EXPLORADOR DE DESTINOS
function setDestFilter(group, val) {
  destFilters[group] = val;
  document.querySelectorAll(`.dest-filter-btn[data-fg="${group}"]`).forEach(btn => {
    btn.className = btn.dataset.fv === val
      ? "dest-filter-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-900 shadow-sm"
      : "dest-filter-btn px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900";
  });
  renderDestinationsGrid();
}

function renderDestinationsGrid() {
  const grid = document.getElementById("destinations-grid");
  if (!grid) return;

  if (MODEL.isEmpty) {
    grid.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl p-10 text-center border border-slate-200 space-y-3">
        <p class="text-sm font-bold text-slate-800">Aún no hay destinos en este viaje.</p>
        <button onclick="openAddDestinationModal()" class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">+ Buscar y Agregar Destino</button>
      </div>
    `;
    return;
  }

  const list = MODEL.computedDestinations.filter(d => {
    const zOk = destFilters.zone === "all" || (destFilters.zone === "Schengen" ? d.schengen : !d.schengen);
    const mOk = destFilters.mode === "all" || d.modeCategory === destFilters.mode;
    return zOk && mOk;
  });

  grid.innerHTML = list.map(d => {
    const outTr = MODEL.allTransfers.find(t => t.fromDestId === d.id);
    return `
      <article onclick="openDestinationModal('${d.id}')" class="bg-white rounded-2xl p-5 border border-slate-200/80 card-shadow card-hover cursor-pointer flex flex-col justify-between">
        <div>
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <span class="text-2xl">${d.flag}</span>
              <div>
                <div class="flex items-center gap-1.5"><span class="text-xs font-bold text-indigo-600">#${d.order}</span><h3 class="text-base font-bold text-slate-900">${d.city}</h3></div>
                <p class="text-xs text-slate-500">${d.country} · ${fmtShortDate(d.arrivalDate)} – ${fmtShortDate(d.checkoutDate)}</p>
              </div>
            </div>
            <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 border border-slate-200">${d.nights}n</span>
          </div>
          <div class="mt-3 flex flex-wrap gap-1.5 text-[11px]">
            <span class="px-2 py-0.5 rounded font-semibold ${d.schengen ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}">${d.schengen ? 'Schengen' : 'No-Schengen'}</span>
            <span class="px-2 py-0.5 rounded font-medium bg-slate-100 text-slate-700">${d.mode}</span>
          </div>
          <div class="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
            <div class="flex justify-between text-xs"><span class="font-semibold text-slate-600">Total Estadía</span><span class="font-extrabold text-slate-900">${fmtMoney(d.totalWithExcursions)}</span></div>
            <div class="grid grid-cols-5 gap-1 text-[10px] text-center">
              <div class="bg-white p-1 rounded border"><span class="text-slate-400 block">Aloj.</span><b>${d.budget.aloj}</b></div>
              <div class="bg-white p-1 rounded border"><span class="text-slate-400 block">Vida</span><b>${d.budget.vida}</b></div>
              <div class="bg-white p-1 rounded border"><span class="text-slate-400 block">Transp.</span><b>${d.budget.transp}</b></div>
              <div class="bg-white p-1 rounded border"><span class="text-slate-400 block">Ocio</span><b>${d.budget.ocio}</b></div>
              <div class="bg-emerald-50 p-1 rounded border border-emerald-200"><span class="text-emerald-600 block">Exc.</span><b>${d.activeExcursionsCost}</b></div>
            </div>
          </div>
        </div>
        <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <span class="text-slate-500 truncate max-w-[68%]">${outTr ? `Salida → <strong>${outTr.toCity}</strong> (${fmtMoney(outTr.cost)})` : ''}</span>
          <span class="font-semibold text-indigo-600">Editar / Ficha →</span>
        </div>
      </article>
    `;
  }).join("") + `
    <div onclick="openAddDestinationModal()" class="rounded-2xl p-6 border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/30 hover:bg-indigo-50/60 cursor-pointer flex flex-col items-center justify-center text-center gap-2 min-h-[220px] transition">
      <div class="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xl font-bold">+</div>
      <div class="text-sm font-bold text-indigo-950">Agregar Nuevo Destino</div>
      <p class="text-xs text-indigo-700/80">Busca cualquier ciudad del mundo en vivo</p>
    </div>
  `;
}

// MODAL DE FICHA DE DESTINO + CRUD DE EXCURSIONES
function openDestinationModal(destId) {
  openModalDestId = destId;
  renderModalContent(destId);
  const modal = document.getElementById("destination-modal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeDestinationModal() {
  openModalDestId = null;
  const modal = document.getElementById("destination-modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

document.getElementById("destination-modal")?.addEventListener("click", (e) => {
  if (e.target.id === "destination-modal") closeDestinationModal();
});

function renderModalContent(destId) {
  const d = MODEL.computedDestinations.find(x => x.id === destId);
  if (!d) return;

  document.getElementById("modal-content").innerHTML = `
    <div class="p-6 sm:p-7 space-y-5">
      <div class="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div class="flex items-center gap-3">
          <span class="text-4xl">${d.flag}</span>
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-2 py-0.5 rounded bg-indigo-600 text-white text-xs font-bold">Destino #${d.order}</span>
              <h3 class="text-xl sm:text-2xl font-extrabold text-slate-900">${d.city}, ${d.country}</h3>
            </div>
            <p class="text-xs sm:text-sm text-slate-500 mt-1">Llegada: <strong>${d.arrivalDate}</strong> · Checkout: <strong>${d.checkoutDate}</strong> (${d.nights} noches)</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button onclick="deleteDestination('${d.id}')" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200">🗑️ Eliminar</button>
          <button onclick="closeDestinationModal()" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">✕</button>
        </div>
      </div>

      ${d.summary ? `<p class="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200/80 leading-relaxed">${d.summary}</p>` : ''}

      <div class="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-xs">
        <label class="block"><span class="font-semibold text-slate-600 block mb-1">Noches</span>
          <input type="number" min="1" max="180" value="${d.nights}" onchange="updateDestinationNights('${d.id}', this.value)" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 font-bold text-sm" />
        </label>
        <label class="block"><span class="font-semibold text-slate-600 block mb-1">Modalidad</span>
          <select onchange="updateDestinationField('${d.id}', 'modeCategory', this.value)" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 font-semibold text-sm">
            <option value="Vacaciones" ${d.modeCategory === 'Vacaciones' ? 'selected' : ''}>Vacaciones</option>
            <option value="Trabajo remoto" ${d.modeCategory === 'Trabajo remoto' ? 'selected' : ''}>Trabajo remoto (L–V)</option>
            <option value="Híbrido" ${d.modeCategory === 'Híbrido' ? 'selected' : ''}>Híbrido / Evento</option>
          </select>
        </label>
        <label class="block"><span class="font-semibold text-slate-600 block mb-1">Estado</span>
          <select onchange="updateDestinationField('${d.id}', 'status', this.value)" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 font-semibold text-sm">
            <option value="Estimado" ${d.status === 'Estimado' ? 'selected' : ''}>Estimado</option>
            <option value="Reservado" ${d.status === 'Reservado' ? 'selected' : ''}>Reservado</option>
            <option value="Confirmado" ${d.status === 'Confirmado' ? 'selected' : ''}>Confirmado</option>
          </select>
        </label>
        <label class="block"><span class="font-semibold text-slate-600 block mb-1">Zona Schengen</span>
          <select onchange="updateDestinationField('${d.id}', 'schengen', this.value === 'true')" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 font-semibold text-sm">
            <option value="true" ${d.schengen ? 'selected' : ''}>Sí (Suma días)</option>
            <option value="false" ${!d.schengen ? 'selected' : ''}>No-Schengen</option>
          </select>
        </label>
      </div>

      <div class="space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="text-slate-500">Nivel de precios estimado: <strong class="text-slate-800">${d.priceTierLabel || "Estándar"}</strong></span>
          <button type="button" onclick="recalculateDestinationSmartBudget('${d.id}')" class="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold border border-indigo-200 transition">✨ Recalcular sugerido</button>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <label class="p-3 rounded-xl bg-white border border-slate-200"><span class="text-slate-500 block">Alojamiento</span>
            <input type="number" min="0" step="10" value="${d.budget.aloj}" onchange="updateDestinationBudget('${d.id}', 'aloj', this.value)" class="mt-1 w-full font-extrabold text-base border-b focus:outline-none" />
          </label>
          <label class="p-3 rounded-xl bg-white border border-slate-200"><span class="text-slate-500 block">Vida / Comida</span>
            <input type="number" min="0" step="10" value="${d.budget.vida}" onchange="updateDestinationBudget('${d.id}', 'vida', this.value)" class="mt-1 w-full font-extrabold text-base border-b focus:outline-none" />
          </label>
          <label class="p-3 rounded-xl bg-white border border-slate-200"><span class="text-slate-500 block">Transp. Local</span>
            <input type="number" min="0" step="5" value="${d.budget.transp}" onchange="updateDestinationBudget('${d.id}', 'transp', this.value)" class="mt-1 w-full font-extrabold text-base border-b focus:outline-none" />
          </label>
          <label class="p-3 rounded-xl bg-white border border-slate-200"><span class="text-slate-500 block">Ocio</span>
            <input type="number" min="0" step="10" value="${d.budget.ocio}" onchange="updateDestinationBudget('${d.id}', 'ocio', this.value)" class="mt-1 w-full font-extrabold text-base border-b focus:outline-none" />
          </label>
          <div class="col-span-2 sm:col-span-1 p-3 rounded-xl bg-indigo-600 text-white">
            <span class="text-indigo-200 text-[11px] block">Total + Exc.</span>
            <span class="text-lg font-extrabold">${fmtMoney(d.totalWithExcursions)}</span>
          </div>
        </div>
      </div>

      <div class="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <label class="inline-flex items-center gap-2 font-semibold text-indigo-950 cursor-pointer">
          <input type="checkbox" ${d.prepaidAloj ? 'checked' : ''} onchange="updateDestinationField('${d.id}', 'prepaidAloj', this.checked)" class="accent-indigo-600" />
          <span>Pagar Alojamiento por adelantado en fecha única</span>
        </label>
        ${d.prepaidAloj ? `<input type="date" value="${d.prepaidDate}" min="${MODEL.tripStartDate}" max="${MODEL.tripEndDate}" onchange="updateDestinationField('${d.id}', 'prepaidDate', this.value)" class="bg-white border border-indigo-300 rounded-lg px-2 py-1 font-bold" />` : ''}
      </div>

      <div class="space-y-2.5">
        <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Excursiones y Paseos en ${d.city}</h4>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${d.destExcursions.map(ex => `
            <div class="p-3 rounded-xl border ${ex.active ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-slate-50'} flex items-center justify-between gap-2 text-xs">
              <label class="flex items-start gap-2 cursor-pointer flex-1">
                <input type="checkbox" ${ex.active ? 'checked' : ''} onchange="toggleExcursion('${ex.id}', this.checked)" class="mt-0.5 accent-emerald-600" />
                <div>
                  <div class="font-bold text-slate-900">${ex.name}</div>
                  <div class="text-[11px] text-slate-500">${fmtShortDate(ex.computedDate)} · ${ex.duration} · ${ex.logistics}</div>
                </div>
              </label>
              <div class="flex items-center gap-1.5 shrink-0">
                <strong class="text-emerald-700">${fmtMoney(ex.cost)}</strong>
                <button onclick="removeExcursion('${ex.id}')" class="px-1.5 py-0.5 rounded bg-white border text-rose-600 font-bold">✕</button>
              </div>
            </div>
          `).join("")}
        </div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-2 text-xs">
          <input type="text" id="new-exc-name" placeholder="Nueva excursión (ej: Tour islas)" class="flex-1 min-w-[140px] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5" />
          <input type="text" id="new-exc-dur" placeholder="Duración (ej: 1 día)" class="w-28 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5" />
          <input type="number" id="new-exc-cost" placeholder="Costo" min="0" step="5" class="w-20 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5" />
          <button onclick="submitNewExcursion('${d.id}')" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold">+ Agregar Paseo</button>
        </div>
      </div>
    </div>
  `;
}

function submitNewExcursion(destId) {
  const name = document.getElementById("new-exc-name")?.value;
  const dur = document.getElementById("new-exc-dur")?.value;
  const cost = document.getElementById("new-exc-cost")?.value;
  if (!name || !name.trim()) { alert("Escribe el nombre de la excursión."); return; }
  addExcursionToDest(destId, name, dur, cost, "Agregada manualmente", 1);
}

// MODAL: AGREGAR DESTINO CON BUSCADOR ONLINE (Open-Meteo + Wikipedia)
function openAddDestinationModal() {
  let m = document.getElementById("add-destination-modal");
  if (!m) {
    m = document.createElement("div");
    m.id = "add-destination-modal";
    m.className = "fixed inset-0 z-[70] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4";
    m.onclick = (e) => { if (e.target === m) m.remove(); };
    document.body.appendChild(m);
  }
  addDestSearchResults = [];
  m.innerHTML = `
    <div class="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-fade" onclick="event.stopPropagation()">
      <div class="flex items-center justify-between border-b pb-3">
        <div>
          <h3 class="text-lg font-extrabold text-slate-900">Agregar Destino desde Cero</h3>
          <p class="text-xs text-slate-500">Busca cualquier ciudad del mundo para autocompletar país, coordenadas, fotos y atractivos.</p>
        </div>
        <button onclick="document.getElementById('add-destination-modal').remove()" class="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-xs">✕</button>
      </div>




      <div class="flex gap-2">
        <input type="text" id="add-dest-search-input" placeholder="Ej: Kioto, Lisboa, Cusco, Tokio..." onkeydown="if(event.key==='Enter') runCityOnlineSearch()" class="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
        <button onclick="runCityOnlineSearch()" id="add-dest-search-btn" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">Buscar</button>
      </div>

      <div class="grid grid-cols-2 gap-3 text-xs">
        <label class="block"><span class="font-semibold text-slate-600 block mb-1">Noches iniciales</span>
          <input type="number" id="add-dest-nights" min="1" max="180" value="4" class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-bold" />
        </label>
        <label class="block"><span class="font-semibold text-slate-600 block mb-1">Modalidad</span>
          <select id="add-dest-mode" class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-semibold">
            <option value="Vacaciones">Vacaciones</option>
            <option value="Trabajo remoto">Trabajo remoto (L–V)</option>
            <option value="Híbrido">Híbrido / Evento</option>
          </select>
        </label>
      </div>

      <div id="add-dest-results" class="max-h-64 overflow-y-auto custom-scrollbar space-y-2 text-xs">
        <p class="text-slate-400 text-center py-4">Escribe una ciudad y presiona Buscar.</p>
      </div>
    </div>
  `;
  setTimeout(() => document.getElementById("add-dest-search-input")?.focus(), 50);
}

async function runCityOnlineSearch() {
  const inp = document.getElementById("add-dest-search-input");
  const box = document.getElementById("add-dest-results");
  if (!inp || !box) return;
  const q = inp.value.trim();
  if (q.length < 2) return;
  box.innerHTML = `<p class="text-indigo-600 font-semibold text-center py-4">Buscando "${q}" en el mundo...</p>`;
  try {
    addDestSearchResults = await CityResolver.searchCitiesOnline(q);
    if (!addDestSearchResults.length) {
      box.innerHTML = `<p class="text-amber-700 text-center py-4">No se encontraron ciudades para "${q}". Prueba con el nombre en inglés o español.</p>`;
      return;
    }
    box.innerHTML = addDestSearchResults.map((r, i) => `
      <div onclick="confirmAddDestination(${i})" class="p-3 rounded-xl border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/40 cursor-pointer flex items-center justify-between transition">
        <div class="flex items-center gap-2.5">
          <span class="text-2xl">${r.flag}</span>
          <div>
            <div class="font-bold text-slate-900">${r.city}, ${r.country}</div>
            <div class="text-[11px] text-slate-500">${r.region ? r.region + " · " : ""}${r.schengen ? "Schengen" : "No-Schengen"} · <strong class="text-indigo-700">💲 ${r.priceTierLabel || "1.0x"}</strong></div>
          </div>
        </div>
        <span class="px-3 py-1 rounded-lg bg-indigo-600 text-white font-bold">+ Agregar</span>
      </div>
    `).join("");
  } catch (err) {
    box.innerHTML = `<p class="text-rose-600 text-center py-4">Error de red: ${err.message}</p>`;
  }
}

async function confirmAddDestination(idx) {
  const geo = addDestSearchResults[idx];
  if (!geo) return;
  const nights = Number(document.getElementById("add-dest-nights")?.value) || 4;
  const mode = document.getElementById("add-dest-mode")?.value || "Vacaciones";
  const box = document.getElementById("add-dest-results");
  if (box) box.innerHTML = `<p class="text-emerald-700 font-bold text-center py-5">Cargando fotos y atractivos de ${geo.city} desde Wikipedia...</p>`;
  await addDestinationFromGeo(geo, nights, mode);
  document.getElementById("add-destination-modal")?.remove();
}

// MODAL: NUEVO VIAJE DESDE CERO
function openNewTripModal() {
  let m = document.getElementById("new-trip-modal");
  if (!m) {
    m = document.createElement("div");
    m.id = "new-trip-modal";
    m.className = "fixed inset-0 z-[75] bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4";
    m.onclick = (e) => { if (e.target === m) m.remove(); };
    document.body.appendChild(m);
  }
  m.innerHTML = `
    <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-fade" onclick="event.stopPropagation()">
      <h3 class="text-lg font-extrabold text-slate-900">Crear Nuevo Viaje en Blanco</h3>
      <div class="space-y-3 text-xs">
        <label class="block"><span class="font-semibold text-slate-700 block mb-1">Nombre del viaje</span>
          <input type="text" id="nt-name" placeholder="Ej: Japón & Corea 2027" class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-semibold" />
        </label>
        <div class="grid grid-cols-2 gap-3">
          <label class="block"><span class="font-semibold text-slate-700 block mb-1">Fecha de inicio</span>
            <input type="date" id="nt-start" value="${todayPlusDaysISO(30)}" class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-semibold" />
          </label>
          <label class="block"><span class="font-semibold text-slate-700 block mb-1">Viajeros</span>
            <input type="number" id="nt-pax" min="1" max="10" value="2" class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-bold" />
          </label>
          <label class="block"><span class="font-semibold text-slate-700 block mb-1">Moneda</span>
            <select id="nt-curr" class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-bold">
              <option value="USD">USD (US$)</option>
              <option value="EUR">EUR (€)</option>
              <option value="CLP">CLP ($)</option>
            </select>
          </label>
          <label class="block"><span class="font-semibold text-slate-700 block mb-1">Ahorro inicial</span>
            <input type="number" id="nt-sav" min="0" step="100" value="5000" class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-bold" />
          </label>
        </div>
        <label class="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer pt-1">
          <input type="checkbox" id="nt-sch" checked class="accent-indigo-600" />
          <span>Activar contador de regla Schengen (90/180 días)</span>
        </label>
      </div>
      <div class="flex justify-end gap-2 pt-3 border-t text-xs">
        <button onclick="document.getElementById('new-trip-modal').remove()" class="px-3 py-2 rounded-xl bg-slate-100 font-semibold">Cancelar</button>
        <button onclick="submitNewTrip()" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold">Crear Viaje</button>
      </div>
    </div>
  `;
}

function submitNewTrip() {
  createNewTripFromUI({
    name: document.getElementById("nt-name")?.value || "Mi Nuevo Viaje",
    startDate: document.getElementById("nt-start")?.value || todayPlusDaysISO(30),
    travelers: Number(document.getElementById("nt-pax")?.value) || 2,
    currency: document.getElementById("nt-curr")?.value || "USD",
    initialSavings: Number(document.getElementById("nt-sav")?.value) || 0,
    schengenEnabled: !!document.getElementById("nt-sch")?.checked
  });
  document.getElementById("new-trip-modal")?.remove();
  openAddDestinationModal();
}

// TRASLADOS GENÉRICOS
function renderTransfersView() {
  const rf = STATE.financialAssumptions.returnFlightConfig || {};
  const t = MODEL.totals;
  document.getElementById("return-flight-active-pill").textContent = rf.enabled ? `Regreso: ${fmtMoney(t.catReturnFlight)}` : "Sin costo regreso";
  document.getElementById("return-flight-config-box").innerHTML = `
    <div class="sm:col-span-2 p-4 rounded-xl border border-slate-200 bg-slate-50 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs items-end">
      <label class="inline-flex items-center gap-2 font-bold text-slate-800 cursor-pointer sm:col-span-3">
        <input type="checkbox" ${rf.enabled ? "checked" : ""} onchange="updateReturnConfig('enabled', this.checked)" class="accent-indigo-600" />
        <span>Incluir vuelo / traslado final de regreso a casa al cierre del último destino</span>
      </label>
      <label><span class="text-slate-500 block mb-1">Destino de regreso</span>
        <input type="text" value="${rf.destinationLabel || ''}" onchange="updateReturnConfig('destinationLabel', this.value)" class="w-full bg-white border rounded-lg px-2.5 py-1.5 font-semibold" />
      </label>
      <label><span class="text-slate-500 block mb-1">Costo total (${STATE.meta.currency})</span>
        <input type="number" min="0" step="50" value="${rf.cost || 0}" onchange="updateReturnConfig('cost', Number(this.value))" class="w-full bg-white border rounded-lg px-2.5 py-1.5 font-bold" />
      </label>
      <label class="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer pb-1.5">
        <input type="checkbox" ${rf.prepaid ? "checked" : ""} onchange="updateReturnConfig('prepaid', this.checked)" class="accent-indigo-600" />
        <span>Pagado por adelantado</span>
      </label>
    </div>
  `;

  document.getElementById("transfers-internal-sum").textContent = fmtMoney(t.catInterTransfers);
  document.getElementById("transfers-return-sum").textContent = fmtMoney(t.catReturnFlight);
  document.getElementById("transfers-grand-sum").textContent = fmtMoney(t.catInterTransfers + t.catReturnFlight);

  document.getElementById("transfers-table-body").innerHTML = MODEL.allTransfers.length ? MODEL.allTransfers.map((tr, idx) => `
    <tr class="${tr.needsReview ? 'bg-amber-50/70' : 'hover:bg-slate-50'}">
      <td class="py-3 px-3 font-bold">${tr.order}</td>
      <td class="py-3 px-3 whitespace-nowrap"><div class="font-bold">${tr.fromCity} → ${tr.toCity}</div>${tr.needsReview ? `<button onclick="clearTransferReview('${tr.id}')" class="mt-1 px-2 py-0.5 rounded bg-amber-500 text-white text-[10px] font-bold">✓ Revisado</button>` : ''}</td>
      <td class="py-3 px-3 text-xs">${tr.depDate}</td>
      <td class="py-3 px-3">${tr.isReturnFlight ? `<span class="text-xs font-semibold text-indigo-700">${tr.transportMode}</span>` : `<input type="text" value="${tr.transportMode}" onchange="updateTransferField(${idx}, 'transportMode', this.value)" class="w-full min-w-[140px] text-xs bg-slate-50 border rounded px-2 py-1" />`}</td>
      <td class="py-3 px-2.5">${tr.isReturnFlight ? `<span class="text-xs">${tr.duration}</span>` : `<input type="text" value="${tr.duration}" onchange="updateTransferField(${idx}, 'duration', this.value)" class="w-24 text-xs bg-slate-50 border rounded px-2 py-1" />`}</td>
      <td class="py-3 px-3 text-right"><input type="number" min="0" step="5" value="${tr.cost}" onchange="${tr.isReturnFlight ? "updateReturnConfig('cost', Number(this.value))" : `updateTransferField(${idx}, 'cost', Number(this.value))`}" class="w-24 text-right font-bold bg-slate-50 border rounded px-2 py-1" /></td>
      <td class="py-3 px-2.5 text-center text-xs"><input type="checkbox" ${tr.prepaid ? 'checked' : ''} onchange="${tr.isReturnFlight ? "updateReturnConfig('prepaid', this.checked)" : `updateTransferField(${idx}, 'prepaid', this.checked)`}" /></td>
      <td class="py-3 px-3"><select onchange="${tr.isReturnFlight ? "updateReturnConfig('status', this.value)" : `updateTransferField(${idx}, 'status', this.value)`}" class="text-xs bg-slate-50 border rounded px-2 py-1"><option ${tr.status==='Estimado'?'selected':''}>Estimado</option><option ${tr.status==='Reservado'?'selected':''}>Reservado</option><option ${tr.status==='Confirmado'?'selected':''}>Confirmado</option></select></td>
      <td class="py-3 px-4 text-xs">${tr.isReturnFlight ? tr.notes : `<input type="text" value="${tr.notes}" onchange="updateTransferField(${idx}, 'notes', this.value)" class="w-full text-xs bg-transparent border-b" />`}</td>
    </tr>
  `).join("") : `<tr><td colspan="9" class="py-8 text-center text-slate-400 text-xs">Agrega al menos 2 destinos para generar los traslados intermedios.</td></tr>`;
}

// CALENDARIO DIARIO
function setCalendarMode(mode) { calendarMode = mode; renderCalendar(); }
function setCalendarMonth(mKey) { selectedCalendarMonth = mKey; renderCalendarMonthPills(); renderCalendar(); }

function renderCalendarMonthPills() {
  const pills = [{ key: "all", label: `Todos (${MODEL.totalDaysCount}d)` }];
  MODEL.monthlyRows.forEach(m => pills.push({ key: m.monthKey, label: `${m.label} (${m.daysCount}d)` }));
  document.getElementById("calendar-month-pills").innerHTML = pills.map(p => `
    <button onclick="setCalendarMonth('${p.key}')" class="px-3 py-1.5 rounded-lg text-xs whitespace-nowrap ${selectedCalendarMonth === p.key ? 'font-semibold bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}">${p.label}</button>
  `).join("");
}

function renderCalendar() {
  const container = document.getElementById("calendar-container");
  if (MODEL.isEmpty) {
    container.innerHTML = `<div class="bg-white rounded-2xl p-8 text-center text-slate-500 border">Agrega al menos 1 destino para generar el calendario día por día.</div>`;
    return;
  }
  const tf = document.getElementById("calendar-type-filter").value;
  const filtered = MODEL.dailyCalendarEvents.filter(d => {
    if (selectedCalendarMonth !== "all" && d.monthKey !== selectedCalendarMonth) return false;
    if (tf === "transfer") return !!d.travelToday;
    if (tf === "work") return d.modalityType === "work";
    if (tf === "weekend") return d.modalityType === "weekend" || d.expenses.excursions > 0;
    if (tf === "cashEvent") return d.income > 0 || d.expenses.chileBase > 0 || d.expenses.prepaidAloj > 0;
    if (tf === "schengen") return d.schengenPresent;
    return true;
  });

  const grouped = {};
  filtered.forEach(d => { (grouped[d.monthKey] = grouped[d.monthKey] || []).push(d); });

  container.innerHTML = Object.keys(grouped).map(mk => {
    const mDays = grouped[mk];
    const mInfo = MODEL.monthlyRows.find(x => x.monthKey === mk);
    if (calendarMode === "list" || tf !== "all") {
      return `
        <div class="bg-white rounded-2xl border overflow-hidden card-shadow">
          <div class="px-4 sm:px-5 py-3 bg-slate-900 text-white font-bold text-sm flex flex-wrap justify-between gap-1"><span>${mInfo?.label || mk}</span><span>Cierre: ${fmtMoney(mInfo?.endBalance || 0)}</span></div>
          <div class="divide-y">${mDays.map(d => `
            <div onclick="openDestinationModal('${d.stayDest.id}')" class="px-4 py-3 hover:bg-slate-50 cursor-pointer flex flex-col items-start gap-1 text-xs sm:flex-row sm:items-center sm:justify-between">
              <div><strong>${d.dowName} ${d.iso}</strong> · ${d.stayDest.flag} ${d.stayDest.city} <span class="px-1.5 py-0.5 rounded border ${d.badgeClass}">${d.dayModality}</span></div>
              <div><span class="text-rose-600 font-semibold">-${fmtMoney(d.expenses.total)}</span> · <strong>${fmtMoney(d.closingBalance)}</strong></div>
            </div>`).join("")}
          </div>
        </div>`;
    }
    const pad = (mDays[0].dow + 6) % 7;
    return `
      <div class="bg-white rounded-2xl p-4 sm:p-6 border card-shadow space-y-3">
        <div class="flex flex-wrap justify-between items-center gap-2 border-b pb-2"><h3 class="font-bold">${mInfo?.label || mk}</h3><span class="text-xs font-bold">Cierre: ${fmtMoney(mInfo?.endBalance || 0)}</span></div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2">
          ${'<div class="hidden lg:block bg-slate-50/50 rounded-xl border border-dashed min-h-[120px]"></div>'.repeat(pad)}
          ${mDays.map(d => `
            <div onclick="openDestinationModal('${d.stayDest.id}')" class="rounded-xl p-2.5 border ${d.travelToday ? 'border-rose-300 bg-rose-50/20' : 'border-slate-200'} hover:shadow cursor-pointer flex flex-col justify-between min-h-[120px] text-[10px]">
              <div class="space-y-1">
                <div class="flex justify-between font-bold text-xs"><span>${d.dayOfMonth} <small class="text-slate-400">D${d.dayNumber}</small></span><span>${d.stayDest.flag}</span></div>
                <div class="font-bold text-slate-800 truncate">${d.isFinalCheckoutDay ? '🏠 Regreso' : d.stayDest.city}</div>
                <span class="inline-block px-1.5 py-0.5 rounded border font-semibold ${d.badgeClass}">${d.travelToday ? 'Traslado' : d.dayModality}</span>
              </div>
              <div class="pt-1 mt-1 border-t flex justify-between"><span class="text-rose-600">-${fmtMoney(d.expenses.total)}</span><strong class="${d.closingBalance>=0?'':'text-rose-600'}">${fmtMoney(d.closingBalance)}</strong></div>
            </div>`).join("")}
        </div>
      </div>`;
  }).join("");
}

// FINANZAS Y SIMULADOR GENÉRICO
function renderFinanceView() {
  const fa = STATE.financialAssumptions;
  const t = MODEL.totals;
  document.getElementById("inp-initial-savings").value = fa.initialSavings;
  document.getElementById("inp-monthly-income").value = fa.monthlyIncome;
  document.getElementById("inp-chile-base").value = fa.homeBaseMonthly || 0;
  document.getElementById("inp-chile-day").value = String(fa.homeBaseDay || 5);
  document.getElementById("inp-payday-rule").value = fa.paydayRule;
  document.getElementById("contingency-slider").value = fa.contingencyPct;
  document.getElementById("fin-contingency-label").textContent = `+${fa.contingencyPct}% (${fmtMoney(t.catContingency)})`;
  document.getElementById("fin-top-badge").textContent = `Colchón final: ${fmtMoney(t.finalBalance)}`;

  document.getElementById("fin-summary-mini-cards").innerHTML = `
    <div class="p-2.5 rounded-xl bg-slate-50 border"><span class="text-slate-500 block">Inicial</span><strong>${fmtMoney(t.initialSavings)}</strong></div>
    <div class="p-2.5 rounded-xl bg-slate-50 border"><span class="text-slate-500 block">Mínimo</span><strong>${fmtMoney(t.minBalanceDay.closingBalance)}</strong></div>
    <div class="p-2.5 rounded-xl bg-slate-50 border"><span class="text-slate-500 block">Utilizado</span><strong>${fmtMoney(t.savingsUsed)}</strong></div>
    <div class="p-2.5 rounded-xl bg-slate-50 border"><span class="text-slate-500 block">Final</span><strong class="text-emerald-600">${fmtMoney(t.finalBalance)}</strong></div>
  `;

  document.getElementById("fin-reconciliation-box").innerHTML = `
    <div class="flex justify-between"><span class="text-slate-400">Recursos (${fmtMoney(t.initialSavings)} + ${fmtMoney(t.totalIncome)}):</span><strong>${fmtMoney(t.totalResources)}</strong></div>
    <div class="flex justify-between"><span class="text-slate-400">Estadías + Excursiones:</span><span>-${fmtMoney(t.catStaysBase + t.catExcursions)}</span></div>
    <div class="flex justify-between"><span class="text-slate-400">Traslados + Regreso:</span><span>-${fmtMoney(t.catInterTransfers + t.catReturnFlight)}</span></div>
    <div class="flex justify-between"><span class="text-slate-400">Base Casa + Extras + Cont.:</span><span>-${fmtMoney(t.catChileBase + t.catExtra + t.catContingency)}</span></div>
    <div class="pt-1.5 border-t border-white/10 flex justify-between text-sm font-bold text-emerald-300"><span>Colchón Neto:</span><span>${fmtMoney(t.finalBalance)}</span></div>
  `;

  document.getElementById("highest-burn-month-badge").textContent = `Mayor consumo: ${t.highestBurnMonth.label} (${fmtMoney(t.highestBurnMonth.totalExpense)})`;

  document.getElementById("monthly-cashflow-body").innerHTML = MODEL.monthlyRows.map(m => `
    <tr class="hover:bg-slate-50">
      <td class="py-3 px-4 font-bold">${m.label}</td>
      <td class="py-3 px-3 text-xs text-slate-600">${m.citiesLabel}</td>
      <td class="py-3 px-3 text-right">${fmtMoney(m.startBalance)}</td>
      <td class="py-3 px-3 text-right text-emerald-600 font-semibold">+${fmtMoney(m.income)}</td>
      <td class="py-3 px-3 text-right">-${fmtMoney(m.chileBase)}</td>
      <td class="py-3 px-3 text-right">-${fmtMoney(m.stays)}</td>
      <td class="py-3 px-3 text-right">-${fmtMoney(m.transfers)}</td>
      <td class="py-3 px-3 text-right">-${fmtMoney(m.excursionsAndExtras)}</td>
      <td class="py-3 px-3 text-right font-bold text-rose-600">-${fmtMoney(m.totalExpense)}</td>
      <td class="py-3 px-4 text-right font-extrabold text-indigo-700">${fmtMoney(m.endBalance)}</td>
    </tr>
  `).join("");

  document.getElementById("income-events-sum").textContent = `Total: +${fmtMoney(t.totalIncome)}`;
  document.getElementById("income-events-list").innerHTML = `
    <div class="pb-2 mb-2 border-b flex items-center justify-between text-xs">
      <span class="font-semibold text-slate-600">Cantidad de meses con ingreso:</span>
      <input type="number" min="0" max="24" value="${fa.incomeMonthsCount || 0}" onchange="updateFinAssumption('incomeMonthsCount', Number(this.value))" class="w-16 text-center font-bold bg-slate-50 border rounded-lg py-1" />
    </div>
    ${STATE.incomeEvents.map((inc, idx) => `
      <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border text-xs">
        <span class="font-semibold truncate">${inc.label}</span>
        <div class="flex gap-1.5">
          <input type="date" value="${inc.date}" onchange="updateIncomeEvent(${idx}, 'date', this.value)" class="bg-white border rounded px-2 py-1" />
          <input type="number" value="${inc.amount}" onchange="updateIncomeEvent(${idx}, 'amount', Number(this.value))" class="w-24 text-right font-bold text-emerald-700 bg-white border rounded px-2 py-1" />
        </div>
      </div>`).join("")}
  `;

  document.getElementById("extra-expenses-sum").textContent = `Total: -${fmtMoney(t.catExtra)}`;
  document.getElementById("extra-expenses-list").innerHTML = STATE.extraExpenses.length
    ? STATE.extraExpenses.map(ex => `<div class="flex justify-between p-2 rounded-xl bg-rose-50/50 border text-xs"><span><strong>${ex.label}</strong> (${ex.date})</span><div><strong class="text-rose-700 mr-2">-${fmtMoney(ex.amount)}</strong><button onclick="removeExtraExpense('${ex.id}')" class="px-1.5 bg-white border rounded text-rose-600 font-bold">✕</button></div></div>`).join("")
    : `<p class="text-xs text-slate-400 text-center py-3">Sin gastos extraordinarios.</p>`;

  const activeCount = STATE.optionalExcursions.filter(e => e.active).length;
  document.getElementById("excursions-badge-summary").textContent = `${activeCount}/${STATE.optionalExcursions.length} activas · ${fmtMoney(t.catExcursions)}`;
  document.getElementById("excursions-table-body").innerHTML = STATE.optionalExcursions.map(ex => {
    const dest = MODEL.computedDestinations.find(d => d.id === ex.destId);
    return `
      <tr class="hover:bg-slate-50">
        <td class="py-2.5 px-4 text-center"><input type="checkbox" ${ex.active ? 'checked' : ''} onchange="toggleExcursion('${ex.id}', this.checked)" class="accent-indigo-600" /></td>
        <td class="py-2.5 px-3 font-semibold">${dest ? `${dest.flag} ${dest.city}` : ex.destId}</td>
        <td class="py-2.5 px-3 font-medium">${ex.name}</td>
        <td class="py-2.5 px-3 text-xs">${ex.computedDate || ''}</td>
        <td class="py-2.5 px-3 text-xs">${ex.duration}</td>
        <td class="py-2.5 px-4 text-xs text-slate-500">${ex.logistics}</td>
        <td class="py-2.5 px-4 text-right"><input type="number" min="0" value="${ex.cost}" onchange="updateExcursionCost('${ex.id}', this.value)" class="w-20 text-right font-bold bg-slate-50 border rounded px-2 py-1" /></td>
      </tr>`;
  }).join("");
}

function openExcursionPreview() {}
function closeExcursionPreview() {}
