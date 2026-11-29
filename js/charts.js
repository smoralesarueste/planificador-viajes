// js/charts.js — Gráficos dinámicos multi-moneda con soporte para viajes en blanco
let dashCashChart = null;
let dashCatChart = null;
let finMainChart = null;

function updateCharts() {
  if (typeof Chart === "undefined" || typeof MODEL === "undefined" || !MODEL) return;

  const t = MODEL.totals;
  const curCode = (STATE && STATE.meta && STATE.meta.currency) || "USD";
  const isEmpty = !!MODEL.isEmpty || MODEL.dailyCalendarEvents.length === 0;

  const labels = isEmpty
    ? ["Inicio (" + fmtShortDate(MODEL.tripStartDate) + ")"]
    : MODEL.dailyCalendarEvents.map(d => fmtShortDate(d.iso));

  const balances = isEmpty
    ? [t.initialSavings]
    : MODEL.dailyCalendarEvents.map(d => d.closingBalance);

  const refInitial = labels.map(() => t.initialSavings);
  const zeroLine = labels.map(() => 0);

  // 1. Gráfico de Saldo Acumulado en Dashboard
  const elDash = document.getElementById("dashboardCashflowChart");
  if (elDash) {
    if (!dashCashChart) {
      dashCashChart = new Chart(elDash.getContext("2d"), {
        type: "line",
        data: {
          labels,
          datasets: [
            {
              label: `Saldo Acumulado (${curCode})`,
              data: balances,
              borderColor: "#4f46e5",
              backgroundColor: "rgba(79, 70, 229, 0.12)",
              borderWidth: 2.2,
              pointRadius: isEmpty ? 5 : 0,
              pointHoverRadius: 5,
              fill: true,
              tension: 0.15
            },
            {
              label: "Ahorro Inicial",
              data: refInitial,
              borderColor: "#94a3b8",
              borderDash: [5, 5],
              borderWidth: 1.3,
              pointRadius: 0,
              fill: false
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } },
            tooltip: {
              callbacks: {
                title: (items) => {
                  if (MODEL.isEmpty) return "Viaje sin destinos aún";
                  const ev = MODEL.dailyCalendarEvents[items[0].dataIndex];
                  return ev ? `Día ${ev.dayNumber} · ${ev.dowName} ${ev.iso} (${ev.stayDest.city})` : "";
                },
                label: (ctx) => `${ctx.dataset.label}: ${fmtMoney(ctx.parsed.y)}`
              }
            }
          },
          scales: {
            y: { ticks: { callback: v => fmtMoney(v), font: { size: 10 } }, grid: { color: "#f1f5f9" } },
            x: { ticks: { maxTicksLimit: 10, font: { size: 10 } }, grid: { display: false } }
          }
        }
      });
    } else {
      dashCashChart.data.labels = labels;
      dashCashChart.data.datasets[0].label = `Saldo Acumulado (${curCode})`;
      dashCashChart.data.datasets[0].data = balances;
      dashCashChart.data.datasets[0].pointRadius = isEmpty ? 5 : 0;
      dashCashChart.data.datasets[1].data = refInitial;
      dashCashChart.update();
    }
  }

  // 2. Gráfico Donut de Composición de Gastos
  const elCat = document.getElementById("dashboardCategoryChart");
  if (elCat) {
    const hasExpenses = t.totalExpenses > 0;
    const catLabels = hasExpenses ? [
      `Alojamiento (${fmtMoney(t.catAloj)})`,
      `Vida / Comida (${fmtMoney(t.catVida)})`,
      `Fijos en Casa (${fmtMoney(t.catChileBase)})`,
      `Ocio y Transp. (${fmtMoney(t.catOcio + t.catTranspLocal)})`,
      `Regreso (${fmtMoney(t.catReturnFlight)})`,
      `Traslados (${fmtMoney(t.catInterTransfers)})`,
      `Exc. + Extras + Cont. (${fmtMoney(t.catExcursions + t.catExtra + t.catContingency)})`
    ] : ["Sin gastos cargados aún"];

    const catValues = hasExpenses ? [
      t.catAloj, t.catVida, t.catChileBase, (t.catOcio + t.catTranspLocal),
      t.catReturnFlight, t.catInterTransfers, (t.catExcursions + t.catExtra + t.catContingency)
    ] : [1];

    const catColors = hasExpenses
      ? ["#4f46e5", "#0ea5e9", "#f43f5e", "#8b5cf6", "#f59e0b", "#14b8a6", "#10b981"]
      : ["#e2e8f0"];

    if (!dashCatChart) {
      dashCatChart = new Chart(elCat.getContext("2d"), {
        type: "doughnut",
        data: {
          labels: catLabels,
          datasets: [{ data: catValues, backgroundColor: catColors, borderWidth: 2, borderColor: "#ffffff" }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "60%",
          plugins: { legend: { position: "right", labels: { boxWidth: 10, font: { size: 10 }, padding: 8 } } }
        }
      });
    } else {
      dashCatChart.data.labels = catLabels;
      dashCatChart.data.datasets[0].data = catValues;
      dashCatChart.data.datasets[0].backgroundColor = catColors;
      dashCatChart.update();
    }
  }

  // 3. Gráfico Principal en Vista Finanzas
  const elFin = document.getElementById("financeMainChart");
  if (elFin) {
    if (!finMainChart) {
      finMainChart = new Chart(elFin.getContext("2d"), {
        type: "line",
        data: {
          labels,
          datasets: [
            {
              label: `Saldo Diario (${curCode})`,
              data: balances,
              borderColor: "#10b981",
              backgroundColor: "rgba(16, 185, 129, 0.13)",
              borderWidth: 2.5,
              pointRadius: isEmpty ? 5 : 0,
              pointHoverRadius: 5,
              fill: true,
              tension: 0.15
            },
            {
              label: "Línea Cero",
              data: zeroLine,
              borderColor: "#ef4444",
              borderDash: [4, 4],
              borderWidth: 1.2,
              pointRadius: 0,
              fill: false
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } },
            tooltip: {
              callbacks: {
                title: (items) => {
                  if (MODEL.isEmpty) return "Viaje sin destinos aún";
                  const ev = MODEL.dailyCalendarEvents[items[0].dataIndex];
                  return ev ? `${ev.iso} (${ev.stayDest.city}) · Gasto día: ${fmtMoney(ev.expenses.total)}` : "";
                },
                label: (ctx) => `${ctx.dataset.label}: ${fmtMoney(ctx.parsed.y)}`
              }
            }
          },
          scales: {
            y: { ticks: { callback: v => fmtMoney(v), font: { size: 10 } }, grid: { color: "#f1f5f9" } },
            x: { ticks: { maxTicksLimit: 12, font: { size: 10 } }, grid: { display: false } }
          }
        }
      });
    } else {
      finMainChart.data.labels = labels;
      finMainChart.data.datasets[0].label = `Saldo Diario (${curCode})`;
      finMainChart.data.datasets[0].data = balances;
      finMainChart.data.datasets[0].pointRadius = isEmpty ? 5 : 0;
      finMainChart.data.datasets[1].data = zeroLine;
      finMainChart.update();
    }
  }
}
