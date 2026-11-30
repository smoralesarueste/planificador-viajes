document.getElementById("app-views-root")?.insertAdjacentHTML("beforeend", `
  <section id="view-dashboard" class="space-y-6 animate-fade">
    <div class="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl">
      <div class="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div class="lg:col-span-7 space-y-3">
          <div class="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-indigo-200">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Única Fuente de Verdad · Editable en Tiempo Real</span>
          </div>
          <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">Diseña tu Ruta y Flujo de Caja desde Cero</h2>
          <p class="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Agrega cualquier destino del mundo para obtener coordenadas, fotos reales, atractivos cercanos, sugerencias de traslado y proyección financiera día por día.
          </p>
          <div id="hero-pills" class="pt-1 flex flex-wrap gap-2 text-xs"></div>
        </div>
        <div id="hero-schengen-card" class="lg:col-span-5 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 space-y-2.5"></div>
      </div>
    </div>

    <div id="dashboard-kpi-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"></div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 card-shadow flex flex-col justify-between">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 class="text-base font-bold text-slate-900">Evolución Diaria del Saldo Acumulado</h3>
            <p id="dash-chart-subtitle" class="text-xs text-slate-500">Flujo cronológico día por día (saldo anterior + ingresos del día − gastos del día)</p>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="text-[11px] text-slate-400">Escenario:</span>
            <select onchange="setContingencyPct(Number(this.value))" id="dash-scenario-select" class="text-xs font-semibold bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-800">
              <option value="0">Base (0%)</option>
              <option value="10">Gasto +10%</option>
              <option value="20">Gasto +20%</option>
              <option value="30">Gasto +30%</option>
            </select>
          </div>
        </div>
        <div class="h-64 w-full"><canvas id="dashboardCashflowChart"></canvas></div>
      </div>

      <div class="lg:col-span-5 bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 card-shadow flex flex-col justify-between">
        <div>
          <h3 class="text-base font-bold text-slate-900">Composición Total de Gastos</h3>
          <p class="text-xs text-slate-500 mb-3">Estadías, traslados, regreso, gastos fijos en casa, excursiones y contingencia</p>
        </div>
        <div class="h-56 w-full flex items-center justify-center"><canvas id="dashboardCategoryChart"></canvas></div>
        <div id="dash-category-footer" class="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs"></div>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200/80 card-shadow overflow-hidden">
      <div class="p-5 sm:p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 class="text-base font-bold text-slate-900">Tabla Maestra del Itinerario</h3>
          <p class="text-xs text-slate-500">Modifica las noches o el orden (↑ / ↓) para recalcular fechas, traslados, calendario y flujo de caja. Haz clic en una ciudad para editar su ficha.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <label class="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
            <span class="text-slate-500 font-medium">Fecha de inicio:</span>
            <input type="date" id="trip-start-date-input" onchange="updateTripStartDate(this.value)" class="bg-transparent font-bold text-slate-800 focus:outline-none" />
          </label>
          <span id="table-schengen-pill"></span>
        </div>
      </div>
      <div class="touch-scroll custom-scrollbar">
        <table class="w-full min-w-[1080px] text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr class="bg-slate-50/90 text-slate-500 uppercase text-[11px] tracking-wider border-b border-slate-200">
              <th class="py-3 px-3 font-semibold"># / Orden</th>
              <th class="py-3 px-3 font-semibold">Destino</th>
              <th class="py-3 px-2.5 font-semibold">Zona</th>
              <th class="py-3 px-2.5 font-semibold">Llegada → Checkout</th>
              <th class="py-3 px-2.5 font-semibold text-center">Noches</th>
              <th class="py-3 px-2.5 font-semibold">Modalidad</th>
              <th class="py-3 px-2.5 font-semibold text-right">Aloj.</th>
              <th class="py-3 px-2.5 font-semibold text-right">Vida</th>
              <th class="py-3 px-2.5 font-semibold text-right">Transp.</th>
              <th class="py-3 px-2.5 font-semibold text-right">Ocio</th>
              <th class="py-3 px-2.5 font-semibold text-right">Excurs.</th>
              <th class="py-3 px-3 font-semibold text-right">Total Estadía</th>
              <th class="py-3 px-2.5 font-semibold text-right">$/Noche</th>
              <th class="py-3 px-3 font-semibold text-center">Acción</th>
            </tr>
          </thead>
          <tbody id="summary-table-body" class="divide-y divide-slate-100"></tbody>
          <tfoot id="summary-table-foot" class="bg-slate-900 text-white font-semibold text-xs"></tfoot>
        </table>
      </div>
    </div>
  </section>
`);
