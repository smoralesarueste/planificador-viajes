export class DestinationProfile {
  constructor(data = {}) {
    this.id = data.id || `dest-Date.now()-{Math.random().toString(36).slice(2, 6)}`;
    this.name = data.name || "Destino sin nombre";
    this.country = data.country || "";
    this.region = data.region || "";
    this.metaGeo = data.metaGeo || {};

    // 1. Duración sugerida
    this.suggestedDuration = {
      minDays: data.suggestedDuration?.minDays ?? 2,
      idealDays: data.suggestedDuration?.idealDays ?? 4,
      maxDays: data.suggestedDuration?.maxDays ?? 7,
      notes: data.suggestedDuration?.notes || ""
    };

    // 2. Temporada (meses del 1 al 12)
    this.seasonality = {
      bestMonths: Array.isArray(data.seasonality?.bestMonths) ? data.seasonality.bestMonths : [],
      shoulderMonths: Array.isArray(data.seasonality?.shoulderMonths) ? data.seasonality.shoulderMonths : [],
      avoidMonths: Array.isArray(data.seasonality?.avoidMonths) ? data.seasonality.avoidMonths : [],
      weatherSummary: data.seasonality?.weatherSummary || "Sin info de clima",
      crowdLevel: data.seasonality?.crowdLevel || "media" // "baja" | "media" | "alta"
    };

    // 3. Costos estimados diarios por persona
    this.dailyCosts = {
      accommodation: Number(data.dailyCosts?.accommodation) || 0,
      food: Number(data.dailyCosts?.food) || 0,
      localTransport: Number(data.dailyCosts?.localTransport) || 0,
      activities: Number(data.dailyCosts?.activities) || 0,
      currency: data.dailyCosts?.currency || "USD"
    };

    // 4. Movilidad
    this.mobility = {
      walkability: data.mobility?.walkability ?? 3, // Escala 1 a 5
      publicTransport: data.mobility?.publicTransport || "bueno", // "excelente" | "bueno" | "regular" | "requiere_auto"
      carNeeded: Boolean(data.mobility?.carNeeded),
      airportTransferMinutes: data.mobility?.airportTransferMinutes ?? null,
      notes: data.mobility?.notes || ""
    };

    // 5. Actividades
    this.activities = {
      highlights: Array.isArray(data.activities?.highlights) ? data.activities.highlights : [],
      tags: Array.isArray(data.activities?.tags) ? data.activities.tags : [],
      pace: data.activities?.pace || "moderado" // "relajado" | "moderado" | "intenso"
    };
  }

  /**
   * Calcula el costo diario total por persona.
   */
  getDailyTotal() {
    const { accommodation, food, localTransport, activities } = this.dailyCosts;
    return accommodation + food + localTransport + activities;
  }

  /**
   * Calcula el presupuesto estimado para una cantidad específica de días.
   * Si no se pasan días, usa idealDays.
   */
  estimateTripCost(days = null, travelers = 1) {
    const targetDays = days || this.suggestedDuration.idealDays;
    return this.getDailyTotal() * targetDays * travelers;
  }

  /**
   * Evalúa qué tan conveniente es viajar en un mes específico (1-12).
   * Retorna: "ideal" | "aceptable" | "evitar" | "desconocido"
   */
  evaluateMonth(monthNumber) {
    if (this.seasonality.bestMonths.includes(monthNumber)) return "ideal";
    if (this.seasonality.shoulderMonths.includes(monthNumber)) return "aceptable";
    if (this.seasonality.avoidMonths.includes(monthNumber)) return "evitar";
    return "desconocido";
  }

  /**
   * Reconstruye una instancia desde un objeto plano (útil al leer de localStorage).
   */
  static fromJSON(raw) {
    return new DestinationProfile(raw);
  }
}

// Compatibilidad temporal con los scripts clásicos que todavía consumen el modelo.
window.DestinationProfile = DestinationProfile;
