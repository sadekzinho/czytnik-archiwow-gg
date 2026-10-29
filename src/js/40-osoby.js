// ===== Osoby: ranking i profil każdej znajomości =====
const RANKS = [
  {id: 'n', label: 'Wiadomości', val: p => p.n, fmt: p => num(p.n)},
  {id: 'days', label: 'Dni rozmów', val: p => p.days, fmt: p => num(p.days)},
  {id: 'span', label: 'Znajomość', val: p => p.last - p.first, fmt: p => spanLabel(p.last - p.first)},
  {id: 'init', label: 'Rozmowy zaczęte przez Ciebie', val: p => p.sessions >= 10 ? p.init : -1, fmt: p => pct(p.init)},
  {id: 'night', label: 'Nocne', val: p => p.n >= 100 ? p.night : -1, fmt: p => pct(p.night)},
  {id: 'streak', label: 'Seria dni', val: p => p.streak, fmt: p => num(p.streak) + ' d'},
];
function spanLabel(sec) {
  const d = sec / 86400;
  if (d < 60) return Math.round(d) + ' dni';
  if (d < 730) return Math.round(d / 30.4) + ' mies.';
  return (d / 365.25).toLocaleString('pl-PL', {maximumFractionDigits: 1}) + ' lat';
}
const people = {sort: 'n', filter: '', sel: null};

function renderRanking() {
  const box = $('#rank-list');
  if (!box) return;
  const r = RANKS.find(x => x.id === people.sort);
  const f = norm(people.filter.trim());
  const list = (X.people || []).filter(p => r.val(p) >= 0 && (!f || norm(labelOf(p.u)).includes(f) || String(p.u).includes(f)))
    .sort((a, b) => r.val(b) - r.val(a));
  const max = Math.max(...list.map(r.val), 1e-9);
  box.innerHTML = list.map((p, i) => `<button class="rank${people.sel === p.ci ? ' on' : ''}" data-sel="${p.ci}">
      <span class="pos">${i + 1}</span>${avatar(convs[p.ci], 'sm')}
      <span class="item-text"><span class="headline" style="display:block">${esc(labelOf(p.u))}</span></span>
      <span class="bar-wrap"><span class="minibar" style="display:block;width:${Math.max(2, r.val(p) / max * 100)}%"></span></span>
      <span class="val">${r.fmt(p)}</span></button>`).join('') || '<p class="muted" style="padding:12px">Nikogo nie znaleziono.</p>';
}

function renderProfile() {
  const box = $('#profile');
  const p = personOf.get(people.sel);
  if (!box) return;
  if (!p) { box.innerHTML = `<div class="empty">${icon('group')}<p>Wybierz osobę z rankingu.</p></div>`; return; }
  const c = convs[p.ci];
  const name = labelOf(p.u);
  const stories = ((X.memories && X.memories.historie) || []).filter(s => s.ci === p.ci);
  const cal = calendarEntries().filter(e => e.ref && e.ref[0] === p.ci && e.kind !== 'rocznica');
  const firstEnd = Math.min(c.m.length, 4), lastStart = Math.max(0, c.m.length - 4);
  box.innerHTML = `<div class="card">
    <div class="profile-head">${avatar(c)}<div class="item-text"><h2 class="t-title-l" style="margin:0">${esc(name)}</h2>
      <div class="t-body-s muted">GG ${p.u} · ${F.short.format(date(p.first))} – ${F.short.format(date(p.last))}</div></div></div>
    <div class="row wrap" style="margin-bottom:12px">
      <button class="btn filled sm" ${msgRef(p.ci, 0)}>${icon('forum')}Otwórz rozmowę</button>
      <button class="btn tonal sm" data-book="${p.ci}">${icon('print')}Zrób książkę</button>
      <button class="btn text sm" data-rename="${p.u}">${icon('edit')}Zmień nazwę</button>
    </div>
    <div class="grid g3">
      ${tile('Wiadomości', num(p.n), `Ty: ${pct(p.mine / p.n)}`)}
      ${tile('Dni rozmów', num(p.days), `najdłuższa seria: ${num(p.streak)} ${plural(p.streak, 'dzień', 'dni', 'dni')}`)}
      ${tile('Znajomość w archiwum', spanLabel(p.last - p.first), `${num(p.sessions)} ${plural(p.sessions, 'rozmowa', 'rozmowy', 'rozmów')}`)}
      ${tile('Kto zaczynał rozmowę', 'Ty: ' + pct(p.init), `${name.split(' (')[0]}: ${pct(1 - p.init)}`)}
      ${tile('Po północy', pct(p.night), 'wiadomości między 0:00 a 5:00')}
      ${tile('Średnia wiadomość', Math.round(p.avg) + ' znaków', '')}
    </div>
    <div class="section"><h3 class="t-title-m">Wiadomości miesiąc po miesiącu</h3><div class="chart" id="p-chart" style="margin-top:8px"></div></div>
    <div class="grid g2 section">
      <div><h3 class="t-title-m">Pierwsze wiadomości</h3><div class="t-body-s muted">${F.day.format(date(c.m[0][0]))}</div>
        <div style="margin-top:6px">${miniChat(c, 0, firstEnd, 4)}</div><button class="btn text sm" ${msgRef(p.ci, 0)}>Pokaż w rozmowie</button></div>
      <div><h3 class="t-title-m">Ostatnie wiadomości</h3><div class="t-body-s muted">${F.day.format(date(c.m[c.m.length - 1][0]))}</div>
        <div style="margin-top:6px">${miniChat(c, lastStart, c.m.length, 4)}</div><button class="btn text sm" ${msgRef(p.ci, lastStart)}>Pokaż w rozmowie</button></div>
    </div>
    ${p.words && p.words.length ? `<div class="section"><h3 class="t-title-m">Wasze słowa</h3>
      <div class="t-body-s muted">Słowa, których w tej rozmowie używaliście dużo częściej niż z innymi. Kliknij, by wyszukać.</div>
      ${cloudHTML(p.words, p.ci)}</div>` : ''}
    ${cal.length ? `<div class="section"><h3 class="t-title-m">Daty</h3>${cal.map(e => calItem(e)).join('')}</div>` : ''}
    ${stories.length ? `<div class="section"><h3 class="t-title-m">Zabawne historie</h3><div class="stack" style="margin-top:8px">
      ${stories.map(s => `<div><div class="t-title-s">${esc(s.tytul)}</div>${miniChat(c, s.a, s.b, 6)}
        <button class="btn text sm" ${msgRef(s.ci, s.a)}>Pokaż w rozmowie</button></div>`).join('')}</div></div>` : ''}
  </div>`;
  drawPersonChart();
}
function drawPersonChart() {
  const el = $('#p-chart');
  const p = personOf.get(people.sel);
  if (!el || !p || !el.offsetParent) return;
  const m0 = p.mon[0][0], m1 = p.mon[p.mon.length - 1][0];
  const vals = new Array(m1 - m0 + 1).fill(0);
  for (const [k, v] of p.mon) vals[k - m0] = v;
  columnChart(el, vals, i => `<b>${num(vals[i])}</b> ${msgWord(vals[i])}<br>${ymLong(m0 + i)}`,
    i => ((m0 + i) % 12 === 0 || i === 0) ? (i === 0 ? ymLabel(m0) : String(Math.floor((m0 + i) / 12))) : '', 160);
}
resizeHandlers.add(drawPersonChart);

