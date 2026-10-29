// ===== Książka z rozmowy: układ do druku albo zapisu jako PDF =====
const bookState = {ci: null, from: 0, to: 0, images: true};
const BOOK_LIMIT = 15000;
const plainName = s => s.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\?/g, '').trim();
const ownerName = () => plainName(nameOf(ME) || 'Ty');
const firstWord = s => plainName(s).split(/\s+/)[0] || s;

function openBook(ci) {
  const c = convs[ci];
  c.months = c.months || buildMonths(c);
  bookState.ci = ci;
  bookState.from = 0;
  bookState.to = c.months.length - 1;
  $('#book').hidden = false;
  renderBook();
  $('#book').scrollTop = 0;
}
function closeBook() {
  $('#book').hidden = true;
  $('#book').innerHTML = '';
}

function renderBook() {
  const c = convs[bookState.ci];
  const months = c.months;
  const a = months[bookState.from].start, b = months[bookState.to].end;
  const count = b - a;
  const other = labelOf(c.u[0]);
  const me = ownerName();
  const opts = sel => months.map((m, i) => `<option value="${i}"${i === sel ? ' selected' : ''}>${m.label}</option>`).join('');
  const bar = `<div class="book-bar">
    <button class="icon-btn" data-bk="close" aria-label="Zamknij książkę">${icon('close')}</button>
    <div class="t-title-m" style="margin-right:8px">Książka: ${esc(other)}</div>
    <label class="row t-body-s">od <select class="field" data-bk="from">${opts(bookState.from)}</select></label>
    <label class="row t-body-s">do <select class="field" data-bk="to">${opts(bookState.to)}</select></label>
    <label class="row t-body-s"><input type="checkbox" data-bk="img"${bookState.images ? ' checked' : ''}> obrazki</label>
    <span class="t-body-s muted">${num(count)} ${msgWord(count)}, ok. ${num(Math.ceil(count / 40) + 2)} stron A4</span>
    <span style="flex:1"></span>
    <button class="btn filled" data-bk="print">${icon('print')}Drukuj / zapisz PDF</button></div>`;
  let body = `<div class="book-cover"><h1>${esc(me)} i ${esc(plainName(other))}</h1>
    <div class="sub">Rozmowy na Gadu-Gadu · ${esc(months[bookState.from].label)} – ${esc(months[bookState.to].label)}</div>
    <div class="sub">${num(count)} ${msgWord(count)}</div>
    <div class="first">„${esc(c.m[a][2].slice(0, 200))}”<br><span style="font-style:normal;font-size:13px">— pierwsza wiadomość w tej książce, ${F.day.format(date(c.m[a][0]))}</span></div></div>`;
  if (count > BOOK_LIMIT) body += `<p style="font-family:var(--font);color:#8b5000">To bardzo długa rozmowa — pokazuję pierwsze ${num(BOOK_LIMIT)} wiadomości. Zawęź zakres miesięcy, żeby zobaczyć resztę.</p>`;
  const names = [firstWord(me), firstWord(other)];
  let lastMonth = -1, lastDay = '';
  for (let k = a; k < Math.min(b, a + BOOK_LIMIT); k++) {
    const [ts, who, text, ex] = c.m[k];
    const d = date(ts);
    const mk = d.getFullYear() * 12 + d.getMonth();
    if (mk !== lastMonth) { body += `<h2 class="chap">${esc(F.month.format(d))}</h2>`; lastMonth = mk; lastDay = ''; }
    const dk = d.toDateString();
    if (dk !== lastDay) { body += `<div class="bday">${esc(F.day.format(d))}</div>`; lastDay = dk; }
    let content = ex && ex.f ? renderText(text, bookState.images ? ex.f : ex.f.filter(f => !(f[1] & 0x80)), ts) : linkify(esc(text), ts);
    body += `<div class="bm${who === 0 ? ' me' : ''}"><span class="bt">${F.time.format(d)}</span><b>${esc(names[who === 0 ? 0 : 1])}:</b> ${content}</div>`;
  }
  $('#book').innerHTML = bar + `<div class="book-pages">${body}</div>`;
}

$('#book').addEventListener('click', e => {
  const t = e.target.closest('[data-bk]');
  if (!t) return;
  if (t.dataset.bk === 'close') closeBook();
  if (t.dataset.bk === 'print') {
    document.body.classList.add('printing');
    window.print();
  }
});
$('#book').addEventListener('change', e => {
  const t = e.target.closest('[data-bk]');
  if (!t) return;
  if (t.dataset.bk === 'from') { bookState.from = +t.value; if (bookState.to < bookState.from) bookState.to = bookState.from; }
  if (t.dataset.bk === 'to') { bookState.to = +t.value; if (bookState.from > bookState.to) bookState.from = bookState.to; }
  if (t.dataset.bk === 'img') bookState.images = t.checked;
  renderBook();
});
window.addEventListener('afterprint', () => document.body.classList.remove('printing'));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#book').hidden) closeBook(); });
