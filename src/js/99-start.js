// ===== Start: nawigacja, pasek aplikacji, indeks wyszukiwarki =====
// kolejność w szynie nawigacji
const RAIL = ['przeglad', 'rozmowy', 'osoby', 'wspomnienia', 'statystyki', 'odkrycia', 'gra'];
$('#rail').innerHTML = RAIL.map(id => `<button data-go="${id}" aria-label="${VIEWS[id].label}"><span class="pill">${icon(VIEWS[id].icon)}</span>${VIEWS[id].label}</button>`).join('');
$('#rail').addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b) go(b.dataset.go);
});
$('#menu-btn').innerHTML = icon('menu');
$('#menu-btn').addEventListener('click', () => { document.body.classList.add('nav-open'); $('#scrim').hidden = false; });
$('#scrim').addEventListener('click', () => { document.body.classList.remove('nav-open'); $('#scrim').hidden = true; });
$('#brand-logo').innerHTML = icon('history');
$('#search-icon').innerHTML = icon('search');
$('#q-clear').innerHTML = icon('close');
{
  const s = X.stats;
  if (s) {
    const a = date(s.first).getFullYear(), b = date(s.last).getFullYear();
    $('#stats-line').textContent = `${num(s.total)} ${msgWord(s.total)} · ${num(convs.length)} rozmów · ${a}–${b}`;
  }
}

// po zmianie nazwy kontaktu odświeżamy to, co ją pokazuje
function namesChanged() {
  calCache = null;
  rerenderConv();
  if (currentView && currentView !== 'rozmowy') go(currentView, null, {noHash: true});
}

function routeFromHash() {
  const [id, sub] = location.hash.replace(/^#/, '').split('/');
  go(VIEWS[id] ? id : 'przeglad', sub || null, {noHash: true});
}
window.addEventListener('hashchange', routeFromHash);
window.addEventListener('themechange', () => resizeHandlers.forEach(f => f()));
routeFromHash();
buildIndex();
