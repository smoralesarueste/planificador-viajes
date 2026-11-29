import { DestinationProfile } from "../../domain/destination/profile.js";

function getState() {
  return window.AppRuntime?.getState?.() || null;
}

export function ensureComparatorState() {
  const state = getState();
  if (!state) return null;
  if (!state.comparator || typeof state.comparator !== "object") {
    state.comparator = {
      targetMonth: new Date(state.financialAssumptions?.tripStartDate || Date.now()).getUTCMonth() + 1,
      targetDays: 5,
      modeCategory: "Vacaciones",
      candidates: []
    };
  }
  if (!Array.isArray(state.comparator.candidates)) state.comparator.candidates = [];
  return state.comparator;
}

/** Crea un perfil comparativo usando los servicios de ciudad disponibles en el navegador. */
export async function createProfileFromGeo(geo, overrides = {}) {
  const state = getState();
  if (!state) return null;
  const cityResolver = window.CityResolver;
  const currency = state.meta?.currency || "USD";
  const idealDays = overrides.idealDays || 5;
  const mode = overrides.modeCategory || state.comparator?.modeCategory || "Vacaciones";

  let multInfo = {
    multiplier: geo.priceMultiplier || 1.0,
    label: geo.priceTierLabel || "Medio (1.00x)"
  };
  let wikiData = { summary: "", photos: [], pois: [] };

  if (cityResolver) {
    try {
      if (!geo.priceMultiplier) multInfo = await cityResolver.resolveCityPriceMultiplier(geo);
      wikiData = await cityResolver.fetchWikiPoisAndPhotos(geo.city, geo.country, geo.lat, geo.lng);
    } catch (e) {}
  }

  let dailyCosts = { accommodation: 65, food: 35, localTransport: 6, activities: 18, currency };
  if (cityResolver) {
    const est = await cityResolver.estimateSmartBudget({
      nights: idealDays,
      pax: 1,
      multiplier: multInfo.multiplier,
      modeCategory: mode,
      currency
    });
    dailyCosts = {
      accommodation: Math.round(est.aloj / idealDays),
      food: Math.round(est.vida / idealDays),
      localTransport: Math.round(est.transp / idealDays),
      activities: Math.round(est.ocio / idealDays),
      currency
    };
  }

  return new DestinationProfile({
    id: overrides.id || `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: geo.city,
    country: geo.country,
    region: geo.region || "",
    metaGeo: {
      countryCode: geo.countryCode || "",
      flag: geo.flag || "🌍",
      lat: geo.lat,
      lng: geo.lng,
      schengen: !!geo.schengen,
      population: geo.population || 0,
      priceMultiplier: multInfo.multiplier,
      priceTierLabel: multInfo.label,
      summary: wikiData.summary || "",
      photos: wikiData.photos || [],
      pois: wikiData.pois || []
    },
    suggestedDuration: {
      minDays: overrides.minDays ?? Math.max(2, idealDays - 2),
      idealDays,
      maxDays: overrides.maxDays ?? idealDays + 3,
      notes: overrides.durationNotes || ""
    },
    seasonality: {
      bestMonths: overrides.bestMonths || [],
      shoulderMonths: overrides.shoulderMonths || [],
      avoidMonths: overrides.avoidMonths || [],
      weatherSummary: overrides.weatherSummary || "Editar clima / temporada",
      crowdLevel: overrides.crowdLevel || "media"
    },
    dailyCosts,
    mobility: {
      walkability: overrides.walkability ?? 4,
      publicTransport: overrides.publicTransport || "bueno",
      carNeeded: Boolean(overrides.carNeeded),
      airportTransferMinutes: overrides.airportTransferMinutes ?? 40,
      notes: overrides.mobilityNotes || ""
    },
    activities: {
      highlights: (wikiData.pois || []).slice(0, 4).map(p => p.name),
      tags: overrides.tags || [mode.toLowerCase()],
      pace: overrides.pace || "moderado"
    }
  });
}

export function buildComparisonMatrix() {
  const state = getState();
  const cmp = ensureComparatorState();
  if (!state || !cmp) return null;

  const travelers = Math.max(1, Number(state.meta?.travelers) || 2);
  const targetDays = Math.max(1, Number(cmp.targetDays) || 5);
  const targetMonth = Number(cmp.targetMonth) || 1;
  const profiles = cmp.candidates.map(raw => {
    const profile = raw instanceof DestinationProfile ? raw : DestinationProfile.fromJSON(raw);
    const dailyPerPerson = profile.getDailyTotal();
    const totalForGroup = profile.estimateTripCost(targetDays, travelers);
    const seasonStatus = profile.evaluateMonth(targetMonth);
    const fitsDuration = targetDays >= profile.suggestedDuration.minDays && targetDays <= profile.suggestedDuration.maxDays;
    return {
      profile,
      raw,
      metrics: {
        dailyPerPerson,
        dailyForGroup: dailyPerPerson * travelers,
        totalForGroup,
        seasonStatus,
        fitsDuration,
        durationDelta: targetDays - profile.suggestedDuration.idealDays
      }
    };
  });

  let cheapestId = null;
  let priciestId = null;
  if (profiles.length >= 2) {
    const sorted = [...profiles].sort((a, b) => a.metrics.totalForGroup - b.metrics.totalForGroup);
    cheapestId = sorted[0].profile.id;
    priciestId = sorted[sorted.length - 1].profile.id;
  }

  return {
    targetMonth,
    targetDays,
    travelers,
    currency: state.meta?.currency || "USD",
    items: profiles,
    cheapestId,
    priciestId
  };
}

// Adaptador temporal para acciones de scripts clásicos hasta migrar el resto de la app.
window.DestinationComparator = Object.freeze({
  ensureComparatorState,
  createProfileFromGeo,
  buildComparisonMatrix
});
