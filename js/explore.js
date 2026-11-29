// js/explore.js — Catálogo de descubrimiento, filtros e integración con Wikipedia/CityResolver
const EXPLORE_FAVS_KEY = "viaje_builder_explore_favs_v1";

const EXPLORE_CATALOG = [
  {
    id: "exp_puertovaras",
    city: "Puerto Varas",
    country: "Chile",
    flag: "🇨🇱",
    lat: -41.3167,
    lng: -72.9833,
    schengen: false,
    budgetTier: "$$", // $, $$, $$$
    dailyCostPerPax: 95,
    suggestedNights: 4,
    shortGetaway: true,
    interests: ["naturaleza", "gastronomia", "relax"],
    tagline: "Lagos, volcanes, termas y arquitectura alemana en el sur de Chile."
  },
  {
    id: "exp_sanpedro",
    city: "San Pedro de Atacama",
    country: "Chile",
    flag: "🇨🇱",
    lat: -22.9087,
    lng: -68.1997,
    schengen: false,
    budgetTier: "$$$",
    dailyCostPerPax: 145,
    suggestedNights: 4,
    shortGetaway: true,
    interests: ["naturaleza", "aventura"],
    tagline: "Géiseres, salares, cielos estrellados y paisajes de otro planeta."
  },
  {
    id: "exp_mendoza",
    city: "Mendoza",
    country: "Argentina",
    flag: "🇦🇷",
    lat: -32.8895,
    lng: -68.8458,
    schengen: false,
    budgetTier: "$",
    dailyCostPerPax: 75,
    suggestedNights: 4,
    shortGetaway: true,
    interests: ["gastronomia", "relax", "ciudad"],
    tagline: "Ruta del vino al pie de la Cordillera de los Andes y alta gastronomía."
  },
  {
    id: "exp_bariloche",
    city: "San Carlos de Bariloche",
    country: "Argentina",
    flag: "🇦🇷",
    lat: -41.1335,
    lng: -71.3103,
    schengen: false,
    budgetTier: "$$",
    dailyCostPerPax: 90,
    suggestedNights: 5,
    shortGetaway: true,
    interests: ["naturaleza", "aventura", "gastronomia"],
    tagline: "Trekking patagónico, lagos cristalinos y chocolaterías artesanales."
  },
  {
    id: "exp_lisboa",
    city: "Lisboa",
    country: "Portugal",
    flag: "🇵🇹",
    lat: 38.7223,
    lng: -9.1393,
    schengen: true,
    budgetTier: "$$",
    dailyCostPerPax: 115,
    suggestedNights: 5,
    shortGetaway: false,
    interests: ["ciudad", "cultura", "gastronomia", "remoto"],
    tagline: "Miradores históricos, tranvías, buena conectividad y cercanía a Sintra."
  },
  {
    id: "exp_budapest",
    city: "Budapest",
    country: "Hungría",
    flag: "🇭🇺",
    lat: 47.4979,
    lng: 19.0402,
    schengen: true,
    budgetTier: "$",
    dailyCostPerPax: 85,
    suggestedNights: 4,
    shortGetaway: false,
    interests: ["ciudad", "cultura", "relax", "remoto"],
    tagline: "Baños termales, arquitectura imperial a orillas del Danubio y precios amigables."
  },
  {
    id: "exp_liubliana",
    city: "Liubliana",
    country: "Eslovenia",
    flag: "🇸🇮",
    lat: 46.0569,
    lng: 14.5058,
    schengen: true,
    budgetTier: "$$",
    dailyCostPerPax: 105,
    suggestedNights: 4,
    shortGetaway: false,
    interests: ["naturaleza", "ciudad", "relax", "remoto"],
    tagline: "Capital verde y tranquila, base ideal para visitar el Lago Bled."
  },
  {
    id: "exp_atenas",
    city: "Atenas",
    country: "Grecia",
    flag: "🇬🇷",
    lat: 37.9838,
    lng: 23.7275,
    schengen: true,
    budgetTier: "$$",
    dailyCostPerPax: 105,
    suggestedNights: 4,
    shortGetaway: false,
    interests: ["cultura", "gastronomia", "ciudad"],
    tagline: "Historia clásica, barrios vibrantes y puerta de entrada a las islas."
  },
  {
    id: "exp_kyoto",
    city: "Kioto",
    country: "Japón",
    flag: "🇯🇵",
    lat: 35.0116,
    lng: 135.7681,
    schengen: false,
    budgetTier: "$$",
    dailyCostPerPax: 120,
    suggestedNights: 6,
    shortGetaway: false,
    interests: ["cultura", "gastronomia", "ciudad"],
    tagline: "Templos milenarios, bosques de bambú y tradición japonesa."
  }
];

