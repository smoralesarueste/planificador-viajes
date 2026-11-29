// js/engine.js — Motor Universal de Única Fuente de Verdad (Desde Cero / Multi-Viaje)
let STATE = null;
let MODEL = null;
let activeTab = "dashboard";
let destFilters = { zone: "all", mode: "all" };
let calendarMode = "grid";
let selectedCalendarMonth = "all";
let openModalDestId = null;

function parseISO(iso) {
  const parts = String(iso || "2027-01-01").split("-").map(Number);
  return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0));
}
function toISO(dt) { return dt.toISOString().slice(0, 10); }
function addDays(iso, n) { const dt = parseISO(iso); dt.setUTCDate(dt.getUTCDate() + n); return toISO(dt); }
function diffDays(isoStart, isoEnd) { return Math.round((parseISO(isoEnd) - parseISO(isoStart)) / 86400000); }

function fmtShortDate(iso) {
  if (!iso || iso.length < 10) return "—";
  const months = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  const parts = iso.split("-").map(Number);
  return `${parts[2]} ${months[parts[1] - 1]}`;
}

function fmtMoney(val) {
  const cur = (STATE && STATE.meta && STATE.meta.currency) || "USD";
  const sym = cur === "EUR" ? "€ " : (cur === "CLP" ? "CLP$ " : "US$ ");
  const sign = val < 0 ? "-" : "";
  return sign + sym + Math.abs(Math.round(val || 0)).toLocaleString("es-CL");
}
// Alias para compatibilidad con charts.js y airbnb.js
function fmtUSD(val) { return fmtMoney(val); }

function integerSlice(totalInt, count, index) {
  if (count <= 0) return 0;
  return Math.round(((index + 1) * totalInt) / count) - Math.round((index * totalInt) / count);
}

function getMonthRange(startIso, endIso) {
  const out = [];
  let curYm = startIso.slice(0, 7);
  const endYm = endIso.slice(0, 7);
  let safety = 0;
  while (curYm <= endYm && safety < 36) {
    out.push(curYm);
    const [y, m] = curYm.split("-").map(Number);
    const ny = m === 12 ? y + 1 : y;
    const nm = m === 12 ? 1 : m + 1;
    curYm = `${ny}-${String(nm).padStart(2, "0")}`;
    safety++;
  }
  return out;
}

function daysInMonth(ym) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function buildPaydayEvents(rule, monthlyAmount, startIso, count) {
  const total = Math.max(0, Math.round(Number(count) || 0));
  if (total === 0 || monthlyAmount <= 0) return [];
  const [sy, sm] = startIso.slice(0, 7).split("-").map(Number);
  const events = [];
  for (let i = 0; i < total; i++) {
    const mIdx = (sm - 1) + i;
    const y = sy + Math.floor(mIdx / 12);
    const m = (mIdx % 12) + 1;
    const ym = `${y}-${String(m).padStart(2, "0")}`;
    const lastDay = daysInMonth(ym);
    let day = lastDay;
    if (rule === "day1") day = 1;
    else if (rule === "day15") day = 15;
    else if (rule === "day28") day = 28;
    else if (rule === "day30") day = Math.min(30, lastDay);
    else {
      let dt = parseISO(`${ym}-${String(day).padStart(2, "0")}`);
      while (dt.getUTCDay() === 0 || dt.getUTCDay() === 6) {
        day--;
        dt = parseISO(`${ym}-${String(day).padStart(2, "0")}`);
      }
    }
    events.push({
      id: `inc_${i + 1}`,
      date: `${ym}-${String(day).padStart(2, "0")}`,
      label: `Ingreso #${i + 1} (${ym})`,
      amount: Math.round(Number(monthlyAmount) || 0)
    });
  }
  return events;
}

