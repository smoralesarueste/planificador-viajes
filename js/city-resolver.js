// js/city-resolver.js - Geocodificacion, Wikipedia y Presupuesto con PriceIndex local
(function () {
  var cacheKey = "viajeAppCityResolverV4";

  var schengenCodes = {
    AT: true, BE: true, BG: true, HR: true, CZ: true, DK: true, EE: true,
    FI: true, FR: true, DE: true, GR: true, HU: true, IS: true, IT: true,
    LV: true, LI: true, LT: true, LU: true, MT: true, NL: true, NO: true,
    PL: true, PT: true, RO: true, SK: true, SI: true, ES: true, SE: true, CH: true
  };

  function mul(a, b) {
    if (a === 0 || b === 0) return 0;
    return a / (1 / b);
  }

  function loadCache() {
    try { return JSON.parse(localStorage.getItem(cacheKey) || "{}"); } catch (e) { return {}; }
  }
  function saveCache(obj) {
    try { localStorage.setItem(cacheKey, JSON.stringify(obj)); } catch (e) {}
  }

  function countryCodeToFlag(cc) {
    if (!cc || cc.length !== 2) return "🌍";
    var up = cc.toUpperCase();
    return String.fromCodePoint(127397 + up.charCodeAt(0), 127397 + up.charCodeAt(1));
  }

  function resolveCityPriceMultiplier(geo) {
    if (typeof window.PriceIndex !== "undefined") {
      return Promise.resolve(window.PriceIndex.lookup(geo.city, geo.countryCode, geo.country));
    }
    return Promise.resolve({ multiplier: 1.0, matchedBy: "default", label: "Estándar (1.00x)" });
  }

  async function fetchCurrencyRateFromUSD(currency) {
    var cur = (currency || "USD").toUpperCase();
    if (cur === "USD") return 1;
    var cache = loadCache();
    var key = "fxUsdTo" + cur;
    if (cache[key] && (Date.now() - cache[key].ts < 43200000)) return cache[key].rate;
    try {
      var resp = await fetch("https://open.er-api.com/v6/latest/USD");
      if (resp.ok) {
        var data = await resp.json();
        var r = data && data.rates && data.rates[cur];
        if (r > 0) {
          cache[key] = { rate: r, ts: Date.now() };
          saveCache(cache);
          return r;
        }
      }
    } catch (e) {}
    return cur === "EUR" ? 0.92 : (cur === "CLP" ? 950 : 1);
  }

  function getStayLengthAlojFactor(nights, modeCategory) {
    if (nights >= 25) return 0.56;
    if (nights >= 14) return 0.70;
    if (nights >= 7) return 0.84;
    if (modeCategory === "Trabajo remoto") return 0.78;
    return 1.0;
  }

  async function estimateSmartBudget(opts) {
    var nights = Math.max(1, Math.round(Number(opts.nights) || 1));
    var pax = Math.max(1, Math.round(Number(opts.pax) || 2));
    var mult = Number(opts.multiplier) || 1.0;
    var mode = opts.modeCategory || "Vacaciones";
    var currency = opts.currency || "USD";

    var fx = await fetchCurrencyRateFromUSD(currency);
    var roundStep = currency === "CLP" ? 1000 : 5;
    var niceRound = function (val) {
      return Math.max(0, mul(Math.round(mul(val, fx) / roundStep), roundStep));
    };

    var rooms = Math.ceil(pax / 2);
    var nightlyRoom = mul(135, mul(mult, getStayLengthAlojFactor(nights, mode)));
    var alojUSD = mul(nights, mul(rooms, nightlyRoom));

    var foodFactor = mode === "Trabajo remoto" ? 0.65 : (mode === "Híbrido" ? 0.82 : 1.0);
    var vidaUSD = mul(nights, mul(pax, mul(40, mul(mult, foodFactor))));

    var transpFactor = nights >= 20 ? 0.45 : (nights >= 7 ? 0.70 : 1.0);
    var transpUSD = mul(nights, mul(pax, mul(6, mul(mult, transpFactor))));

    var ocioFactor = mode === "Trabajo remoto" ? 0.45 : (mode === "Híbrido" ? 0.75 : 1.0);
    var ocioUSD = mul(nights, mul(pax, mul(18, mul(mult, ocioFactor))));

    return {
      aloj: niceRound(alojUSD),
      vida: niceRound(vidaUSD),
      transp: niceRound(transpUSD),
      ocio: niceRound(ocioUSD)
    };
  }

  function rescaleBudgetForNewNights(oldBudget, oldNights, newNights, modeCategory) {
    var prevN = Math.max(1, Number(oldNights) || 1);
    var nextN = Math.max(1, Number(newNights) || 1);
    var linearRatio = nextN / prevN;
    var alojRatio = mul(linearRatio, getStayLengthAlojFactor(nextN, modeCategory) / getStayLengthAlojFactor(prevN, modeCategory));

    return {
      aloj: Math.max(0, Math.round(mul(Number(oldBudget.aloj) || 0, alojRatio))),
      vida: Math.max(0, Math.round(mul(Number(oldBudget.vida) || 0, linearRatio))),
      transp: Math.max(0, Math.round(mul(Number(oldBudget.transp) || 0, linearRatio))),
      ocio: Math.max(0, Math.round(mul(Number(oldBudget.ocio) || 0, linearRatio)))
    };
  }

  async function searchCitiesOnline(query) {
    var q = (query || "").trim();
    if (q.length < 2) return [];
    var url = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(q) + "&count=6&language=es&format=json";
    var resp = await fetch(url);
    if (!resp.ok) throw new Error("Error consultando geocodificador (" + resp.status + ")");
    var data = await resp.json();
    var list = Array.isArray(data.results) ? data.results : [];
    var ccProp = "country" + String.fromCharCode(95) + "code";

    return list.map(function (r) {
      var cc = String(r[ccProp] || "").toUpperCase();
      var countryName = r.country || cc || "Sin país";
      var pInfo = typeof window.PriceIndex !== "undefined"
        ? window.PriceIndex.lookup(r.name, cc, countryName)
        : { multiplier: 1.0, label: "Estándar (1.00x)" };

      return {
        geoId: r.id,
        city: r.name,
        region: r.admin1 || "",
        country: countryName,
        countryCode: cc,
        flag: countryCodeToFlag(cc),
        schengen: !!schengenCodes[cc],
        lat: Number(r.latitude),
        lng: Number(r.longitude),
        population: r.population || 0,
        priceMultiplier: pInfo.multiplier,
        priceTierLabel: pInfo.label
      };
    });
  }

  async function fetchWikiPoisAndPhotos(city, country, lat, lng) {
    var cKey = "poi-" + city.toLowerCase() + "-" + lat.toFixed(2) + "-" + lng.toFixed(2);
    var cache = loadCache();
    if (cache[cKey]) return cache[cKey];
    var star = String.fromCharCode(42);

    async function queryWikiLang(lang, radiusMeters) {
      var endpoint = "https://" + lang + ".wikipedia.org/w/api.php?action=query" +
        "&generator=geosearch&ggscoord=" + lat + "|" + lng +
        "&ggsradius=" + radiusMeters + "&ggslimit=14" +
        "&prop=coordinates|pageimages|extracts&exintro=1&explaintext=1&exsentences=2" +
        "&piprop=thumbnail&pithumbsize=800&format=json&origin=" + star;
      var res = await fetch(endpoint);
      if (!res.ok) return [];
      var json = await res.json();
      var pages = json && json.query && json.query.pages ? Object.values(json.query.pages) : [];
      return pages
        .filter(function (p) { return p.coordinates && p.coordinates[0]; })
        .map(function (p) {
          return {
            name: p.title,
            lat: p.coordinates[0].lat,
            lng: p.coordinates[0].lon,
            note: p.extract || ("Punto de interés cerca de " + city),
            photo: p.thumbnail ? p.thumbnail.source : null,
            type: radiusMeters <= 6000 ? "ciudad" : "alrededores"
          };
        });
    }

    async function fetchCitySummary(lang) {
      try {
        var r = await fetch("https://" + lang + ".wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(city));
        if (!r.ok) return null;
        var d = await r.json();
        return {
          extract: d.extract || "",
          photo: d.thumbnail && d.thumbnail.source ? d.thumbnail.source.replace(/\/\d+px-/, "/960px-") : null
        };
      } catch (e) { return null; }
    }

    var summary = (await fetchCitySummary("es")) || (await fetchCitySummary("en")) || { extract: "", photo: null };
    var cityPois = await queryWikiLang("es", 5000);
    if (cityPois.length < 4) {
      var enPois = await queryWikiLang("en", 5000);
      cityPois = cityPois.concat(enPois).slice(0, 8);
    }
    var nearPois = await queryWikiLang("en", 10000);

    var photos = [];
    if (summary.photo) photos.push({ caption: city + ", " + country, url: summary.photo });
    cityPois.concat(nearPois).forEach(function (p) {
      if (photos.length < 3 && p.photo && !photos.some(function (x) { return x.url === p.photo; })) {
        photos.push({ caption: p.name, url: p.photo });
      }
    });

    var result = { summary: summary.extract, photos: photos, pois: cityPois.slice(0, 8) };
    cache[cKey] = result;
    saveCache(cache);
    return result;
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return null;
    var rad = Math.PI / 180;
    var dLat = mul(lat2 - lat1, rad);
    var dLng = mul(lng2 - lng1, rad);
    var sinLat = Math.sin(dLat / 2);
    var sinLng = Math.sin(dLng / 2);
    var cos1 = Math.cos(mul(lat1, rad));
    var cos2 = Math.cos(mul(lat2, rad));
    var a = mul(sinLat, sinLat) + mul(mul(cos1, cos2), mul(sinLng, sinLng));
    return Math.round(mul(12742, Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))));
  }

  function suggestTransferMeta(originDest, targetDest, travelersCount) {
    var pax = Math.max(1, Number(travelersCount) || 2);
    var km = (originDest && targetDest) ? haversineKm(originDest.lat, originDest.lng, targetDest.lat, targetDest.lng) : null;
    if (km === null) return { transportMode: "Por definir", duration: "Revisar", cost: mul(60, pax), notes: "Traslado estimado." };
    if (km <= 180) return { transportMode: "Bus / Tren regional", duration: "aprox. " + Math.max(1, Math.round(km / 75)) + "h (" + km + " km)", cost: mul(25, pax), notes: "Distancia corta (" + km + " km)." };
    if (km <= 500) return { transportMode: "Tren / Bus interurbano", duration: "aprox. " + Math.max(2, Math.round(km / 100)) + "h (" + km + " km)", cost: mul(45, pax), notes: "Tramo medio (" + km + " km)." };
    return { transportMode: "Vuelo", duration: "aprox. " + (Math.max(1, Math.round(km / 750)) + 1) + "h vuelo (" + km + " km)", cost: mul(130, pax), notes: "Trayecto largo (" + km + " km); considerar equipaje." };
  }

  window.CityResolver = {
    searchCitiesOnline: searchCitiesOnline,
    fetchWikiPoisAndPhotos: fetchWikiPoisAndPhotos,
    suggestTransferMeta: suggestTransferMeta,
    resolveCityPriceMultiplier: resolveCityPriceMultiplier,
    estimateSmartBudget: estimateSmartBudget,
    rescaleBudgetForNewNights: rescaleBudgetForNewNights,
    countryCodeToFlag: countryCodeToFlag
  };
})();
