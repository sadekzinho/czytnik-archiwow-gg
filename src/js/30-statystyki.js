// ===== Statystyki: wykres miesięczny, mapa godzin, lata, rekordy =====
const compact = v => v >= 1000 ? (v / 1000).toLocaleString('pl-PL', {maximumFractionDigits: 1}) + ' tys.' : String(v);
function niceStep(raw) {
  const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}
const colPath = (x, y, w, base, r) => {
  r = Math.min(r, w / 2, Math.max(0, base - y));
  return `M${x},${base}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${base}Z`;
};
// Wykres kolumnowy jednej serii: values[i], tipFn(i) -> html, labelFn(i) -> etykieta osi X albo ''
function columnChart(el, values, tipFn, labelFn, height = 220) {
  const W = Math.max(320, el.clientWidth || 800), H = height, L = 44, R = 8, T = 10, B = 26;
  const iw = W - L - R, ih = H - T - B, n = values.length;
  const max = Math.max(1, ...values);
  const step = niceStep(max / 4), top = Math.ceil(max / step) * step;
  const bw = iw / n, barW = Math.max(1, Math.min(24, bw - 2));
  let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">`;
  for (let v = 0; v <= top; v += step) {
    const y = T + ih - v / top * ih;
    svg += `<line class="${v ? 'gridline' : 'axis'}" x1="${L}" x2="${W - R}" y1="${y}" y2="${y}"/><text x="${L - 6}" y="${y + 4}" text-anchor="end">${compact(v)}</text>`;
  }
  values.forEach((v, i) => {
    const x = L + i * bw + (bw - barW) / 2, h = v / top * ih;
    if (v) svg += `<path class="bar" d="${colPath(x, T + ih - h, barW, T + ih, 4)}"/>`;
    svg += `<rect class="hit" x="${L + i * bw}" y="${T}" width="${bw}" height="${ih}" data-tip="${esc(tipFn(i))}"/>`;
    const lab = labelFn(i);
    if (lab) svg += `<line class="axis" x1="${L + i * bw}" x2="${L + i * bw}" y1="${T + ih}" y2="${T + ih + 4}"/><text x="${L + i * bw + 2}" y="${H - 8}">${esc(lab)}</text>`;
  });
  el.innerHTML = svg + '</svg>';
}

function monthTable(months, m0) {
  const byYear = new Map();
  months.forEach((v, i) => {
    const idx = m0 + i, y = Math.floor(idx / 12);
    if (!byYear.has(y)) byYear.set(y, new Array(12).fill(0));
    byYear.get(y)[idx % 12] = v[0];
  });
  return `<table class="data"><thead><tr><th>Rok</th>${MONTHS_SHORT.map(m => `<th class="n">${m}</th>`).join('')}<th class="n">Razem</th></tr></thead><tbody>
    ${[...byYear].map(([y, arr]) => `<tr><td>${y}</td>${arr.map(v => `<td class="n">${v ? num(v) : '–'}</td>`).join('')}<td class="n"><b>${num(arr.reduce((a, b) => a + b, 0))}</b></td></tr>`).join('')}
  </tbody></table>`;
}

