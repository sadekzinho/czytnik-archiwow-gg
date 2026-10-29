// ===== Szybka wyszukiwarka =====
// Po otwarciu strony w tle powstaje indeks słów (słowo -> lista wiadomości), jak w wyszukiwarkach
// pełnotekstowych. Zapytanie to wtedy kilka wyszukań binarnych zamiast przeglądania 400 tys. wiadomości.
// Każde słowo zapytania pasuje też do dłuższych słów (piw -> piwo, piwa, piwem), polskie znaki są pomijane,
// "fraza w cudzysłowie" musi wystąpić dokładnie w tej kolejności.
const IDX = {ready: false, building: false, terms: null, post: null, offs: [], total: 0, progress: 0};
{
  let o = 0;
  for (const c of convs) { IDX.offs.push(o); o += c.m.length; }
  IDX.total = o;
}
const TOKEN_RE = /[a-z0-9]+/g;
const search = {q: '', year: null, ci: null, who: 'all', sort: 'new', hits: [], base: [], shown: 0, ms: 0, mode: ''};

function locate(id) {
  let lo = 0, hi = IDX.offs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (IDX.offs[mid] <= id) lo = mid; else hi = mid - 1;
  }
  return [lo, id - IDX.offs[lo]];
}

function buildIndex() {
  if (IDX.building) return;
  IDX.building = true;
  const map = new Map();
  let ci = 0, k = 0;
  const step = () => {
    const until = performance.now() + 14;
    while (ci < convs.length && performance.now() < until) {
      const msgs = convs[ci].m, base = IDX.offs[ci];
      const end = Math.min(msgs.length, k + 1500);
      for (; k < end; k++) {
        const toks = norm(msgs[k][2]).match(TOKEN_RE);
        if (!toks) continue;
        const seen = new Set();
        for (const t of toks) {
          if (t.length < 2 || seen.has(t)) continue;
          seen.add(t);
          let list = map.get(t);
          if (!list) map.set(t, list = []);
          list.push(base + k);
        }
      }
      if (k >= msgs.length) { ci++; k = 0; }
    }
    IDX.progress = ci / convs.length;
    updateIdxState();
    if (ci < convs.length) { setTimeout(step, 0); return; }
    IDX.terms = [...map.keys()].sort();
    IDX.post = IDX.terms.map(t => Int32Array.from(map.get(t)));
    IDX.ready = true;
    updateIdxState();
    if (search.q) runSearch();
  };
  setTimeout(step, 30);
}
function idxLabel() {
  return IDX.ready ? `indeks gotowy · ${num(IDX.terms.length)} słów` : `buduję indeks… ${Math.round(IDX.progress * 100)}%`;
}
function updateIdxState() {
  const el = $('#idx-state');
  if (el) el.textContent = idxLabel();
}

