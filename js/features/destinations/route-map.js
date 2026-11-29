// =========================================================
// MAP MODULE: Interactive Route & Location Map (Leaflet + CARTO/OSM)
// =========================================================
const CARTO_API_KEY = "cb1_5hii_1_b03da1021cbc0e5d6fdef030";

let destinationsMap = null;
let mapMarkersLayer = null;
let mapRouteLayer = null;
let mapHighlightLayer = null;
let markerByDestId = {};
let selectedMapDate = "";

function initDestinationsMap() {
  const el = document.getElementById("destinations-map");
  if (!el || typeof L === "undefined") return;

  if (destinationsMap && !document.body.contains(destinationsMap.getContainer())) {
    try { destinationsMap.remove(); } catch (e) {}
    destinationsMap = null;
  }
  if (destinationsMap) return;

  destinationsMap = L.map(el, {
    scrollWheelZoom: false,
    zoomControl: true
  }).setView([20, 0], 2);

  L.tileLayer(`https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${CARTO_API_KEY}`, {
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: "abcd",
    maxZoom: 18
  }).addTo(destinationsMap);

  mapRouteLayer = L.layerGroup().addTo(destinationsMap);
  mapMarkersLayer = L.layerGroup().addTo(destinationsMap);
  mapHighlightLayer = L.layerGroup().addTo(destinationsMap);
}

function populateMapDaySelector() {
  const sel = document.getElementById("map-day-selector");
  if (!sel || typeof MODEL === "undefined" || !MODEL) return;

  if (MODEL.isEmpty || MODEL.computedDestinations.length === 0) {
    selectedMapDate = "";
    sel.innerHTML = '<option value="">Sin etapas aún</option>';
    return;
  }

  const prev = selectedMapDate;
  const totalStages = MODEL.computedDestinations.length;
  const fm = STATE?.financialAssumptions?.fixedMilestone;
  const options = [`<option value="">Ver ruta completa (${totalStages} etapa${totalStages === 1 ? "" : "s"})</option>`];

  MODEL.computedDestinations.forEach(d => {
    const hasMilestone = fm?.enabled && fm.date >= d.arrivalDate && fm.date < d.checkoutDate;
    const extra = hasMilestone ? ` · 📌 ${fm.label || "Hito"}` : "";
    options.push(
      `<option value="${d.arrivalDate}">#${d.order} ${d.city} (${fmtShortDate(d.arrivalDate)} – ${fmtShortDate(d.checkoutDate)} · ${d.nights}n${extra})</option>`
    );
  });

  sel.innerHTML = options.join("");
  if (prev && MODEL.dailyCalendarEvents.some(ev => ev.iso === prev)) {
    sel.value = prev;
  } else {
    selectedMapDate = "";
    sel.value = "";
  }
}

