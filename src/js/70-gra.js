// ===== Gra „Kto to napisał?” =====
const game = {level: 12, score: 0, rounds: 0, streak: 0, best: store.get('gra-rekord', 0), q: null, answered: false, hint: false};

function gamePool() {
  return (X.people || []).filter(p => p.n >= 300 && nameOf(p.u)).slice(0, game.level);
}
function newQuestion() {
  const pool = gamePool();
  if (pool.length < 4) { game.q = null; return; }
  for (let tries = 0; tries < 200; tries++) {
    const p = pool[Math.floor(Math.random() * pool.length)];
    const c = convs[p.ci];
    const k = Math.floor(Math.random() * c.m.length);
    const m = c.m[k];
    if (m[1] === 0 || m[2].length < 25 || m[2].length > 240 || /https?:|www\.|\d{1,2}:\d{2}:\d{2}/.test(m[2])) continue;
    const giveaway = plainName(nameOf(p.u)).split(/\s+/).map(norm).filter(w => w.length >= 4);
    const t = norm(m[2]);
    if (giveaway.some(w => t.includes(w))) continue;
    const others = pool.filter(o => o !== p).sort(() => Math.random() - 0.5).slice(0, 3);
    game.q = {p, k, options: [p, ...others].sort(() => Math.random() - 0.5)};
    game.answered = false;
    game.hint = false;
    return;
  }
}
function renderGame(el) {
  if (!game.q) newQuestion();
  const q = game.q;
  if (!q) { el.innerHTML = '<div class="empty"><p>Do gry potrzeba co najmniej 4 osób, które mają nazwę i co najmniej 300 wiadomości.</p>'
    + '<p class="t-body-s">Nazwę kontaktu nadasz ołówkiem w nagłówku rozmowy (zakładka Rozmowy).</p></div>'; return; }
  const c = convs[q.p.ci], m = c.m[q.k];
  const prev = q.k > 0 ? c.m[q.k - 1] : null;
  el.innerHTML = `<div class="container"><div class="game-card">
    <div class="page-head"><div><h2 class="t-headline">Kto to napisał?</h2>
      <div class="sub">Losowa wiadomość od jednej z osób, z którymi masz najwięcej wiadomości</div></div></div>
    <div class="row wrap" style="margin-bottom:8px">
      ${[8, 12, 20, 40].map(n => chip(n === 8 ? 'Łatwa (8 osób)' : n === 12 ? 'Średnia (12)' : n === 20 ? 'Trudna (20)' : 'Ekspert (40)', game.level === n, `data-level="${n}"`)).join('')}
    </div>
    <div class="grid g3" style="margin-bottom:8px">${tile('Wynik', `${game.score} / ${game.rounds}`)}${tile('Seria', String(game.streak))}${tile('Rekord serii', String(game.best))}</div>
    <div class="game-q">${preview(m[2], 400)}</div>
    ${game.hint || game.answered ? `<div class="t-body-s muted" style="margin:-4px 0 12px">${F.day.format(date(m[0]))}${prev ? ` · wcześniej ${prev[1] === 0 ? 'Ty' : 'ta osoba'}: „${esc(prev[2].slice(0, 120))}”` : ''}</div>` :
      `<button class="btn text sm" data-hint style="margin:-4px 0 8px">Podpowiedź: data i poprzednia wiadomość</button>`}
    <div class="game-opts">${q.options.map(o => {
      let cls = '';
      if (game.answered) cls = o === q.p ? 'ok' : (o === game.answered ? 'bad' : '');
      return `<button class="${cls}" data-answer="${o.ci}" ${game.answered ? 'disabled' : ''}>${avatar(convs[o.ci], 'sm')}<span>${esc(labelOf(o.u))}</span></button>`;
    }).join('')}</div>
    ${game.answered ? `<div class="row wrap" style="margin-top:16px">
      <span class="t-title-s">${game.answered === q.p ? 'Brawo, dobrze!' : 'Pudło — to był(a) ' + esc(labelOf(q.p.u))}</span><span style="flex:1"></span>
      <button class="btn text" ${msgRef(q.p.ci, q.k)}>Pokaż w rozmowie</button>
      <button class="btn filled" data-next>Następna${icon('right')}</button></div>` : ''}
  </div></div>`;
}

registerView('gra', 'Gra', 'game', {
  init(el) {
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-answer]');
      if (a && !game.answered) {
        const pick = game.q.options.find(o => o.ci === +a.dataset.answer);
        game.answered = pick;
        game.rounds++;
        if (pick === game.q.p) { game.score++; game.streak++; } else game.streak = 0;
        if (game.streak > game.best) { game.best = game.streak; store.set('gra-rekord', game.best); }
        renderGame(el);
        return;
      }
      if (e.target.closest('[data-next]')) { newQuestion(); renderGame(el); return; }
      if (e.target.closest('[data-hint]')) { game.hint = true; renderGame(el); return; }
      const l = e.target.closest('[data-level]');
      if (l) { game.level = +l.dataset.level; newQuestion(); renderGame(el); }
    });
    document.addEventListener('keydown', e => {
      if (currentView !== 'gra' || e.target.matches('input, select, textarea')) return;
      if (/^[1-4]$/.test(e.key) && !game.answered) { const b = $$('[data-answer]', el)[+e.key - 1]; if (b) b.click(); }
      if ((e.key === 'Enter' || e.key === ' ') && game.answered) { e.preventDefault(); newQuestion(); renderGame(el); }
    });
  },
  show(el) { renderGame(el); },
});
