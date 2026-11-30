import { buildComparisonMatrix } from "./engine.js";

// js/views/view-compare.js — Vista Comparador de Destinos
document.getElementById("app-views-root")?.insertAdjacentHTML("beforeend", `
  <section id="view-compare" class="hidden space-y-6 animate-fade">
    <!-- Cabecera y Parámetros del Escenario -->
    <div class="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 card-shadow space-y-5">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-violet-50 text-violet-700 border border-violet-200">Toma de Decisiones</span>
            <h2 class="text-xl font-bold text-slate-900">Comparador de Destinos</h2>
          </div>
          <p class="text-xs sm:text-sm text-slate-500 mt-1">Compara hasta 4 alternativas lado a lado según costos estimados, temporada, movilidad, duración sugerida y actividades.</p>
        </div>

        <!-- Buscador para agregar candidato -->
        <div class="relative w-full lg:w-80">
          <div class="flex items-center gap-1.5">
            <input type="text" id="cmp-city-search"
              oninput="handleComparatorCitySearch(this.value)"
              placeholder="Buscar ciudad para comparar (ej. Lisboa)..."
              class="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500" />
          </div>
          <div id="cmp-search-dropdown" class="hidden absolute right-0 left-0 mt-1.5 bg-white rounded-xl shadow-xl border border-slate-200 z-30 max-h-64 overflow-y-auto divide-y divide-slate-100"></div>
        </div>
      </div>

      <!-- Controles de Escenario Compartido -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100">
        <div>
          <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Mes tentativo del viaje</label>
          <select id="cmp-target-month" onchange="updateComparatorSettings('targetMonth', Number(this.value))"
            class="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700">
            <option value="1">Enero</option>
            <option value="2">Febrero</option>
            <option value="3">Marzo</option>
            <option value="4">Abril</option>
            <option value="5">Mayo</option>
            <option value="6">Junio</option>
            <option value="7">Julio</option>
            <option value="8">Agosto</option>
            <option value="9">Septiembre</option>
            <option value="10">Octubre</option>
            <option value="11">Noviembre</option>
            <option value="12">Diciembre</option>
          </select>
        </div>

        <div>
          <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Días a evaluar</label>
          <input type="number" id="cmp-target-days" min="1" max="90"
            onchange="updateComparatorSettings('targetDays', Math.max(1, Number(this.value) || 1))"
            class="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700" />
        </div>

        <div>
          <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">Estilo del viaje</label>
          <select id="cmp-mode-category" onchange="updateComparatorSettings('modeCategory', this.value)"
            class="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700">
            <option value="Vacaciones">🏖️ Vacaciones</option>
            <option value="Trabajo remoto">💻 Trabajo remoto</option>
            <option value="Híbrido">⚖️ Híbrido</option>
          </select>
        </div>
      </div>
    </div>

    <!-- Contenedor de Tabla Comparativa -->
    <div id="cmp-matrix-container"></div>
  </section>
`);

let cmpSearchTimer = null;
let cmpSearchCache = [];

function handleComparatorCitySearch(query) {
  clearTimeout(cmpSearchTimer);
  const dropdown = document.getElementById("cmp-search-dropdown");
  if (!dropdown) return;

  if (!query || query.trim().length < 2) {
    dropdown.classList.add("hidden");
    return;
  }

  cmpSearchTimer = setTimeout(async () => {
    if (!window.CityResolver) return;
    dropdown.innerHTML = `<div class="p-3 text-xs text-slate-500">Buscando ciudades...</div>`;
    dropdown.classList.remove("hidden");
    try {
      cmpSearchCache = await window.CityResolver.searchCitiesOnline(query);
      if (!cmpSearchCache.length) {
        dropdown.innerHTML = `<div class="p-3 text-xs text-slate-500">Sin resultados para "${query}"</div>`;
        return;
      }
      dropdown.innerHTML = cmpSearchCache.map((c, idx) => `
        <button type="button" onclick="selectComparatorSearchResult(${idx})"
          class="w-full text-left px-3 py-2.5 hover:bg-indigo-50 transition flex items-center justify-between gap-2">
          <div>
            <div class="text-xs font-bold text-slate-800">${c.flag} ${c.city}, ${c.country}</div>
            <div class="text-[11px] text-slate-500">${c.priceTierLabel}</div>
          </div>
          <span class="text-[11px] font-bold text-indigo-600">+ Comparar</span>
        </button>
      `).join("");
    } catch (e) {
      dropdown.innerHTML = `<div class="p-3 text-xs text-rose-600">Error al buscar ciudades</div>`;
    }
  }, 300);
}

