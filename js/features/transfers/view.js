document.getElementById("app-views-root")?.insertAdjacentHTML("beforeend", `
  <section id="view-transfers" class="hidden space-y-6 animate-fade">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-8 bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 card-shadow space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span class="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Cierre de Ruta</span>
            <h2 class="text-lg font-bold text-slate-900">Configuración del Traslado / Vuelo de Regreso</h2>
            <p class="text-xs text-slate-500">Configura el tramo final de retorno al terminar tu último destino. Se contabiliza una sola vez en el flujo.</p>
          </div>
          <span id="return-flight-active-pill" class="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold self-start"></span>
        </div>
        <div id="return-flight-config-box" class="grid grid-cols-1 sm:grid-cols-2 gap-4"></div>
      </div>

      <div class="lg:col-span-4 bg-slate-900 text-white rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col justify-between space-y-4">
        <div class="space-y-2">
          <span class="text-xs uppercase tracking-wider font-semibold text-indigo-300">Resumen Logístico</span>
          <h3 class="text-lg font-bold">Costos de Traslado de la Ruta</h3>
          <p class="text-xs text-slate-300 leading-relaxed">
            Al agregar o reordenar ciudades, la app calcula la distancia y sugiere tren, bus o vuelo como punto de partida editable.
          </p>
        </div>
        <div class="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5 text-xs">
          <div class="flex justify-between"><span class="text-slate-400">Traslados entre destinos:</span><span id="transfers-internal-sum" class="font-semibold text-white"></span></div>
          <div class="flex justify-between"><span class="text-slate-400">Regreso final a casa:</span><span id="transfers-return-sum" class="font-semibold text-amber-300"></span></div>
          <div class="pt-1.5 border-t border-white/10 flex justify-between text-sm"><span class="font-bold">Total Traslados Vigente:</span><span id="transfers-grand-sum" class="font-extrabold text-white"></span></div>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200/80 card-shadow overflow-hidden">
      <div class="p-5 sm:p-6 border-b border-slate-200">
        <h3 class="text-base font-bold text-slate-900">Secuencia de Traslados de la Ruta</h3>
        <p class="text-xs text-slate-500">Todos los importes representan el costo conjunto para el grupo de viajeros configurado. Puedes editar medio, duración, tarifa, estado o marcar pago anticipado.</p>
      </div>
      <div class="touch-scroll custom-scrollbar">
        <table class="w-full min-w-[900px] text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr class="bg-slate-50 text-slate-500 uppercase text-[11px] tracking-wider border-b border-slate-200">
              <th class="py-3 px-3 font-semibold">#</th>
              <th class="py-3 px-3 font-semibold">Origen → Destino</th>
              <th class="py-3 px-3 font-semibold">Fecha</th>
              <th class="py-3 px-3 font-semibold">Medio de Transporte</th>
              <th class="py-3 px-2.5 font-semibold">Duración</th>
              <th class="py-3 px-3 font-semibold text-right">Costo Total</th>
              <th class="py-3 px-2.5 font-semibold text-center">Anticipado</th>
              <th class="py-3 px-3 font-semibold">Estado</th>
              <th class="py-3 px-4 font-semibold">Notas Logísticas</th>
            </tr>
          </thead>
          <tbody id="transfers-table-body" class="divide-y divide-slate-100"></tbody>
        </table>
      </div>
    </div>
  </section>
`);
