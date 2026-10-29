// ===== Przegląd: „tego dnia lata temu”, losowe wspomnienie, nadchodzące daty =====
const mdKey = d => String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
let dayIndexCache = null;
// MM-DD -> lista {y, ci, k (pierwsza wiadomość tego dnia), n}
function dayIndex() {
  if (dayIndexCache) return dayIndexCache;
  const idx = new Map();
  for (const c of convs) {
    let last = '', entry = null;
    c.m.forEach((m, k) => {
      const d = date(m[0]);
      const key = d.getFullYear() + '-' + mdKey(d);
      if (key !== last) {
        last = key;
        const md = mdKey(d);
        if (!idx.has(md)) idx.set(md, []);
        entry = {y: d.getFullYear(), ci: c.i, k, n: 0};
        idx.get(md).push(entry);
      }
      entry.n++;
    });
  }
  dayIndexCache = idx;
  return idx;
}

// Daty do kalendarza i przeglądu: urodziny, imieniny, rocznice znajomości, wydarzenia z podsumowań lat
let calCache = null;
function calendarEntries() {
  if (calCache) return calCache;
  const out = [];
  for (const d of (X.calendar && X.calendar.dates) || []) {
    const mine = d.u === ME;
    out.push({md: d.md, kind: d.kind, icon: 'cake',
      label: mine ? `Twoje ${d.kind}` : `${d.kind === 'urodziny' ? 'Urodziny' : 'Imieniny'}: ${labelOf(d.u)}`,
      sub: `wykryte z życzeń, ${d.years.join(', ')}`, ref: d.r});
  }
  for (const p of (X.people || []).slice(0, 40)) {
    const d = date(p.first);
    out.push({md: mdKey(d), kind: 'rocznica', icon: 'person', label: `Pierwsza wiadomość: ${labelOf(p.u)}`,
      sub: String(d.getFullYear()), ref: [p.ci, 0], year: d.getFullYear()});
  }
  const lata = (X.memories && X.memories.lata) || {};
  for (const [y, info] of Object.entries(lata)) {
    for (const e of info.wydarzenia || []) {
      const d = date(e.ts);
      out.push({md: mdKey(d), kind: 'wydarzenie', icon: 'star', label: e.opis, sub: String(d.getFullYear()), ref: e.r, year: d.getFullYear()});
    }
  }
  out.sort((a, b) => a.md.localeCompare(b.md));
  calCache = out;
  return out;
}
function upcoming(days) {
  const today = new Date();
  const res = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const md = mdKey(d);
    for (const e of calendarEntries()) if (e.md === md && e.kind !== 'wydarzenie') res.push({...e, inDays: i, d});
  }
  return res;
}
const calItem = (e, extra = '') => `<div class="cal-item${extra}">
  <span class="dd">${+e.md.slice(3)}.${e.md.slice(0, 2)}</span><span class="kind" title="${esc(e.kind)}">${icon(e.icon || 'event')}</span>
  <span>${e.ref ? `<a href="#" ${msgRef(e.ref[0], e.ref[1])}>${esc(e.label)}</a>` : esc(e.label)} <span class="muted t-body-s">${esc(e.sub || '')}</span></span></div>`;

