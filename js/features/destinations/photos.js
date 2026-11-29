// js/photos.js — Galería visual 100% dinámica para cualquier destino del mundo (Sin datos fijos)
(function () {
  var PHOTO_CACHE_KEY = "viaje_builder_photos_cache_v1";

  function loadPhotoCache() {
    try { return JSON.parse(localStorage.getItem(PHOTO_CACHE_KEY) || "{}"); } catch (e) { return {}; }
  }

  function savePhotoCache(obj) {
    try { localStorage.setItem(PHOTO_CACHE_KEY, JSON.stringify(obj)); } catch (e) {}
  }

  async function fetchWikiSummaryPhoto(term, lang) {
    try {
      var res = await fetch("https://" + lang + ".wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(term));
      if (!res.ok) return null;
      var data = await res.json();
      var src = data && data.thumbnail && data.thumbnail.source;
      if (!src) return null;
      return {
        caption: data.title || term,
        url: src.replace(/\/\d+px-/, "/960px-"),
        fallbackUrl: src
      };
    } catch (e) {
      return null;
    }
  }

  // Obtiene las fotos del destino (desde dest.photos, CityResolver o Wikipedia como respaldo)
  async function getPhotosForDestination(dest) {
    if (!dest) return [];

    if (Array.isArray(dest.photos) && dest.photos.length > 0) {
      return dest.photos;
    }

    var cacheKey = (dest.city + "_" + (dest.country || "")).toLowerCase();
    var cache = loadPhotoCache();
    if (Array.isArray(cache[cacheKey]) && cache[cacheKey].length > 0) {
      dest.photos = cache[cacheKey];
      return dest.photos;
    }

    var found = [];

    // 1. Intentar con CityResolver si tiene coordenadas
    if (typeof window.CityResolver !== "undefined" && Number.isFinite(dest.lat) && Number.isFinite(dest.lng)) {
      try {
        var resolved = await window.CityResolver.fetchWikiPoisAndPhotos(dest.city, dest.country || "", dest.lat, dest.lng);
        if (resolved && Array.isArray(resolved.photos) && resolved.photos.length > 0) {
          found = resolved.photos;
        }
      } catch (e) {}
    }

    // 2. Respaldo directo a Wikipedia por nombre de ciudad / país
    if (!found.length) {
      var p1 = (await fetchWikiSummaryPhoto(dest.city, "es")) || (await fetchWikiSummaryPhoto(dest.city, "en"));
      if (p1) found.push(p1);
      if (dest.country) {
        var p2 = (await fetchWikiSummaryPhoto(dest.country, "es")) || (await fetchWikiSummaryPhoto(dest.country, "en"));
        if (p2 && (!p1 || p2.url !== p1.url)) found.push(p2);
      }
    }

    if (found.length > 0) {
      dest.photos = found.slice(0, 3);
      cache[cacheKey] = dest.photos;
      savePhotoCache(cache);
    }

    return found.slice(0, 3);
  }

  function applyImageWithFallback(imgEl, photoObj) {
    if (!imgEl || !photoObj || !photoObj.url) return;
    imgEl.onerror = function () {
      if (photoObj.fallbackUrl && imgEl.src !== photoObj.fallbackUrl) {
        imgEl.src = photoObj.fallbackUrl;
      }
    };
    imgEl.src = photoObj.url;
    imgEl.classList.remove("opacity-0");
  }

  // Lightbox a pantalla completa al hacer clic en una postal
  function openPhotoLightbox(src, caption) {
    if (!src) return;
    var lb = document.getElementById("photo-lightbox-overlay");
    if (!lb) {
      lb = document.createElement("div");
      lb.id = "photo-lightbox-overlay";
      lb.className = "fixed inset-0 z-[85] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out";
      lb.onclick = function () { lb.remove(); };
      document.body.appendChild(lb);
    }
    lb.innerHTML =
      '<div class="max-w-4xl w-full space-y-2 text-center animate-fade" onclick="event.stopPropagation()">' +
      '<img src="' + src + '" alt="" class="max-h-[80vh] mx-auto rounded-2xl shadow-2xl border border-white/15 object-contain bg-slate-900" />' +
      '<div class="flex items-center justify-between px-2 text-white text-xs sm:text-sm">' +
      '<span class="font-semibold">📍 ' + (caption || "") + '</span>' +
      '<button type="button" id="close-photo-lb" class="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold">Cerrar ✕</button>' +
      '</div></div>';
    var closeBtn = document.getElementById("close-photo-lb");
    if (closeBtn) closeBtn.onclick = function () { lb.remove(); };
  }

  // 1. Inyectar foto de portada en cada tarjeta del tab Destinos
  function enhanceDestinationCards() {
    var grid = document.getElementById("destinations-grid");
    if (!grid || typeof MODEL === "undefined" || !MODEL || !Array.isArray(MODEL.computedDestinations)) return;

    var cards = grid.querySelectorAll("article");
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        if (card.querySelector(".city-card-cover")) return;

        var onclickAttr = card.getAttribute("onclick") || "";
        var idMatch = onclickAttr.match(/['"]([^'"]+)['"]/);
        var destId = idMatch ? idMatch[1] : null;
        var dest = destId ? MODEL.computedDestinations.find(function (d) { return d.id === destId; }) : null;
        if (!dest) return;

        var topContainer = card.firstElementChild || card;
        var banner = document.createElement("div");
        banner.className = "city-card-cover relative h-36 -mx-5 -mt-5 mb-4 rounded-t-2xl overflow-hidden bg-gradient-to-br from-slate-200 to-indigo-100";
        banner.innerHTML =
          '<img alt="' + dest.city + '" class="w-full h-full object-cover opacity-0 transition-all duration-500 hover:scale-105" />' +
          '<div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-900/25 to-transparent px-3.5 py-2 flex items-center justify-between">' +
          '<span class="city-cover-caption text-[11px] font-medium text-white/95 truncate">📷 ' + dest.city + '</span>' +
          '<span class="city-cover-count text-[10px] text-indigo-200 font-semibold shrink-0"></span>' +
          '</div>';

        topContainer.prepend(banner);

        getPhotosForDestination(dest).then(function (photos) {
          if (!photos || !photos.length) return;
          var cover = photos[0];
          applyImageWithFallback(banner.querySelector("img"), cover);
          var capEl = banner.querySelector(".city-cover-caption");
          var cntEl = banner.querySelector(".city-cover-count");
          if (capEl && cover.caption) capEl.textContent = "📷 " + cover.caption;
          if (cntEl && photos.length > 1) cntEl.textContent = "+" + (photos.length - 1) + " fotos";
        });
      })(cards[i]);
    }
  }

  // 2. Inyectar galería de postales dentro del modal de cada ciudad
  function enhanceDestinationModal() {
    var modalContent = document.getElementById("modal-content");
    if (!modalContent || !modalContent.firstElementChild) return;
    if (modalContent.querySelector(".city-modal-gallery")) return;
    if (typeof MODEL === "undefined" || !MODEL || typeof openModalDestId === "undefined" || !openModalDestId) return;

    var dest = MODEL.computedDestinations.find(function (d) { return d.id === openModalDestId; });
    if (!dest) return;

    var wrapper = modalContent.firstElementChild;
    var headerBlock = wrapper.firstElementChild;
    if (!headerBlock) return;

    var section = document.createElement("div");
    section.className = "city-modal-gallery hidden space-y-2";
    headerBlock.insertAdjacentElement("afterend", section);

    getPhotosForDestination(dest).then(function (photos) {
      if (!photos || !photos.length) {
        section.remove();
        return;
      }
      var colsClass = photos.length === 1 ? "sm:grid-cols-1" : (photos.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3");
      section.className = "city-modal-gallery space-y-2";
      section.innerHTML =
        '<div class="flex items-center justify-between">' +
        '<h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Postales e Inspiración de ' + dest.city + '</h4>' +
        '<span class="text-[11px] text-slate-400">Haz clic para ampliar</span></div>' +
        '<div class="grid grid-cols-1 ' + colsClass + ' gap-3">' +
        photos.map(function (p) {
          return (
            '<div class="photo-card-item group relative h-36 sm:h-40 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 cursor-zoom-in shadow-sm">' +
            '<img alt="" class="w-full h-full object-cover opacity-0 transition-all duration-500 group-hover:scale-105" />' +
            '<div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-900/25 to-transparent p-2.5">' +
            '<span class="text-[11px] font-semibold text-white leading-tight block">' + (p.caption || dest.city) + '</span>' +
            '</div></div>'
          );
        }).join("") +
        '</div>';

      var items = section.querySelectorAll(".photo-card-item");
      photos.forEach(function (p, idx) {
        var cardEl = items[idx];
        var imgEl = cardEl.querySelector("img");
        applyImageWithFallback(imgEl, p);
        cardEl.onclick = function (e) {
          e.stopPropagation();
          openPhotoLightbox(imgEl.src, p.caption || dest.city);
        };
      });
    });
  }

  function initPhotoModule() {
    var grid = document.getElementById("destinations-grid");
    var modal = document.getElementById("modal-content");

    if (grid) {
      enhanceDestinationCards();
      new MutationObserver(enhanceDestinationCards).observe(grid, { childList: true });
    }
    if (modal) {
      enhanceDestinationModal();
      new MutationObserver(enhanceDestinationModal).observe(modal, { childList: true });
    }
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", initPhotoModule);
  } else {
    initPhotoModule();
  }
})();