// Sincroniza coordenadas y POIs dinámicos con map.js y city-map.js sin editar esos archivos
function syncExternalMapDictionaries(computedDestinations) {
  computedDestinations.forEach(d => {
    if (typeof CITY_COORDS !== "undefined" && Number.isFinite(d.lat) && Number.isFinite(d.lng)) {
      CITY_COORDS[d.city] = [d.lat, d.lng];
    }
    if (typeof CITY_POIS !== "undefined" && Array.isArray(d.pois) && d.pois.length > 0 && Number.isFinite(d.lat) && Number.isFinite(d.lng)) {
      CITY_POIS[d.id] = {
        center: [d.lat, d.lng],
        zoom: 13,
        places: d.pois
      };
    }
  });
}

function recomputeModel() {
  const fa = STATE.financialAssumptions;
  const pax = Math.max(1, Number(STATE.meta?.travelers) || 2);

  if (fa.paydayRule !== "custom") {
    STATE.incomeEvents = buildPaydayEvents(fa.paydayRule, fa.monthlyIncome, fa.tripStartDate, fa.incomeMonthsCount);
  }

  // 1. Destinos secuenciales
  let cursorDate = fa.tripStartDate;
  const computedDestinations = STATE.destinations.map((d, idx) => {
    const nights = Math.max(1, Math.round(Number(d.nights) || 1));
    d.nights = nights;
    const arrivalDate = cursorDate;
    const checkoutDate = addDays(arrivalDate, nights);
    cursorDate = checkoutDate;

    const destExcursions = STATE.optionalExcursions.filter(e => e.destId === d.id);
    destExcursions.forEach(e => {
      const clampedOffset = Math.min(Math.max(0, e.dayOffset || 0), nights - 1);
      e.computedDate = addDays(arrivalDate, clampedOffset);
    });
    const activeExcursionsCost = destExcursions.filter(e => e.active).reduce((s, e) => s + (Number(e.cost) || 0), 0);

    const aloj = Math.max(0, Math.round(Number(d.budget?.aloj) || 0));
    const vida = Math.max(0, Math.round(Number(d.budget?.vida) || 0));
    const transp = Math.max(0, Math.round(Number(d.budget?.transp) || 0));
    const ocio = Math.max(0, Math.round(Number(d.budget?.ocio) || 0));
    d.budget = { aloj, vida, transp, ocio };

    const baseStayTotal = aloj + vida + transp + ocio;
    const totalWithExcursions = baseStayTotal + activeExcursionsCost;
    if (!d.prepaidDate || d.prepaidDate < fa.tripStartDate) d.prepaidDate = arrivalDate;

    return {
      ...d,
      order: idx + 1,
      arrivalDate,
      checkoutDate,
      baseStayTotal,
      activeExcursionsCost,
      totalWithExcursions,
      costPerNight: Math.round(baseStayTotal / nights),
      avgDailyWithExc: Math.round(totalWithExcursions / nights),
      destExcursions
    };
  });

  syncExternalMapDictionaries(computedDestinations);

  // CASO BASE: VIAJE VACÍO (0 DESTINOS)
  if (computedDestinations.length === 0) {
    const initSav = Math.round(Number(fa.initialSavings) || 0);
    const retCost = fa.returnFlightConfig?.enabled ? Math.max(0, Math.round(Number(fa.returnFlightConfig.cost) || 0)) : 0;
    MODEL = {
      isEmpty: true,
      computedDestinations: [],
      syncedInterTransfers: [],
      returnFlightEntity: null,
      allTransfers: [],
      dailyCalendarEvents: [],
      monthlyRows: [],
      totalNights: 0,
      totalDaysCount: 0,
      tripStartDate: fa.tripStartDate,
      tripEndDate: fa.tripStartDate,
      schengen: { totalPresenceDays: 0, maxRolling180: 0, remainingMargin: 90, exceeded: false },
      milestoneCheck: { enabled: !!fa.fixedMilestone?.enabled, inRange: false, actualCity: "Sin destinos" },
      totals: {
        initialSavings: initSav,
        totalIncome: 0,
        totalResources: initSav,
        catAloj: 0, catVida: 0, catTranspLocal: 0, catOcio: 0, catStaysBase: 0,
        catInterTransfers: 0, catReturnFlight: retCost,
        catExcursions: 0, catChileBase: 0, catExtra: 0, catContingency: 0,
        totalExpenses: retCost,
        finalBalance: initSav - retCost,
        savingsUsed: Math.min(initSav, retCost),
        minBalanceDay: { iso: fa.tripStartDate, closingBalance: initSav - retCost, stayDest: { city: "Sin destinos" } },
        highestBurnMonth: { label: "—", totalExpense: 0, monthKey: "" }
      }
    };
    saveState();
    renderAll();
    return;
  }

  const tripEndDate = cursorDate;
  const totalNights = computedDestinations.reduce((s, d) => s + d.nights, 0);

  // 2. Traslados intermedios (1..N-1) + Regreso opcional
  const syncedInterTransfers = [];
  for (let i = 0; i < computedDestinations.length - 1; i++) {
    const origin = computedDestinations[i];
    const target = computedDestinations[i + 1];
    let existing = STATE.transfers.find(t => t.fromDestId === origin.id && t.toDestId === target.id);
    if (!existing) {
      const sug = (typeof CityResolver !== "undefined")
        ? CityResolver.suggestTransferMeta(origin, target, pax)
        : { transportMode: "Por definir", duration: "Revisar", cost: 60 * pax, notes: "Traslado estimado." };
      existing = {
        id: `tr_${origin.id}_${target.id}`,
        fromDestId: origin.id,
        toDestId: target.id,
        transportMode: sug.transportMode,
        duration: sug.duration,
        cost: sug.cost,
        status: "Estimado",
        prepaid: false,
        prepaidDate: origin.checkoutDate,
        needsReview: true,
        notes: sug.notes
      };
    }
    const depDate = origin.checkoutDate;
    syncedInterTransfers.push({
      ...existing,
      order: i + 1,
      fromDestId: origin.id,
      toDestId: target.id,
      fromCity: origin.city,
      toCity: target.city,
      fromCountry: origin.country,
      toCountry: target.country,
      fromSchengen: !!origin.schengen,
      toSchengen: !!target.schengen,
      depDate,
      arrDate: target.arrivalDate,
      cost: Math.max(0, Math.round(Number(existing.cost) || 0)),
      effectiveChargeDate: (existing.prepaid && existing.prepaidDate) ? existing.prepaidDate : depDate,
      isReturnFlight: false
    });
  }

  STATE.transfers = syncedInterTransfers.map(t => ({
    id: t.id, fromDestId: t.fromDestId, toDestId: t.toDestId,
    transportMode: t.transportMode, duration: t.duration, cost: t.cost,
    status: t.status, prepaid: t.prepaid, prepaidDate: t.prepaidDate,
    needsReview: t.needsReview, notes: t.notes
  }));

  const rf = fa.returnFlightConfig;
  const lastDest = computedDestinations[computedDestinations.length - 1];
  const allTransfers = [...syncedInterTransfers];
  let returnFlightEntity = null;

  if (rf && rf.enabled) {
    returnFlightEntity = {
      id: "t_return",
      order: computedDestinations.length,
      fromDestId: lastDest.id,
      toDestId: "HOME",
      fromCity: lastDest.city,
      toCity: rf.destinationLabel || "Casa / Regreso",
      fromCountry: lastDest.country,
      toCountry: "Regreso",
      fromSchengen: !!lastDest.schengen,
      toSchengen: false,
      depDate: tripEndDate,
      arrDate: addDays(tripEndDate, 1),
      transportMode: "Traslado / Vuelo de regreso",
      duration: "Configurable",
      cost: Math.max(0, Math.round(Number(rf.cost) || 0)),
      status: rf.status || "Estimado",
      prepaid: !!rf.prepaid,
      prepaidDate: rf.prepaidDate || tripEndDate,
      effectiveChargeDate: (rf.prepaid && rf.prepaidDate) ? rf.prepaidDate : tripEndDate,
      needsReview: false,
      notes: rf.notes || "Regreso final al terminar el viaje.",
      isReturnFlight: true
    };
    allTransfers.push(returnFlightEntity);
  }

  // 3. Libro Diario de Flujo de Caja
  const totalDaysCount = diffDays(fa.tripStartDate, tripEndDate) + 1;
  const clampDate = (iso) => (!iso || iso < fa.tripStartDate) ? fa.tripStartDate : (iso > tripEndDate ? tripEndDate : iso);

  const dailyBuckets = {};
  for (let i = 0; i < totalDaysCount; i++) {
    dailyBuckets[addDays(fa.tripStartDate, i)] = {
      income: 0, incomeItems: [],
      stayDaily: 0, prepaidAloj: 0,
      transfer: 0, transferItems: [],
      excursions: 0, excursionItems: [],
      homeBase: 0,
      extra: 0, extraItems: []
    };
  }

  STATE.incomeEvents.forEach(inc => {
    const dIso = clampDate(inc.date);
    const amt = Math.max(0, Math.round(Number(inc.amount) || 0));
    dailyBuckets[dIso].income += amt;
    dailyBuckets[dIso].incomeItems.push({ ...inc, amount: amt });
  });

  if (Number(fa.homeBaseMonthly) > 0) {
    const tripMonths = getMonthRange(fa.tripStartDate, tripEndDate);
    tripMonths.forEach((ym, mIdx) => {
      // Si el primer mes empieza pasado el día 20 o el último termina antes del día 5, no se cobra mes parcial
      if (mIdx === 0 && Number(fa.tripStartDate.slice(8, 10)) > 20) return;
      if (mIdx === tripMonths.length - 1 && mIdx > 0 && Number(tripEndDate.slice(8, 10)) < 5) return;
      const dayStr = String(Math.min(daysInMonth(ym), Number(fa.homeBaseDay) || 5)).padStart(2, "0");
      const targetIso = clampDate(`${ym}-${dayStr}`);
      dailyBuckets[targetIso].homeBase += Math.round(Number(fa.homeBaseMonthly));
    });
  }

  computedDestinations.forEach(dest => {
    const dailyDist = dest.prepaidAloj
      ? (dest.budget.vida + dest.budget.transp + dest.budget.ocio)
      : dest.baseStayTotal;
    if (dest.prepaidAloj && dest.budget.aloj > 0) {
      dailyBuckets[clampDate(dest.prepaidDate || dest.arrivalDate)].prepaidAloj += dest.budget.aloj;
    }
    for (let k = 0; k < dest.nights; k++) {
      dailyBuckets[addDays(dest.arrivalDate, k)].stayDaily += integerSlice(dailyDist, dest.nights, k);
    }
  });

  allTransfers.forEach(tr => {
    const tDate = clampDate(tr.effectiveChargeDate);
    dailyBuckets[tDate].transfer += tr.cost;
    dailyBuckets[tDate].transferItems.push(tr);
  });

  STATE.optionalExcursions.filter(e => e.active).forEach(exc => {
    const eDate = clampDate(exc.computedDate);
    const c = Math.max(0, Math.round(Number(exc.cost) || 0));
    dailyBuckets[eDate].excursions += c;
    dailyBuckets[eDate].excursionItems.push(exc);
  });

  STATE.extraExpenses.forEach(ex => {
    const xDate = clampDate(ex.date);
    const c = Math.max(0, Math.round(Number(ex.amount) || 0));
    dailyBuckets[xDate].extra += c;
    dailyBuckets[xDate].extraItems.push({ ...ex, amount: c });
  });

  // 4. Calendario Diario + Contingencia + Schengen
  const dayNames = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const dailyCalendarEvents = [];

  let totalVarBase = 0;
  for (let i = 0; i < totalDaysCount; i++) {
    const b = dailyBuckets[addDays(fa.tripStartDate, i)];
    totalVarBase += (b.stayDaily + b.prepaidAloj + b.transfer + b.excursions + b.extra);
  }
  const targetCont = Math.round((totalVarBase * (Number(fa.contingencyPct) || 0)) / 100);
  let runVar = 0, prevCont = 0;
  let runningBalance = Math.round(Number(fa.initialSavings) || 0);
  let schengenTotalUsed = 0, maxRolling180 = 0;
  const schengenFlags = [];

  const fm = fa.fixedMilestone || {};

  for (let i = 0; i < totalDaysCount; i++) {
    const iso = addDays(fa.tripStartDate, i);
    const dt = parseISO(iso);
    const dow = dt.getUTCDay();
    const isWeekend = (dow === 0 || dow === 6);
    const isFinalDay = (iso === tripEndDate);

    let stayDest = computedDestinations.find(d => iso >= d.arrivalDate && iso < d.checkoutDate);
    if (!stayDest && isFinalDay) stayDest = computedDestinations[computedDestinations.length - 1];

    const travelToday = allTransfers.find(t => t.depDate === iso) || null;
    const schengenPresent = STATE.meta?.schengenEnabled
      ? ((!isFinalDay && stayDest.schengen) || (travelToday && travelToday.fromSchengen))
      : false;

    schengenFlags.push(schengenPresent ? 1 : 0);
    if (schengenPresent) schengenTotalUsed++;

    let rollingSum = 0;
    for (let w = Math.max(0, i - 179); w <= i; w++) rollingSum += schengenFlags[w];
    if (rollingSum > maxRolling180) maxRolling180 = rollingSum;

    let dayModality = stayDest.mode;
    let modalityType = "vacation";
    let badgeClass = "bg-sky-50 text-sky-700 border-sky-200";

    if (travelToday) {
      dayModality = `Traslado (${travelToday.fromCity} → ${travelToday.toCity})`;
      modalityType = "transfer";
      badgeClass = "bg-rose-50 text-rose-700 border-rose-200";
    } else if (stayDest.modeCategory === "Trabajo remoto") {
      if (!isWeekend) {
        dayModality = "Trabajo remoto (L–V)";
        modalityType = "work";
        badgeClass = "bg-indigo-50 text-indigo-700 border-indigo-200";
      } else {
        dayModality = "Libre / Fin de semana";
        modalityType = "weekend";
        badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
      }
    } else if (stayDest.modeCategory === "Híbrido") {
      modalityType = "hybrid";
      badgeClass = "bg-purple-50 text-purple-700 border-purple-200";
    }

    const milestones = [];
    if (fm.enabled && fm.date === iso) {
      milestones.push({ kind: "milestone", text: `📌 ${fm.label || "Hito fijo"}` });
    }
    if (travelToday && STATE.meta?.schengenEnabled && travelToday.fromSchengen && !travelToday.toSchengen) {
      milestones.push({ kind: "schengen", text: `Salida Schengen (${schengenTotalUsed}d presencia)` });
    }

    const b = dailyBuckets[iso];
    b.excursionItems.forEach(ex => milestones.push({ kind: "excursion", text: `Paseo: ${ex.name} (${fmtMoney(ex.cost)})` }));
    b.incomeItems.forEach(inc => milestones.push({ kind: "income", text: `+${fmtMoney(inc.amount)} Ingreso` }));
    if (b.homeBase > 0) milestones.push({ kind: "home", text: `-${fmtMoney(b.homeBase)} Gasto fijo base` });

    const dayVar = b.stayDaily + b.prepaidAloj + b.transfer + b.excursions + b.extra;
    runVar += dayVar;
    const cumCont = totalVarBase > 0 ? Math.round((runVar * targetCont) / totalVarBase) : 0;
    const dayCont = cumCont - prevCont;
    prevCont = cumCont;

    const totalDayExpense = dayVar + b.homeBase + dayCont;
    const openingBalance = runningBalance;
    const closingBalance = openingBalance + b.income - totalDayExpense;
    runningBalance = closingBalance;

    dailyCalendarEvents.push({
      dayNumber: i + 1,
      iso,
      monthKey: iso.slice(0, 7),
      dayOfMonth: dt.getUTCDate(),
      dow,
      dowName: dayNames[dow],
      isWeekend,
      isFinalCheckoutDay: isFinalDay,
      stayDest,
      travelToday,
      schengenPresent,
      schengenCumulative: schengenTotalUsed,
      schengenRolling180: rollingSum,
      dayModality,
      modalityType,
      badgeClass,
      milestones,
      income: b.income,
      expenses: {
        stayDaily: b.stayDaily,
        prepaidAloj: b.prepaidAloj,
        transfer: b.transfer,
        excursions: b.excursions,
        chileBase: b.homeBase,
        extra: b.extra,
        contingency: dayCont,
        total: totalDayExpense
      },
      openingBalance,
      closingBalance
    });
  }

  // 5. Resumen Mensual y Totales
  const mLabels = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
  const monthlyMap = {};
  dailyCalendarEvents.forEach(ev => {
    if (!monthlyMap[ev.monthKey]) {
      const [yy, mm] = ev.monthKey.split("-").map(Number);
      monthlyMap[ev.monthKey] = {
        monthKey: ev.monthKey,
        label: `${mLabels[mm - 1]} ${yy}`,
        daysCount: 0,
        cities: new Set(),
        startBalance: ev.openingBalance,
        income: 0,
        chileBase: 0,
        stays: 0,
        transfers: 0,
        excursionsAndExtras: 0,
        totalExpense: 0,
        endBalance: ev.closingBalance
      };
    }
    const m = monthlyMap[ev.monthKey];
    m.daysCount++;
    m.cities.add(ev.stayDest.city);
    m.income += ev.income;
    m.chileBase += ev.expenses.chileBase;
    m.stays += (ev.expenses.stayDaily + ev.expenses.prepaidAloj);
    m.transfers += ev.expenses.transfer;
    m.excursionsAndExtras += (ev.expenses.excursions + ev.expenses.extra + ev.expenses.contingency);
    m.totalExpense += ev.expenses.total;
    m.endBalance = ev.closingBalance;
  });

  const monthlyRows = Object.values(monthlyMap).map(m => ({ ...m, citiesLabel: Array.from(m.cities).join(", ") }));
  let highestBurnMonth = monthlyRows[0] || { label: "—", totalExpense: 0, monthKey: "" };
  monthlyRows.forEach(m => { if (m.totalExpense > highestBurnMonth.totalExpense) highestBurnMonth = m; });

  let minBalanceDay = dailyCalendarEvents[0];
  dailyCalendarEvents.forEach(d => { if (d.closingBalance < minBalanceDay.closingBalance) minBalanceDay = d; });

  const catAloj = computedDestinations.reduce((s, d) => s + d.budget.aloj, 0);
  const catVida = computedDestinations.reduce((s, d) => s + d.budget.vida, 0);
  const catTranspLocal = computedDestinations.reduce((s, d) => s + d.budget.transp, 0);
  const catOcio = computedDestinations.reduce((s, d) => s + d.budget.ocio, 0);
  const catStaysBase = catAloj + catVida + catTranspLocal + catOcio;
  const catInterTransfers = syncedInterTransfers.reduce((s, t) => s + t.cost, 0);
  const catReturnFlight = returnFlightEntity ? returnFlightEntity.cost : 0;
  const catExcursions = dailyCalendarEvents.reduce((s, d) => s + d.expenses.excursions, 0);
  const catChileBase = dailyCalendarEvents.reduce((s, d) => s + d.expenses.chileBase, 0);
  const catExtra = dailyCalendarEvents.reduce((s, d) => s + d.expenses.extra, 0);
  const catContingency = dailyCalendarEvents.reduce((s, d) => s + d.expenses.contingency, 0);

  const totalIncome = dailyCalendarEvents.reduce((s, d) => s + d.income, 0);
  const totalResources = Math.round(Number(fa.initialSavings) || 0) + totalIncome;
  const totalExpenses = catStaysBase + catInterTransfers + catReturnFlight + catExcursions + catChileBase + catExtra + catContingency;
  const finalBalance = dailyCalendarEvents[dailyCalendarEvents.length - 1].closingBalance;
  const savingsUsed = Math.max(0, Math.round(Number(fa.initialSavings) || 0) - finalBalance);

  // Hito Fijo Check
  let milestoneCheck = { enabled: !!fm.enabled, inRange: false, matchesCountry: true, actualCity: "—" };
  if (fm.enabled && fm.date) {
    const ev = dailyCalendarEvents.find(d => d.iso === fm.date);
    if (ev) {
      milestoneCheck.inRange = true;
      milestoneCheck.actualCity = `${ev.stayDest.city} (${ev.stayDest.country})`;
      if (fm.requiredCountry && fm.requiredCountry.trim()) {
        milestoneCheck.matchesCountry = ev.stayDest.country.toLowerCase().includes(fm.requiredCountry.trim().toLowerCase()) ||
          ev.stayDest.city.toLowerCase().includes(fm.requiredCountry.trim().toLowerCase());
      }
    }
  }

  MODEL = {
    isEmpty: false,
    computedDestinations,
    syncedInterTransfers,
    returnFlightEntity,
    allTransfers,
    dailyCalendarEvents,
    monthlyRows,
    totalNights,
    totalDaysCount,
    tripStartDate: fa.tripStartDate,
    tripEndDate,
    schengen: {
      totalPresenceDays: schengenTotalUsed,
      maxRolling180,
      remainingMargin: 90 - maxRolling180,
      exceeded: STATE.meta?.schengenEnabled ? maxRolling180 > 90 : false
    },
    milestoneCheck,
    totals: {
      initialSavings: Math.round(Number(fa.initialSavings) || 0),
      totalIncome,
      totalResources,
      catAloj, catVida, catTranspLocal, catOcio, catStaysBase,
      catInterTransfers, catReturnFlight,
      catExcursions, catChileBase, catExtra, catContingency,
      totalExpenses,
      finalBalance,
      savingsUsed,
      minBalanceDay,
      highestBurnMonth
    }
  };

  saveState();
  renderAll();
}