function parseQuery(q) {
  const phrases = [];
  const rest = q.replace(/"([^"]+)"/g, (_, p) => { phrases.push(norm(p.trim())); return ' ' + p + ' '; });
  const words = [...new Set(norm(rest).match(TOKEN_RE) || [])];
  return {phrases, words: words.filter(w => w.length >= 2), raw: norm(q.replace(/"/g, '').trim())};
}
function prefixRange(p) {
  const T = IDX.terms;
  let lo = 0, hi = T.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (T[mid] < p) lo = mid + 1; else hi = mid;
  }
  let end = lo;
  while (end < T.length && T[end].startsWith(p)) end++;
  return [lo, end];
}
function wordSet(w) {
  const [a, b] = prefixRange(w);
  let size = 0;
  for (let i = a; i < b; i++) size += IDX.post[i].length;
  return {a, b, size};
}
function matchIndexed(pq) {
  const sets = pq.words.map(wordSet).sort((x, y) => x.size - y.size);
  if (!sets.length || !sets[0].size) return [];
  const first = sets[0];
  let ids;
  if (first.b - first.a === 1) ids = Array.from(IDX.post[first.a]);
  else {
    const mark = new Uint8Array(IDX.total);
    for (let i = first.a; i < first.b; i++) for (const id of IDX.post[i]) mark[id] = 1;
    ids = [];
    for (let id = 0; id < IDX.total; id++) if (mark[id]) ids.push(id);
  }
  for (const s of sets.slice(1)) {
    const mark = new Uint8Array(IDX.total);
    for (let i = s.a; i < s.b; i++) for (const id of IDX.post[i]) mark[id] = 1;
    ids = ids.filter(id => mark[id]);
    if (!ids.length) break;
  }
  return ids;
}
function messageAt(id) {
  const [ci, k] = locate(id);
  return [convs[ci], k, convs[ci].m[k]];
}
function runSearch() {
  const t0 = performance.now();
  const pq = parseQuery(search.q);
  let ids;
  if (IDX.ready && pq.words.length) {
    ids = matchIndexed(pq);
    search.mode = 'indeks';
  } else {
    ids = [];
    const needle = pq.raw;
    if (needle.length >= 2 || /[^a-z0-9\s]/.test(needle)) {
      let id = 0;
      for (const c of convs) for (const m of c.m) { if (norm(m[2]).includes(needle)) ids.push(id); id++; }
    }
    search.mode = 'pełne przeszukanie';
  }
  if (pq.phrases.length) ids = ids.filter(id => { const t = norm(messageAt(id)[2][2]); return pq.phrases.every(p => t.includes(p)); });
  search.base = ids;
  search.pq = pq;
  search.ms = performance.now() - t0;
  applyFilters();
}
function applyFilters() {
  const who = search.who;
  const byWho = search.base.filter(id => {
    if (who === 'all') return true;
    const m = messageAt(id)[2];
    return who === 'me' ? m[1] === 0 : m[1] !== 0;
  });
  search.years = new Map();
  search.people = new Map();
  for (const id of byWho) {
    const [c, , m] = messageAt(id);
    const y = date(m[0]).getFullYear();
    search.years.set(y, (search.years.get(y) || 0) + 1);
    search.people.set(c.i, (search.people.get(c.i) || 0) + 1);
  }
  let hits = byWho.filter(id => {
    const [c, , m] = messageAt(id);
    return (search.year == null || date(m[0]).getFullYear() === search.year) && (search.ci == null || c.i === search.ci);
  });
  hits.sort((a, b) => messageAt(a)[2][0] - messageAt(b)[2][0]);
  if (search.sort === 'new') hits.reverse();
  search.hits = hits;
  search.shown = Math.min(100, hits.length);
  state.view = 'search';
  document.body.classList.add('detail-open');
  renderResults();
  renderList();
}

const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function snippet(text, pq) {
  const n = norm(text);
  const pats = [...pq.phrases.map(escRe), ...pq.words.map(w => '(?<![a-z0-9])' + escRe(w))];
  if (!pats.length && pq.raw) pats.push(escRe(pq.raw));
  const re = pats.length ? new RegExp(pats.join('|'), 'g') : null;
  let at = 0;
  if (re) { const m = re.exec(n); if (m) at = m.index; re.lastIndex = 0; }
  const a = Math.max(0, at - 70), b = Math.min(text.length, at + 200);
  const t = text.slice(a, b), ns = n.slice(a, b);
  let out = a > 0 ? '…' : '', i = 0, m;
  if (re) {
    while ((m = re.exec(ns))) {
      if (!m[0].length) { re.lastIndex++; continue; }
      let len = m[0].length;
      while (m.index + len < ns.length && /[a-z0-9]/.test(ns[m.index + len]) && pq.words.some(w => m[0] === w)) len++;
      out += linkify(esc(t.slice(i, m.index))) + '<mark>' + esc(t.slice(m.index, m.index + len)) + '</mark>';
      i = m.index + len;
      re.lastIndex = i;
    }
  }
  return out + linkify(esc(t.slice(i))) + (b < text.length ? '…' : '');
}

function renderResults() {
  const pq = search.pq || parseQuery(search.q);
  const items = search.hits.slice(0, search.shown).map(id => {
    const [c, k, m] = messageAt(id);
    const who = m[1] === 0 ? 'Ty' : (c.k === 'gg' && c.u.length > 1 ? labelOf(c.u[m[1] - 1]) : '');
    return `<button class="result" data-ci="${c.i}" data-k="${k}">
      <div class="r-head"><b>${esc(title(c))}</b> · ${F.shortTime.format(date(m[0]))}${who ? ' · pisze: ' + esc(who) : ''}</div>
      <div class="r-text">${m[2] ? snippet(m[2], pq) : '<span class="missing">[obrazek]</span>'}</div>
    </button>`;
  }).join('');
  const years = [...search.years.entries()].sort((a, b) => a[0] - b[0]);
  const people = [...search.people.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40);
  const seg = (val, label) => `<button class="${search.who === val ? 'on' : ''}" data-who="${val}">${search.who === val ? icon('check') : ''}${label}</button>`;
  $('#detail').innerHTML = `<header class="detail-head">
      <button class="icon-btn back" data-act="back" aria-label="Wróć do listy">${icon('back')}</button>
      <div class="head-text"><h2>Wyniki: „${esc(search.q.trim())}”</h2>
      <div class="supporting">${num(search.hits.length)} ${msgWord(search.hits.length)} · ${search.ms < 1 ? '<1' : Math.round(search.ms)} ms · <span id="idx-state">${idxLabel()}</span></div></div>
    </header>
    <div class="search-tools">
      <div class="row wrap">
        <div class="seg" role="group" aria-label="Kto pisał">${seg('all', 'Wszyscy')}${seg('me', 'Ty')}${seg('them', 'Rozmówcy')}</div>
        <select class="field" id="s-person" aria-label="Osoba">
          <option value="">Wszystkie rozmowy</option>
          ${people.map(([ci, n]) => `<option value="${ci}"${search.ci === ci ? ' selected' : ''}>${esc(title(convs[ci]))} (${num(n)})</option>`).join('')}
        </select>
        <select class="field" id="s-sort" aria-label="Kolejność">
          <option value="new"${search.sort === 'new' ? ' selected' : ''}>Najnowsze</option>
          <option value="old"${search.sort === 'old' ? ' selected' : ''}>Najstarsze</option>
        </select>
      </div>
      <div class="row wrap">${chip('Każdy rok', search.year == null, 'data-year=""')}${years.map(([y, n]) => chip(String(y), search.year === y, `data-year="${y}"`, n)).join('')}</div>
    </div>
    <div class="results" id="results">${items || `<div class="empty"><p>Nic nie znaleziono. Słowa można skracać („piw” znajdzie „piwo” i „piwa”), polskie znaki są pomijane, a frazę wpisz w cudzysłowie.</p></div>`}
    ${search.shown < search.hits.length ? `<div class="more"><button class="btn tonal" data-act="more">Pokaż kolejne (zostało ${num(search.hits.length - search.shown)})</button></div>` : ''}</div>`;
}
function showSearchResults() {
  state.view = 'search';
  renderResults();
  renderList();
}

// zdarzenia w panelu wyników (podpięte raz, panel jest odświeżany przez innerHTML)
document.addEventListener('click', e => {
  if (!e.target.closest('#detail') || state.view !== 'search') return;
  const res = e.target.closest('.result');
  if (res) { openConv(convs[+res.dataset.ci], +res.dataset.k, true); return; }
  const w = e.target.closest('[data-who]');
  if (w) { search.who = w.dataset.who; applyFilters(); return; }
  const y = e.target.closest('[data-year]');
  if (y) { search.year = y.dataset.year ? +y.dataset.year : null; applyFilters(); return; }
  const more = e.target.closest('[data-act="more"]');
  if (more) {
    const top = $('#results').scrollTop;
    search.shown = Math.min(search.shown + 200, search.hits.length);
    renderResults();
    $('#results').scrollTop = top;
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 's-person') { search.ci = e.target.value === '' ? null : +e.target.value; applyFilters(); }
  if (e.target.id === 's-sort') { search.sort = e.target.value; applyFilters(); }
});

// pole wyszukiwania w pasku aplikacji
const qInput = $('#q');
let qTimer = 0;
function onQuery() {
  search.q = qInput.value;
  $('#q-clear').hidden = !qInput.value;
  const pq = parseQuery(search.q);
  if (pq.words.length || pq.phrases.length || pq.raw.length >= 2) {
    search.year = null;
    search.ci = null;
    if (currentView !== 'rozmowy') go('rozmowy');
    runSearch();
  } else if (state.view === 'search') {
    if (state.conv) { state.view = 'conv'; state.fromSearch = false; renderList(); showMonth(state.month || 0); }
    else { renderEmpty(); renderList(); }
  }
}
function searchFor(text) {
  qInput.value = text;
  onQuery();
}
qInput.addEventListener('input', () => { clearTimeout(qTimer); qTimer = setTimeout(onQuery, IDX.ready ? 120 : 350); });
qInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') { clearTimeout(qTimer); onQuery(); }
  if (e.key === 'Escape') { qInput.value = ''; onQuery(); }
});
$('#q-clear').addEventListener('click', e => { e.preventDefault(); qInput.value = ''; onQuery(); qInput.focus(); });
