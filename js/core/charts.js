(function (UC) {
  'use strict';

  UC.palette = ['#D9B26A', '#4FC39A', '#6F9BF2', '#E5737F', '#A88AE8', '#D9905E', '#4DBCCB', '#E8D5A6', '#8E98AE', '#C46FB5'];
  UC.color = (i) => UC.palette[i % UC.palette.length];

  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  function alpha(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  UC.alpha = alpha;

  UC.applyChartTheme = function () {
    if (!window.Chart) return;
    const C = window.Chart;
    C.defaults.color = cssVar('--muted') || '#9a968c';
    C.defaults.borderColor = cssVar('--grid') || 'rgba(255,255,255,.06)';
    C.defaults.font.family = "'Inter', system-ui, sans-serif";
    C.defaults.font.size = 11.5;
    C.defaults.plugins.legend.labels.usePointStyle = true;
    C.defaults.plugins.legend.labels.pointStyle = 'circle';
    C.defaults.plugins.legend.labels.boxWidth = 7;
    C.defaults.plugins.legend.labels.boxHeight = 7;
    C.defaults.plugins.legend.labels.padding = 14;
    C.defaults.plugins.tooltip.backgroundColor = cssVar('--tooltip') || 'rgba(15,14,18,.95)';
    C.defaults.plugins.tooltip.titleColor = cssVar('--text') || '#eee';
    C.defaults.plugins.tooltip.bodyColor = cssVar('--text') || '#eee';
    C.defaults.plugins.tooltip.borderColor = cssVar('--border-strong') || 'rgba(217,178,106,.35)';
    C.defaults.plugins.tooltip.borderWidth = 1;
    C.defaults.plugins.tooltip.padding = 10;
    C.defaults.plugins.tooltip.cornerRadius = 10;
    C.defaults.plugins.tooltip.boxPadding = 4;
    C.defaults.plugins.tooltip.usePointStyle = true;
    C.defaults.animation.duration = UC.settings.anim ? 650 : 0;
    C.defaults.maintainAspectRatio = false;
    C.defaults.elements.line.tension = 0.32;
    C.defaults.elements.point.radius = 0;
    C.defaults.elements.point.hoverRadius = 5;
    C.defaults.elements.bar.borderRadius = 4;
    C.defaults.elements.arc.borderWidth = 2;
    C.defaults.elements.arc.borderColor = cssVar('--panel-solid') || '#111';
    C.defaults.interaction = { mode: 'index', intersect: false };
  };

  function tickFmt(spec) {
    const f = spec || 'num';
    return (v) => {
      if (Math.abs(v) < 1e-12) v = 0;
      if (f === 'money' || f === 'money0' || f === 'moneyShort') return UC.fmt.moneyShort(v);
      if (f.startsWith('pct')) return UC.fmt.num(v, 1) + '%';
      const a = Math.abs(v);
      if (a >= 1e6 || (a > 0 && a < 1e-3)) return UC.fmt.sig(v, 3);
      return UC.fmt.num(v, 2);
    };
  }

  function gradientFill(color, strength) {
    return (ctx) => {
      const { chart } = ctx;
      const area = chart.chartArea;
      if (!area) return alpha(color, 0.15);
      const g = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
      g.addColorStop(0, alpha(color, strength || 0.35));
      g.addColorStop(1, alpha(color, 0.0));
      return g;
    };
  }

  UC.chartConfig = function (spec) {
    const type = spec.type === 'area' ? 'line' : spec.type;
    const round = type === 'doughnut' || type === 'pie' || type === 'polarArea';
    let series = spec.series || [];
    if (round && series.length === 1 && spec.labels) {
      const keep = series[0].data.map((v, i) => v !== 0 && v != null).map((k, i) => (k ? i : -1)).filter((i) => i >= 0);
      if (keep.length && keep.length < spec.labels.length) {
        const s0 = series[0], cols = s0.colors || s0.data.map((_, j) => UC.color(j));
        spec = Object.assign({}, spec, { labels: keep.map((i) => spec.labels[i]) });
        series = [Object.assign({}, s0, { data: keep.map((i) => s0.data[i]), colors: keep.map((i) => cols[i]) })];
      }
    }
    const datasets = series.map((s, i) => {
      const color = s.color || UC.color(i);
      const st = s.type === 'area' ? 'line' : (s.type || type);
      const ds = { label: s.label, data: s.data, type: s.type ? st : undefined };
      if (round) {
        const cols = s.colors || s.data.map((_, j) => UC.color(j));
        ds.backgroundColor = cols;
        ds.hoverOffset = 8;
        if (type === 'polarArea') ds.backgroundColor = cols.map((c) => alpha(c, 0.65));
      } else if (st === 'line' || st === 'scatter' || st === 'radar') {
        ds.borderColor = color;
        ds.borderWidth = s.width || 2.2;
        ds.pointBackgroundColor = color;
        ds.backgroundColor = (spec.type === 'area' || s.fill || s.type === 'area') ? gradientFill(color, s.fillStrength) : alpha(color, 0.2);
        ds.fill = (spec.type === 'area' || s.fill || s.type === 'area') ? (s.fillTo || (spec.stacked ? (i === 0 ? 'origin' : '-1') : 'origin')) : false;
        if (s.dashed) ds.borderDash = [6, 5];
        if (st === 'scatter') { ds.pointRadius = s.radius || 3.5; ds.showLine = !!s.showLine; ds.backgroundColor = alpha(color, 0.7); }
        if (spec.points || s.points) ds.pointRadius = s.pointRadius || 3;
        if (s.stepped) ds.stepped = s.stepped;
        if (s.tension != null) ds.tension = s.tension;
        if (st === 'radar') { ds.backgroundColor = alpha(color, 0.18); ds.fill = true; ds.pointRadius = 3; }
      } else {
        ds.backgroundColor = s.colors || alpha(color, s.solid ? 1 : 0.85);
        ds.hoverBackgroundColor = color;
        ds.borderRadius = spec.stacked ? 2 : 5;
        ds.maxBarThickness = 46;
        if (s.stack) ds.stack = s.stack;
      }
      if (s.axis) ds.yAxisID = s.axis;
      if (s.order != null) ds.order = s.order;
      if (s.hidden) ds.hidden = true;
      return ds;
    });

    const yFmt = tickFmt(spec.fmt);
    const xFmt = spec.xFmt ? tickFmt(spec.xFmt) : null;
    const options = {
      responsive: true,
      plugins: {
        legend: { display: spec.legend != null ? spec.legend : (round || datasets.length > 1), position: round ? 'right' : 'top', align: round ? 'center' : 'end' },
        tooltip: {
          callbacks: {
            label(ctx) {
              const lab = round ? ctx.label : ctx.dataset.label;
              let v = ctx.parsed;
              if (typeof v === 'object') v = spec.horizontal ? v.x : v.y;
              if (round) {
                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                return ' ' + lab + ': ' + UC.fmtv(v, spec.fmt) + ' (' + UC.fmt.pct(v / total * 100, 1) + ')';
              }
              const f = ctx.dataset.yAxisID === 'y2' ? spec.y2Fmt : spec.fmt;
              return ' ' + (lab ? lab + ': ' : '') + UC.fmtv(v, f || 'num');
            },
            title(items) {
              if (!items.length) return '';
              const it = items[0];
              if (spec.xLinear || type === 'scatter') return (spec.xTitle ? spec.xTitle + ': ' : '') + (xFmt ? xFmt(it.parsed.x) : UC.fmt.sig(it.parsed.x, 6));
              return it.label;
            }
          }
        }
      }
    };
    if (round) {
      options.cutout = type === 'doughnut' ? (spec.cutout || '68%') : undefined;
      options.plugins.tooltip.mode = 'nearest';
      options.interaction = { mode: 'nearest', intersect: true };
      if (type === 'polarArea') options.scales = { r: { ticks: { display: false }, grid: { color: cssVar('--grid') } } };
    } else if (type === 'radar') {
      options.scales = { r: { angleLines: { color: cssVar('--grid') }, grid: { color: cssVar('--grid') }, ticks: { display: false }, pointLabels: { color: cssVar('--muted') }, beginAtZero: true } };
    } else {
      const xAxis = {
        stacked: !!spec.stacked,
        grid: { display: !!spec.xGrid, color: cssVar('--grid') },
        ticks: { maxRotation: 0, autoSkipPadding: 14 },
        title: spec.xTitle ? { display: true, text: spec.xTitle } : undefined
      };
      if (spec.xLinear || type === 'scatter') { xAxis.type = 'linear'; xAxis.grid.display = true; if (xFmt) xAxis.ticks.callback = xFmt; if (spec.xMin != null) xAxis.min = spec.xMin; if (spec.xMax != null) xAxis.max = spec.xMax; }
      const yAxis = {
        stacked: !!spec.stacked,
        beginAtZero: spec.beginAtZero !== false,
        grid: { color: cssVar('--grid') },
        border: { display: false },
        ticks: { callback: yFmt, maxTicksLimit: 7 },
        title: spec.yTitle ? { display: true, text: spec.yTitle } : undefined
      };
      if (spec.yMin != null) yAxis.min = spec.yMin;
      if (spec.yMax != null) yAxis.max = spec.yMax;
      options.scales = spec.horizontal ? { x: Object.assign({}, yAxis), y: Object.assign({}, xAxis, { type: undefined }) } : { x: xAxis, y: yAxis };
      if (spec.horizontal) { options.indexAxis = 'y'; options.scales.x.ticks = { callback: yFmt }; }
      if (series.some((s) => s.axis === 'y2')) {
        options.scales.y2 = { position: 'right', grid: { display: false }, border: { display: false }, ticks: { callback: tickFmt(spec.y2Fmt) }, beginAtZero: true };
      }
    }
    if (spec.options) deepMerge(options, spec.options);
    return { type: type === 'scatter' ? 'scatter' : type, data: { labels: spec.labels, datasets }, options, plugins: spec.plugins || [] };
  };

  function deepMerge(a, b) {
    for (const k in b) {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') deepMerge(a[k], b[k]);
      else a[k] = b[k];
    }
    return a;
  }

  UC.drawChart = function (canvas, spec, existing) {
    if (!window.Chart) return null;
    const cfg = UC.chartConfig(spec);
    if (existing && existing.config.type === cfg.type && existing.data.datasets.length === cfg.data.datasets.length) {
      existing.data.labels = cfg.data.labels;
      cfg.data.datasets.forEach((ds, i) => Object.assign(existing.data.datasets[i], ds));
      existing.options = cfg.options;
      existing.update();
      return existing;
    }
    if (existing) existing.destroy();
    return new window.Chart(canvas.getContext('2d'), cfg);
  };

  UC.gauge = function (o) {
    const min = o.min, max = o.max, val = UC.m.clamp(o.value, min, max);
    const W = 260, H = 150, cx = 130, cy = 130, r = 105, sw = 18;
    const ang = (v) => Math.PI * (1 - (v - min) / (max - min));
    const pt = (a, rr) => [cx + rr * Math.cos(a), cy - rr * Math.sin(a)];
    let from = min, arcs = '';
    for (const b of o.bands) {
      const a1 = ang(from), a2 = ang(Math.min(b.to, max));
      const [x1, y1] = pt(a1, r), [x2, y2] = pt(a2, r);
      arcs += '<path d="M' + x1 + ' ' + y1 + ' A' + r + ' ' + r + ' 0 0 1 ' + x2 + ' ' + y2 + '" stroke="' + b.color + '" stroke-width="' + sw + '" fill="none" opacity=".9"/>';
      from = b.to;
    }
    const a = ang(val), [nx, ny] = pt(a, r - 26);
    const labels = o.bands.map((b) => '<span><i style="background:' + b.color + '"></i>' + UC.esc(b.label) + '</span>').join('');
    return '<div class="gauge"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="gauge">' + arcs +
      '<line x1="' + cx + '" y1="' + cy + '" x2="' + nx + '" y2="' + ny + '" stroke="var(--text)" stroke-width="3" stroke-linecap="round" class="gauge-needle"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="7" fill="var(--gold)"/>' +
      '<text x="' + cx + '" y="' + (cy - 38) + '" text-anchor="middle" class="gauge-val">' + UC.esc(o.text || UC.fmt.num(o.value, 1)) + '</text>' +
      '</svg><div class="gauge-legend">' + labels + '</div></div>';
  };

  UC.breakdown = function (items, fmt) {
    const total = items.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
    const bar = items.map((x, i) => '<span style="flex:' + Math.max(0, x.value) / total + ';background:' + (x.color || UC.color(i)) + '"></span>').join('');
    const leg = items.map((x, i) => '<div class="bd-row"><i style="background:' + (x.color || UC.color(i)) + '"></i><span>' + UC.esc(x.label) + '</span><b>' + UC.fmtv(x.value, fmt || 'money') + '</b><em>' + UC.fmt.pct(Math.max(0, x.value) / total * 100, 1) + '</em></div>').join('');
    return '<div class="breakdown"><div class="bd-bar">' + bar + '</div>' + leg + '</div>';
  };
})(window.UC);
