// js/views/view-explore.js — Pantalla Explorar (Descubrimiento de destinos e ideas)
document.getElementById("app-views-root")?.insertAdjacentHTML("beforeend", `
  <section id="view-explore" class="hidden space-y-6 animate-fade">
    <div class="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 card-shadow space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">Descubrimiento</span>
            <h2 class="text-xl font-bold text-slate-900">Explorar Destinos e Ideas</h2>
          </div>
          <p class="text-xs sm:text-sm text-slate-500 mt-1">Filtra por presupuesto, duración o estilo de viaje, guarda tus favoritos y agrégalos directo a tu planificador.</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="relative">
            <input type="text" id="explore-search-input" oninput="setExploreFilter('search', this.value)"
              placeholder="Buscar ciudad o país..."
              class="pl-3 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 w-48 sm:w-56" />
          </div>
          <button type="button" id="explore-favs-toggle" onclick="setExploreFilter('onlyFavs', !exploreFilters.onlyFavs)"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-rose-50 transition">
            <span>❤️ Favoritos</span>
            <span id="explore-favs-count" class="px-1.5 py-0.2 rounded-full bg-slate-100 text-[11px] font-bold">0</span>
          </button>
        </div>
      </div>

      <!-- Barra de Filtros -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
        <div>
          <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Presupuesto diario</label>
          <select id="explore-filter-budget" onchange="setExploreFilter('budget', this.value)"
            class="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700">
            <option value="all">Todos los presupuestos</option>
            <option value="$">$ Económico (&lt; US$ 90/día)</option>
            <option value="$$">$$ Moderado (US$ 90 – 130/día)</option>
            <option value="$$$">$$$ Alto (&gt; US$ 130/día)</option>
          </select>
        </div>

        <div>
          <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Duración sugerida</label>
          <select id="explore-filter-duration" onchange="setExploreFilter('duration', this.value)"
            class="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700">
            <option value="all">Cualquier duración</option>
            <option value="short">Escapada corta (3 – 4 noches)</option>
            <option value="medium">Estadía media (5+ noches)</option>
          </select>
        </div>

        <div>
          <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Interés principal</label>
          <select id="explore-filter-interest" onchange="setExploreFilter('interest', this.value)"
            class="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700">
            <option value="all">Todos los intereses</option>
            <option value="naturaleza">🌲 Naturaleza & Trekking</option>
            <option value="ciudad">🏛️ Ciudad & Arquitectura</option>
            <option value="gastronomia">🍷 Gastronomía & Vinos</option>
            <option value="cultura">🎭 Cultura & Historia</option>
            <option value="relax">♨️ Relax & Termas</option>
            <option value="remoto">💻 Ideal Trabajo Remoto</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Grilla de resultados -->
    <div id="explore-results-grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"></div>
  </section>
`);

function renderExploreView() {
  const grid = document.getElementById("explore-results-grid");
  if (!grid || typeof getFilteredExploreDestinations !== "function") return;

  const favs = loadExploreFavorites();
  const favCountEl = document.getElementById("explore-favs-count");
  const favToggleBtn = document.getElementById("explore-favs-toggle");
  if (favCountEl) favCountEl.textContent = favs.length;
  if (favToggleBtn) {
    favToggleBtn.className = exploreFilters.onlyFavs
      ? "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-rose-300 bg-rose-50 text-rose-700 transition"
      : "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-rose-50 transition";
  }

  const list = getFilteredExploreDestinations();
  const pax = Math.max(1, Number(STATE?.meta?.travelers) || 2);
  const tripName = STATE?.meta?.name || "Mi Viaje";

  if (list.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl p-10 text-center border border-slate-200/80 space-y-2">
        <p class="text-sm font-bold text-slate-700">No encontramos destinos con esos filtros</p>
        <p class="text-xs text-slate-500">Prueba ampliando el presupuesto o limpiando el filtro de favoritos.</p>
      </div>`;
    return;
  }

  grid.innerHTML = list.map(item => {
    const isFav = favs.includes(item.id);
    const estTripTotal = item.dailyCostPerPax * pax * item.suggestedNights;

    return `
      <article id="card-${item.id}" class="bg-white rounded-2xl border border-slate-200/80 card-shadow overflow-hidden flex flex-col justify-between transition hover:border-indigo-300">
        <div>
          <!-- Banner de imagen dinámica desde Wikipedia -->
          <div class="relative h-40 bg-gradient-to-br from-indigo-100 to-slate-200 overflow-hidden">
            <img id="img-${item.id}" alt="${item.city}" class="w-full h-full object-cover opacity-0 transition-opacity duration-500" />
            <div class="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/20 to-transparent"></div>

            <button type="button" onclick="toggleExploreFavorite('${item.id}')" title="Guardar en favoritos"
              class="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow hover:scale-105 transition">
              <span class="text-sm">${isFav ? "❤️" : "🤍"}</span>
            </button>

            <div class="absolute top-3 left-3 flex items-center gap-1.5">
              <span class="px-2 py-0.5 rounded-lg bg-slate-900/80 text-white text-[11px] font-bold backdrop-blur">${item.budgetTier}</span>
              ${item.shortGetaway ? `<span class="px-2 py-0.5 rounded-lg bg-emerald-600/90 text-white text-[10px] font-bold backdrop-blur">Escapada corta</span>` : ""}
            </div>

            <div class="absolute bottom-3 left-3.5 right-3.5 text-white">
              <h3 class="text-base font-bold leading-tight">${item.flag} ${item.city}</h3>
              <p class="text-xs text-slate-200">${item.country} · Sugerido: ${item.suggestedNights} noches</p>
            </div>
          </div>

          <!-- Cuerpo de la tarjeta -->
          <div class="p-4 space-y-3">
            <p class="text-xs text-slate-600 leading-relaxed">${item.tagline}</p>

            <div class="flex flex-wrap gap-1.5">
              ${item.interests.map(tag => `<span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold capitalize">${tag}</span>`).join("")}
            </div>

            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between text-xs">
              <div>
                <span class="text-[10px] text-slate-400 block">Costo est. (${pax} pax · ${item.suggestedNights}n)</span>
                <span class="font-bold text-slate-900">${fmtMoney(estTripTotal)}</span>
              </div>
              <div class="text-right">
                <span class="text-[10px] text-slate-400 block">Por persona / día</span>
                <span class="font-semibold text-indigo-600">${fmtMoney(item.dailyCostPerPax)}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Acción: Agregar directo al viaje activo -->
        <div class="px-4 pb-4 pt-1 flex items-center gap-2">
          <button type="button" onclick="addExploredItemToCurrentTrip('${item.id}', ${item.suggestedNights})"
            class="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-sm">
            + Agregar a "${tripName}"
          </button>
        </div>
      </article>
    `;
  }).join("");

  // Hidratar fotos desde Wikipedia usando CityResolver (con caché en LocalStorage)
  list.forEach(async (item) => {
    const imgEl = document.getElementById(`img-${item.id}`);
    if (!imgEl || typeof CityResolver === "undefined") return;
    try {
      const data = await CityResolver.fetchWikiPoisAndPhotos(item.city, item.country, item.lat, item.lng);
      if (data && data.photos && data.photos.length > 0) {
        imgEl.src = data.photos[0].url;
        imgEl.classList.remove("opacity-0");
      }
    } catch (e) {}
  });
}