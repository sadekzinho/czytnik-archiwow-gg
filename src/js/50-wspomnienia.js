// ===== Wspomnienia: zabawne historie, rok w pigułce, kalendarz =====
const mem = {tab: 'historie', cat: null, sort: 'ocena', all: false, showHidden: false, year: null, calKind: 'all'};
let hiddenStories = new Set(store.get('ukryte-historie', []));
const storyKey = s => s.ci + ':' + s.a;
const hasStories = () => ((X.memories && X.memories.historie) || []).length > 0;

function renderStories(box) {
  const all = ((X.memories && X.memories.historie) || []).map((s, i) => ({...s, rank: i + 1}));
  if (!all.length) { box.innerHTML = '<div class="empty"><p>Brak historii — plik wspomnienia.json jest pusty albo go nie ma.</p></div>'; return; }
  const cats = [...new Set(all.map(s => s.kategoria))].sort((a, b) => a.localeCompare(b, 'pl'));
  let list = all.filter(s => (mem.showHidden || !hiddenStories.has(storyKey(s))) && (!mem.cat || s.kategoria === mem.cat));
  if (!mem.all && !mem.cat) list = list.slice(0, 30);
  if (mem.sort === 'czas') list.sort((a, b) => convs[a.ci].m[a.a][0] - convs[b.ci].m[b.a][0]);
  const hiddenCount = all.filter(s => hiddenStories.has(storyKey(s))).length;
  box.innerHTML = `<div class="row wrap" style="margin-bottom:12px">
      ${chip('Wszystkie', !mem.cat, 'data-cat=""')}${cats.map(c => chip(c, mem.cat === c, `data-cat="${esc(c)}"`, all.filter(s => s.kategoria === c).length)).join('')}
      <span style="flex:1"></span>
      <select class="field" data-msort aria-label="Kolejność"><option value="ocena"${mem.sort === 'ocena' ? ' selected' : ''}>Najzabawniejsze</option>
        <option value="czas"${mem.sort === 'czas' ? ' selected' : ''}>Od najstarszych</option></select>
    </div>
    <p class="t-body-s muted" style="margin:0 0 12px">${mem.all || mem.cat ? `${list.length} historii` : `30 najlepszych z ${all.length}`}.
      Ukryj te, które Ci nie pasują — ukryte zapamiętuje ta przeglądarka${hiddenCount ? ` (ukrytych: ${hiddenCount}, <a href="#" data-showhidden>${mem.showHidden ? 'schowaj je' : 'pokaż je'}</a>)` : ''}.</p>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(340px,1fr))">
    ${list.map(s => {
      const c = convs[s.ci];
      const hid = hiddenStories.has(storyKey(s));
      return `<article class="card story${hid ? ' hidden-story' : ''}">
        <div class="row"><span class="rank-no">#${s.rank}</span><span class="badge">${esc(s.kategoria)}</span><span class="badge">${'★'.repeat(Math.max(1, Math.round(s.ocena / 2)))}</span>
          <span style="flex:1"></span><button class="icon-btn sm" data-hide="${storyKey(s)}" title="${hid ? 'Przywróć' : 'Ukryj'}" aria-label="${hid ? 'Przywróć' : 'Ukryj'}">${icon(hid ? 'show' : 'hide')}</button></div>
        <h3 class="t-title-m">${esc(s.tytul)}</h3>
        <div class="row">${avatar(c, 'sm')}<div class="item-text"><div class="headline">${esc(title(c))}</div><div class="supporting">${F.day.format(date(c.m[s.a][0]))}</div></div></div>
        ${miniChat(c, s.a, s.b, 14)}
        ${s.opis ? `<div class="t-body-s muted">${esc(s.opis)}</div>` : ''}
        <div><button class="btn text sm" ${msgRef(s.ci, s.a)}>Pokaż w rozmowie${icon('open')}</button></div>
      </article>`;
    }).join('')}</div>
    ${!mem.all && !mem.cat && all.length > 30 ? `<div class="more"><button class="btn tonal" data-allstories>Pokaż wszystkie ${all.length}</button></div>` : ''}`;
}