let exploreFilters = {
  search: "",
  budget: "all",     // all | $ | $$ | $$$
  duration: "all",   // all | short (<=4d) | medium (5-7d)
  interest: "all",   // all | naturaleza | ciudad | gastronomia | cultura | relax | remoto
  onlyFavs: false
};

function loadExploreFavorites() {
  try {
    return JSON.parse(localStorage.getItem(EXPLORE_FAVS_KEY) || "[]");
  } catch (e) {
    return [];
  }
}

function toggleExploreFavorite(expId) {
  const favs = loadExploreFavorites();
  const idx = favs.indexOf(expId);
  if (idx >= 0) favs.splice(idx, 1);
  else favs.push(expId);
  try {
    localStorage.setItem(EXPLORE_FAVS_KEY, JSON.stringify(favs));
  } catch (e) {}
  if (typeof renderExploreView === "function") renderExploreView();
}

function setExploreFilter(key, value) {
  exploreFilters[key] = value;
  if (typeof renderExploreView === "function") renderExploreView();
}

function getFilteredExploreDestinations() {
  const favs = loadExploreFavorites();
  return EXPLORE_CATALOG.filter(item => {
    if (exploreFilters.onlyFavs && !favs.includes(item.id)) return false;
    if (exploreFilters.budget !== "all" && item.budgetTier !== exploreFilters.budget) return false;
    if (exploreFilters.duration === "short" && !item.shortGetaway) return false;
    if (exploreFilters.duration === "medium" && item.suggestedNights < 5) return false;
    if (exploreFilters.interest !== "all" && !item.interests.includes(exploreFilters.interest)) return false;
    if (exploreFilters.search.trim()) {
      const q = exploreFilters.search.trim().toLowerCase();
      const hay = `${item.city} ${item.country} ${item.tagline}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

// Reutiliza addDestinationFromGeo de app.js con presupuesto calculado según el tier del destino
async function addExploredItemToCurrentTrip(expId, customNights) {
  const item = EXPLORE_CATALOG.find(d => d.id === expId);
  if (!item) return;

  const pax = Math.max(1, Number(STATE?.meta?.travelers) || 2);
  const nights = Math.max(1, Math.round(Number(customNights) || item.suggestedNights));
  const dailyTotal = item.dailyCostPerPax * pax;

  // Distribución proporcional de presupuesto diario (50% aloj, 28% vida, 8% transp, 14% ocio)
  const budgetObj = {
    aloj: Math.round(dailyTotal * 0.50 * nights),
    vida: Math.round(dailyTotal * 0.28 * nights),
    transp: Math.round(dailyTotal * 0.08 * nights),
    ocio: Math.round(dailyTotal * 0.14 * nights)
  };

  const geo = {
    city: item.city,
    country: item.country,
    flag: item.flag,
    lat: item.lat,
    lng: item.lng,
    schengen: item.schengen
  };

  const mode = item.interests.includes("remoto") ? "Trabajo remoto" : "Vacaciones";
  await addDestinationFromGeo(geo, nights, mode, budgetObj);
  switchTab("destinations");
}