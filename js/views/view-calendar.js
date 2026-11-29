document.getElementById("app-views-root")?.insertAdjacentHTML("beforeend", `
  <section id="view-calendar" class="hidden space-y-6 animate-fade">
    <div class="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 card-shadow space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold text-slate-900">Calendario Diario Maestro con Flujo Acumulado</h2>
          <p class="text-xs sm:text-sm text-slate-500">Cada día muestra ciudad, trayectos en fechas de checkout, modalidad, gasto diario, ingresos y saldo al cierre del día.</p>
        </div>
        <div class="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 self-start">
          <button onclick="setCalendarMode('grid')" id="cal-mode-grid" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-900 shadow-sm inline-flex items-center gap-1.5">
            <i data-lucide="grid" class="w-3.5 h-3.5"></i> Vista Mensual
          </button>
          <button onclick="setCalendarMode('list')" id="cal-mode-list" class="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5">
            <i data-lucide="list" class="w-3.5 h-3.5"></i> Línea de Tiempo Diaria
          </button>
        </div>
      </div>

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <div id="calendar-month-pills" class="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1 sm:pb-0"></div>
        <div class="flex items-center gap-2">
          <select id="calendar-type-filter" onchange="renderCalendar()" class="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="all">Todos los días</option>
            <option value="transfer">Solo Días de Traslado</option>
            <option value="work">Solo Trabajo Remoto (L–V)</option>
            <option value="weekend">Fines de Semana / Excursiones</option>
            <option value="cashEvent">Días de Cobro / Gastos Fijos</option>
            <option value="schengen">Días con Presencia Schengen</option>
          </select>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-600">
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded bg-rose-500"></span> Día de Traslado</span>
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded bg-indigo-600"></span> Trabajo Remoto (L–V)</span>
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded bg-emerald-500"></span> Libre / Fin de Semana</span>
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded bg-sky-500"></span> Vacaciones / Exploración</span>
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded bg-amber-400"></span> Hitos y Excursiones</span>
      </div>
    </div>

    <div id="calendar-container" class="space-y-6"></div>
  </section>
`);
