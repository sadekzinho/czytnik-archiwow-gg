// ===== Ekran startowy: wybór folderu lub pliku, odczyt i analiza archiwum =====
// Pliki czytane są wyłącznie lokalnie (File API przeglądarki); strona nie ma żadnego połączenia z siecią.
const START_ICONS = {
  folder: 'M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z',
  file: 'M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z',
  shield: 'M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z',
  history: 'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
  db: 'M12 3C7.58 3 4 4.79 4 7v10c0 2.21 3.59 4 8 4s8-1.79 8-4V7c0-2.21-3.58-4-8-4zm0 2c3.87 0 6 1.5 6 2s-2.13 2-6 2-6-1.5-6-2 2.13-2 6-2z',
};
const startIcon = name => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${START_ICONS[name]}"/></svg>`;
const startEl = id => document.getElementById(id);
const startEsc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const tick = () => new Promise(r => setTimeout(r, 16));
function readStore(key, def) {
  try { const v = localStorage.getItem('ggArchiwum.' + key); return v == null ? def : JSON.parse(v); } catch (e) { return def; }
}

// ---- samodzielny czytnik z jedną rozmową ----
// Rozmowa wyeksportowana razem z czytnikiem siedzi w <script type="application/octet-stream" id="osadzona-rozmowa">
// (base64 pliku CZGG). Przeglądarka nie wykonuje takiego elementu, tylko przechowuje tekst.
const EMBED_ID = 'osadzona-rozmowa';
const embeddedEl = startEl(EMBED_ID);
const embedded = embeddedEl ? embeddedEl.textContent.trim() : '';
if (embeddedEl) embeddedEl.remove();
// kopia strony sprzed jakichkolwiek zmian — z niej powstaje samodzielny czytnik z jedną rozmową
const PAGE_HTML = '<!doctype html>\n' + document.documentElement.outerHTML;
function standaloneHTML(bytes) {
  const tag = `<script type="application/octet-stream" id="${EMBED_ID}">${toBase64(bytes)}</scr` + 'ipt>';
  return PAGE_HTML.replace(/<body[^>]*>/, m => m + '\n' + tag);
}

document.documentElement.dataset.theme = readStore('motyw', 'light');
startEl('start-logo').innerHTML = startIcon('history');
startEl('privacy-icon').innerHTML = startIcon('shield');
startEl('pick-folder').innerHTML = startIcon('folder') + 'Wybierz folder';
startEl('pick-file').innerHTML = startIcon('file') + 'Wybierz plik archives.dat';
startEl('open-other').innerHTML = startIcon('folder');
// znacznik w adresie: po przeładowaniu samodzielny czytnik pokaże ekran wyboru zamiast swojej rozmowy
const PICK_OTHER = '#wybierz';
startEl('open-other').addEventListener('click', () => {
  history.replaceState(null, '', PICK_OTHER);
  location.reload();
});

// ---- zbieranie plików: wpis = {path, file: () => Promise<File>} ----
const baseName = p => p.split('/').pop();
const dirName = p => p.split('/').slice(0, -1).join('/');
const isArchive = p => /^archives\.dat$/i.test(baseName(p));
const isNewGG = p => /^archive\.db$/i.test(baseName(p));
const isContacts = p => /\.(txt|csv)$/i.test(p) && /kontakt|userlist|lista/i.test(baseName(p));
const isMemories = p => /^wspomnienia\.json$/i.test(baseName(p));
const wanted = p => isArchive(p) || isNewGG(p) || isContacts(p) || isMemories(p);
const MAX_DEPTH = 6, MAX_ENTRIES = 60000;

async function fromDirectoryHandle(dir) {
  const out = [];
  let seen = 0;
  async function walk(h, prefix, depth) {
    for await (const [name, child] of h.entries()) {
      if (++seen > MAX_ENTRIES) return;
      const path = prefix + name;
      if (child.kind === 'file') { if (wanted(path)) out.push({path, file: () => child.getFile()}); }
      else if (depth < MAX_DEPTH) await walk(child, path + '/', depth + 1);
    }
  }
  await walk(dir, dir.name + '/', 0);
  return out;
}

