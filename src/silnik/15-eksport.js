// ===== Eksport jednej rozmowy do pliku czytelnego tylko dla tego czytnika =====
// Budowa pliku: "CZGG", bajt wersji (1), potem JSON (UTF-8) skompresowany gzipem:
//   {me, conv: {k, u | n, m}, img: {klucz: [nazwa pliku, dane w base64]}}
// `conv` ma zwartą postać z buildData: wiadomość = [czas, kto (0 = właściciel), treść, {s, f}?].
// To nie jest format Gadu-Gadu — program GG takiego pliku nie otworzy; czytnik wczytuje go jak archiwum.

const EXPORT_MAGIC = 'CZGG', EXPORT_VERSION = 1;

const isExportFile = bytes => bytes.length > 5 && String.fromCharCode(...bytes.subarray(0, 4)) === EXPORT_MAGIC;

async function gzipBytes(bytes, inflate) {
  const stream = new Blob([bytes]).stream().pipeThrough(inflate ? new DecompressionStream('gzip') : new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const fromBase64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));

// Rozmowa we dwoje widziana oczami rozmówcy: on staje się właścicielem („Ty”, wiadomości po prawej),
// a dotychczasowy właściciel — rozmówcą. Czas wysłania wiadomości „spoza sieci” dotyczy tylko odebranych,
// więc po zamianie go pomijamy (dla nowych odebranych nie jest znany).
function swapSides(me, conv) {
  if (conv.k !== 'gg' || conv.u.length !== 1) return {me, conv};
  const m = conv.m.map(([ts, who, text, ex]) => {
    const f = ex && ex.f;
    return f ? [ts, who ? 0 : 1, text, {f}] : [ts, who ? 0 : 1, text];
  });
  return {me: conv.u[0], conv: {k: 'gg', u: [me], m}};
}

// `conv` — rozmowa w postaci z buildData, `images` — Map klucz → {name, bytes} z loadArchive
async function exportConversation(me, conv, images, swap = false) {
  if (swap) ({me, conv} = swapSides(me, conv));
  const img = {};
  for (const m of conv.m) {
    for (const f of (m[3] && m[3].f) || []) {
      const key = f[2];
      if (f[1] & 0x80 && images.has(key) && !img[key]) img[key] = [images.get(key).name, toBase64(images.get(key).bytes)];
    }
  }
  const c = conv.k === 'gg' ? {k: 'gg', u: conv.u, m: conv.m} : {k: 'sms', n: conv.n, m: conv.m};
  const json = new TextEncoder().encode(JSON.stringify({me, conv: c, img}));
  const packed = await gzipBytes(json, false);
  const out = new Uint8Array(5 + packed.length);
  out.set([...EXPORT_MAGIC].map(ch => ch.charCodeAt(0)));
  out[4] = EXPORT_VERSION;
  out.set(packed, 5);
  return out;
}

// Zwraca to samo co loadArchive, tylko z jedną rozmową.
async function loadExport(bytes) {
  if (bytes[4] !== EXPORT_VERSION) throw new ArchiveError('Ten plik z rozmową pochodzi z nowszej wersji czytnika. Pobierz aktualny czytnik i spróbuj ponownie.');
  let d;
  try { d = JSON.parse(new TextDecoder().decode(await gzipBytes(bytes.subarray(5), true))); }
  catch (e) { throw new ArchiveError('Plik z wyeksportowaną rozmową jest uszkodzony.'); }
  const {me, conv, img} = d;
  if (!conv || !Array.isArray(conv.m) || !conv.m.length) throw new ArchiveError('Nie znaleziono żadnych wiadomości w pliku.');
  const gg = conv.k === 'gg';
  const msgs = conv.m.map(([ts, who, text, ex]) => ({
    ts,
    sender: gg && who ? conv.u[who - 1] : me,
    recipients: gg ? (who ? [me] : conv.u.slice()) : [],
    sent: (ex && ex.s) || ts,
    text,
    fmt: (ex && ex.f) || null,
  }));
  const images = new Map(Object.entries(img || {}).map(([key, [name, b64]]) => [key, {name, bytes: fromBase64(b64)}]));
  return {
    me,
    convs: [{kind: conv.k, key: gg ? conv.u.slice() : conv.n, msgs}],
    images,
    nMsg: gg ? msgs.length : 0,
    nSms: gg ? 0 : msgs.length,
    skipped: 0,
  };
}

// Archiwum GG albo plik z wyeksportowaną rozmową
const readArchive = async bytes => isExportFile(bytes) ? loadExport(bytes) : loadArchive(bytes);