async function selectComparatorSearchResult(idx) {
  const geo = cmpSearchCache[idx];
  const dropdown = document.getElementById("cmp-search-dropdown");
  const input = document.getElementById("cmp-city-search");
  if (dropdown) dropdown.classList.add("hidden");
  if (input) input.value = "";
  if (!geo) return;
  await addComparatorCandidateFromGeo(geo);
}

function toggleComparatorMonth(candId, bucket, monthNum) {
  updateComparatorCandidate(candId, (prof) => {
    const arr = prof.seasonality[bucket];
    const i = arr.indexOf(monthNum);
    if (i >= 0) arr.splice(i, 1);
    else arr.push(monthNum);
  });
}

export function renderCompareView() {
  const container = document.getElementById("cmp-matrix-container");
  if (!container) return;

  const matrix = buildComparisonMatrix();
  if (!matrix) return;

  const monthSel = document.getElementById("cmp-target-month");
  const daysInp = document.getElementById("cmp-target-days");
  const modeSel = document.getElementById("cmp-mode-category");
  if (monthSel) monthSel.value = String(matrix.targetMonth);
  if (daysInp) daysInp.value = String(matrix.targetDays);
  if (modeSel) modeSel.value = window.AppRuntime?.getState()?.comparator?.modeCategory || "Vacaciones";

  if (matrix.items.length === 0) {
    container.innerHTML = `
      <div class="bg-white rounded-2xl p-10 text-center border border-slate-200/80 card-shadow space-y-2">
        <div class="text-3xl">⚖️</div>
        <h3 class="text-base font-bold text-slate-800">Aún no hay destinos en el comparador</h3>
        <p class="text-xs text-slate-500 max-w-md mx-auto">Usa el buscador de arriba para agregar entre 2 y 4 ciudades y comparar sus costos, mejor época, transporte y actividades.</p>
      </div>`;
    return;
  }

  const monthShort = ["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
  const seasonBadgeMap = {
    ideal: `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">✅ Temporada Ideal</span>`,
    aceptable: `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">🌤️ Temporada Media</span>`,
    evitar: `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">⚠️ Evitar Mes</span>`,
    desconocido: `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">Sin definir</span>`
  };

  const cols = matrix.items;

  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200/80 card-shadow touch-scroll custom-scrollbar">
      <table class="w-full text-left border-collapse min-w-[720px]">
        <thead>
          <tr class="border-b border-slate-200 bg-slate-50/70">
            <th class="p-4 text-xs font-bold uppercase tracking-wider text-slate-400 w-44 align-top">Criterio</th>
            ${cols.map(({ profile, metrics }) => {
              const isCheapest = profile.id === matrix.cheapestId;
              const flag = profile.metaGeo?.flag || "🌍";
              return `
                <th class="p-4 align-top border-l border-slate-200/70 min-w-[230px]">
                  <div class="flex items-start justify-between gap-2">
                    <div>
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-base">${flag}</span>
                        <span class="text-sm font-bold text-slate-900">${profile.name}</span>
                        ${isCheapest ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">Más económico</span>` : ""}
                      </div>
                      <p class="text-[11px] font-medium text-slate-500 mt-0.5">${profile.country} · ${profile.metaGeo?.priceTierLabel || ""}</p>
                    </div>
                    <button type="button" onclick="removeComparatorCandidate('${profile.id}')" title="Quitar"
                      class="text-slate-400 hover:text-rose-600 text-xs font-bold px-1.5 py-0.5 rounded">✕</button>
                  </div>
                </th>`;
            }).join("")}
          </tr>
        </thead>

        <tbody class="divide-y divide-slate-200/80 text-xs">
          <!-- FILA 1: COSTOS -->
          <tr>
            <td class="p-4 font-bold text-slate-700 bg-slate-50/40 align-top">
              💰 Costos Estimados
              <div class="text-[11px] font-normal text-slate-400 mt-0.5">${matrix.targetDays} días · ${matrix.travelers} pax</div>
            </td>
            ${cols.map(({ profile, metrics }) => `
              <td class="p-4 border-l border-slate-200/70 align-top space-y-2.5">
                <div class="p-2.5 rounded-xl bg-indigo-50/60 border border-indigo-100">
                  <div class="text-[11px] text-indigo-700 font-semibold">Total grupo (${matrix.targetDays}d)</div>
                  <div class="text-base font-extrabold text-indigo-950">${fmtMoney(metrics.totalForGroup)}</div>
                  <div class="text-[11px] text-slate-500">${fmtMoney(metrics.dailyPerPerson)} / día por persona</div>
                </div>
                <div class="grid grid-cols-2 gap-1.5 text-[11px]">
                  <label class="block">
                    <span class="text-slate-400">Aloj/día</span>
                    <input type="number" value="${profile.dailyCosts.accommodation}"
                      onchange="updateComparatorCandidate('${profile.id}', p => p.dailyCosts.accommodation = Math.max(0, Number(this.value)||0))"
                      class="w-full mt-0.5 px-2 py-1 bg-slate-50 border border-slate-200 rounded font-semibold" />
                  </label>
                  <label class="block">
                    <span class="text-slate-400">Comida/día</span>
                    <input type="number" value="${profile.dailyCosts.food}"
                      onchange="updateComparatorCandidate('${profile.id}', p => p.dailyCosts.food = Math.max(0, Number(this.value)||0))"
                      class="w-full mt-0.5 px-2 py-1 bg-slate-50 border border-slate-200 rounded font-semibold" />
                  </label>
                  <label class="block">
                    <span class="text-slate-400">Transp/día</span>
                    <input type="number" value="${profile.dailyCosts.localTransport}"
                      onchange="updateComparatorCandidate('${profile.id}', p => p.dailyCosts.localTransport = Math.max(0, Number(this.value)||0))"
                      class="w-full mt-0.5 px-2 py-1 bg-slate-50 border border-slate-200 rounded font-semibold" />
                  </label>
                  <label class="block">
                    <span class="text-slate-400">Ocio/día</span>
                    <input type="number" value="${profile.dailyCosts.activities}"
                      onchange="updateComparatorCandidate('${profile.id}', p => p.dailyCosts.activities = Math.max(0, Number(this.value)||0))"
                      class="w-full mt-0.5 px-2 py-1 bg-slate-50 border border-slate-200 rounded font-semibold" />
                  </label>
                </div>
              </td>
            `).join("")}
          </tr>

          <!-- FILA 2: TEMPORADA -->
          <tr>
            <td class="p-4 font-bold text-slate-700 bg-slate-50/40 align-top">
              🌦️ Temporada & Clima
              <div class="text-[11px] font-normal text-slate-400 mt-0.5">Clic en meses ideales</div>
            </td>
            ${cols.map(({ profile, metrics }) => `
              <td class="p-4 border-l border-slate-200/70 align-top space-y-2">
                <div>${seasonBadgeMap[metrics.seasonStatus]}</div>
                <div class="flex flex-wrap gap-1">
                  ${monthShort.map((mLabel, i) => {
                    const mNum = i + 1;
                    const active = profile.seasonality.bestMonths.includes(mNum);
                    return `<button type="button" onclick="toggleComparatorMonth('${profile.id}', 'bestMonths', ${mNum})"
                      class="w-6 h-6 rounded text-[10px] font-bold transition active?"bg-emerald-600text-white":"bg-slate-100text-slate-500hover:bg-slate-200"">{mLabel}</button>`;
                  }).join("")}
                </div>
                <input type="text" value="${profile.seasonality.weatherSummary}"
                  onchange="updateComparatorCandidate('${profile.id}', p => p.seasonality.weatherSummary = this.value)"
                  placeholder="Notas de clima..."
                  class="w-full px-2 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded text-slate-700" />
              </td>
            `).join("")}
          </tr>

          <!-- FILA 3: DURACIÓN SUGERIDA -->
          <tr>
            <td class="p-4 font-bold text-slate-700 bg-slate-50/40 align-top">
              ⏳ Duración Sugerida
              <div class="text-[11px] font-normal text-slate-400 mt-0.5">Mín / Ideal / Máx días</div>
            </td>
            ${cols.map(({ profile, metrics }) => `
              <td class="p-4 border-l border-slate-200/70 align-top space-y-2">
                <div class="flex items-center gap-1.5">
                  <input type="number" min="1" value="${profile.suggestedDuration.minDays}"
                    onchange="updateComparatorCandidate('${profile.id}', p => p.suggestedDuration.minDays = Math.max(1, Number(this.value)||1))"
                    class="w-12 px-1.5 py-1 bg-slate-50 border border-slate-200 rounded text-center font-semibold" title="Mínimo" />
                  <span class="text-slate-400">/</span>
                  <input type="number" min="1" value="${profile.suggestedDuration.idealDays}"
                    onchange="updateComparatorCandidate('${profile.id}', p => p.suggestedDuration.idealDays = Math.max(1, Number(this.value)||1))"
                    class="w-12 px-1.5 py-1 bg-indigo-50 border border-indigo-200 rounded text-center font-bold text-indigo-700" title="Ideal" />
                  <span class="text-slate-400">/</span>
                  <input type="number" min="1" value="${profile.suggestedDuration.maxDays}"
                    onchange="updateComparatorCandidate('${profile.id}', p => p.suggestedDuration.maxDays = Math.max(1, Number(this.value)||1))"
                    class="w-12 px-1.5 py-1 bg-slate-50 border border-slate-200 rounded text-center font-semibold" title="Máximo" />
                  <span class="text-[11px] text-slate-500">días</span>
                </div>
                <div class="text-[11px] ${metrics.fitsDuration ? "text-emerald-700 font-semibold" : "text-amber-700"}">
                  ${metrics.fitsDuration
                    ? `✓ Tus ${matrix.targetDays} días calzan perfecto`
                    : `Plan actual: ${matrix.targetDays}d (ideal: ${profile.suggestedDuration.idealDays}d)`}
                </div>
              </td>
            `).join("")}
          </tr>

          <!-- FILA 4: MOVILIDAD -->
          <tr>
            <td class="p-4 font-bold text-slate-700 bg-slate-50/40 align-top">
              🚆 Movilidad Local
            </td>
            ${cols.map(({ profile }) => `
              <td class="p-4 border-l border-slate-200/70 align-top space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] text-slate-500">Transporte:</span>
                  <select onchange="updateComparatorCandidate('${profile.id}', p => p.mobility.publicTransport = this.value)"
                    class="px-2 py-1 text-[11px] font-semibold bg-slate-50 border border-slate-200 rounded">
                    <option value="excelente" ${profile.mobility.publicTransport === "excelente" ? "selected" : ""}>Excelente</option>
                    <option value="bueno" ${profile.mobility.publicTransport === "bueno" ? "selected" : ""}>Bueno</option>
                    <option value="regular" ${profile.mobility.publicTransport === "regular" ? "selected" : ""}>Regular</option>
                    <option value="requiere_auto" ${profile.mobility.publicTransport === "requiere_auto" ? "selected" : ""}>Requiere auto</option>
                  </select>
                </div>
                <label class="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                  <input type="checkbox" ${profile.mobility.carNeeded ? "checked" : ""}
                    onchange="updateComparatorCandidate('${profile.id}', p => p.mobility.carNeeded = this.checked)" />
                  <span>Conviene arrendar auto</span>
                </label>
                <input type="text" value="${profile.mobility.notes}"
                  onchange="updateComparatorCandidate('${profile.id}', p => p.mobility.notes = this.value)"
                  placeholder="Notas de transporte/aeropuerto..."
                  class="w-full px-2 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded text-slate-700" />
              </td>
            `).join("")}
          </tr>

          <!-- FILA 5: ACTIVIDADES -->
          <tr>
            <td class="p-4 font-bold text-slate-700 bg-slate-50/40 align-top">
              🎯 Actividades Top
            </td>
            ${cols.map(({ profile }) => `
              <td class="p-4 border-l border-slate-200/70 align-top space-y-2">
                <ul class="space-y-1 text-[11px] text-slate-700">
                  ${profile.activities.highlights.length
                    ? profile.activities.highlights.map(h => `<li>• ${h}</li>`).join("")
                    : `<li class="text-slate-400 italic">Sin highlights registrados</li>`}
                </ul>
                <input type="text"
                  placeholder="+ Agregar actividad (Enter)"
                  onkeydown="if(event.key==='Enter' && this.value.trim()){ updateComparatorCandidate('${profile.id}', p => p.activities.highlights.push(this.value.trim())); this.value=''; }"
                  class="w-full px-2 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded" />
              </td>
            `).join("")}
          </tr>

          <!-- FILA 6: ACCIÓN GANADOR -->
          <tr class="bg-slate-50/60">
            <td class="p-4 font-bold text-slate-700 align-middle">
              🏆 Decisión
            </td>
            ${cols.map(({ profile }) => `
              <td class="p-4 border-l border-slate-200/70">
                <button type="button" onclick="promoteCandidateToDestination('${profile.id}')"
                  class="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition">
                  + Llevar al Itinerario
                </button>
              </td>
            `).join("")}
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

// Puentes temporales para renderizado y atributos inline heredados.
window.renderCompareView = renderCompareView;
window.handleComparatorCitySearch = handleComparatorCitySearch;
window.selectComparatorSearchResult = selectComparatorSearchResult;
window.toggleComparatorMonth = toggleComparatorMonth;



