// ===== Rozmowy: lista kontaktów i przeglądanie rozmowy miesiąc po miesiącu =====
const state = {conv: null, view: 'empty', sort: 'count', filter: '', month: 0, fromSearch: false};

function renderList() {
  const box = $('#list');
  if (!box) return;
  const f = norm(state.filter.trim());
  const list = convs.filter(c => !f || norm(title(c)).includes(f) || (c.u || []).some(u => String(u).includes(f)));
  const by = {
    count: (a, b) => b.count - a.count,
    last: (a, b) => b.last - a.last,
    first: (a, b) => a.first - b.first,
    name: (a, b) => title(a).localeCompare(title(b), 'pl'),
  }[state.sort];
  list.sort(by);
  box.innerHTML = list.map(c => `
    <button class="item${state.conv === c && state.view === 'conv' ? ' selected' : ''}" data-i="${c.i}">
      ${avatar(c)}
      <div class="item-text"><div class="headline">${esc(title(c))}</div>
      <div class="supporting">${num(c.count)} ${msgWord(c.count)} · ${years(c)}</div></div>
    </button>`).join('') || '<p class="muted" style="padding:16px">Brak rozmów pasujących do filtra.</p>';
}

function buildMonths(c) {
  const months = [];
  let cur = null;
  c.m.forEach((m, k) => {
    const d = date(m[0]);
    const key = d.getFullYear() * 12 + d.getMonth();
    if (!cur || cur.key !== key) months.push(cur = {key, start: k, end: k + 1, label: F.month.format(d)});
    else cur.end = k + 1;
  });
  return months;
}

function openConv(c, target, fromSearch) {
  state.conv = c;
  state.view = 'conv';
  state.fromSearch = !!fromSearch;
  c.months = c.months || buildMonths(c);
  const mi = target == null ? 0 : c.months.findIndex(m => target >= m.start && target < m.end);
  document.body.classList.add('detail-open');
  renderList();
  showMonth(Math.max(mi, 0), target);
  if (currentView === 'rozmowy') history.replaceState(null, '', '#rozmowy/' + c.i);
}
openConvAt = (c, k) => openConv(c, k, false);

function convHeader(c) {
  const parts = [];
  if (c.k === 'gg' && c.u.length === 1) parts.push('GG ' + c.u[0]);
  if (c.k === 'gg' && c.u.length > 1) parts.push((c.u.length + 1) + ' ' + plural(c.u.length + 1, 'osoba', 'osoby', 'osób'));
  parts.push(num(c.count) + ' ' + msgWord(c.count));
  parts.push(F.short.format(date(c.first)) + ' – ' + F.short.format(date(c.last)));
  const single = c.k === 'gg' && c.u.length === 1;
  return `<header class="detail-head">
    <button class="icon-btn back" data-act="back" aria-label="Wróć do listy">${icon('back')}</button>
    ${avatar(c)}
    <div class="head-text"><h2>${esc(title(c))}</h2><div class="supporting">${esc(parts.join(' · '))}</div></div>
    ${single && personOf.has(c.i) ? `<button class="icon-btn" data-person="${c.i}" title="Profil osoby" aria-label="Profil osoby">${icon('person')}</button>` : ''}
    ${single ? `<button class="icon-btn" data-act="book" title="Zrób książkę z tej rozmowy" aria-label="Książka z rozmowy">${icon('print')}</button>` : ''}
    <button class="icon-btn" data-act="export-html" title="Zapisz czytnik z samą tą rozmową dla rozmówcy (jeden plik HTML; on zobaczy ją po swojej stronie)" aria-label="Zapisz czytnik z tą rozmową">${icon('download')}</button>
    ${single ? `<button class="icon-btn" data-act="rename" title="Nadaj nazwę" aria-label="Nadaj nazwę">${icon('edit')}</button>` : ''}
  </header>`;
}

