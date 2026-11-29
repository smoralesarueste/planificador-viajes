// js/data.js — Modelo en blanco desde cero + Gestor Multi-Viaje (Sin templates fijos)
var TRIPS_INDEX_KEY = "viaje_builder_trips_index_v1";
var ACTIVE_TRIP_ID_KEY = "viaje_builder_active_trip_v1";
var TRIP_PREFIX = "viaje_builder_trip_";

function todayPlusDaysISO(days) {
  var d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function createEmptyTripState(customConfig) {
  var cfg = customConfig || {};
  var startDate = cfg.startDate || todayPlusDaysISO(30);
  var startYm = startDate.slice(0, 7);

  return {
    meta: {
      id: cfg.id || ("trip_" + Date.now()),
      name: cfg.name || "Mi Nuevo Viaje",
      travelers: Math.max(1, Number(cfg.travelers) || 2),
      currency: cfg.currency || "USD",
      schengenEnabled: cfg.schengenEnabled !== false
    },
    financialAssumptions: {
      initialSavings: Number(cfg.initialSavings) || 0,
      monthlyIncome: Number(cfg.monthlyIncome) || 0,
      incomeMonthsCount: Number(cfg.incomeMonthsCount) || 0,
      paydayRule: "lastBusinessDay",
      homeBaseMonthly: Number(cfg.homeBaseMonthly) || 0,
      homeBaseDay: 5,
      contingencyPct: 0,
      tripStartDate: startDate,
      fixedMilestone: {
        enabled: false,
        date: startDate,
        label: "Hito fijo del viaje",
        requiredCountry: ""
      },
      returnFlightConfig: {
        enabled: true,
        originLabel: "Ciudad de regreso",
        destinationLabel: "Origen / Casa",
        cost: Number(cfg.returnCost) || 0,
        status: "Estimado",
        prepaid: false,
        prepaidDate: startDate,
        notes: "Vuelo o traslado final de regreso a casa."
      }
    },

    destinations: [],
    transfers: [],
    incomeEvents: [],
    extraExpenses: [],
    optionalExcursions: [],
    comparator: {
      targetMonth: Number(startDate, slice(5,7)) || 1,
      targetDays: 5, 
      modelCategory: "Vacaciones", 
      candidates: []
    }
  };
}

function loadTripsIndex() {
  try {
    var raw = localStorage.getItem(TRIPS_INDEX_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) { return []; }
}

function saveTripsIndex(list) {
  try { localStorage.setItem(TRIPS_INDEX_KEY, JSON.stringify(list)); } catch (e) {}
}

function getActiveTripStorageKey(tripId) {
  return TRIP_PREFIX + tripId;
}
