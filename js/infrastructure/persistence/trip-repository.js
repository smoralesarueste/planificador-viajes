// Adaptador de persistencia de viajes. La interfaz puede conservarse al cambiar
// localStorage por una API en el futuro.
(function (global) {
  const TRIPS_INDEX_KEY = "viaje_builder_trips_index_v1";
  const ACTIVE_TRIP_ID_KEY = "viaje_builder_active_trip_v1";
  const TRIP_PREFIX = "viaje_builder_trip_";

  function readJson(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function listTrips() {
    const trips = readJson(TRIPS_INDEX_KEY, []);
    return Array.isArray(trips) ? trips : [];
  }

  function saveTripsIndex(trips) {
    try { global.localStorage.setItem(TRIPS_INDEX_KEY, JSON.stringify(trips)); } catch (e) {}
  }

  function loadTrip(tripId) {
    if (!tripId) return null;
    const trip = readJson(TRIP_PREFIX + tripId, null);
    return trip && trip.financialAssumptions && Array.isArray(trip.destinations) ? trip : null;
  }

  function loadActiveTrip() {
    let activeId = null;
    try { activeId = global.localStorage.getItem(ACTIVE_TRIP_ID_KEY); } catch (e) {}
    const activeTrip = loadTrip(activeId);
    if (activeTrip) return activeTrip;

    const firstTrip = listTrips()[0];
    return firstTrip ? loadTrip(firstTrip.id) : null;
  }

  function saveTrip(trip) {
    if (!trip?.meta?.id) return;
    try {
      global.localStorage.setItem(TRIP_PREFIX + trip.meta.id, JSON.stringify(trip));
      global.localStorage.setItem(ACTIVE_TRIP_ID_KEY, trip.meta.id);

      const trips = listTrips();
      const existing = trips.find(item => item.id === trip.meta.id);
      if (existing) {
        existing.name = trip.meta.name;
        existing.updatedAt = new Date().toISOString();
      } else {
        trips.push({ id: trip.meta.id, name: trip.meta.name, updatedAt: new Date().toISOString() });
      }
      saveTripsIndex(trips);
    } catch (e) {}
  }

  function deleteTrip(tripId) {
    try { global.localStorage.removeItem(TRIP_PREFIX + tripId); } catch (e) {}
    const trips = listTrips().filter(item => item.id !== tripId);
    saveTripsIndex(trips);
    return trips;
  }

  global.TripRepository = Object.freeze({
    listTrips,
    loadTrip,
    loadActiveTrip,
    saveTrip,
    deleteTrip
  });
})(window);