function showMonth(mi, target) {
  const c = state.conv, months = c.months;
  state.month = mi;
  const options = months.map((m, k) => `<option value="${k}"${k === mi ? ' selected' : ''}>${m.label} (${num(m.end - m.start)})</option>`).join('');
  let html = convHeader(c) + `<div class="month-bar">
      <button class="icon-btn sm" data-act="prev" ${mi === 0 ? 'disabled' : ''} aria-label="Poprzedni miesiąc">${icon('left')}</button>
      <select class="field" id="month" aria-label="Miesiąc">${options}</select>
      <button class="icon-btn sm" data-act="next" ${mi === months.length - 1 ? 'disabled' : ''} aria-label="Następny miesiąc">${icon('right')}</button>
      <span class="pos">miesiąc ${mi + 1} z ${months.length}</span>
      <span class="spacer"></span>
      ${state.fromSearch ? `<button class="btn text sm" data-act="results">${icon('left')}Wyniki wyszukiwania</button>` : ''}
    </div><div class="messages" id="messages"><div class="col">`;
  if (mi > 0) html += `<div class="month-edge"><button class="btn text sm" data-act="prev">${icon('left')}Wcześniej: ${months[mi - 1].label}</button></div>`;
  html += messagesHTML(c, months[mi]);
  if (mi < months.length - 1) html += `<div class="month-edge"><button class="btn tonal sm" data-act="next">Dalej: ${months[mi + 1].label}${icon('right')}</button></div>`;
  $('#detail').innerHTML = html + '</div></div>';
  const box = $('#messages');
  if (target != null) {
    const el = document.getElementById('m' + target);
    if (el) {
      el.scrollIntoView({block: 'center'});
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 2500);
    }
  } else box.scrollTop = 0;
}

function messagesHTML(c, mo) {
  const conference = c.k === 'gg' && c.u.length > 1;
  let out = '', lastDay = '', lastWho = -1, lastTs = 0;
  for (let k = mo.start; k < mo.end; k++) {
    const [ts, who, text, ex] = c.m[k];
    const d = date(ts), dayKey = d.toDateString();
    if (dayKey !== lastDay) {
      out += `<div class="day">${F.day.format(d)}</div>`;
      lastDay = dayKey;
      lastWho = -1;
    }
    const cont = who === lastWho && ts - lastTs < 300;
    let time = F.time.format(d);
    if (ex && ex.s) {
      const sent = date(ex.s);
      const sentLabel = sent.toDateString() === dayKey ? F.time.format(sent) : F.shortTime.format(sent);
      time = `<span title="Wiadomość wysłana, gdy nie było Cię w sieci — dotarła o ${F.time.format(d)}">wysłana ${sentLabel} · dotarła ${time}</span>`;
    }
    out += `<div class="msg ${who === 0 ? 'me' : 'them'}${cont ? ' cont' : ''}" id="m${k}">`
      + (conference && who !== 0 && !cont ? `<div class="who">${esc(labelOf(c.u[who - 1]))}</div>` : '')
      + `<div class="bubble">${renderText(text, ex && ex.f, ts)}<span class="time">${time}</span></div></div>`;
    lastWho = who;
    lastTs = ts;
  }
  return out;
}

function renderEmpty() {
  state.view = 'empty';
  const s = X.stats || {};
  $('#detail').innerHTML = `<div class="empty">${icon('forum')}
    <h2 class="t-headline">Wybierz rozmowę</h2>
    <p>${num(s.total || 0)} ${msgWord(s.total || 0)} w ${num(convs.length)} rozmowach. Wybierz osobę z listy albo wpisz słowo w wyszukiwarkę u góry.</p>
    <p class="t-body-s">Nazwę kontaktu zmienisz ołówkiem w nagłówku rozmowy.</p>
  </div>`;
}

function rerenderConv() {
  renderList();
  if (state.view === 'conv') showMonth(state.month);
  else if (state.view === 'search') renderResults();
}

