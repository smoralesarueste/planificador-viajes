// js/airbnb.js — Airbnb Universal (Cualquier ciudad, viajeros y moneda dinámicos + Pines corregidos)
(function () {
  var RAPIDAPI_HOST = "airbnb-live-api.p.rapidapi.com";
  var RAPIDAPI_KEY = "423302c1cemsh7902ad303ebe2c3p1add56jsn319cfe5e6664";
  var CACHE_KEY = "viaje_builder_airbnb_cache_v1";

  var hookedCityMap = null;
  var airbnbMapLayer = null;
  var airbnbMarkers = [];
  var useNearFuture = false;

  if (typeof L !== "undefined" && L.Map && typeof L.Map.addInitHook === "function") {
    L.Map.addInitHook(function () {
      var el = this.getContainer ? this.getContainer() : null;
      if (el && el.id === "city-modal-leaflet-map") hookedCityMap = this;
    });
  }

  function getCityMap() {
    if (typeof window.getActiveCityMap === "function" && window.getActiveCityMap()) {
      return window.getActiveCityMap();
    }
    return hookedCityMap;
  }

  function loadCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}"); } catch (e) { return {}; }
  }

  function saveCache(obj) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(obj)); } catch (e) {}
  }

  function getNearFutureDates(nights) {
    var d1 = new Date();
    d1.setDate(d1.getDate() + 30);
    var d2 = new Date(d1.getTime());
    d2.setDate(d2.getDate() + Math.max(1, nights));
    return { checkin: d1.toISOString().slice(0, 10), checkout: d2.toISOString().slice(0, 10) };
  }

  function cleanSlugPart(str) {
    return String(str || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, "-");
  }

  function getPricingAndDates(dest, nearFuture) {
    var pax = Math.max(1, Number(STATE && STATE.meta && STATE.meta.travelers) || 2);
    var currency = (STATE && STATE.meta && STATE.meta.currency) || "USD";
    var nights = Math.max(1, Number(dest.nights) || 1);
    var baseAloj = Math.max(0, Number(dest.budget && dest.budget.aloj) || 0);
    var baseNightly = Math.round(baseAloj / nights);
    var totalPlus20 = Math.ceil(baseAloj + (baseAloj / 5));
    var maxNightly = baseAloj > 0 ? Math.ceil((baseAloj + (baseAloj / 5)) / nights) : 0;

    var checkin = dest.arrivalDate;
    var checkout = dest.checkoutDate;
    if (nearFuture) {
      var nf = getNearFutureDates(nights);
      checkin = nf.checkin;
      checkout = nf.checkout;
    }

    var slug = cleanSlugPart(dest.city) + (dest.country ? "--" + cleanSlugPart(dest.country) : "");
    var query = dest.city + (dest.country ? ", " + dest.country : "");

    return {
      pax: pax,
      currency: currency,
      nights: nights,
      baseAloj: baseAloj,
      baseNightly: baseNightly,
      maxNightly: maxNightly,
      maxTotal: totalPlus20,
      checkin: checkin,
      checkout: checkout,
      place: { slug: slug, query: query },
      isRemote: dest.modeCategory === "Trabajo remoto"
    };
  }

  function buildAirbnbUrl(dest, nearFuture) {
    var info = getPricingAndDates(dest, nearFuture);
    var params = new URLSearchParams();
    params.set("checkin", info.checkin);
    params.set("checkout", info.checkout);
    params.set("adults", String(info.pax));
    params.set("currency", info.currency);
    params.append("room_types[]", "Entire home/apt");
    if (info.maxNightly > 0) params.set("price_max", String(info.maxNightly));
    if (info.isRemote) {
      params.append("amenities[]", "4");
      params.append("amenities[]", "47");
    }
    return "https://www.airbnb.com/s/" + encodeURIComponent(info.place.slug) + "/homes?" + params.toString();
  }

  function enhanceDestinationCards() {
    var grid = document.getElementById("destinations-grid");
    if (!grid || typeof MODEL === "undefined" || !MODEL || !Array.isArray(MODEL.computedDestinations)) return;

    var cards = grid.querySelectorAll("article");
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        var onclickAttr = card.getAttribute("onclick") || "";
        var m = onclickAttr.match(/['"]([^'"]+)['"]/);
        var destId = m ? m[1] : null;
        var dest = destId ? MODEL.computedDestinations.find(function (d) { return d.id === destId; }) : null;
        if (!dest) return;

        var info = getPricingAndDates(dest, false);
        var url = buildAirbnbUrl(dest, false);

        var bar = card.querySelector(".airbnb-card-action-bar");
        if (!bar) {
          bar = document.createElement("div");
          bar.className = "airbnb-card-action-bar mt-3 pt-2.5 border-t border-rose-100 flex items-center justify-between gap-2";
          var footer = card.lastElementChild;
          if (footer) card.insertBefore(bar, footer);
          else card.appendChild(bar);
        }

        bar.innerHTML =
          '<a href="' + url + '" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" ' +
          'class="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-600 text-[11px] font-bold transition">' +
          '<span>🏠 Buscar Airbnb</span>' + (info.maxNightly > 0 ? '<span class="opacity-80 font-semibold">· máx ' + fmtMoney(info.maxNightly) + '/n</span>' : '') + '</a>' +
          '<button type="button" class="airbnb-card-map-btn px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-900 text-slate-700 hover:text-white text-[11px] font-semibold transition shrink-0">📍 En mapa</button>';

        var mapBtn = bar.querySelector(".airbnb-card-map-btn");
        if (mapBtn) {
          mapBtn.onclick = function (e) {
            e.stopPropagation();
            if (typeof openDestinationModal === "function") {
              openDestinationModal(dest.id);
              setTimeout(function () {
                var panel = document.getElementById("airbnb-modal-explorer");
                if (panel) panel.scrollIntoView({ behavior: "smooth", block: "center" });
              }, 240);
            }
          };
        }
      })(cards[i]);
    }
  }

  function clearAirbnbPins() {
    var map = getCityMap();
    if (map && airbnbMapLayer) {
      try { map.removeLayer(airbnbMapLayer); } catch (e) {}
    }
    airbnbMapLayer = null;
    airbnbMarkers = [];
  }

  function extractArrayFromResponse(obj, depth) {
    if (!obj) return [];
    if (Array.isArray(obj)) return obj;
    if (typeof obj !== "object" || (depth || 0) > 3) return [];
    var priorityKeys = ["listings", "stays", "results", "properties", "homes", "items", "data"];
    for (var k = 0; k < priorityKeys.length; k++) {
      var val = obj[priorityKeys[k]];
      if (Array.isArray(val) && val.length > 0) return val;
    }
    var allKeys = Object.keys(obj);
    for (var i = 0; i < allKeys.length; i++) {
      var v = obj[allKeys[i]];
      if (Array.isArray(v) && v.length > 0 && typeof v[0] === "object") return v;
    }
    for (var j = 0; j < allKeys.length; j++) {
      var sub = obj[allKeys[j]];
      if (sub && typeof sub === "object" && !Array.isArray(sub)) {
        var found = extractArrayFromResponse(sub, (depth || 0) + 1);
        if (found.length > 0) return found;
      }
    }
    return [];
  }

  function normalizeListings(raw, dest, info) {
    var arr = extractArrayFromResponse(raw, 0);
    if (!arr.length) return [];

    return arr.slice(0, 20).map(function (it, idx) {
      var coordsObj = it.coordinates || it.location || {};
      var lat = Number(it.latitude != null ? it.latitude : (it.lat != null ? it.lat : (coordsObj.lat != null ? coordsObj.lat : coordsObj.latitude)));
      var lng = Number(it.longitude != null ? it.longitude : (it.lng != null ? it.lng : (it.lon != null ? it.lon : (coordsObj.lng != null ? coordsObj.lng : coordsObj.longitude))));
      var pNight = Number(it.price_per_night || it.nightly_price || it.pricePerNight || it.price || 0);
      var pTotal = Number(it.price_total || it.total_price || 0);
      if (!pTotal && pNight > 0) pTotal = Math.round(pNight / (1 / info.nights));
      var rating = it.rating || it.review_score || it.avg_rating || null;
      var reviews = it.review_count || it.reviews_count || it.reviews || null;
      var roomId = it.provider_property_id || it.room_id || it.id || null;
      var link = it.url || it.link || it.booking_url || (roomId ? "https://www.airbnb.com/rooms/" + roomId : buildAirbnbUrl(dest, false));
      var pic = it.image || it.image_url || it.thumbnail || (Array.isArray(it.images) && it.images[0]) || null;

      return {
        idx: idx + 1,
        title: it.name || it.title || ("Alojamiento en " + dest.city + " #" + (idx + 1)),
        lat: Number.isFinite(lat) ? lat : null,
        lng: Number.isFinite(lng) ? lng : null,
        pricePerNight: Number.isFinite(pNight) && pNight > 0 ? Math.round(pNight) : null,
        priceTotal: Number.isFinite(pTotal) && pTotal > 0 ? Math.round(pTotal) : null,
        rating: rating ? Number(rating).toFixed(2).replace(/\.00$/, "") : null,
        reviews: reviews ? Number(reviews) : null,
        beds: it.beds || null,
        bedrooms: it.bedrooms || null,
        url: link,
        photo: pic
      };
    });
  }

  function renderPinsOnMap(items, dest, info) {
    var map = getCityMap();
    if (!map || typeof L === "undefined") return;

    clearAirbnbPins();
    airbnbMapLayer = L.layerGroup().addTo(map);
    var coords = [];

    items.forEach(function (item) {
      if (typeof item.lat !== "number" || typeof item.lng !== "number") return;
      var withinBase = info.baseAloj <= 0 || (item.priceTotal ? item.priceTotal <= info.baseAloj : (item.pricePerNight ? item.pricePerNight <= info.baseNightly : true));
      var withinMargin = info.maxTotal <= 0 || (item.priceTotal ? item.priceTotal <= info.maxTotal : (item.pricePerNight ? item.pricePerNight <= info.maxNightly : true));
      var bg = withinBase ? "#e11d48" : (withinMargin ? "#d97706" : "#64748b");
      var lbl = item.pricePerNight ? fmtMoney(item.pricePerNight) : "Airbnb";

      var icon = L.divIcon({
        className: "airbnb-price-pin",
        html: '<div style="display:inline-flex;align-items:center;gap:4px;width:max-content;background:' + bg + ';color:#fff;font-weight:800;font-size:11px;line-height:1;padding:5px 9px;border-radius:999px;border:2px solid #fff;box-shadow:0 4px 12px rgba(15,23,42,0.32);white-space:nowrap;transform:translate(-50%,-50%);"><span>🏠</span><span>' + lbl + '</span></div>',
        iconSize: null,
        iconAnchor: [0, 0],
        popupAnchor: [0, -16]
      });

      var meta = [];
      if (item.rating) meta.push("⭐ " + item.rating + (item.reviews ? " (" + item.reviews + ")" : ""));
      if (item.bedrooms) meta.push(item.bedrooms + " hab.");

      var pop =
        '<div style="min-width:205px;max-width:245px">' +
        (item.photo ? '<img src="' + item.photo + '" alt="" style="width:100%;height:100px;object-fit:cover;border-radius:8px;margin-bottom:6px;" />' : '') +
        '<div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:3px">' +
        '<span style="font-size:10px;font-weight:800;padding:1px 6px;border-radius:999px;background:#fff1f2;color:#be123c;">Airbnb #' + item.idx + '</span>' +
        '<span style="font-size:10.5px;color:#475569;font-weight:700">' + meta.join(" · ") + '</span></div>' +
        '<strong style="font-size:12px;color:#0f172a;display:block;margin-bottom:4px;line-height:1.3">' + item.title + '</strong>' +
        '<div style="font-size:11px;color:#334155;margin-bottom:7px">' +
        (item.pricePerNight ? '<strong>' + fmtMoney(item.pricePerNight) + '</strong> / noche' : '') +
        (item.priceTotal ? ' · Total: <strong>' + fmtMoney(item.priceTotal) + '</strong>' : '') + '</div>' +
        '<a href="' + item.url + '" target="_blank" rel="noopener noreferrer" style="display:block;text-align:center;padding:6px 10px;border-radius:8px;background:#e11d48;color:#fff;font-size:11px;font-weight:700;text-decoration:none;">Ver en Airbnb ↗</a></div>';

      var mk = L.marker([item.lat, item.lng], { icon: icon, zIndexOffset: 500 }).addTo(airbnbMapLayer).bindPopup(pop);
      airbnbMarkers.push({ idx: item.idx, marker: mk, lat: item.lat, lng: item.lng });
      coords.push([item.lat, item.lng]);
    });

    if (coords.length) map.fitBounds(L.latLngBounds(coords), { padding: [36, 36], maxZoom: 14 });
  }

  function renderResultsList(items, dest, info, fromCache) {
    var statusEl = document.getElementById("airbnb-live-status");
    var gridEl = document.getElementById("airbnb-live-results-grid");
    var mapped = items.filter(function (x) { return typeof x.lat === "number" && typeof x.lng === "number"; }).length;

    if (statusEl) {
      statusEl.innerHTML =
        '<div class="flex flex-wrap items-center justify-between gap-2">' +
        '<span class="text-emerald-800 font-semibold">✓ ' + items.length + ' alternativas (' + mapped + ' en el mapa) ' +
        (fromCache ? '<span class="text-slate-400 font-normal">· desde caché</span>' : '<span class="text-rose-600 font-normal">· en vivo</span>') + '</span>' +
        '<button type="button" id="airbnb-refresh-btn" class="text-[11px] font-semibold text-indigo-700 hover:underline">↻ Actualizar</button></div>';
      var rBtn = document.getElementById("airbnb-refresh-btn");
      if (rBtn) rBtn.onclick = function () { fetchLiveAirbnbs(dest, true); };
    }

    if (!gridEl) return;
    gridEl.innerHTML = items.map(function (item) {
      var withinBase = info.baseAloj <= 0 || (item.priceTotal ? item.priceTotal <= info.baseAloj : true);
      return (
        '<div data-airbnb-idx="' + item.idx + '" class="airbnb-res-card p-3 rounded-xl bg-white border ' +
        (withinBase ? 'border-slate-200 hover:border-rose-300' : 'border-amber-200 bg-amber-50/20') +
        ' shadow-sm transition flex flex-col justify-between gap-2 cursor-pointer">' +
        '<div class="flex items-start gap-2.5">' +
        (item.photo ? '<img src="' + item.photo + '" alt="" class="w-16 h-16 rounded-lg object-cover shrink-0 bg-slate-100" />' : '<div class="w-16 h-16 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center font-bold text-lg shrink-0">🏠</div>') +
        '<div class="min-w-0 flex-1">' +
        '<div class="flex items-center justify-between gap-1">' +
        '<span class="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700">#' + item.idx + '</span>' +
        (item.rating ? '<span class="text-[11px] font-bold text-slate-700">⭐ ' + item.rating + '</span>' : '') +
        '</div>' +
        '<h5 class="text-xs font-bold text-slate-900 line-clamp-2 mt-1 leading-snug">' + item.title + '</h5></div></div>' +
        '<div class="pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5 text-xs">' +
        '<div>' +
        (item.pricePerNight ? '<strong class="text-slate-900">' + fmtMoney(item.pricePerNight) + '</strong><span class="text-[10px] text-slate-500">/n</span>' : '') +
        (item.priceTotal ? '<span class="text-[11px] font-semibold text-emerald-700 block">Total: ' + fmtMoney(item.priceTotal) + '</span>' : '') +
        '</div>' +
        '<div class="flex items-center gap-1">' +
        (item.priceTotal ? '<button type="button" data-adopt-price="' + item.priceTotal + '" class="adopt-aloj-btn px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[10px] font-bold transition" title="Usar este total como presupuesto de alojamiento">Usar $</button>' : '') +
        '<a href="' + item.url + '" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" class="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold">Abrir ↗</a>' +
        '</div></div></div>'
      );
    }).join("");

    var adoptBtns = gridEl.querySelectorAll(".adopt-aloj-btn");
    for (var a = 0; a < adoptBtns.length; a++) {
      adoptBtns[a].onclick = function (e) {
        e.stopPropagation();
        var newTotal = Number(this.getAttribute("data-adopt-price"));
        if (newTotal > 0 && typeof updateDestinationBudget === "function") {
          updateDestinationBudget(dest.id, "aloj", newTotal);
        }
      };
    }

    var cardEls = gridEl.querySelectorAll(".airbnb-res-card");
    for (var j = 0; j < cardEls.length; j++) {
      cardEls[j].onclick = function () {
        var idx = Number(this.getAttribute("data-airbnb-idx"));
        var found = airbnbMarkers.find(function (m) { return m.idx === idx; });
        var map = getCityMap();
        if (found && map) {
          var mapEl = document.getElementById("city-modal-leaflet-map");
          if (mapEl) mapEl.scrollIntoView({ behavior: "smooth", block: "center" });
          map.flyTo([found.lat, found.lng], 15, { duration: 0.6 });
          found.marker.openPopup();
        }
      };
    }
  }

  async function callSearchApi(payload) {
    var resp = await fetch("https://" + RAPIDAPI_HOST + "/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-rapidapi-host": RAPIDAPI_HOST,
        "x-rapidapi-key": RAPIDAPI_KEY
      },
      body: JSON.stringify(payload)
    });
    if (resp.status === 401 || resp.status === 403) throw new Error("Verifica la suscripción BASIC en RapidAPI.");
    if (resp.status === 429) throw new Error("Límite mensual gratuito alcanzado en RapidAPI.");
    if (!resp.ok) throw new Error("Error HTTP " + resp.status + " desde RapidAPI.");
    return await resp.json();
  }

  async function fetchLiveAirbnbs(dest, forceRefresh) {
    var info = getPricingAndDates(dest, useNearFuture);
    var cKey = dest.id + "_" + info.checkin + "_" + info.checkout + "_" + info.maxNightly + "_" + info.currency + "_" + info.pax;
    var cache = loadCache();
    var statusEl = document.getElementById("airbnb-live-status");
    var gridEl = document.getElementById("airbnb-live-results-grid");
    var clearBtn = document.getElementById("airbnb-clear-pins-btn");

    if (!forceRefresh && cache[cKey] && Array.isArray(cache[cKey].items) && cache[cKey].items.length > 0) {
      renderPinsOnMap(cache[cKey].items, dest, info);
      renderResultsList(cache[cKey].items, dest, info, true);
      if (clearBtn) clearBtn.classList.remove("hidden");
      return;
    }

    if (statusEl) {
      statusEl.innerHTML = '<span class="inline-flex items-center gap-1.5 text-rose-700 font-semibold"><span class="w-2 h-2 rounded-full bg-rose-600 animate-ping"></span> Buscando en ' + info.place.query + ' (' + info.checkin + ' → ' + info.checkout + ')...</span>';
    }
    if (gridEl) gridEl.innerHTML = "";

    try {
      var reqPayload = {
        destination: info.place.query,
        checkin_date: info.checkin,
        checkout_date: info.checkout,
        adults: info.pax,
        currency: info.currency,
        room_types: ["Entire home/apt"]
      };
      if (info.maxNightly > 0) reqPayload.price_max = info.maxNightly;

      var data = await callSearchApi(reqPayload);
      var items = normalizeListings(data, dest, info);

      if (!items.length && info.maxNightly > 0) {
        data = await callSearchApi({
          destination: info.place.query,
          checkin_date: info.checkin,
          checkout_date: info.checkout,
          adults: info.pax,
          currency: info.currency
        });
        items = normalizeListings(data, dest, info);
      }

      if (!items.length) {
        if (statusEl) {
          statusEl.innerHTML = '<span class="text-amber-800 font-medium">⚠️ 0 alojamientos devueltos para esas fechas. Activa el check <strong>"Cotizar en próximos 30 días"</strong> arriba para ver precios de referencia.</span>';
        }
        return;
      }

      cache[cKey] = { savedAt: new Date().toISOString(), items: items };
      saveCache(cache);
      renderPinsOnMap(items, dest, info);
      renderResultsList(items, dest, info, false);
      if (clearBtn) clearBtn.classList.remove("hidden");
    } catch (err) {
      if (statusEl) statusEl.innerHTML = '<span class="text-rose-700 font-semibold">❌ ' + err.message + '</span>';
    }
  }

  function injectModalExplorer() {
    var modal = document.getElementById("destination-modal");
    var modalContent = document.getElementById("modal-content");
    if (!modal || modal.classList.contains("hidden")) {
      clearAirbnbPins();
      return;
    }
    if (!modalContent || !modalContent.firstElementChild) return;
    if (typeof MODEL === "undefined" || !MODEL || typeof openModalDestId === "undefined" || !openModalDestId) return;

    var dest = MODEL.computedDestinations.find(function (d) { return d.id === openModalDestId; });
    if (!dest) return;

    var old = document.getElementById("airbnb-modal-explorer");
    if (old) old.remove();

    var wrapper = modalContent.firstElementChild;
    var anchor = wrapper.querySelector(".city-poi-map-section") || wrapper.querySelector(".city-modal-gallery") || wrapper.firstElementChild;
    if (!anchor) return;

    var info = getPricingAndDates(dest, useNearFuture);
    var nfDates = getNearFutureDates(info.nights);
    var directUrl = buildAirbnbUrl(dest, useNearFuture);

    var sec = document.createElement("div");
    sec.id = "airbnb-modal-explorer";
    sec.className = "p-4 rounded-2xl bg-gradient-to-br from-rose-50/70 via-white to-amber-50/40 border border-rose-200/80 space-y-3 text-xs";

    sec.innerHTML =
      '<div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">' +
      '<div class="space-y-1">' +
      '<div class="flex flex-wrap items-center gap-2">' +
      '<span class="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold uppercase tracking-wider">Airbnb Inteligente</span>' +
      '<h4 class="text-sm font-extrabold text-slate-900">Alojamientos en ' + dest.city + ' (' + info.nights + 'n · ' + info.pax + ' viajero(s))</h4></div>' +
      '<p class="text-[11px] text-slate-600">Plan base: <strong>' + fmtMoney(info.baseAloj) + '</strong> (' + fmtMoney(info.baseNightly) + '/n) · ' +
      'Tope (+20%): <strong class="text-rose-700">' + fmtMoney(info.maxNightly) + '/noche</strong>' +
      (info.isRemote ? ' · <span class="text-indigo-700 font-semibold">Wi-Fi + Escritorio activo</span>' : '') + '</p></div>' +
      '<div class="flex flex-wrap items-center gap-2 shrink-0">' +
      '<a href="' + directUrl + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 font-bold shadow-sm transition">🔗 Abrir en Airbnb.com</a>' +
      '<button type="button" id="airbnb-fetch-live-btn" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-sm transition cursor-pointer">🗺️ Buscar 15–20 en el mapa</button>' +
      '<button type="button" id="airbnb-clear-pins-btn" class="hidden px-2.5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold transition">Limpiar pines</button>' +
      '</div></div>' +
      '<div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-rose-100 text-[11px] text-slate-500">' +
      '<label class="inline-flex items-center gap-1.5 cursor-pointer select-none">' +
      '<input type="checkbox" id="airbnb-near-future-chk" ' + (useNearFuture ? 'checked' : '') + ' class="accent-rose-600 rounded" />' +
      '<span>Cotizar mismas ' + info.nights + ' noches en próximos 30 días (<strong>' + nfDates.checkin + ' → ' + nfDates.checkout + '</strong>) si aún hay pocos calendarios abiertos</span></label>' +
      '<span class="text-[10px] text-slate-400">Bajo demanda</span></div>' +
      '<div id="airbnb-live-status" class="text-xs"></div>' +
      '<div id="airbnb-live-results-grid" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto custom-scrollbar"></div>';

    anchor.insertAdjacentElement("afterend", sec);

    sec.querySelector("#airbnb-fetch-live-btn").onclick = function () { fetchLiveAirbnbs(dest, false); };
    sec.querySelector("#airbnb-clear-pins-btn").onclick = function (e) {
      clearAirbnbPins();
      e.currentTarget.classList.add("hidden");
      document.getElementById("airbnb-live-results-grid").innerHTML = "";
      document.getElementById("airbnb-live-status").innerHTML = "";
    };
    sec.querySelector("#airbnb-near-future-chk").onchange = function (e) {
      useNearFuture = e.target.checked;
      injectModalExplorer();
    };
  }

  function bootstrapAirbnb() {
    if (typeof window.renderDestinationsGrid === "function" && !window.renderDestinationsGrid.__airbnbWrapped) {
      var origRenderGrid = window.renderDestinationsGrid;
      var wrappedGrid = function () {
        var res = origRenderGrid.apply(this, arguments);
        enhanceDestinationCards();
        return res;
      };
      wrappedGrid.__airbnbWrapped = true;
      window.renderDestinationsGrid = wrappedGrid;
    }

    if (typeof window.switchTab === "function" && !window.switchTab.__airbnbWrapped) {
      var origSwitchTab = window.switchTab;
      var wrappedSwitch = function () {
        var res = origSwitchTab.apply(this, arguments);
        setTimeout(enhanceDestinationCards, 30);
        return res;
      };
      wrappedSwitch.__airbnbWrapped = true;
      window.switchTab = wrappedSwitch;
    }

    var grid = document.getElementById("destinations-grid");
    if (grid) new MutationObserver(function () { enhanceDestinationCards(); }).observe(grid, { childList: true });

    var modalContent = document.getElementById("modal-content");
    if (modalContent) {
      new MutationObserver(function () { setTimeout(injectModalExplorer, 110); }).observe(modalContent, { childList: true });
    }

    var modal = document.getElementById("destination-modal");
    if (modal) {
      new MutationObserver(function () {
        if (modal.classList.contains("hidden")) clearAirbnbPins();
      }).observe(modal, { attributes: true, attributeFilter: ["class"] });
    }

    window.addEventListener("citymap:ready", function () { injectModalExplorer(); });
    enhanceDestinationCards();
    setTimeout(enhanceDestinationCards, 200);
  }

  window.addEventListener("DOMContentLoaded", bootstrapAirbnb);
  if (document.readyState !== "loading") bootstrapAirbnb();
})();