function updateDestinationsMap(shouldFitBounds = false) {
  const view = document.getElementById("view-destinations");
  if (view && view.classList.contains("hidden")) return;

  initDestinationsMap();
  if (!destinationsMap || typeof MODEL === "undefined" || !MODEL) return;

  destinationsMap.invalidateSize();
  populateMapDaySelector();
  mapRouteLayer.clearLayers();
  mapMarkersLayer.clearLayers();
  if (mapHighlightLayer) mapHighlightLayer.clearLayers();
  markerByDestId = {};

  if (MODEL.isEmpty || MODEL.computedDestinations.length === 0) {
    const banner = document.getElementById("map-active-banner");
    if (banner) banner.classList.add("hidden");
    destinationsMap.setView([20, 0], 2);
    return;
  }

  const filteredIds = new Set(
    MODEL.computedDestinations
      .filter(d => {
        const zOk = destFilters.zone === "all" || (destFilters.zone === "Schengen" ? d.schengen : !d.schengen);
        const mOk = destFilters.mode === "all" || d.modeCategory === destFilters.mode;
        return zOk && mOk;
      })
      .map(d => d.id)
  );

  // Dibujar tramos entre destinos consecutivos
  for (let i = 0; i < MODEL.computedDestinations.length - 1; i++) {
    const fromD = MODEL.computedDestinations[i];
    const toD = MODEL.computedDestinations[i + 1];
    if (!Number.isFinite(fromD.lat) || !Number.isFinite(fromD.lng) || !Number.isFinite(toD.lat) || !Number.isFinite(toD.lng)) continue;

    const tr = MODEL.syncedInterTransfers[i];
    const isFlight = tr && /vuelo|avión|avion|flight/i.test(tr.transportMode);
    const activeSegment = filteredIds.has(fromD.id) && filteredIds.has(toD.id);

    const line = L.polyline(
      [[fromD.lat, fromD.lng], [toD.lat, toD.lng]],
      {
        color: isFlight ? "#f43f5e" : "#4f46e5",
        weight: activeSegment ? 3 : 1.8,
        opacity: activeSegment ? 0.82 : 0.25,
        dashArray: isFlight ? "7, 7" : null
      }
    );

    if (tr) {
      line.bindTooltip(
        `<strong>#${tr.order} ${fromD.city} → ${toD.city}</strong><br>${tr.transportMode} (${tr.duration}) · ${fmtMoney(tr.cost)}`,
        { sticky: true }
      );
    }
    line.addTo(mapRouteLayer);
  }

  const fm = STATE?.financialAssumptions?.fixedMilestone;

  // Dibujar marcadores numerados
  MODEL.computedDestinations.forEach(d => {
    if (!Number.isFinite(d.lat) || !Number.isFinite(d.lng)) return;
    const isFilteredIn = filteredIds.has(d.id);
    const hasMilestone = fm?.enabled && fm.date >= d.arrivalDate && fm.date < d.checkoutDate;
    const bg = hasMilestone ? "#f59e0b" : d.schengen ? "#2563eb" : "#059669";
    const opacity = isFilteredIn ? "1" : "0.35";

    const icon = L.divIcon({
      className: "",
      html: `<div class="custom-map-pin" style="width:28px;height:28px;background:${bg};opacity:${opacity};">${d.order}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14]
    });

    const popupHtml = `
      <div style="min-width:210px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px">
          <strong style="font-size:13px;color:#0f172a">${d.flag || "📍"} #${d.order} ${d.city}</strong>
          <span style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:999px;background:${d.schengen ? '#dbeafe' : '#d1fae5'};color:${d.schengen ? '#1d4ed8' : '#047857'}">
            ${d.schengen ? 'Schengen' : 'No-Schengen'}
          </span>
        </div>
        <div style="font-size:11px;color:#475569;margin-bottom:6px">
          ${fmtShortDate(d.arrivalDate)} → ${fmtShortDate(d.checkoutDate)} · <strong>${d.nights} noches</strong><br>
          Modalidad: ${d.mode}<br>
          Presupuesto estadía: <strong>${fmtMoney(d.totalWithExcursions)}</strong>
          ${hasMilestone ? `<br><span style="color:#b45309;font-weight:700">📌 ${fm.label || "Hito fijo"} (${fmtShortDate(fm.date)})</span>` : ""}
        </div>
        <button onclick="openDestinationModal('${d.id}')" style="width:100%;padding:6px 10px;border-radius:8px;background:#4f46e5;color:#fff;font-size:11px;font-weight:700;border:none;cursor:pointer">
          Abrir ficha y editar →
        </button>
      </div>
    `;

    const marker = L.marker([d.lat, d.lng], { icon }).bindPopup(popupHtml);
    marker.addTo(mapMarkersLayer);
    markerByDestId[d.id] = marker;
  });

  if (shouldFitBounds) {
    fitMapToVisibleRoute();
  }
  if (selectedMapDate) {
    focusMapByDate(selectedMapDate, false);
  }
}

function fitMapToVisibleRoute() {
  initDestinationsMap();
  if (!destinationsMap || typeof MODEL === "undefined" || !MODEL) return;

  selectedMapDate = "";
  const sel = document.getElementById("map-day-selector");
  if (sel) sel.value = "";
  if (mapHighlightLayer) mapHighlightLayer.clearLayers();
  const banner = document.getElementById("map-active-banner");
  if (banner) banner.classList.add("hidden");

  if (MODEL.isEmpty || MODEL.computedDestinations.length === 0) {
    destinationsMap.setView([20, 0], 2);
    return;
  }

  const visibleCoords = MODEL.computedDestinations
    .filter(d => {
      const zOk = destFilters.zone === "all" || (destFilters.zone === "Schengen" ? d.schengen : !d.schengen);
      const mOk = destFilters.mode === "all" || d.modeCategory === destFilters.mode;
      return zOk && mOk && Number.isFinite(d.lat) && Number.isFinite(d.lng);
    })
    .map(d => [d.lat, d.lng]);

  const coords = visibleCoords.length
    ? visibleCoords
    : MODEL.computedDestinations.filter(d => Number.isFinite(d.lat) && Number.isFinite(d.lng)).map(d => [d.lat, d.lng]);

  if (coords.length > 1) {
    destinationsMap.fitBounds(L.latLngBounds(coords), { padding: [36, 36], maxZoom: 7 });
  } else if (coords.length === 1) {
    destinationsMap.setView(coords[0], 6);
  } else {
    destinationsMap.setView([20, 0], 2);
  }
}

function focusMapByDate(iso, animate = true) {
  initDestinationsMap();
  if (!destinationsMap || typeof MODEL === "undefined" || !MODEL) return;

  selectedMapDate = iso || "";
  if (mapHighlightLayer) mapHighlightLayer.clearLayers();
  const banner = document.getElementById("map-active-banner");

  if (!iso) {
    fitMapToVisibleRoute();
    return;
  }

  const ev = MODEL.dailyCalendarEvents.find(d => d.iso === iso);
  if (!ev) return;

  const d = ev.stayDest;
  if (Number.isFinite(d.lat) && Number.isFinite(d.lng)) {
    L.circleMarker([d.lat, d.lng], {
      radius: 20,
      color: "#4f46e5",
      fillColor: "#6366f1",
      fillOpacity: 0.22,
      weight: 2
    }).addTo(mapHighlightLayer);

    if (animate) {
      destinationsMap.flyTo([d.lat, d.lng], 6, { duration: 0.7 });
    }
    const mk = markerByDestId[d.id];
    if (mk) mk.openPopup();
  }

  if (banner) {
    banner.innerHTML = `
      <div class="flex items-center justify-between gap-3">
        <div>
          <span class="text-[10px] uppercase tracking-wider text-indigo-300 font-bold block">Etapa #${d.order} · ${fmtShortDate(d.arrivalDate)} al ${fmtShortDate(d.checkoutDate)}</span>
          <strong class="text-sm text-white">${d.flag || "📍"} ${d.city}, ${d.country} (${d.nights} noches)</strong>
          <span class="block text-[11px] text-slate-300 mt-0.5">${d.mode} · Estadía: ${fmtMoney(d.totalWithExcursions)}</span>
        </div>
        <button onclick="openDestinationModal('${d.id}')" class="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold shrink-0">Ficha</button>
      </div>
    `;
    banner.classList.remove("hidden");
  }
}

// Auto-refresco al abrir la pestaña Destinos o al agregar/editar paradas
function setupRouteMapObservers() {
  const destSection = document.getElementById("view-destinations");
  if (destSection) {
    new MutationObserver(() => {
      if (!destSection.classList.contains("hidden")) {
        setTimeout(() => updateDestinationsMap(true), 60);
      }
    }).observe(destSection, { attributes: true, attributeFilter: ["class"] });
  }

  if (typeof window.renderDestinationsGrid === "function" && !window.renderDestinationsGrid.__mapWrapped) {
    const orig = window.renderDestinationsGrid;
    const wrapped = function () {
      const res = orig.apply(this, arguments);
      setTimeout(() => updateDestinationsMap(true), 50);
      return res;
    };
    wrapped.__mapWrapped = true;
    window.renderDestinationsGrid = wrapped;
  }
}

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", setupRouteMapObservers);
} else {
  setupRouteMapObservers();
}