const overview = {md: null};
function renderOverview(el) {
  const s = X.stats || {};
  const today = new Date();
  const md = overview.md || mdKey(today);
  const shown = new Date(2004, +md.slice(0, 2) - 1, +md.slice(3));
  const entries = (dayIndex().get(md) || []).slice().sort((a, b) => b.y - a.y || b.n - a.n);
  const byYear = new Map();
  for (const e of entries) {
    if (!byYear.has(e.y)) byYear.set(e.y, []);
    byYear.get(e.y).push(e);
  }
  let day = '';
  for (const [y, list] of byYear) {
    const total = list.reduce((s, e) => s + e.n, 0);
    day += `<div class="card"><div class="row" style="justify-content:space-between">
        <h3 class="t-title-m">${y} <span class="muted t-body-s">· ${today.getFullYear() - y} lat temu · ${num(total)} ${msgWord(total)}</span></h3></div>`;
    for (const e of list.slice(0, 3)) {
      const c = convs[e.ci];
      day += `<div class="section" style="margin-top:12px"><div class="row" style="margin-bottom:6px">${avatar(c, 'sm')}
        <div class="item-text"><div class="headline">${esc(title(c))}</div><div class="supporting">${num(e.n)} ${msgWord(e.n)} tego dnia</div></div>
        <button class="btn text sm" ${msgRef(c.i, e.k)}>Otwórz${icon('open')}</button></div>
        ${miniChat(c, e.k, e.k + e.n, 5)}</div>`;
    }
    if (list.length > 3) day += `<div class="t-body-s muted" style="margin-top:8px">i jeszcze ${list.length - 3} ${plural(list.length - 3, 'rozmowa', 'rozmowy', 'rozmów')} tego dnia</div>`;
    day += '</div>';
  }
  if (!day) day = `<div class="card filled"><p style="margin:0">Tego dnia w archiwum jest cisza. Przejdź strzałkami do sąsiednich dni.</p></div>`;
  const up = upcoming(30);
  const stories = (X.memories && X.memories.historie) || [];
  const doy = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 864e5);
  const story = stories.length ? stories[doy % Math.min(30, stories.length)] : null;
  el.innerHTML = `<div class="container">
    <div class="page-head"><div><h2 class="t-headline">Tego dnia, lata temu</h2>
      <div class="sub">${F.dm.format(shown)} — co działo się na GG w tym dniu w kolejnych latach</div></div>
      <span class="spacer" style="flex:1"></span>
      <div class="row"><button class="icon-btn" data-day="-1" aria-label="Poprzedni dzień">${icon('left')}</button>
      <button class="btn outlined sm" data-day="0">Dziś</button>
      <button class="icon-btn" data-day="1" aria-label="Następny dzień">${icon('right')}</button></div></div>
    <div class="grid g4" style="margin-bottom:16px">
      ${tile('Wiadomości w archiwum', num(s.total || 0), `${pct((s.mine || 0) / (s.total || 1))} od Ciebie`)}
      ${tile('Osoby', num(s.people || 0), `w tym ${num((X.people || []).length)} z co najmniej 20 wiadomościami`)}
      ${tile('Dni z rozmowami', num(s.days || 0), s.first ? `${F.short.format(date(s.first))} – ${F.short.format(date(s.last))}` : '')}
      ${stories.length ? tile('Zabawne historie', num(stories.length), 'w zakładce Wspomnienia') : tile('Rozmowy', num(convs.length), `${num(s.conferences || 0)} konferencji, ${num(s.sms || 0)} SMS-ów`)}
    </div>
    <div class="grid" style="grid-template-columns:minmax(0,2fr) minmax(280px,1fr);align-items:start" id="ov-grid">
      <div class="stack">${day}</div>
      <div class="stack">
        <div class="card"><div class="row" style="justify-content:space-between"><h3 class="t-title-m">Losowe wspomnienie</h3>
          <button class="icon-btn sm" data-act="shuffle" title="Losuj inne" aria-label="Losuj inne">${icon('shuffle')}</button></div>
          <div id="ov-random"></div></div>
        <div class="card"><h3 class="t-title-m">Najbliższe 30 dni</h3>
          ${up.length ? up.slice(0, 10).map(e => calItem(e, e.inDays === 0 ? ' today' : '')).join('') : '<p class="muted t-body-s">Brak urodzin i rocznic w najbliższym miesiącu.</p>'}
          <button class="btn text sm" data-goto="wspomnienia/kalendarz" style="margin-top:6px">Cały kalendarz${icon('right')}</button></div>
        ${story ? `<div class="card"><h3 class="t-title-m">Historia na dziś</h3><div class="t-title-s" style="margin:6px 0">${esc(story.tytul)}</div>
          ${miniChat(convs[story.ci], story.a, story.b, 6)}
          <div class="row" style="margin-top:8px"><button class="btn text sm" ${msgRef(story.ci, story.a)}>Pokaż w rozmowie</button>
          <button class="btn text sm" data-goto="wspomnienia/historie">Wszystkie historie</button></div></div>` : ''}
      </div>
    </div></div>`;
  renderRandom();
}
function renderRandom() {
  const box = $('#ov-random');
  if (!box) return;
  for (let tries = 0; tries < 40; tries++) {
    const id = Math.floor(Math.random() * IDX.total);
    const [c, k] = locate(id);
    const conv = convs[c];
    if (conv.k !== 'gg') continue;
    const d0 = date(conv.m[k][0]).toDateString();
    let a = k, b = k;
    while (a > 0 && date(conv.m[a - 1][0]).toDateString() === d0) a--;
    while (b < conv.m.length && date(conv.m[b][0]).toDateString() === d0) b++;
    if (b - a < 12) continue;
    box.innerHTML = `<div class="row" style="margin:6px 0">${avatar(conv, 'sm')}<div class="item-text"><div class="headline">${esc(title(conv))}</div>
      <div class="supporting">${F.day.format(date(conv.m[a][0]))}</div></div></div>
      ${miniChat(conv, a, b, 8)}
      <button class="btn text sm" style="margin-top:6px" ${msgRef(conv.i, a)}>Otwórz ten dzień${icon('open')}</button>`;
    return;
  }
}

registerView('przeglad', 'Przegląd', 'home', {
  init(el) {
    el.addEventListener('click', e => {
      const d = e.target.closest('[data-day]');
      if (d) {
        const step = +d.dataset.day;
        if (step === 0) overview.md = null;
        else {
          const cur = overview.md ? new Date(2004, +overview.md.slice(0, 2) - 1, +overview.md.slice(3)) : new Date(2004, new Date().getMonth(), new Date().getDate());
          cur.setDate(cur.getDate() + step);
          overview.md = mdKey(cur);
        }
        renderOverview(el);
        el.scrollTop = 0;
        return;
      }
      if (e.target.closest('[data-act="shuffle"]')) renderRandom();
      const g = e.target.closest('[data-goto]');
      if (g) { const [v, sub] = g.dataset.goto.split('/'); go(v, sub); }
    });
  },
  show(el) { if (!el.dataset.ready) { el.dataset.ready = 1; renderOverview(el); } },
});