// PERSISTENCE MULTI-VIAJE
function saveState() {
  if (!STATE || !STATE.meta?.id) return;
  try {
    localStorage.setItem(getActiveTripStorageKey(STATE.meta.id), JSON.stringify(STATE));
    localStorage.setItem(ACTIVE_TRIP_ID_KEY, STATE.meta.id);
    const index = loadTripsIndex();
    const existing = index.find(t => t.id === STATE.meta.id);
    if (existing) {
      existing.name = STATE.meta.name;
      existing.updatedAt = new Date().toISOString();
    } else {
      index.push({ id: STATE.meta.id, name: STATE.meta.name, updatedAt: new Date().toISOString() });
    }
    saveTripsIndex(index);
  } catch (e) {}
}

function loadState() {
  try {
    const activeId = localStorage.getItem(ACTIVE_TRIP_ID_KEY);
    if (activeId) {
      const raw = localStorage.getItem(getActiveTripStorageKey(activeId));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.financialAssumptions && Array.isArray(parsed.destinations)) return parsed;
      }
    }
    const index = loadTripsIndex();
    if (index.length > 0) {
      const rawFirst = localStorage.getItem(getActiveTripStorageKey(index[0].id));
      if (rawFirst) return JSON.parse(rawFirst);
    }
  } catch (e) {}
  return createEmptyTripState({ name: "Mi Nuevo Viaje" });
}

function resetToDefaultModel() {
  if (!confirm("¿Vaciar el viaje actual y comenzar nuevamente desde cero?")) return;
  const keepId = STATE?.meta?.id;
  const keepName = STATE?.meta?.name || "Mi Nuevo Viaje";
  STATE = createEmptyTripState({ id: keepId, name: keepName });
  selectedCalendarMonth = "all";
  recomputeModel();
}
