// ===== Odkrycia: słowa, język i emotki, muzyka, linki, galeria, mapa znajomych =====
const disc = {tab: 'slowa', src: 'top', person: null, linkFilter: '', domain: null, linkSort: 'old', linksShown: 150, musicFilter: '', group: null};

function renderWords(box) {
  const W = X.words || {};
  const yearsList = Object.keys(W.years || {});
  const withWords = (X.people || []).filter(p => p.words && p.words.length);
  let words, note;
  if (disc.src === 'top') { words = (W.top || []).slice(0, 90); note = 'Najczęściej używane słowa w całym archiwum (bez spójników, przyimków i zaimków).'; }
  else if (disc.src === 'mineTop') { words = (W.mineTop || []).slice(0, 90); note = 'Słowa, których używasz najczęściej.'; }
  else if (disc.src === 'mine') { words = W.mine || []; note = 'Słowa, których używasz dużo częściej niż Twoi rozmówcy — Twój styl pisania.'; }
  else if (disc.src.startsWith('y:')) { words = W.years[disc.src.slice(2)] || []; note = 'Słowa, które w tym okresie pojawiały się dużo częściej niż w pozostałych latach.'; }
  else { const p = personOf.get(+disc.src.slice(2)); words = (p && p.words) || []; note = 'Słowa charakterystyczne dla rozmowy z tą osobą.'; }
  const ci = disc.src.startsWith('p:') ? +disc.src.slice(2) : null;
  box.innerHTML = `<div class="row wrap" style="margin-bottom:12px">
      <select class="field" data-wsrc aria-label="Zakres słów">
        <option value="top"${disc.src === 'top' ? ' selected' : ''}>Najczęstsze słowa — wszyscy</option>
        <option value="mineTop"${disc.src === 'mineTop' ? ' selected' : ''}>Najczęstsze słowa — Ty</option>
        <option value="mine"${disc.src === 'mine' ? ' selected' : ''}>Twoje charakterystyczne słowa</option>
        <optgroup label="Słowa roku">${yearsList.map(y => `<option value="y:${y}"${disc.src === 'y:' + y ? ' selected' : ''}>${y}</option>`).join('')}</optgroup>
        <optgroup label="Słowa rozmowy z…">${withWords.map(p => `<option value="p:${p.ci}"${disc.src === 'p:' + p.ci ? ' selected' : ''}>${esc(labelOf(p.u))}</option>`).join('')}</optgroup>
      </select>
      <button class="btn text sm" data-toggle-wl>${icon('table')}Lista</button></div>
    <div class="card"><p class="t-body-s muted" style="margin:0">${note} Kliknij słowo, aby je wyszukać.</p>${cloudHTML(words, ci)}
      <div id="w-list" hidden><table class="data"><thead><tr><th>Słowo</th><th class="n">${disc.src === 'top' || disc.src === 'mineTop' ? 'Wystąpienia' : 'Siła'}</th></tr></thead>
      <tbody>${words.slice(0, 60).map(([w, v]) => `<tr><td>${esc(w)}</td><td class="n">${num(v)}</td></tr>`).join('')}</tbody></table></div></div>`;
}