// Chmura słów: waga -> 5 rozmiarów (log), kliknięcie wyszukuje słowo
function cloudHTML(words, ci) {
  if (!words || !words.length) return '<p class="muted">Za mało danych.</p>';
  const vals = words.map(w => w[1]);
  const lo = Math.log(Math.min(...vals) + 1), hi = Math.log(Math.max(...vals) + 1);
  const items = words.map(([w, v]) => {
    const t = hi > lo ? (Math.log(v + 1) - lo) / (hi - lo) : .5;
    return {w, v, cls: 'w' + (1 + Math.min(4, Math.floor(t * 5)))};
  });
  items.sort((a, b) => a.w.localeCompare(b.w, 'pl'));
  return `<div class="cloud">${items.map(i => `<button class="${i.cls}" data-word="${esc(i.w)}"${ci != null ? ` data-ci="${ci}"` : ''} title="${esc(i.w)}">${esc(i.w)}</button>`).join('')}</div>`;
}
document.addEventListener('click', e => {
  const w = e.target.closest('.cloud [data-word]');
  if (!w) return;
  searchFor(w.dataset.word);
  if (w.dataset.ci) { search.ci = +w.dataset.ci; applyFilters(); }
});

registerView('osoby', 'Osoby', 'group', {
  init(el) {
    el.innerHTML = `<div class="container">
      <div class="page-head"><div><h2 class="t-headline">Osoby</h2>
        <div class="sub">Ranking znajomości i profil każdej osoby (rozmowy od 20 wiadomości)</div></div></div>
      <div class="people-layout">
        <div class="list-card">
          <div style="padding:12px 12px 8px" class="stack">
            <input class="field" id="p-filter" type="search" placeholder="Szukaj osoby" aria-label="Szukaj osoby">
            <div class="row wrap" id="p-sorts">${RANKS.map(r => chip(r.label, r.id === people.sort, `data-sort="${r.id}"`)).join('')}</div>
          </div>
          <div class="rank-list" id="rank-list"></div>
        </div>
        <div id="profile"></div>
      </div></div>`;
    el.addEventListener('click', e => {
      const s = e.target.closest('[data-sort]');
      if (s) {
        people.sort = s.dataset.sort;
        $('#p-sorts').innerHTML = RANKS.map(r => chip(r.label, r.id === people.sort, `data-sort="${r.id}"`)).join('');
        renderRanking();
        return;
      }
      const sel = e.target.closest('[data-sel]');
      if (sel) { people.sel = +sel.dataset.sel; renderRanking(); renderProfile(); history.replaceState(null, '', '#osoby/' + people.sel); return; }
      const b = e.target.closest('[data-book]');
      if (b) { openBook(+b.dataset.book); return; }
      const rn = e.target.closest('[data-rename]');
      if (rn) openRename(+rn.dataset.rename);
    });
    $('#p-filter', el).addEventListener('input', e => { people.filter = e.target.value; renderRanking(); });
  },
  show(el, sub) {
    if (sub && personOf.has(+sub)) people.sel = +sub;
    if (people.sel == null && X.people && X.people.length) people.sel = X.people[0].ci;
    renderRanking();
    renderProfile();
    const on = $('.rank.on', el);
    if (on) on.scrollIntoView({block: 'nearest'});
  },
});
