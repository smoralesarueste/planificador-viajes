// js/city-resolver.js — Resolución dinámica de ciudades, fotos, POIs y distancias
(function () {
  var CACHE_KEY = "viaje_app_city_resolver_v1";

  var SCHENGEN_CODES = {
    AT: true, BE: true, BG: true, HR: true, CZ: true, DK: true, EE: true,
    FI: true, FR: true, DE: true, GR: true, HU: true, IS: true, IT: true,
    LV: true, LI: true, LT: true, LU: true, MT: true, NL: true, NO: true,
    PL: true, PT: true, RO: true, SK: true, SI: true, ES: true, SE: true, CH: true
  };

  function loadCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}"); } catch (e) { return {}; }
  }

  function saveCache(obj) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(obj)); } catch (e) {}
  }

  function countryCodeToFlag(cc) {
    if (!cc || cc.length !== 2) return "🌍";
    var up = cc.toUpperCase();
    return String.fromCodePoint(127397 + up.charCodeAt(0), 127397 + up.charCodeAt(1));
  }

  // 1. Buscar ciudades en vivo (Open-Meteo Geocoding API, sin API key)
  async function searchCitiesOnline(query) {
    var q = (query || "").trim();
    if (q.length < 2) return [];
    var url = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(q) + "&count=6&language=es&format=json";
    var resp = await fetch(url);
    if (!resp.ok) throw new Error("Error consultando geocodificador (" + resp.status + ")");
    var data = await resp.json();
    var list = Array.isArray(data.results) ? data.results : [];
    return list.map(function (r) {
      var cc = (r.country_code || "").toUpperCase();
      return {
        geoId: r.id,
        city: r.name,
        region: r.admin1 || "",
        country: r.country || cc || "Sin país",
        countryCode: cc,
        flag: countryCodeToFlag(cc),
        schengen: !!SCHENGEN_CODES[cc],
        lat: Number(r.latitude),
        lng: Number(r.longitude),
        population: r.population || 0
      };
    });
  }

  // 2. Obtener resumen, fotos y puntos de interés cercanos desde Wikipedia (ES -> fallback EN)
  async function fetchWikiPoisAndPhotos(city, country, lat, lng) {
    var cKey = "poi_" + city.toLowerCase() + "_" + lat.toFixed(2) + "_" + lng.toFixed(2);
    var cache = loadCache();
    if (cache[cKey]) return cache[cKey];

    async function queryWikiLang(lang, radiusMeters) {
      var endpoint = "https://" + lang + ".wikipedia.org/w/api.php?action=query" +
        "&generator=geosearch&ggscoord=" + lat + "|" + lng +
        "&ggsradius=" + radiusMeters + "&ggslimit=14" +
        "&prop=coordinates|pageimages|extracts&exintro=1&explaintext=1&exsentences=2" +
        "&piprop=thumbnail&pithumbsize=800&format=json&origin=*";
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

    // Combinar fotos únicas para la galería (hasta 3)
    var photos = [];
    if (summary.photo) photos.push({ caption: city + ", " + country, url: summary.photo });
    cityPois.concat(nearPois).forEach(function (p) {
      if (photos.length < 3 && p.photo && !photos.some(function (x) { return x.url === p.photo; })) {
        photos.push({ caption: p.name, url: p.photo });
      }
    });

    var result = {
      summary: summary.extract,
      photos: photos,
      pois: cityPois.slice(0, 8)
    };
    cache[cKey] = result;
    saveCache(cache);
    return result;
  }

  // 3. Calcular distancia Haversine (km) y sugerir medio de traslado entre 2 destinos
  function haversineKm(lat1, lng1, lat2, lng2) {
    if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return null;
    var R = 6371;
    var dLat = (lat2 - lat1) * Math.PI / 180;
    var dLng = (lng2 - lng1) * Math.PI / 180;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  function suggestTransferMeta(originDest, targetDest, travelersCount) {
    var pax = Math.max(1, Number(travelersCount) || 2);
    var km = (originDest && targetDest) ? haversineKm(originDest.lat, originDest.lng, targetDest.lat, targetDest.lng) : null;
    if (km === null) {
      return { transportMode: "Por definir", duration: "Revisar", cost: 60 * pax, notes: "Traslado estimado." };
    }
    if (km <= 180) {
      var hrs = Math.max(1, Math.round(km / 75));
      return { transportMode: "Bus / Tren regional", duration: "~" + hrs + "h (" + km + " km)", cost: 25 * pax, notes: "Distancia corta (" + km + " km)." };
    }
    if (km <= 500) {
      var hrs2 = Math.max(2, Math.round(km / 100));
      return { transportMode: "Tren / Bus interurbano", duration: "~" + hrs2 + "h (" + km + " km)", cost: 45 * pax, notes: "Tramo medio (" + km + " km)." };
    }
    var flHrs = Math.max(1, Math.round(km / 750) + 1);
    return { transportMode: "Vuelo", duration: "~" + flHrs + "h vuelo (" + km + " km)", cost: 130 * pax, notes: "Trayecto largo (" + km + " km); considerar equipaje." };
  }

  window.CityResolver = {
    searchCitiesOnline: searchCitiesOnline,
    fetchWikiPoisAndPhotos: fetchWikiPoisAndPhotos,
    suggestTransferMeta: suggestTransferMeta,
    countryCodeToFlag: countryCodeToFlag
  };
})();
