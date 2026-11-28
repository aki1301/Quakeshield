/**
 * Chart.js views for the current or saved simulation series.
 */
(function (root) {
  const CONV = "#ff8d7e";
  const ISO = "#3ddc97";
  const GROUND = "#3ee0ff";
  const GRID = "rgba(148, 176, 214, 0.12)";
  const TICK = "#93a4bd";

  const charts = {};
  let boundSeries = null;
  let ready = false;
  let unavailable = false;

  function axis(title) {
    return {
      title: { display: true, text: title, color: TICK },
      ticks: { color: TICK, maxTicksLimit: 8 },
      grid: { color: GRID }
    };
  }

  function lineOptions(yTitle, unit) {
    return {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { labels: { color: "#d5deea", boxWidth: 12, usePointStyle: true } },
        tooltip: {
          callbacks: {
            label: function (ctx) {
              const value = ctx.parsed.y;
              const shown = Number.isFinite(value) ? value.toFixed(4) : "—";
              return ctx.dataset.label + ": " + shown + " " + unit;
            }
          }
        }
      },
      scales: {
        x: axis("Time (s)"),
        y: axis(yTitle)
      },
      elements: {
        point: { radius: 0, hitRadius: 8 },
        line: { borderWidth: 1.75, tension: 0.15 }
      }
    };
  }

  function barOptions(yTitle, unit) {
    return {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function (ctx) {
              const value = ctx.parsed.y;
              const shown = Number.isFinite(value) ? value.toFixed(3) : "—";
              return shown + " " + unit;
            }
          }
        }
      },
      scales: {
        x: axis("Building model"),
        y: axis(yTitle)
      }
    };
  }

  function makeLine(canvasId, yTitle, unit, datasets) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    return new Chart(canvas, {
      type: "line",
      data: { labels: [], datasets: datasets },
      options: lineOptions(yTitle, unit)
    });
  }

  function makeBar(canvasId, yTitle, unit) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    return new Chart(canvas, {
      type: "bar",
      data: {
        labels: ["Conventional", "Base-isolated"],
        datasets: [{
          data: [0, 0],
          backgroundColor: ["rgba(255, 141, 126, 0.85)", "rgba(61, 220, 151, 0.8)"],
          borderRadius: 6,
          maxBarThickness: 72
        }]
      },
      options: barOptions(yTitle, unit)
    });
  }

  function init() {
    if (typeof Chart === "undefined") {
      unavailable = true;
      const warning = document.getElementById("chart-warning");
      if (warning) warning.hidden = false;
      return;
    }
    Chart.defaults.color = TICK;
    Chart.defaults.font.family = '"Outfit", "Segoe UI", sans-serif';
    charts.ag = makeLine("chart-ag", "Ground acceleration (m/s²)", "m/s²", [
      { label: "Ground acceleration", data: [], borderColor: GROUND, backgroundColor: GROUND }
    ]);
    charts.disp = makeLine("chart-disp", "Relative displacement (m)", "m", [
      { label: "Conventional", data: [], borderColor: CONV },
      { label: "Base-isolated", data: [], borderColor: ISO }
    ]);
    charts.vel = makeLine("chart-vel", "Relative velocity (m/s)", "m/s", [
      { label: "Conventional", data: [], borderColor: CONV },
      { label: "Base-isolated", data: [], borderColor: ISO }
    ]);
    charts.acc = makeLine("chart-acc", "Absolute acceleration (m/s²)", "m/s²", [
      { label: "Conventional", data: [], borderColor: CONV },
      { label: "Base-isolated", data: [], borderColor: ISO }
    ]);
    charts.barDisp = makeBar("chart-bar-disp", "Maximum |displacement| (cm)", "cm");
    charts.barAcc = makeBar("chart-bar-acc", "Peak |absolute acceleration| (m/s²)", "m/s²");
    charts.barDisp2 = makeBar("chart-bar-disp-2", "Maximum |displacement| (cm)", "cm");
    charts.barAcc2 = makeBar("chart-bar-acc-2", "Peak |absolute acceleration| (m/s²)", "m/s²");
    ready = true;
  }

  function bind(series) {
    if (!series) return;
    charts.ag.data.labels = series.t;
    charts.ag.data.datasets[0].data = series.ag;
    charts.disp.data.labels = series.t;
    charts.disp.data.datasets[0].data = series.xC;
    charts.disp.data.datasets[1].data = series.xI;
    charts.vel.data.labels = series.t;
    charts.vel.data.datasets[0].data = series.vC;
    charts.vel.data.datasets[1].data = series.vI;
    charts.acc.data.labels = series.t;
    charts.acc.data.datasets[0].data = series.aC;
    charts.acc.data.datasets[1].data = series.aI;
    boundSeries = series;
  }

  function render(model, summary) {
    if (!ready || unavailable) return;
    const series = model && model.series && model.series.t ? model.series : {
      t: [], ag: [], xC: [], vC: [], aC: [], xI: [], vI: [], aI: []
    };
    if (boundSeries !== series) bind(series);
    const xC = summary ? summary.convMaxDisp * 100 : 0;
    const xI = summary ? summary.isoMaxDisp * 100 : 0;
    const aC = summary ? summary.convPeakAcc : 0;
    const aI = summary ? summary.isoPeakAcc : 0;
    [charts.barDisp, charts.barDisp2].forEach(function (chart) {
      if (chart) chart.data.datasets[0].data = [xC, xI];
    });
    [charts.barAcc, charts.barAcc2].forEach(function (chart) {
      if (chart) chart.data.datasets[0].data = [aC, aI];
    });
    Object.keys(charts).forEach(function (key) {
      if (charts[key]) charts[key].update("none");
    });
  }

  function resize() {
    if (!ready) return;
    Object.keys(charts).forEach(function (key) {
      if (charts[key]) charts[key].resize();
    });
  }

  root.QuakeCharts = {
    init: init,
    render: render,
    resize: resize
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