registerView('rozmowy', 'Rozmowy', 'forum', {
  full: true,
  init(el) {
    el.innerHTML = `<div class="conv-layout">
      <section class="pane list-pane" aria-label="Lista rozmów">
        <div class="list-tools">
          <input class="field" id="filter" type="search" placeholder="Filtruj kontakty" aria-label="Filtruj kontakty">
          <select class="field" id="sort" aria-label="Kolejność">
            <option value="count">Najwięcej</option><option value="last">Ostatnie</option>
            <option value="first">Najstarsze</option><option value="name">A–Z</option>
          </select>
        </div>
        <div class="list" id="list"></div>
        <div class="list-foot">Nazwy nadane ołówkiem zapisują się w tej przeglądarce.
          <button class="btn text sm" id="export-names">${icon('download')}Pobierz kontakty.txt</button></div>
      </section>
      <section class="pane detail-pane" id="detail" aria-live="polite"></section>
    </div>`;
    $('#list').addEventListener('click', e => {
      const item = e.target.closest('.item');
      if (item) openConv(convs[+item.dataset.i]);
    });
    $('#filter').addEventListener('input', e => { state.filter = e.target.value; renderList(); });
    $('#sort').addEventListener('change', e => { state.sort = e.target.value; renderList(); });
    $('#detail').addEventListener('change', e => { if (e.target.id === 'month') showMonth(+e.target.value); });
    $('#detail').addEventListener('click', e => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'back') document.body.classList.remove('detail-open');
      else if (act === 'prev' && state.month > 0) showMonth(state.month - 1);
      else if (act === 'next' && state.month < state.conv.months.length - 1) showMonth(state.month + 1);
      else if (act === 'results') showSearchResults();
      else if (act === 'rename') openRename(state.conv.u[0]);
      else if (act === 'book') openBook(state.conv.i);
      else if (act === 'export-html') exportConv(state.conv, btn);
    });
    $('#export-names').addEventListener('click', exportNames);
    renderList();
    renderEmpty();
  },
  show(el, sub) {
    if (sub && /^\d+$/.test(sub) && convs[+sub] && state.conv !== convs[+sub]) openConv(convs[+sub]);
  },
});

// ---- nazwy kontaktów ----
let renaming = null;
function openRename(uin) {
  renaming = uin;
  $('#rename-uin').textContent = 'Numer GG ' + uin + '. Zostaw puste, aby wrócić do nazwy z pliku albo samego numeru.';
  $('#rename-input').value = nameOf(uin);
  $('#rename').showModal();
  $('#rename-input').select();
}
$('#rename-cancel').addEventListener('click', () => $('#rename').close());
$('#rename-form').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('#rename-input').value.trim();
  if (v) saved[renaming] = v; else delete saved[renaming];
  store.set('nazwy.' + ME, saved);
  $('#rename').close();
  namesChanged();
});
function exportNames() {
  const all = {...DATA.names, ...saved};
  const text = Object.keys(all).sort((a, b) => a - b).map(u => u + '=' + all[u]).join('\r\n') + '\r\n';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + text], {type: 'text/plain;charset=utf-8'}));
  a.download = 'kontakty.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---- eksport jednej rozmowy: czytnik-gg_<numer>.html — cały czytnik z samą tą rozmową w środku ----
function exportSuffix(c) {
  if (c.k === 'gg') return c.u.join('_');
  return 'sms_' + (c.n.replace(/[^\p{L}\p{N}+-]+/gu, '_').replace(/^_+|_+$/g, '') || 'rozmowa');
}
async function exportConv(c, btn) {
  btn.disabled = true;
  try {
    // we dwoje: plik pokazuje rozmowę oczami rozmówcy (on jest „Ty”, Ty jesteś jego rozmówcą)
    const bytes = await exportConversation(ME, DATA.convs[c.i], DATA.imgRaw || new Map(), true);
    const blob = new Blob([standaloneHTML(bytes)], {type: 'text/html;charset=utf-8'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'czytnik-gg_' + exportSuffix(c) + '.html';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch (err) {
    console.error(err);
    alert('Nie udało się zapisać rozmowy: ' + (err.message || err));
  } finally {
    btn.disabled = false;
  }
}