function yearPeople(y) {
  const res = [];
  for (const p of X.people || []) {
    let n = 0;
    for (const [k, v] of p.mon) if (Math.floor(k / 12) === y) n += v;
    if (n) res.push([p, n]);
  }
  return res.sort((a, b) => b[1] - a[1]);
}
// podsumowanie roku z samych liczb, gdy wspomnienia.json go nie zawiera
function yearSummary(y, top, fresh) {
  const s = X.stats;
  let best = null;
  for (let m = 0; m < 12; m++) {
    const i = y * 12 + m - s.m0;
    const n = i >= 0 && i < s.months.length ? s.months[i][0] : 0;
    if (n && (!best || n > best[1])) best = [m, n];
  }
  const parts = [];
  if (top.length) parts.push(`Najwięcej wiadomości w tym roku: z <b>${esc(labelOf(top[0][0].u))}</b> (${num(top[0][1])}).`);
  if (best) parts.push(`Najbardziej gadatliwy miesiąc: ${F.monthName.format(new Date(y, best[0], 1))} (${num(best[1])} ${msgWord(best[1])}).`);
  if (fresh.length) parts.push(`Nowe znajomości: ${num(fresh.length)}.`);
  return parts.join(' ') || 'W tym roku w archiwum jest niewiele wiadomości.';
}
function renderYears(box) {
  const s = X.stats || {years: {}};
  const lata = (X.memories && X.memories.lata) || {};
  const ys = Object.keys(s.years).map(Number);
  if (mem.year == null) mem.year = ys.reduce((a, b) => (s.years[b][0] > s.years[a][0] ? b : a), ys[0]);
  const y = mem.year, info = lata[y] || {}, st = s.years[y] || [0, 0, 0];
  const top = yearPeople(y);
  const fresh = (X.people || []).filter(p => date(p.first).getFullYear() === y);
  const words = (X.words && X.words.years && X.words.years[String(y)]) || [];
  const maxTop = top.length ? top[0][1] : 1;
  box.innerHTML = `<div class="row wrap" style="margin-bottom:16px">${ys.map(v => chip(String(v), v === y, `data-year-pick="${v}"`, s.years[v][0])).join('')}</div>
    <div class="grid" style="grid-template-columns:minmax(0,3fr) minmax(280px,2fr);align-items:start">
      <div class="stack">
        <div class="card"><div class="t-body-s muted">${y}</div><h3 class="t-headline">${esc(info.tytul || 'Rok ' + y)}</h3>
          <p style="margin:8px 0 0;line-height:22px">${info.podsumowanie ? esc(info.podsumowanie) : yearSummary(y, top, fresh)}</p></div>
        <div class="grid g4">
          ${tile('Wiadomości', num(st[0]))}${tile('Twoje', pct(st[1] / (st[0] || 1)))}${tile('Rozmowy', num(st[2]))}${tile('Nowe osoby', num(fresh.length), 'od 20 wiadomości')}
        </div>
        <div class="card"><h3 class="t-title-m">Miesiące</h3><div class="chart" id="y-chart" style="margin-top:8px"></div></div>
        ${(info.wydarzenia || []).length ? `<div class="card"><h3 class="t-title-m">Ważne momenty</h3><div class="timeline" style="margin-top:8px">
          ${info.wydarzenia.map(e => `<div class="tl"><div class="d">${F.shortTime.format(date(e.ts))}</div>
            <div>${esc(e.opis)}${e.r ? ` · <a href="#" ${msgRef(e.r[0], e.r[1])}>pokaż</a>` : ''}</div></div>`).join('')}</div></div>` : ''}
      </div>
      <div class="stack">
        <div class="card"><h3 class="t-title-m">Najwięcej wiadomości z</h3>
          ${top.slice(0, 8).map(([p, n]) => `<button class="rank" data-person="${p.ci}" style="border-bottom:0;padding:6px 0">${avatar(convs[p.ci], 'sm')}
            <span class="item-text"><span class="headline" style="display:block">${esc(labelOf(p.u))}</span>
            <span class="minibar" style="display:block;margin-top:4px;width:${n / maxTop * 100}%"></span></span><span class="val">${num(n)}</span></button>`).join('')}</div>
        ${fresh.length ? `<div class="card"><h3 class="t-title-m">Nowe znajomości</h3><div class="row wrap" style="margin-top:8px">
          ${fresh.slice(0, 24).map(p => `<button class="chip" data-person="${p.ci}">${esc(labelOf(p.u))}</button>`).join('')}</div></div>` : ''}
        ${words.length ? `<div class="card"><h3 class="t-title-m">Słowa roku</h3><div class="t-body-s muted">Używane w tym roku częściej niż w innych</div>${cloudHTML(words.slice(0, 40))}</div>` : ''}
      </div>
    </div>`;
  drawYearChart();
}
function drawYearChart() {
  const el = $('#y-chart');
  const s = X.stats;
  if (!el || !el.offsetParent || !s) return;
  const y = mem.year;
  const vals = [...Array(12).keys()].map(m => { const i = y * 12 + m - s.m0; return i >= 0 && i < s.months.length ? s.months[i][0] : 0; });
  columnChart(el, vals, i => `<b>${num(vals[i])}</b> ${msgWord(vals[i])}<br>${ymLong(y * 12 + i)}`, i => MONTHS_SHORT[i], 180);
}
resizeHandlers.add(drawYearChart);

