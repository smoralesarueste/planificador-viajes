document.getElementById("app-views-root")?.insertAdjacentHTML("beforeend", `
  <section id="view-destinations" class="hidden space-y-6 animate-fade">
    <div class="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 card-shadow flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <h2 class="text-xl font-bold text-slate-900">Explorador y Presupuesto por Destino</h2>
        <p class="text-xs sm:text-sm text-slate-500">Agrega nuevas paradas o abre cualquier tarjeta para editar gastos, noches, excursiones, ver atractivos y buscar alojamientos.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <div class="inline-flex max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-slate-100 p-1 custom-scrollbar">
          <button onclick="setDestFilter('zone', 'all')" data-fg="zone" data-fv="all" class="dest-filter-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-900 shadow-sm">Todos</button>
          <button onclick="setDestFilter('zone', 'Schengen')" data-fg="zone" data-fv="Schengen" class="dest-filter-btn px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900">Schengen</button>
          <button onclick="setDestFilter('zone', 'No-Schengen')" data-fg="zone" data-fv="No-Schengen" class="dest-filter-btn px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900">No-Schengen</button>
        </div>
        <div class="inline-flex max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-slate-100 p-1 custom-scrollbar">
          <button onclick="setDestFilter('mode', 'all')" data-fg="mode" data-fv="all" class="dest-filter-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-900 shadow-sm">Todas</button>
          <button onclick="setDestFilter('mode', 'Trabajo remoto')" data-fg="mode" data-fv="Trabajo remoto" class="dest-filter-btn px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900">Trabajo Remoto</button>
          <button onclick="setDestFilter('mode', 'Vacaciones')" data-fg="mode" data-fv="Vacaciones" class="dest-filter-btn px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900">Vacaciones</button>
          <button onclick="setDestFilter('mode', 'Híbrido')" data-fg="mode" data-fv="Híbrido" class="dest-filter-btn px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900">Híbrido / Evento</button>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200/80 card-shadow overflow-hidden">
      <div class="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">Mapa Interactivo</span>
            <h3 class="text-base font-bold text-slate-900">Ruta Geográfica del Viaje</h3>
          </div>
          <p class="text-xs text-slate-500 mt-0.5">Sincronizado en tiempo real con tus destinos agregados, orden, noches y traslados.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <select id="map-day-selector" onchange="focusMapByDate(this.value)" class="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 max-w-[230px]">
            <option value="">Ver ruta completa</option>
          </select>
          <button onclick="fitMapToVisibleRoute()" class="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold transition">Centrar ruta</button>
        </div>
      </div>
      <div class="relative">
        <div id="destinations-map" class="w-full h-[320px] sm:h-[440px] z-10"></div>
        <div id="map-active-banner" class="hidden absolute bottom-3 left-3 right-3 sm:right-auto z-20 bg-slate-900/95 text-white backdrop-blur-md px-3.5 py-2.5 rounded-xl shadow-lg border border-white/15 text-xs max-w-md"></div>
      </div>
      <div class="px-4 sm:px-5 py-2.5 bg-slate-50 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <div class="flex flex-wrap items-center gap-3">
          <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-blue-600 inline-block"></span> Destino Schengen</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-emerald-600 inline-block"></span> Destino No-Schengen</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-5 border-t-2 border-indigo-600 inline-block"></span> Tramo terrestre</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-5 border-t-2 border-dashed border-rose-500 inline-block"></span> Vuelo</span>
        </div>
        <span class="text-slate-400">OpenStreetMap · CARTO Voyager</span>
      </div>
    </div>

    <div id="destinations-grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"></div>
  </section>
`);