function sparkLine(vals, labels) {
  const W = 180, H = 56, P = 6;
  const max = Math.max(...vals, 0.1);
  const pts = vals.map((v, i) => [P + i * (W - 2 * P) / Math.max(1, vals.length - 1), H - P - 12 - v / max * (H - 2 * P - 14)]);
  let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" preserveAspectRatio="none"><line class="axis" x1="${P}" x2="${W - P}" y1="${H - 18}" y2="${H - 18}"/>`;
  svg += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="var(--primary)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
  pts.forEach((p, i) => {
    svg += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--primary)" stroke="var(--surface-lowest)" stroke-width="2"/>`;
    svg += `<rect class="hit" x="${p[0] - 14}" y="0" width="28" height="${H}" data-tip="${esc(`<b>${vals[i].toLocaleString('pl-PL')}</b> na 10 tys. słów<br>${labels[i]}`)}"/>`;
  });
  return svg + '</svg>';
}
function renderLanguage(box) {
  const L = X.lang || {gg: [], smileys: [], years: [], slang: []};
  const yrs = L.years;
  box.innerHTML = `<div class="section" style="margin-top:0"><h3 class="t-title-m">Emotki Gadu-Gadu</h3>
      <p class="t-body-s muted" style="margin:2px 0 8px">Tekstowe kody GG, np. &lt;piwo&gt;. W rozmowach pokazuję je jako emoji — oryginalnych obrazków GG nie ma w archiwum.</p>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">
      ${L.gg.slice(0, 30).map(([code, n, mine]) => `<div class="tile" style="text-align:center"><div style="font-size:30px;line-height:40px">${EMOJI[code] || '?'}</div>
        <div class="t-label">&lt;${esc(code)}&gt;</div><div class="det">${num(n)}× · Ty: ${pct(mine / n)}</div></div>`).join('')}</div></div>
    <div class="section"><h3 class="t-title-m">Buźki</h3>
      <div class="card" style="margin-top:8px;overflow-x:auto"><table class="data"><thead><tr><th>Buźka</th><th class="n">Razem</th><th class="n">Ty</th>${yrs.map(y => `<th class="n">${y}</th>`).join('')}</tr></thead>
      <tbody>${L.smileys.map(([s, n, mine, by]) => `<tr><td><b>${esc(s)}</b></td><td class="n">${num(n)}</td><td class="n">${pct(mine / n)}</td>${yrs.map(y => `<td class="n">${num(by[y] || 0)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
    <div class="section"><h3 class="t-title-m">Twoje słówka rok po roku</h3>
      <p class="t-body-s muted" style="margin:2px 0 8px">Jak często używasz danego słowa — na 10 tys. Twoich słów, w latach ${yrs.join(', ')}.</p>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(190px,1fr))">
      ${L.slang.map(([w, total, rates]) => `<div class="tile"><div class="row" style="justify-content:space-between"><b>${esc(w)}</b><span class="det">${num(total)}×</span></div>
        <div class="chart">${sparkLine(rates, yrs)}</div><div class="row t-body-s muted" style="justify-content:space-between"><span>${yrs[0]}</span><span>${yrs[yrs.length - 1]}</span></div></div>`).join('')}</div></div>`;
}

function renderMusic(box) {
  const f = norm(disc.musicFilter.trim());
  const list = (X.music || []).filter(m => !f || norm(m[0]).includes(f));
  box.innerHTML = `<p class="t-body-s muted" style="margin:0 0 12px">Utwory, których pliki mp3 przesyłaliście sobie albo o których pisaliście. Linki otwierają wyszukiwanie w YouTube i Spotify.</p>
    <div class="row" style="margin-bottom:12px"><input class="field" style="flex:1;max-width:420px" data-mfilter type="search" placeholder="Szukaj wykonawcy lub utworu" value="${esc(disc.musicFilter)}"></div>
    <div class="list-card">${list.map((m, i) => {
      const [t, n, ts, ci, k, mine] = m;
      const q = encodeURIComponent(t);
      return `<div class="lrow"><span class="avatar sm tone0">${icon('music')}</span><div class="main"><div class="title">${esc(t)}</div>
        <div class="meta">${F.short.format(date(ts))} · ${mine ? 'wysłane przez Ciebie' : 'od: ' + esc(title(convs[ci]))}${n > 1 ? ` · ${n}×` : ''}</div></div>
        <a class="btn text sm" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener noreferrer">YouTube</a>
        <a class="btn text sm" href="https://open.spotify.com/search/${q}" target="_blank" rel="noopener noreferrer">Spotify</a>
        <button class="icon-btn sm" ${msgRef(ci, k)} title="Pokaż w rozmowie" aria-label="Pokaż w rozmowie">${icon('forum')}</button></div>`;
    }).join('') || '<p class="muted" style="padding:12px">Nic nie znaleziono.</p>'}</div>`;
}

const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
const baseDomain = h => h.split('.').slice(-2).join('.');
function renderLinks(box) {
  const all = X.links || [];
  const domains = new Map();
  for (const l of all) { const d = baseDomain(hostOf(l[0])); domains.set(d, (domains.get(d) || 0) + 1); }
  const topD = [...domains].sort((a, b) => b[1] - a[1]).slice(0, 14);
  const f = norm(disc.linkFilter.trim());
  let list = all.filter(l => (!disc.domain || baseDomain(hostOf(l[0])) === disc.domain) && (!f || norm(l[0]).includes(f)));
  if (disc.linkSort === 'count') list = list.slice().sort((a, b) => b[1] - a[1]);
  if (disc.linkSort === 'new') list = list.slice().reverse();
  const shown = list.slice(0, disc.linksShown);
  box.innerHTML = `<p class="t-body-s muted" style="margin:0 0 12px">${num(all.length)} adresów z Waszych rozmów.
      Czytnik nie sprawdza, czy te strony jeszcze działają — nie łączy się z internetem. Kliknięty link otwiera się w nowej karcie,
      a przycisk „Archiwum” pokazuje stronę z tamtego dnia w archive.org (wtedy, i tylko wtedy, przeglądarka łączy się z tą stroną).</p>
    <div class="row wrap" style="margin-bottom:8px"><input class="field" style="flex:1;max-width:420px" data-lfilter type="search" placeholder="Szukaj w adresach" value="${esc(disc.linkFilter)}">
      <select class="field" data-lsort><option value="old"${disc.linkSort === 'old' ? ' selected' : ''}>Od najstarszych</option><option value="new"${disc.linkSort === 'new' ? ' selected' : ''}>Od najnowszych</option>
      <option value="count"${disc.linkSort === 'count' ? ' selected' : ''}>Najczęściej wysyłane</option></select></div>
    <div class="row wrap" style="margin-bottom:12px">${chip('Wszystkie domeny', !disc.domain, 'data-domain=""')}${topD.map(([d, n]) => chip(d, disc.domain === d, `data-domain="${esc(d)}"`, n)).join('')}</div>
    <div class="list-card">${shown.map(([u, n, ts, ci, k, mine]) => `<div class="lrow"><span class="avatar sm tone1">${icon('link')}</span>
        <div class="main"><div class="title"><a href="${esc(u)}" target="_blank" rel="noopener noreferrer" title="Otwórz stronę">${esc(u)}</a></div>
        <div class="meta">${F.short.format(date(ts))} · ${mine ? 'wysłane przez Ciebie' : 'od: ' + esc(title(convs[ci]))}${n > 1 ? ` · ${n}×` : ''}</div></div>
        <a class="btn text sm" href="${esc(wayback(u, ts))}" target="_blank" rel="noopener noreferrer">Archiwum</a>
        <button class="icon-btn sm" ${msgRef(ci, k)} title="Pokaż w rozmowie" aria-label="Pokaż w rozmowie">${icon('forum')}</button></div>`).join('')
      || '<p class="muted" style="padding:12px">Nic nie znaleziono.</p>'}</div>
    ${list.length > shown.length ? `<div class="more"><button class="btn tonal" data-lmore>Pokaż kolejne (zostało ${num(list.length - shown.length)})</button></div>` : ''}`;
}

function renderGallery(box) {
  const items = (X.gallery || []).filter(g => DATA.img[g[0]] && DATA.img[g[0]].d);
  box.innerHTML = `<p class="t-body-s muted" style="margin:0 0 12px">${num(items.length)} obrazków przesłanych przez GG. Kliknij, aby powiększyć i przejść do rozmowy.</p>
    <div class="gallery">${items.map(([key, ci, k, ts, mine]) => `<button data-ref="${ci}:${k}" data-tip="${esc(`<b>${esc(title(convs[ci]))}</b><br>${F.short.format(date(ts))}${mine ? ' · wysłane przez Ciebie' : ''}`)}">
      <img src="${DATA.img[key].d}" alt="${esc(DATA.img[key].n || 'obrazek')}" loading="lazy" data-img="${esc(key)}"></button>`).join('')}</div>`;
}

// ---- mapa znajomych ----
const net = {vb: [0, 0, 1000, 700]};
function renderNetwork(box) {
  const G = X.graph;
  if (!G || !G.nodes.length) { box.innerHTML = '<div class="empty"><p>Za mało danych do mapy.</p><p class="t-body-s">Mapa łączy osoby, które mają nazwę i co najmniej 100 wiadomości. '
      + 'Nadaj nazwy kontaktom ołówkiem w zakładce Rozmowy, a potem otwórz archiwum jeszcze raz.</p></div>'; return; }
  const counts = G.groups.map((g, i) => G.nodes.filter(n => n[3] === i).length);
  const radius = ci => Math.min(22, 4 + Math.sqrt(convs[ci].count) / 9);
  const top = new Set(G.nodes.slice().sort((a, b) => convs[b[0]].count - convs[a[0]].count).slice(0, 24).map(n => n[0]));
  let svg = `<svg id="net-svg" viewBox="${net.vb.join(' ')}" role="img" aria-label="Mapa znajomych"><g id="net-edges">`;
  for (const [a, b, w] of G.edges) {
    const A = G.nodes[a], B = G.nodes[b];
    svg += `<line class="edge" data-a="${a}" data-b="${b}" x1="${A[1]}" y1="${A[2]}" x2="${B[1]}" y2="${B[2]}" stroke-width="${Math.min(4, 0.6 + w / 4)}"/>`;
  }
  svg += '</g><g id="net-nodes">';
  G.nodes.forEach(([ci, x, y, g], i) => {
    const grp = G.groups[g] ? G.groups[g].name : 'Pozostali';
    svg += `<circle class="node" data-i="${i}" data-g="${g}" data-person="${ci}" cx="${x}" cy="${y}" r="${radius(ci)}" fill="var(--cat-${g >= G.groups.length - 1 ? 7 : Math.min(g, 6)})"
      data-tip="${esc(`<b>${esc(title(convs[ci]))}</b><br>${num(convs[ci].count)} ${msgWord(convs[ci].count)}<br>${esc(grp)}`)}"/>`;
  });
  G.nodes.forEach(([ci, x, y, g], i) => {
    if (top.has(ci)) svg += `<text class="lbl" data-i="${i}" data-g="${g}" x="${x}" y="${y - radius(ci) - 4}" text-anchor="middle">${esc(plainName(title(convs[ci])).split(' ').slice(0, 2).join(' '))}</text>`;
  });
  svg += '</g></svg>';
  box.innerHTML = `<p class="t-body-s muted" style="margin:0 0 8px">Kto się z kim znał: wspólne konferencje, podawane sobie numery i wzajemne wzmianki w rozmowach.
      Ty jesteś w środku każdej z tych relacji, więc na mapie Cię nie ma. Wielkość kropki to liczba wiadomości; kliknij osobę, aby otworzyć jej profil.</p>
    <div class="row wrap" style="margin-bottom:8px">${G.groups.map((g, i) => counts[i] ? `<button class="chip${disc.group === i ? ' on' : ''}" data-group="${i}">
      <span class="sw" style="display:inline-block;width:12px;height:12px;border-radius:50%;background:var(--cat-${i >= G.groups.length - 1 ? 7 : Math.min(i, 6)})"></span>${esc(g.name)}<span class="cnt">${counts[i]}</span></button>` : '').join('')}</div>
    <div class="net">${svg}<div class="net-tools">
      <button class="icon-btn" data-zoom="0.8" aria-label="Przybliż">+</button><button class="icon-btn" data-zoom="1.25" aria-label="Oddal">−</button>
      <button class="icon-btn" data-zoom="0" aria-label="Pokaż całość">${icon('home')}</button></div></div>
    ${(G.isolated || []).length ? `<div class="section"><h3 class="t-title-s">Bez wykrytych powiązań z innymi (${G.isolated.length})</h3><div class="row wrap" style="margin-top:6px">
      ${G.isolated.map(ci => `<button class="chip" data-person="${ci}">${esc(title(convs[ci]))}</button>`).join('')}</div></div>` : ''}`;
  applyGroupFocus();
  const svgEl = $('#net-svg');
  let drag = null;
  svgEl.addEventListener('pointerdown', e => { if (e.target.closest('.node')) return; drag = {x: e.clientX, y: e.clientY, vb: net.vb.slice()}; svgEl.setPointerCapture(e.pointerId); });
  svgEl.addEventListener('pointermove', e => {
    if (!drag) return;
    const r = svgEl.getBoundingClientRect(), s = net.vb[2] / r.width;
    net.vb[0] = drag.vb[0] - (e.clientX - drag.x) * s;
    net.vb[1] = drag.vb[1] - (e.clientY - drag.y) * s;
    svgEl.setAttribute('viewBox', net.vb.join(' '));
  });
  svgEl.addEventListener('pointerup', () => { drag = null; });
  svgEl.addEventListener('wheel', e => { e.preventDefault(); zoomNet(e.deltaY > 0 ? 1.15 : 0.87); }, {passive: false});
  svgEl.addEventListener('pointerover', e => {
    const n = e.target.closest('.node');
    if (!n || disc.group != null) return;
    const i = +n.dataset.i;
    const near = new Set([i]);
    for (const [a, b] of X.graph.edges) { if (a === i) near.add(b); if (b === i) near.add(a); }
    $$('#net-svg .node, #net-svg .lbl').forEach(el => el.classList.toggle('dim', !near.has(+el.dataset.i)));
    $$('#net-svg .edge').forEach(el => el.classList.toggle('dim', +el.dataset.a !== i && +el.dataset.b !== i));
  });
  svgEl.addEventListener('pointerout', e => { if (e.target.closest('.node') && disc.group == null) $$('#net-svg .dim').forEach(el => el.classList.remove('dim')); });
}
function zoomNet(f) {
  const svgEl = $('#net-svg');
  if (!svgEl) return;
  if (!f) net.vb = [0, 0, 1000, 700];
  else {
    const cx = net.vb[0] + net.vb[2] / 2, cy = net.vb[1] + net.vb[3] / 2;
    net.vb[2] *= f; net.vb[3] *= f;
    net.vb[0] = cx - net.vb[2] / 2; net.vb[1] = cy - net.vb[3] / 2;
  }
  svgEl.setAttribute('viewBox', net.vb.join(' '));
}
function applyGroupFocus() {
  const g = disc.group;
  $$('#net-svg .node, #net-svg .lbl').forEach(el => el.classList.toggle('dim', g != null && +el.dataset.g !== g));
  $$('#net-svg .edge').forEach(el => {
    const A = X.graph.nodes[+el.dataset.a][3], B = X.graph.nodes[+el.dataset.b][3];
    el.classList.toggle('dim', g != null && (A !== g || B !== g));
  });
}

function renderDiscover(el) {
  const tabs = {slowa: 'Słowa', jezyk: 'Język i emotki', muzyka: 'Muzyka', linki: 'Linki', galeria: 'Galeria', znajomi: 'Mapa znajomych'};
  el.innerHTML = `<div class="container"><div class="page-head"><h2 class="t-headline">Odkrycia</h2></div>
    <div class="tabs" role="tablist">${Object.entries(tabs).map(([k, l]) => `<button role="tab" class="${disc.tab === k ? 'on' : ''}" data-dtab="${k}">${l}</button>`).join('')}</div>
    <div id="disc-body"></div></div>`;
  const box = $('#disc-body', el);
  ({slowa: renderWords, jezyk: renderLanguage, muzyka: renderMusic, linki: renderLinks, galeria: renderGallery, znajomi: renderNetwork})[disc.tab](box);
}

registerView('odkrycia', 'Odkrycia', 'explore', {
  init(el) {
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-dtab]');
      if (t) { disc.tab = t.dataset.dtab; renderDiscover(el); history.replaceState(null, '', '#odkrycia/' + disc.tab); return; }
      if (e.target.closest('[data-toggle-wl]')) { const b = $('#w-list'); b.hidden = !b.hidden; return; }
      const d = e.target.closest('[data-domain]');
      if (d) { disc.domain = d.dataset.domain || null; disc.linksShown = 150; renderDiscover(el); return; }
      if (e.target.closest('[data-lmore]')) { disc.linksShown += 300; renderDiscover(el); return; }
      const g = e.target.closest('[data-group]');
      if (g) { disc.group = disc.group === +g.dataset.group ? null : +g.dataset.group; $$('[data-group]').forEach(b => b.classList.toggle('on', +b.dataset.group === disc.group)); applyGroupFocus(); return; }
      const z = e.target.closest('[data-zoom]');
      if (z) zoomNet(+z.dataset.zoom);
    });
    el.addEventListener('change', e => {
      if (e.target.matches('[data-wsrc]')) { disc.src = e.target.value; renderDiscover(el); }
      if (e.target.matches('[data-lsort]')) { disc.linkSort = e.target.value; renderDiscover(el); }
    });
    let t = 0;
    el.addEventListener('input', e => {
      if (e.target.matches('[data-lfilter]')) { clearTimeout(t); t = setTimeout(() => { disc.linkFilter = e.target.value; disc.linksShown = 150; renderDiscover(el); const f = $('[data-lfilter]', el); f.focus(); f.setSelectionRange(f.value.length, f.value.length); }, 250); }
      if (e.target.matches('[data-mfilter]')) { clearTimeout(t); t = setTimeout(() => { disc.musicFilter = e.target.value; renderDiscover(el); const f = $('[data-mfilter]', el); f.focus(); f.setSelectionRange(f.value.length, f.value.length); }, 250); }
    });
  },
  show(el, sub) {
    if (sub && ['slowa', 'jezyk', 'muzyka', 'linki', 'galeria', 'znajomi'].includes(sub)) disc.tab = sub;
    renderDiscover(el);
  },
});