function renderCalendar(box) {
  const kinds = {all: 'Wszystko', dni: 'Urodziny i imieniny', rocznica: 'Rocznice znajomości', wydarzenie: 'Wydarzenia'};
  const match = e => mem.calKind === 'all' || (mem.calKind === 'dni' ? (e.kind === 'urodziny' || e.kind === 'imieniny') : e.kind === mem.calKind);
  const entries = calendarEntries().filter(match);
  const todayMd = mdKey(new Date());
  const up = upcoming(60).filter(match);
  const byMonth = new Map();
  for (const e of entries) {
    const m = +e.md.slice(0, 2);
    if (!byMonth.has(m)) byMonth.set(m, []);
    byMonth.get(m).push(e);
  }
  box.innerHTML = `<div class="row wrap" style="margin-bottom:12px">${Object.entries(kinds).map(([k, l]) => chip(l, mem.calKind === k, `data-calkind="${k}"`)).join('')}</div>
    <p class="t-body-s muted" style="margin:0 0 12px">Urodziny i imieniny wyłapałem z życzeń w rozmowach, więc daty mogą być przybliżone — kliknij wpis, żeby zobaczyć, skąd się wziął.
      Rocznice to dni pierwszej wiadomości z 40 najważniejszymi osobami, a wydarzenia pochodzą z podsumowań lat.</p>
    <div class="card" style="margin-bottom:12px"><h3 class="t-title-m">Najbliższe 60 dni</h3>
      ${up.length ? up.map(e => calItem(e, e.md === todayMd ? ' today' : '')).join('') : '<p class="muted t-body-s">Nic w najbliższych dwóch miesiącach.</p>'}</div>
    <div class="grid gauto">${[...Array(12).keys()].map(i => {
      const list = byMonth.get(i + 1) || [];
      return `<div class="card cal-month"><h4>${F.monthName.format(new Date(2004, i, 1))}</h4>
        ${list.length ? list.map(e => calItem(e, e.md === todayMd ? ' today' : '')).join('') : '<div class="t-body-s muted">—</div>'}</div>`;
    }).join('')}</div>`;
}

function renderMemories(el) {
  // zabawne historie pochodzą z opcjonalnego pliku wspomnienia.json; bez niego zakładki nie pokazujemy
  const tabs = hasStories() ? {historie: 'Zabawne historie', lata: 'Rok w pigułce', kalendarz: 'Kalendarz'} : {lata: 'Rok w pigułce', kalendarz: 'Kalendarz'};
  if (!tabs[mem.tab]) mem.tab = 'lata';
  el.innerHTML = `<div class="container"><div class="page-head"><h2 class="t-headline">Wspomnienia</h2></div>
    <div class="tabs" role="tablist">${Object.entries(tabs).map(([k, l]) => `<button role="tab" class="${mem.tab === k ? 'on' : ''}" data-mtab="${k}">${l}</button>`).join('')}</div>
    <div id="mem-body"></div></div>`;
  const box = $('#mem-body', el);
  if (mem.tab === 'historie') renderStories(box);
  else if (mem.tab === 'lata') renderYears(box);
  else renderCalendar(box);
}

registerView('wspomnienia', 'Wspomnienia', 'book', {
  init(el) {
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-mtab]');
      if (t) { mem.tab = t.dataset.mtab; renderMemories(el); history.replaceState(null, '', '#wspomnienia/' + mem.tab); return; }
      const c = e.target.closest('[data-cat]');
      if (c) { mem.cat = c.dataset.cat || null; renderMemories(el); return; }
      const h = e.target.closest('[data-hide]');
      if (h) {
        const k = h.dataset.hide;
        if (hiddenStories.has(k)) hiddenStories.delete(k); else hiddenStories.add(k);
        store.set('ukryte-historie', [...hiddenStories]);
        renderMemories(el);
        return;
      }
      if (e.target.closest('[data-allstories]')) { mem.all = true; renderMemories(el); return; }
      if (e.target.closest('[data-showhidden]')) { e.preventDefault(); mem.showHidden = !mem.showHidden; renderMemories(el); return; }
      const y = e.target.closest('[data-year-pick]');
      if (y) { mem.year = +y.dataset.yearPick; renderMemories(el); return; }
      const k = e.target.closest('[data-calkind]');
      if (k) { mem.calKind = k.dataset.calkind; renderMemories(el); }
    });
    el.addEventListener('change', e => { if (e.target.matches('[data-msort]')) { mem.sort = e.target.value; renderMemories(el); } });
  },
  show(el, sub) {
    if (sub && ['historie', 'lata', 'kalendarz'].includes(sub)) mem.tab = sub;
    renderMemories(el);
  },
});
