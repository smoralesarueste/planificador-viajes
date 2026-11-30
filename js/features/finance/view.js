document.getElementById("app-views-root")?.insertAdjacentHTML("beforeend", `
  <section id="view-finance" class="hidden space-y-6 animate-fade">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 card-shadow flex flex-col justify-between">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 class="text-lg font-bold text-slate-900">Curva de Liquidez Diaria y Colchón Final</h2>
            <p class="text-xs text-slate-500">Los ingresos periódicos y los gastos fijos en casa se imputan en sus fechas exactas, sin prorratearse por día.</p>
          </div>
          <div id="fin-top-badge" class="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 self-start"></div>
        </div>
        <div class="h-72 w-full"><canvas id="financeMainChart"></canvas></div>
        <div id="fin-summary-mini-cards" class="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs"></div>
      </div>

      <div class="lg:col-span-5 bg-slate-900 text-white rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col justify-between space-y-4">
        <div class="space-y-3.5">
          <div class="flex items-center justify-between">
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-400/30">
              <i data-lucide="sliders" class="w-3.5 h-3.5"></i> Supuestos Financieros
            </span>
            <span class="text-[11px] text-slate-400">100% Configurable</span>
          </div>

          <div class="grid grid-cols-2 gap-3 text-xs">
            <label class="block bg-white/5 border border-white/10 rounded-xl p-2.5">
              <span class="text-slate-400 block text-[11px]">Ahorros Iniciales</span>
              <input type="number" id="inp-initial-savings" step="100" onchange="updateFinAssumption('initialSavings', Number(this.value))" class="mt-1 w-full bg-transparent text-base font-extrabold text-white focus:outline-none" />
            </label>
            <label class="block bg-white/5 border border-white/10 rounded-xl p-2.5">
              <span class="text-slate-400 block text-[11px]">Ingreso Líquido Mensual</span>
              <input type="number" id="inp-monthly-income" step="100" onchange="updateFinAssumption('monthlyIncome', Number(this.value))" class="mt-1 w-full bg-transparent text-base font-extrabold text-emerald-300 focus:outline-none" />
            </label>
            <label class="block bg-white/5 border border-white/10 rounded-xl p-2.5">
              <span class="text-slate-400 block text-[11px]">Gastos Fijos en Casa / Mes</span>
              <input type="number" id="inp-chile-base" step="50" onchange="updateFinAssumption('homeBaseMonthly', Number(this.value))" class="mt-1 w-full bg-transparent text-base font-extrabold text-rose-300 focus:outline-none" />
            </label>
            <label class="block bg-white/5 border border-white/10 rounded-xl p-2.5">
              <span class="text-slate-400 block text-[11px]">Día Cargo Gastos Fijos</span>
              <select id="inp-chile-day" onchange="updateFinAssumption('homeBaseDay', Number(this.value))" class="mt-1.5 w-full bg-slate-800 text-xs font-bold text-white rounded px-1.5 py-1 focus:outline-none">
                <option value="1">Día 1 de cada mes</option>
                <option value="5">Día 5 de cada mes</option>
                <option value="10">Día 10 de cada mes</option>
                <option value="15">Día 15 de cada mes</option>
              </select>
            </label>
          </div>

          <div class="bg-white/5 border border-white/10 rounded-xl p-3 space-y-1.5 text-xs">
            <div class="flex items-center justify-between">
              <span class="text-slate-300 font-semibold">Regla de Cobro Mensual</span>
              <span class="px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-semibold">Supuesto editable</span>
            </div>
            <select id="inp-payday-rule" onchange="updatePaydayRule(this.value)" class="w-full bg-slate-800 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none">
              <option value="lastBusinessDay">Último día hábil del mes (L–V)</option>
              <option value="day30">Día 30 de cada mes</option>
              <option value="day28">Día 28 de cada mes</option>
              <option value="day15">Día 15 de cada mes</option>
              <option value="day1">Día 1 de cada mes</option>
              <option value="custom">Fechas personalizadas (editar abajo)</option>
            </select>
          </div>

          <div class="space-y-2">
            <div class="flex justify-between text-xs">
              <span class="text-slate-300 font-semibold">Escenarios de Contingencia:</span>
              <span id="fin-contingency-label" class="font-bold text-amber-300">0%</span>
            </div>
            <div class="grid grid-cols-4 gap-1.5">
              <button onclick="setContingencyPct(0)" class="scen-btn py-1.5 rounded-lg text-xs font-bold border border-white/15 bg-white/10 hover:bg-white/20 transition" data-pct="0">Base 0%</button>
              <button onclick="setContingencyPct(10)" class="scen-btn py-1.5 rounded-lg text-xs font-bold border border-white/15 bg-white/5 hover:bg-white/20 transition" data-pct="10">+10%</button>
              <button onclick="setContingencyPct(20)" class="scen-btn py-1.5 rounded-lg text-xs font-bold border border-white/15 bg-white/5 hover:bg-white/20 transition" data-pct="20">+20%</button>
              <button onclick="setContingencyPct(30)" class="scen-btn py-1.5 rounded-lg text-xs font-bold border border-white/15 bg-white/5 hover:bg-white/20 transition" data-pct="30">+30%</button>
            </div>
            <input id="contingency-slider" type="range" min="0" max="35" step="1" value="0" oninput="setContingencyPct(Number(this.value))" class="w-full accent-indigo-500 cursor-pointer" />
          </div>
        </div>
        <div id="fin-reconciliation-box" class="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5 text-xs"></div>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200/80 card-shadow overflow-hidden">
      <div class="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-slate-900">Flujo de Caja y Saldo al Cierre de Cada Mes</h3>
          <p class="text-xs text-slate-500">Calculado exactamente a partir del libro diario según las fechas activas de tu itinerario.</p>
        </div>
        <span id="highest-burn-month-badge" class="px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold self-start"></span>
      </div>
      <div class="touch-scroll custom-scrollbar">
        <table class="w-full min-w-[980px] text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr class="bg-slate-50 text-slate-500 uppercase text-[11px] tracking-wider border-b border-slate-200">
              <th class="py-3 px-4 font-semibold">Mes</th>
              <th class="py-3 px-3 font-semibold">Destinos del Mes</th>
              <th class="py-3 px-3 font-semibold text-right">Saldo Inicial</th>
              <th class="py-3 px-3 font-semibold text-right">Ingresos</th>
              <th class="py-3 px-3 font-semibold text-right">Fijos Casa</th>
              <th class="py-3 px-3 font-semibold text-right">Estadías</th>
              <th class="py-3 px-3 font-semibold text-right">Traslados</th>
              <th class="py-3 px-3 font-semibold text-right">Exc. + Extras + Cont.</th>
              <th class="py-3 px-3 font-semibold text-right">Gasto Total Mes</th>
              <th class="py-3 px-4 font-semibold text-right">Saldo al Cierre</th>
            </tr>
          </thead>
          <tbody id="monthly-cashflow-body" class="divide-y divide-slate-100"></tbody>
        </table>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="bg-white rounded-2xl border border-slate-200/80 card-shadow overflow-hidden">
        <div class="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-bold text-slate-900">Calendario de Ingresos durante el Viaje</h3>
            <p class="text-xs text-slate-500">Define cuántos meses recibes ingresos y ajusta fechas puntuales si corresponde.</p>
          </div>
          <span id="income-events-sum" class="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200"></span>
        </div>
        <div class="p-4 space-y-2" id="income-events-list"></div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200/80 card-shadow overflow-hidden flex flex-col justify-between">
        <div>
          <div class="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-bold text-slate-900">Gastos Extraordinarios / Puntuales</h3>
              <p class="text-xs text-slate-500">Seguros de viaje, visados, equipamiento o eventos en fecha específica.</p>
            </div>
            <span id="extra-expenses-sum" class="text-xs font-extrabold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200"></span>
          </div>
          <div class="p-4 space-y-2" id="extra-expenses-list"></div>
        </div>
        <div class="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-2">
          <input type="date" id="new-extra-date" class="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5" />
          <input type="text" id="new-extra-label" placeholder="Ej: Seguro de viaje, visas o equipo" class="flex-1 min-w-[150px] text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5" />
          <input type="number" id="new-extra-amount" placeholder="Monto" step="10" class="w-24 text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5" />
          <button onclick="addExtraExpense()" class="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold">+ Agregar</button>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200/80 card-shadow overflow-hidden">
      <div class="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 class="text-base font-bold text-slate-900">Catálogo de Excursiones y Paseos Opcionales</h3>
          <p class="text-xs text-slate-500">Agrega paseos desde la ficha de cada destino y actívalos o desactívalos aquí para simular su impacto.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button onclick="toggleAllExcursions(true)" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700">Activar todas</button>
          <button onclick="toggleAllExcursions(false)" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700">Desactivar todas</button>
          <span id="excursions-badge-summary" class="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold"></span>
        </div>
      </div>
      <div class="touch-scroll custom-scrollbar">
        <table class="w-full min-w-[760px] text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr class="bg-slate-50 text-slate-500 uppercase text-[11px] tracking-wider border-b border-slate-200">
              <th class="py-3 px-4 font-semibold text-center">Activa</th>
              <th class="py-3 px-3 font-semibold">Destino Base</th>
              <th class="py-3 px-3 font-semibold">Excursión / Paseo</th>
              <th class="py-3 px-3 font-semibold">Fecha Imputada</th>
              <th class="py-3 px-3 font-semibold">Duración</th>
              <th class="py-3 px-4 font-semibold">Logística</th>
              <th class="py-3 px-4 font-semibold text-right">Costo Total</th>
            </tr>
          </thead>
          <tbody id="excursions-table-body" class="divide-y divide-slate-100"></tbody>
        </table>
      </div>
    </div>
  </section>
`);