function heatHTML(heat) {
  // progi z kwantyli: każdy z 6 odcieni obejmuje podobną liczbę komórek, więc widać różnice także w środku skali
  const sorted = heat.flat().filter(v => v > 0).sort((a, b) => a - b);
  const cuts = [1, 2, 3, 4, 5].map(i => sorted[Math.floor(sorted.length * i / 6)]);
  const days = ['pon', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'];
  let out = '<div class="heat"><span></span>';
  for (let h = 0; h < 24; h++) out += `<span class="cl">${h % 3 === 0 ? h : ''}</span>`;
  heat.forEach((row, d) => {
    out += `<span class="rl">${days[d]}</span>`;
    row.forEach((v, h) => {
      const step = v ? 1 + cuts.filter(c => v >= c).length : 0;
      out += `<span class="c" style="background:var(--seq-${step})" tabindex="0" data-tip="${esc(`<b>${num(v)}</b> ${msgWord(v)}<br>${WEEKDAYS[d]}, ${h}:00–${h + 1}:00`)}"></span>`;
    });
  });
  out += '</div><div class="legend">mniej<span class="ramp">' + [0, 1, 2, 3, 4, 5, 6].map(i => `<span style="background:var(--seq-${i})"></span>`).join('') + '</span>więcej</div>';
  return out;
}
function heatTable(heat) {
  return `<div style="overflow-x:auto"><table class="data"><thead><tr><th>Dzień</th>${[...Array(24).keys()].map(h => `<th class="n">${h}</th>`).join('')}</tr></thead><tbody>
    ${heat.map((row, d) => `<tr><td>${WEEKDAYS[d]}</td>${row.map(v => `<td class="n">${num(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

const REC_ICONS = ['bolt', 'person', 'timer', 'moon', 'bolt', 'event', 'timer', 'edit'];
function renderStats(el) {
  const s = X.stats;
  if (!s) { el.innerHTML = '<div class="empty">Brak statystyk.</div>'; return; }
  const heat = s.heat;
  let bestH = 0, bestD = 0, hours = new Array(24).fill(0), wd = heat.map(r => r.reduce((a, b) => a + b, 0));
  heat.forEach(r => r.forEach((v, h) => { hours[h] += v; }));
  bestH = hours.indexOf(Math.max(...hours));
  bestD = wd.indexOf(Math.max(...wd));
  const night = hours.slice(0, 5).reduce((a, b) => a + b, 0);
  const yrs = Object.entries(s.years);
  el.innerHTML = `<div class="container">
    <div class="page-head"><div><h2 class="t-headline">Statystyki</h2>
      <div class="sub">${F.short.format(date(s.first))} – ${F.short.format(date(s.last))}</div></div></div>
    <div class="grid g4">
      ${tile('Wszystkie wiadomości', num(s.total), `${num(s.words)} słów`, 'hero')}
      ${tile('Twoje wiadomości', pct(s.mine / s.total), `${num(s.mine)} ${msgWord(s.mine)}`)}
      ${tile('Osoby i rozmowy', num(s.people), `${num(s.conferences)} konferencji, ${num(s.sms)} SMS-ów`)}
      ${tile('Najczęściej piszesz', `${WEEKDAYS[bestD]}, ${bestH}:00`, `po północy (0–5): ${pct(night / s.total)} wiadomości`)}
    </div>
    <div class="card section">
      <div class="row" style="justify-content:space-between"><div><h3 class="t-title-m">Wiadomości miesiąc po miesiącu</h3>
        <div class="t-body-s muted">Najedź na słupek, by zobaczyć liczby</div></div>
        <button class="btn text sm" data-toggle="m-table">${icon('table')}Tabela</button></div>
      <div class="chart" id="m-chart" style="margin-top:8px"></div>
      <div id="m-table" hidden style="margin-top:12px;overflow-x:auto">${monthTable(s.months, s.m0)}</div>
    </div>
    <div class="grid g2 section">
      <div class="card"><div class="row" style="justify-content:space-between"><div><h3 class="t-title-m">Kiedy pisane były wiadomości</h3>
        <div class="t-body-s muted">Dzień tygodnia i godzina</div></div>
        <button class="btn text sm" data-toggle="h-table">${icon('table')}Tabela</button></div>
        <div style="margin-top:12px">${heatHTML(heat)}</div><div id="h-table" hidden style="margin-top:12px">${heatTable(heat)}</div></div>
      <div class="card"><h3 class="t-title-m">Rok po roku</h3>
        <table class="data" style="margin-top:8px"><thead><tr><th>Rok</th><th class="n">Wiadomości</th><th class="n">Twoje</th><th class="n">Rozmowy</th><th style="width:30%"></th></tr></thead><tbody>
        ${yrs.map(([y, v]) => `<tr><td>${y}</td><td class="n">${num(v[0])}</td><td class="n">${pct(v[1] / v[0])}</td><td class="n">${num(v[2])}</td>
          <td><div class="minibar" style="width:${Math.max(1, v[0] / Math.max(...yrs.map(e => e[1][0])) * 100)}%"></div></td></tr>`).join('')}
        </tbody></table></div>
    </div>
    <div class="section"><h3 class="t-title-m">Rekordy</h3>
      <div class="grid gauto" style="margin-top:8px">
      ${s.records.map((r, i) => `<button class="rec" ${msgRef(r.r[0], r.r[1])}><div class="ic">${icon(REC_ICONS[i % REC_ICONS.length])}</div>
        <div><div class="t-body-s muted">${esc(r.t)}</div><div class="v">${esc(r.v)}</div><div class="t-body-s muted">${esc(r.d)}</div></div></button>`).join('')}
      </div></div>
  </div>`;
  drawMonthChart();
}
function drawMonthChart() {
  const el = $('#m-chart');
  if (!el || !el.offsetParent) return;
  const s = X.stats;
  columnChart(el, s.months.map(m => m[0]),
    i => `<b>${num(s.months[i][0])}</b> ${msgWord(s.months[i][0])}<br>${ymLong(s.m0 + i)}<br>Ty: ${num(s.months[i][1])}`,
    i => (s.m0 + i) % 12 === 0 ? String(Math.floor((s.m0 + i) / 12)) : '');
}
resizeHandlers.add(drawMonthChart);

registerView('statystyki', 'Statystyki', 'chart', {
  init(el) {
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-toggle]');
      if (t) { const box = $('#' + t.dataset.toggle); box.hidden = !box.hidden; }
    });
  },
  show(el) {
    if (!el.dataset.ready) { el.dataset.ready = 1; renderStats(el); }
    else drawMonthChart();
  },
});