async function fromDropEntries(roots) {
  const out = [];
  let seen = 0;
  const readAll = reader => new Promise((resolve, reject) => {
    const all = [];
    const next = () => reader.readEntries(batch => { if (!batch.length) resolve(all); else { all.push(...batch); next(); } }, reject);
    next();
  });
  async function walk(entry, depth) {
    if (++seen > MAX_ENTRIES) return;
    const path = entry.fullPath.replace(/^\//, '');
    if (entry.isFile) {
      if (wanted(path) || depth === 0) out.push({path, file: () => new Promise((res, rej) => entry.file(res, rej))});
    } else if (entry.isDirectory && depth < MAX_DEPTH) {
      for (const child of await readAll(entry.createReader())) await walk(child, depth + 1);
    }
  }
  for (const e of roots) await walk(e, 0);
  return out;
}

const fromFileList = files => [...files].map(f => ({path: f.webkitRelativePath || f.name, file: async () => f}))
  .filter(e => wanted(e.path) || !e.path.includes('/'));

// ---- komunikaty na ekranie startowym ----
function showProgress(text) {
  startEl('start-status').innerHTML = `<div class="progress" role="progressbar" aria-label="Postęp"><div></div></div><div class="t-body-s muted">${startEsc(text)}…</div>`;
}
function showError(text) {
  startEl('start-status').innerHTML = `<div class="start-error" role="alert">${text}</div>`;
}
const sizeText = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' kB';

async function handleEntries(entries, singleFiles = false) {
  let archives = entries.filter(e => isArchive(e.path));
  // pojedynczo wybrany plik o innej nazwie też próbujemy otworzyć (np. kopia „archives (2).dat”)
  if (!archives.length && singleFiles) archives = entries.filter(e => !isContacts(e.path) && !isMemories(e.path));
  if (!archives.length) {
    if (entries.some(e => isNewGG(e.path))) {
      showError('W tym folderze jest archiwum nowszego Gadu-Gadu (GG 8 lub nowsze, plik <code>Archive.db</code>). Ten czytnik obsługuje tylko GG 6 i GG 7 (plik <code>archives.dat</code>).');
    } else {
      showError('Nie znalazłem pliku <code>archives.dat</code> w tym folderze ani w jego podfolderach. Spróbuj wskazać folder wyżej (np. cały folder Gadu-Gadu) albo wybierz sam plik.');
    }
    return;
  }
  if (archives.length === 1) return openArchive(archives[0], entries);
  showProgress('Znalazłem kilka archiwów');
  const files = await Promise.all(archives.map(e => e.file()));
  startEl('start-status').innerHTML = `<p><b>Znalazłem ${archives.length} ${archives.length % 10 >= 2 && archives.length % 10 <= 4 && (archives.length % 100 < 12 || archives.length % 100 > 14) ? 'archiwa' : 'archiwów'}.</b> Każde należy do innego numeru GG albo jest kopią. Które otworzyć?</p>
    <div class="list-card pick-list">${archives.map((e, i) => `<button class="lrow" data-pick="${i}">${startIcon('db')}
      <span class="main"><span class="title" style="display:block">${startEsc(dirName(e.path) || e.path)}</span>
      <span class="meta">${sizeText(files[i].size)} · zmieniony ${files[i].lastModified ? new Date(files[i].lastModified).toLocaleDateString('pl-PL') : '?'}</span></span></button>`).join('')}</div>`;
  startEl('start-status').onclick = ev => {
    const b = ev.target.closest('[data-pick]');
    if (b) { startEl('start-status').onclick = null; openArchive(archives[+b.dataset.pick], entries); }
  };
}

async function openArchive(entry, entries) {
  const dir = dirName(entry.path), parent = dirName(dir);
  const near = e => dirName(e.path) === dir || (dir && dirName(e.path) === parent);
  try {
    showProgress('Czytam archiwum');
    await tick();
    const file = await entry.file();
    const loaded = await readArchive(new Uint8Array(await file.arrayBuffer()));
    const names = new Map();
    for (const e of entries.filter(e => isContacts(e.path) && near(e))) {
      for (const [u, n] of loadContacts(new Uint8Array(await (await e.file()).arrayBuffer()))) names.set(u, n);
    }
    let mem = null;
    const memEntry = entries.find(e => isMemories(e.path) && dirName(e.path) === dir);
    if (memEntry) { try { mem = JSON.parse(await (await memEntry.file()).text()); } catch (err) { mem = null; } }
    // nazwy nadane wcześniej w czytniku (zapamiętane w tej przeglądarce) też trafiają do statystyk i mapy
    const labels = new Map(names);
    for (const [u, n] of Object.entries(readStore('nazwy.' + loaded.me, {}))) labels.set(+u, n);
    const data = await buildData(loaded, names, mem, (bytes, mime) => URL.createObjectURL(new Blob([bytes], {type: mime})),
      async label => { showProgress(label); await tick(); }, labels);
    startEl('start').hidden = true;
    startEl('app').hidden = false;
    startApp(data);
  } catch (err) {
    console.error(err);
    showError(err instanceof ArchiveError ? startEsc(err.message)
      : 'Nie udało się odczytać archiwum: ' + startEsc(err.message || err) + '. Plik może być uszkodzony albo pochodzić z innej wersji GG.');
  }
}

// ---- wybór folderu, pliku i przeciąganie ----
startEl('pick-folder').addEventListener('click', async () => {
  if (window.showDirectoryPicker) {
    let dir;
    try { dir = await window.showDirectoryPicker({id: 'gg-archiwum', mode: 'read'}); } catch (err) { if (err.name === 'AbortError') return; dir = null; }
    if (dir) {
      showProgress('Szukam archiwów w folderze');
      return handleEntries(await fromDirectoryHandle(dir));
    }
  }
  startEl('folder-input').click();
});
startEl('pick-file').addEventListener('click', () => startEl('file-input').click());
startEl('folder-input').addEventListener('change', e => { if (e.target.files.length) handleEntries(fromFileList(e.target.files)); e.target.value = ''; });
startEl('file-input').addEventListener('change', e => { if (e.target.files.length) handleEntries(fromFileList(e.target.files), true); e.target.value = ''; });

const drop = startEl('drop');
window.addEventListener('dragover', e => { if (startEl('start').hidden) return; e.preventDefault(); drop.classList.add('over'); });
window.addEventListener('dragleave', e => { if (!e.relatedTarget) drop.classList.remove('over'); });
window.addEventListener('drop', async e => {
  if (startEl('start').hidden) return;
  e.preventDefault();
  drop.classList.remove('over');
  const roots = [...e.dataTransfer.items].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  showProgress('Szukam archiwów');
  const entries = roots.length ? await fromDropEntries(roots) : fromFileList(e.dataTransfer.files);
  handleEntries(entries, roots.length ? roots.every(r => r.isFile) : true);
});

// samodzielny czytnik: od razu otwieramy osadzoną rozmowę — chyba że kliknięto „Otwórz inne archiwum”
if (embedded && location.hash !== PICK_OTHER) {
  const bytes = fromBase64(embedded);
  openArchive({path: 'archive.dat', file: async () => new Blob([bytes])}, []);
}
