// js/app.js — Controladores Interactivos, CRUD Completo e Import/Export
function switchTab(tabId) {
  activeTab = tabId;
  ["explore", "dashboard", "destinations", "transfers", "calendar", "finance"].forEach(id => {
    const view = document.getElementById(`view-${id}`);
    const btn = document.getElementById(`tab-${id}`);
    if (!view || !btn) return;
    if (id === tabId) {
      view.classList.remove("hidden");
      btn.classList.remove("tab-inactive");
      btn.classList.add("tab-active");
    } else {
      view.classList.add("hidden");
      btn.classList.remove("tab-active");
      btn.classList.add("tab-inactive");
    }
  });
  if (tabId === "dashboard" && typeof dashCashChart !== "undefined" && dashCashChart) {
    setTimeout(() => { dashCashChart.resize(); if (dashCatChart) dashCatChart.resize(); }, 50);
  }
  if (tabId === "finance" && typeof finMainChart !== "undefined" && finMainChart) {
    setTimeout(() => finMainChart.resize(), 50);
  }
  if (tabId === "destinations" && typeof destinationsMap !== "undefined" && destinationsMap) {
    setTimeout(() => {
      destinationsMap.invalidateSize();
      if (typeof updateDestinationsMap === "function") updateDestinationsMap(true);
    }, 60);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// MULTI-VIAJE
function switchTrip(tripId) {
  try {
    const raw = localStorage.getItem(getActiveTripStorageKey(tripId));
    if (!raw) return;
    STATE = JSON.parse(raw);
    selectedCalendarMonth = "all";
    recomputeModel();
  } catch (e) {}
}

function createNewTripFromUI(cfg) {
  STATE = createEmptyTripState(cfg);
  selectedCalendarMonth = "all";
  recomputeModel();
}

function deleteCurrentTrip() {
  const index = loadTripsIndex();
  if (index.length <= 1) {
    resetToDefaultModel();
    return;
  }
  if (!confirm(`¿Eliminar el viaje "${STATE.meta.name}" de este navegador?`)) return;
  const delId = STATE.meta.id;
  localStorage.removeItem(getActiveTripStorageKey(delId));
  const nextIndex = index.filter(t => t.id !== delId);
  saveTripsIndex(nextIndex);
  switchTrip(nextIndex[0].id);
}

// CRUD DESTINOS
async function addDestinationFromGeo(geo, nights, modeCategory, budgetObj) {
  const pax = Math.max(1, Number(STATE.meta?.travelers) || 2);
  const n = Math.max(1, Math.round(Number(nights) || 3));
  const id = "d_" + Date.now();

  let wikiData = { summary: "", photos: [], pois: [] };
  if (typeof CityResolver !== "undefined") {
    try {
      wikiData = await CityResolver.fetchWikiPoisAndPhotos(geo.city, geo.country, geo.lat, geo.lng);
    } catch (e) {}
  }

  const defaultAloj = budgetObj?.aloj ?? (n * 55 * pax);
  const defaultVida = budgetObj?.vida ?? (n * 30 * pax);
  const defaultTransp = budgetObj?.transp ?? (n * 5 * pax);
  const defaultOcio = budgetObj?.ocio ?? (n * 15 * pax);

  STATE.destinations.push({
    id,
    city: geo.city,
    country: geo.country,
    flag: geo.flag || "🌍",
    lat: geo.lat,
    lng: geo.lng,
    schengen: !!geo.schengen,
    nights: n,
    mode: modeCategory || "Vacaciones",
    modeCategory: modeCategory || "Vacaciones",
    status: "Estimado",
    budget: { aloj: defaultAloj, vida: defaultVida, transp: defaultTransp, ocio: defaultOcio },
    prepaidAloj: false,
    prepaidDate: STATE.financialAssumptions.tripStartDate,
    summary: wikiData.summary || "",
    photos: wikiData.photos || [],
    pois: wikiData.pois || [],
    mustDos: (wikiData.pois || []).slice(0, 3).map(p => `${p.name}: ${p.note.slice(0, 110)}`),
    remoteWorkNotes: modeCategory === "Trabajo remoto" ? "Base de trabajo remoto (L–V)." : "Estadía en modo libre / vacaciones.",
    considerations: "Presupuesto inicial editable para " + pax + " viajero(s)."
  });

  recomputeModel();
}

function deleteDestination(destId) {
  if (!confirm("¿Eliminar este destino y sus excursiones asociadas?")) return;
  STATE.destinations = STATE.destinations.filter(d => d.id !== destId);
  STATE.optionalExcursions = STATE.optionalExcursions.filter(e => e.destId !== destId);
  if (typeof closeDestinationModal === "function") closeDestinationModal();
  recomputeModel();
}

// CRUD EXCURSIONES
function addExcursionToDest(destId, name, duration, cost, logistics, dayOffset) {
  if (!name || !destId) return;
  STATE.optionalExcursions.push({
    id: "ex_" + Date.now(),
    destId,
    dayOffset: Math.max(0, Math.round(Number(dayOffset) || 1)),
    name: name.trim(),
    duration: (duration || "1 día").trim(),
    cost: Math.max(0, Math.round(Number(cost) || 0)),
    logistics: (logistics || "Por cuenta propia / tour").trim(),
    active: true
  });
  recomputeModel();
}

function removeExcursion(excId) {
  STATE.optionalExcursions = STATE.optionalExcursions.filter(e => e.id !== excId);
  recomputeModel();
}

// EDICIÓN GENERAL Y FINANCIERA
function updateTripMeta(field, val) {
  STATE.meta[field] = val;
  recomputeModel();
}

function updateTripStartDate(iso) {
  if (!iso) return;
  STATE.financialAssumptions.tripStartDate = iso;
  recomputeModel();
}

function updateFixedMilestone(field, val) {
  if (!STATE.financialAssumptions.fixedMilestone) {
    STATE.financialAssumptions.fixedMilestone = { enabled: false, date: STATE.financialAssumptions.tripStartDate, label: "Hito fijo", requiredCountry: "" };
  }
  STATE.financialAssumptions.fixedMilestone[field] = val;
  recomputeModel();
}

function updateDestinationNights(destId, val) {
  const dest = STATE.destinations.find(d => d.id === destId);
  if (!dest) return;
  dest.nights = Math.max(1, Math.round(Number(val) || 1));
  recomputeModel();
}

function updateDestinationField(destId, field, val) {
  const dest = STATE.destinations.find(d => d.id === destId);
  if (!dest) return;
  dest[field] = val;
  if (field === "modeCategory") dest.mode = val;
  recomputeModel();
}

function updateDestinationBudget(destId, key, val) {
  const dest = STATE.destinations.find(d => d.id === destId);
  if (!dest) return;
  dest.budget[key] = Math.max(0, Math.round(Number(val) || 0));
  recomputeModel();
}

function moveDestination(index, delta) {
  const targetIdx = index + delta;
  if (targetIdx < 0 || targetIdx >= STATE.destinations.length) return;
  const temp = STATE.destinations[index];
  STATE.destinations[index] = STATE.destinations[targetIdx];
  STATE.destinations[targetIdx] = temp;
  recomputeModel();
}

function updateTransferField(index, field, val) {
  if (!STATE.transfers[index]) return;
  STATE.transfers[index][field] = val;
  if (field === "prepaid" && val && !STATE.transfers[index].prepaidDate) {
    STATE.transfers[index].prepaidDate = STATE.financialAssumptions.tripStartDate;
  }
  if (field === "cost" || field === "transportMode" || field === "status") {
    STATE.transfers[index].needsReview = false;
  }
  recomputeModel();
}

function clearTransferReview(trId) {
  const tr = STATE.transfers.find(t => t.id === trId);
  if (tr) tr.needsReview = false;
  recomputeModel();
}

function updateReturnConfig(field, val) {
  if (!STATE.financialAssumptions.returnFlightConfig) return;
  STATE.financialAssumptions.returnFlightConfig[field] = val;
  if (field === "prepaid" && val) {
    STATE.financialAssumptions.returnFlightConfig.prepaidDate = STATE.financialAssumptions.tripStartDate;
  }
  recomputeModel();
}

function setContingencyPct(pct) {
  STATE.financialAssumptions.contingencyPct = Math.max(0, Math.min(50, Number(pct) || 0));
  recomputeModel();
}

function updateFinAssumption(key, val) {
  STATE.financialAssumptions[key] = Math.max(0, Number(val) || 0);
  recomputeModel();
}

function updatePaydayRule(rule) {
  STATE.financialAssumptions.paydayRule = rule;
  recomputeModel();
}

function updateIncomeEvent(idx, field, val) {
  if (!STATE.incomeEvents[idx]) return;
  STATE.financialAssumptions.paydayRule = "custom";
  STATE.incomeEvents[idx][field] = val;
  recomputeModel();
}

function addExtraExpense() {
  const date = document.getElementById("new-extra-date").value || STATE.financialAssumptions.tripStartDate;
  const label = (document.getElementById("new-extra-label").value || "").trim();
  const amount = Math.round(Number(document.getElementById("new-extra-amount").value) || 0);
  if (!label || amount <= 0) {
    alert("Ingresa un concepto y un monto mayor a 0.");
    return;
  }
  STATE.extraExpenses.push({ id: "ext_" + Date.now(), date, label, amount });
  document.getElementById("new-extra-label").value = "";
  document.getElementById("new-extra-amount").value = "";
  recomputeModel();
}

function removeExtraExpense(id) {
  STATE.extraExpenses = STATE.extraExpenses.filter(e => e.id !== id);
  recomputeModel();
}

function toggleExcursion(excId, checked) {
  const exc = STATE.optionalExcursions.find(e => e.id === excId);
  if (exc) exc.active = checked;
  recomputeModel();
}

function toggleAllExcursions(state) {
  STATE.optionalExcursions.forEach(e => e.active = state);
  recomputeModel();
}

function updateExcursionCost(excId, val) {
  const exc = STATE.optionalExcursions.find(e => e.id === excId);
  if (exc) exc.cost = Math.max(0, Math.round(Number(val) || 0));
  recomputeModel();
}

// EXPORTAR E IMPORTAR
function downloadBlob(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportModelJSON() {
  const slug = (STATE.meta?.name || "viaje").toLowerCase().replace(/[^a-z0-9]+/g, "_");
  const payload = { exportedAt: new Date().toISOString(), state: STATE, computedSummary: { totals: MODEL.totals } };
  downloadBlob(`plan_${slug}.json`, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
}

function importModelJSON(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      const importedState = parsed.state || parsed;
      if (!importedState || !Array.isArray(importedState.destinations) || !importedState.financialAssumptions) {
        alert("El archivo JSON no tiene un formato de viaje válido.");
        return;
      }
      if (!importedState.meta) importedState.meta = { id: "trip_" + Date.now(), name: "Viaje Importado", travelers: 2, currency: "USD", schengenEnabled: true };
      else importedState.meta.id = "trip_" + Date.now();
      STATE = importedState;
      selectedCalendarMonth = "all";
      recomputeModel();
    } catch (err) {
      alert("No se pudo leer el archivo JSON: " + err.message);
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

function exportDailyCSV() {
  if (!MODEL.dailyCalendarEvents.length) {
    alert("Agrega al menos 1 destino antes de exportar el flujo diario.");
    return;
  }
  const headers = ["Dia","Fecha","Dia_Semana","Ciudad","Pais","Schengen","Es_Traslado","Modalidad","Ingreso","Estadia","Aloj_Anticipado","Traslado","Excursiones","Base_Casa","Extra","Contingencia","Gasto_Total","Saldo_Cierre"];
  const esc = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [headers.join(",")];
  MODEL.dailyCalendarEvents.forEach(d => {
    lines.push([
      d.dayNumber, d.iso, d.dowName, esc(d.stayDest.city), esc(d.stayDest.country),
      d.schengenPresent ? "SI" : "NO", d.travelToday ? "SI" : "NO", esc(d.dayModality),
      d.income, d.expenses.stayDaily, d.expenses.prepaidAloj, d.expenses.transfer,
      d.expenses.excursions, d.expenses.chileBase, d.expenses.extra, d.expenses.contingency,
      d.expenses.total, d.closingBalance
    ].join(","));
  });
  downloadBlob("flujo_diario_viaje.csv", "\uFEFF" + lines.join("\n"), "text/csv;charset=utf-8");
}

window.addEventListener("DOMContentLoaded", () => {
  STATE = loadState();
  recomputeModel();
});
