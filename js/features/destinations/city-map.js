// js/city-map.js — Mini-mapa dinámico de atractivos por ciudad (100% universal, sin datos fijos)
(function () {
  var activeCityMap = null;
  var activeMarkers = [];

  function destroyActiveCityMap() {
    if (activeCityMap) {
      try { activeCityMap.remove(); } catch (e) {}
      activeCityMap = null;
    }
    window.getActiveCityMap = function () { return null; };
    activeMarkers = [];
  }

  // Resuelve coordenadas y POIs en vivo si el destino aún no los tenía guardados
  async function ensureCityGeoAndPois(dest) {
    if (!dest) return false;

    if ((!Number.isFinite(dest.lat) || !Number.isFinite(dest.lng)) && typeof window.CityResolver !== "undefined") {
      try {
        var geoList = await window.CityResolver.searchCitiesOnline(dest.city + " " + (dest.country || ""));
        if (geoList && geoList.length > 0) {
          dest.lat = geoList[0].lat;
          dest.lng = geoList[0].lng;
        }
      } catch (e) {}
    }

    if (!Number.isFinite(dest.lat) || !Number.isFinite(dest.lng)) return false;

    if ((!Array.isArray(dest.pois) || dest.pois.length === 0) && typeof window.CityResolver !== "undefined") {
      try {
        var wiki = await window.CityResolver.fetchWikiPoisAndPhotos(dest.city, dest.country || "", dest.lat, dest.lng);
        if (wiki && Array.isArray(wiki.pois)) {
          dest.pois = wiki.pois;
          if ((!Array.isArray(dest.photos) || !dest.photos.length) && Array.isArray(wiki.photos)) {
            dest.photos = wiki.photos;
          }
          if (typeof saveState === "function") saveState();
        }
      } catch (e) {}
    }
    return true;
  }

  async function injectCityMapInModal() {
    var modal = document.getElementById("destination-modal");
    var modalContent = document.getElementById("modal-content");

    if (!modal || modal.classList.contains("hidden")) {
      destroyActiveCityMap();
      return;
    }
    if (!modalContent || !modalContent.firstElementChild || typeof L === "undefined") return;
    if (typeof MODEL === "undefined" || !MODEL || typeof openModalDestId === "undefined" || !openModalDestId) return;

    // Si el modal se re-renderizó al editar un input, limpiar instancia previa huérfana
    if (activeCityMap && !document.body.contains(activeCityMap.getContainer())) {
      destroyActiveCityMap();
    }
    if (modalContent.querySelector(".city-poi-map-section")) return;

    var dest = MODEL.computedDestinations.find(function (d) { return d.id === openModalDestId; });
    if (!dest) return;

    var wrapper = modalContent.firstElementChild;
    var anchor = wrapper.querySelector(".city-modal-gallery") || wrapper.firstElementChild;
    if (!anchor) return;

    var section = document.createElement("div");
    section.className = "city-poi-map-section space-y-2.5";
    section.innerHTML =
      '<div class="flex flex-wrap items-center justify-between gap-2">' +
      '<div>' +
      '<h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Mapa de Atractivos y Alrededores en ' + dest.city + '</h4>' +
      '<p id="city-map-subtitle" class="text-[11px] text-slate-400">Cargando puntos de interés cercanos...</p>' +
      '</div>' +
      '<button type="button" id="city-map-reset-btn" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition">Encuadrar todos</button>' +
      '</div>' +
      '<div id="city-modal-leaflet-map" class="w-full h-64 sm:h-72 rounded-2xl border border-slate-200 overflow-hidden shadow-inner bg-slate-100 z-10"></div>' +
      '<div id="city-poi-pills-box" class="flex flex-wrap gap-1.5"></div>';

    anchor.insertAdjacentElement("afterend", section);

    var hasCoords = await ensureCityGeoAndPois(dest);
    // Verificar que el usuario siga con el mismo modal abierto tras la carga asíncrona
    if (!document.body.contains(section)) return;

    var subEl = section.querySelector("#city-map-subtitle");
    var mapEl = section.querySelector("#city-modal-leaflet-map");
    var pillsBox = section.querySelector("#city-poi-pills-box");

    if (!hasCoords || !mapEl) {
      if (subEl) subEl.textContent = "No se encontraron coordenadas para mostrar el mapa de esta ubicación.";
      if (mapEl) mapEl.classList.add("hidden");
      return;
    }

    destroyActiveCityMap();
    var map = L.map(mapEl, { scrollWheelZoom: false }).setView([dest.lat, dest.lng], 13);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=cb1_5hii_1_b03da1021cbc0e5d6fdef030", {
      attribution: "&copy; OpenStreetMap &copy; CARTO",
      subdomains: "abcd",
      maxZoom: 18
    }).addTo(map);


    activeCityMap = map;
    window.getActiveCityMap = function () { return activeCityMap; };

    var places = Array.isArray(dest.pois) ? dest.pois : [];
    var boundsCoords = [[dest.lat, dest.lng]];

    // Marcador central de referencia de la ciudad
    var centerIcon = L.divIcon({
      className: "",
      html: '<div style="width:28px;height:28px;border-radius:999px;background:#0f172a;color:#fff;font-size:13px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 4px 10px rgba(15,23,42,0.35);transform:translate(-14px,-14px);">★</div>',
      iconSize: null,
      iconAnchor: [0, 0],
      popupAnchor: [0, -14]
    });
    L.marker([dest.lat, dest.lng], { icon: centerIcon })
      .addTo(map)
      .bindPopup('<strong>' + (dest.flag || "📍") + ' Centro de ' + dest.city + '</strong><br><span style="font-size:11px;color:#64748b">' + (dest.country || "") + '</span>');

    places.forEach(function (poi, idx) {
      if (!Number.isFinite(poi.lat) || !Number.isFinite(poi.lng)) return;
      var isNear = poi.type === "alrededores";
      var bg = isNear ? "#059669" : "#4f46e5";

      var icon = L.divIcon({
        className: "",
        html: '<div style="width:24px;height:24px;border-radius:999px;background:' + bg + ';color:#fff;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 3px 8px rgba(15,23,42,0.3);transform:translate(-12px,-12px);">' + (idx + 1) + '</div>',
        iconSize: null,
        iconAnchor: [0, 0],
        popupAnchor: [0, -12]
      });

      var gmapsUrl = "https://www.google.com/maps/search/?api=1&query=" + poi.lat + "," + poi.lng;
      var popupHtml =
        '<div style="min-width:190px;max-width:235px">' +
        (poi.photo ? '<img src="' + poi.photo + '" alt="" style="width:100%;height:95px;object-fit:cover;border-radius:8px;margin-bottom:6px;" />' : '') +
        '<strong style="font-size:12px;color:#0f172a;display:block;margin-bottom:3px">' + (idx + 1) + '. ' + poi.name + '</strong>' +
        (poi.note ? '<p style="font-size:11px;color:#475569;margin:0 0 6px 0;line-height:1.35">' + poi.note.slice(0, 140) + (poi.note.length > 140 ? '…' : '') + '</p>' : '') +
        '<a href="' + gmapsUrl + '" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:700;color:#4f46e5;text-decoration:none;">Abrir en Google Maps ↗</a>' +
        '</div>';

      var mk = L.marker([poi.lat, poi.lng], { icon: icon }).addTo(map).bindPopup(popupHtml);
      activeMarkers.push({ poi: poi, marker: mk });
      boundsCoords.push([poi.lat, poi.lng]);
    });

    if (subEl) {
      subEl.textContent = places.length > 0
        ? (places.length + " puntos sugeridos desde Wikipedia · Haz clic en una etiqueta abajo para acercar")
        : ("Vista general de " + dest.city + " · Usa el buscador inferior para ver alojamientos en el mapa");
    }

    if (pillsBox && activeMarkers.length > 0) {
      pillsBox.innerHTML = activeMarkers.map(function (item, idx) {
        return '<button type="button" data-poi-idx="' + idx + '" class="city-poi-pill px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 text-[11px] font-semibold transition">' +
          (idx + 1) + '. ' + item.poi.name + '</button>';
      }).join("");

      var btns = pillsBox.querySelectorAll(".city-poi-pill");
      for (var b = 0; b < btns.length; b++) {
        btns[b].onclick = function (e) {
          e.stopPropagation();
          var i = Number(this.getAttribute("data-poi-idx"));
          var target = activeMarkers[i];
          if (!target || !activeCityMap) return;
          activeCityMap.flyTo([target.poi.lat, target.poi.lng], 15, { duration: 0.6 });
          target.marker.openPopup();
        };
      }
    }

    function fitAll() {
      if (!activeCityMap) return;
      if (boundsCoords.length > 1) {
        activeCityMap.fitBounds(L.latLngBounds(boundsCoords), { padding: [32, 32], maxZoom: 14 });
      } else {
        activeCityMap.setView([dest.lat, dest.lng], 13);
      }
    }

    var resetBtn = section.querySelector("#city-map-reset-btn");
    if (resetBtn) {
      resetBtn.onclick = function (e) {
        e.stopPropagation();
        map.closePopup();
        fitAll();
      };
    }

    setTimeout(function () {
      if (!activeCityMap) return;
      activeCityMap.invalidateSize();
      fitAll();
      window.dispatchEvent(new CustomEvent("citymap:ready", { detail: { destId: dest.id, map: activeCityMap, fitPois: fitAll } }));
    }, 85);
  }

  function initObservers() {
    var modal = document.getElementById("destination-modal");
    var modalContent = document.getElementById("modal-content");

    if (modalContent) {
      new MutationObserver(function () {
        setTimeout(injectCityMapInModal, 15);
      }).observe(modalContent, { childList: true });
    }

    if (modal) {
      new MutationObserver(function () {
        if (modal.classList.contains("hidden")) destroyActiveCityMap();
        else setTimeout(injectCityMapInModal, 25);
      }).observe(modal, { attributes: true, attributeFilter: ["class"] });
    }
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", initObservers);
  } else {
    initObservers();
  }
})();
