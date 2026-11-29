// js/comparator.js — Motor del Comparador de Destinos
(function () {
  function ensureComparatorState() {
    if (!STATE) return null;
    if (!STATE.comparator || typeof STATE.comparator !== "object") {
      STATE.comparator = {
        targetMonth: new Date(STATE.financialAssumptions?.tripStartDate || Date.now()).getUTCMonth() + 1,
        targetDays: 5,
        modeCategory: "Vacaciones",
        candidates: []
      };
    }
    if (!Array.isArray(STATE.comparator.candidates)) {
      STATE.comparator.candidates = [];
    }
    return STATE.comparator;
  }

  /**
   * Construye un DestinationProfile desde un resultado de CityResolver.searchCitiesOnline(geo)
   * usando PriceIndex + estimateSmartBudget + Wikipedia POIs.
   */
  async function createProfileFromGeo(geo, overrides = {}) {
    const pax = Math.max(1, Number(STATE.meta?.travelers) || 2);
    const currency = STATE.meta?.currency || "USD";
    const idealDays = overrides.idealDays || 5;
    const mode = overrides.modeCategory || STATE.comparator?.modeCategory || "Vacaciones";

    let multInfo = {
      multiplier: geo.priceMultiplier || 1.0,
      label: geo.priceTierLabel || "Medio (1.00x)"
    };
    let wikiData = { summary: "", photos: [], pois: [] };

    if (typeof CityResolver !== "undefined") {
      try {
        if (!geo.priceMultiplier) multInfo = await CityResolver.resolveCityPriceMultiplier(geo);
        wikiData = await CityResolver.fetchWikiPoisAndPhotos(geo.city, geo.country, geo.lat, geo.lng);
      } catch (e) {}
    }

    // Estimación base por 1 día para 1 persona (normalizada en dailyCosts)
    let dailyCosts = { accommodation: 65, food: 35, localTransport: 6, activities: 18, currency };
    if (typeof CityResolver !== "undefined") {
      const est = await CityResolver.estimateSmartBudget({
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

  /**
   * Genera la matriz comparativa lista para pintar en la vista.
   */
  function buildComparisonMatrix() {
    const cmp = ensureComparatorState();
    if (!cmp) return null;

    const travelers = Math.max(1, Number(STATE.meta?.travelers) || 2);
    const targetDays = Math.max(1, Number(cmp.targetDays) || 5);
    const targetMonth = Number(cmp.targetMonth) || 1;

    const profiles = cmp.candidates.map(raw => {
      const prof = raw instanceof DestinationProfile ? raw : DestinationProfile.fromJSON(raw);
      const dailyPerPerson = prof.getDailyTotal();
      const totalForGroup = prof.estimateTripCost(targetDays, travelers);
      const seasonStatus = prof.evaluateMonth(targetMonth);
      const fitsDuration =
        targetDays >= prof.suggestedDuration.minDays &&
        targetDays <= prof.suggestedDuration.maxDays;

      return {
        profile: prof,
        raw,
        metrics: {
          dailyPerPerson,
          dailyForGroup: dailyPerPerson * travelers,
          totalForGroup,
          seasonStatus, // "ideal" | "aceptable" | "evitar" | "desconocido"
          fitsDuration,
          durationDelta: targetDays - prof.suggestedDuration.idealDays
        }
      };
    });

    // Detectar el más económico y el más caro para badges automáticos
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
      currency: STATE.meta?.currency || "USD",
      items: profiles,
      cheapestId,
      priciestId
    };
  }

  window.DestinationComparator = {
    ensureComparatorState,
    createProfileFromGeo,
    buildComparisonMatrix
  };
})();

