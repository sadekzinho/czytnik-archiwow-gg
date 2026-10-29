// ===== Odczyt archiwum Gadu-Gadu (archives.dat z GG 6.x / 7.x, nagłówek "RC03") =====
// Budowa pliku (ustalona na podstawie analizy archiwum):
//   - nagłówek: "RC03", położenie katalogu strumieni, początek obszaru danych
//   - dane w blokach połączonych w łańcuchy; nagłówek bloku (20 B): suma kontrolna,
//     numer strumienia, rozmiar bloku, położenie następnego bloku, liczba zajętych bajtów
//   - strumień 0: wpisy, strumień 1: indeks wiadomości GG, strumień 2: indeks SMS-ów
//   - wpis indeksu (16 B): flaga, położenie wpisu, długość wpisu, blok indeksu
//   - wiadomość: czas zapisu, nadawca, liczba odbiorców, odbiorcy, czas wysłania, długość, treść
//   - SMS: czas, nazwa odbiorcy zakończona zerem, długość, treść
//   - treść jest zakodowana łańcuchowym XOR (bajt ^ poprzedni zapisany bajt, pierwszy ^ 0xFF),
//     tekst w Windows-1250; po zerze może być formatowanie GG (pogrubienie, kolor, obrazki)
//     i same obrazki (0x03, długość, nazwa pliku, rozmiar, CRC32, dane)
// Plik jest wyłącznie czytany, nic nie jest w nim zmieniane ani nigdzie wysyłane.

const BLOCK_HEADER = 20;
const CP1250 = new TextDecoder('windows-1250');

class ArchiveError extends Error {}

function decrypt(data) {
  const out = new Uint8Array(data.length);
  let prev = 0xff;
  for (let i = 0; i < data.length; i++) {
    out[i] = data[i] ^ prev;
    prev = data[i];
  }
  return out;
}

const view = bytes => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const hex = (n, w) => (n >>> 0).toString(16).padStart(w, '0');
const imageKey = (crc, size) => hex(crc, 8) + '-' + (size >>> 0).toString(16);

class Archive {
  constructor(bytes) {
    this.data = bytes;
    this.dv = view(bytes);
    if (bytes.length < 24 || String.fromCharCode(...bytes.subarray(0, 4)) !== 'RC03') {
      throw new ArchiveError('To nie wygląda na archiwum GG 6/7 (brak nagłówka RC03). '
        + 'Nowsze wersje GG (8 i późniejsze) trzymają historię w innym formacie, którego ten czytnik nie obsługuje.');
    }
    const dv = this.dv;
    const dirOffset = dv.getUint32(8, true), dirSize = dv.getUint32(12, true);
    this.base = dv.getUint32(20, true);
    this.streams = new Map();
    for (let off = dirOffset; off < dirOffset + dirSize; off += 20) {
      this.streams.set(dv.getUint32(off, true), [dv.getUint32(off + 4, true), dv.getUint32(off + 8, true)]);
    }
  }

  *blocks(sid) {
    let [count, offset] = this.streams.get(sid) || [0, 0];
    for (let i = 0; i < count; i++) {
      const start = this.base + offset;
      const owner = this.dv.getUint32(start + 4, true), nxt = this.dv.getUint32(start + 12, true), used = this.dv.getUint32(start + 16, true);
      if (owner !== sid) throw new ArchiveError('Uszkodzony łańcuch bloków w strumieniu ' + sid + '.');
      yield this.data.subarray(start + BLOCK_HEADER, start + BLOCK_HEADER + used);
      offset = nxt;
    }
  }

  *records(sid) {
    for (const block of this.blocks(sid)) {
      const bv = view(block);
      for (let i = 0; i + 16 <= block.length; i += 16) {
        const pos = bv.getUint32(i + 4, true), length = bv.getUint32(i + 8, true);
        yield this.data.subarray(this.base + pos, this.base + pos + length);
      }
    }
  }
}

// Dzieli odkodowaną treść na tekst, formatowanie i obrazki (obrazki trafiają do `images`).
function parseBody(body, images) {
  const end = body.indexOf(0);
  if (end < 0) return [CP1250.decode(body), null];
  const text = CP1250.decode(body.subarray(0, end));
  let rest = body.subarray(end + 1);
  let fmt = [];
  if (rest[0] === 0x02 && rest.length >= 3) {
    const flen = rest[1] | rest[2] << 8;
    const f = rest.subarray(3, 3 + flen), fv = view(f);
    let j = 0;
    while (j + 3 <= f.length) {
      const pos = fv.getUint16(j, true), flags = f[j + 2];
      j += 3;
      let color = null;
      if (flags & 0x08) {
        color = Array.from(f.subarray(j, j + 3), b => hex(b, 2)).join('');
        j += 3;
      }
      if (flags & 0x80) {
        if (j + 10 > f.length) break;
        const size = fv.getUint32(j + 2, true), crc = fv.getUint32(j + 6, true);
        j += 10;
        fmt.push([pos, 0x80, imageKey(crc, size)]);
      } else {
        fmt.push([pos, flags, color]);
      }
    }
    rest = rest.subarray(3 + flen);
    while (rest[0] === 0x03 && rest.length > 3) {
      const nameEnd = rest.indexOf(0, 3);
      if (nameEnd < 0 || nameEnd + 9 > rest.length) break;
      const name = CP1250.decode(rest.subarray(3, nameEnd));
      const rv = view(rest);
      const size = rv.getUint32(nameEnd + 1, true), crc = rv.getUint32(nameEnd + 5, true);
      const start = nameEnd + 9;
      const key = imageKey(crc, size);
      if (!images.has(key)) images.set(key, {name, bytes: rest.slice(start, start + size)});
      rest = rest.subarray(start + size);
    }
  }
  // bez pogrubień, kolorów innych niż czarny i obrazków formatowanie nic nie wnosi
  if (!fmt.some(f => f[1] & 0x87 || (f[1] & 0x08 && f[2] !== '000000'))) fmt = null;
  return [text, fmt];
}

function normalizeNewlines(text, fmt) {
  if (fmt && text.includes('\r\n')) {
    for (const f of fmt) f[0] -= (text.slice(0, f[0]).match(/\r\n/g) || []).length;
  }
  return [text.replace(/\r\n/g, '\n').replace(/\r/g, '\n'), fmt];
}

function parseMessage(rec, images) {
  const dv = view(rec);
  const ts = dv.getUint32(0, true), sender = dv.getUint32(4, true), n = dv.getUint32(8, true);
  if (n > 1000) throw new RangeError('nieprawdopodobna liczba odbiorców');
  const recipients = [];
  for (let i = 0; i < n; i++) recipients.push(dv.getUint32(12 + 4 * i, true));
  const o = 12 + 4 * n;
  const sent = dv.getUint32(o, true), length = dv.getUint32(o + 4, true);
  const [text, fmt] = normalizeNewlines(...parseBody(decrypt(rec.subarray(o + 8, o + 8 + length)), images));
  return {ts, sender, recipients, sent, text, fmt};
}

function parseSms(rec) {
  const dv = view(rec);
  const ts = dv.getUint32(0, true);
  const nameEnd = rec.indexOf(0, 4);
  if (nameEnd < 0) throw new RangeError('brak nazwy odbiorcy SMS');
  const name = CP1250.decode(rec.subarray(4, nameEnd));
  const length = dv.getUint32(nameEnd + 1, true);
  let body = decrypt(rec.subarray(nameEnd + 5, nameEnd + 5 + length));
  const zero = body.indexOf(0);
  if (zero >= 0) body = body.subarray(0, zero);
  const [text] = normalizeNewlines(CP1250.decode(body), null);
  return [name, {ts, sender: 0, recipients: [], sent: ts, text, fmt: null}];
}

// Wczytuje archiwum: rozmowy posortowane od najdłuższej, obrazki, liczniki.
function loadArchive(bytes) {
  const archive = new Archive(bytes);
  const images = new Map(), messages = [], sms = [];
  let skipped = 0;
  for (const rec of archive.records(1)) {
    try { messages.push(parseMessage(rec, images)); } catch (e) { if (!(e instanceof RangeError)) throw e; skipped++; }
  }
  for (const rec of archive.records(2)) {
    try { sms.push(parseSms(rec)); } catch (e) { if (!(e instanceof RangeError)) throw e; skipped++; }
  }
  if (!messages.length && !sms.length) throw new ArchiveError('Nie znaleziono żadnych wiadomości w archiwum.');

  // właściciel archiwum to nadawca wiadomości, które mają listę odbiorców (wysłanych)
  const senders = new Map();
  for (const m of messages) if (m.recipients.length) senders.set(m.sender, (senders.get(m.sender) || 0) + 1);
  let me = 0, best = 0;
  for (const [u, n] of senders) if (n > best) { me = u; best = n; }

  const convs = new Map();
  const add = (kind, key, m) => {
    const id = kind + ':' + (kind === 'gg' ? key.join(',') : key);
    if (!convs.has(id)) convs.set(id, {kind, key, msgs: []});
    convs.get(id).msgs.push(m);
  };
  for (const m of messages) {
    const others = [...new Set([m.sender, ...m.recipients])].filter(u => u !== me).sort((a, b) => a - b);
    add('gg', others.length ? others : [me], m);
  }
  for (const [name, m] of sms) add('sms', name, {...m, sender: me});
  const ordered = [...convs.values()];
  for (const c of ordered) c.msgs.sort((a, b) => a.ts - b.ts);
  ordered.sort((a, b) => b.msgs.length - a.msgs.length);
  return {me, convs: ordered, images, nMsg: messages.length, nSms: sms.length, skipped};
}

// Nazwy kontaktów: linie "1234567=Zosia" / "1234567;Zosia" albo eksport listy kontaktów GG (numer w 7. polu).
function loadContacts(bytes) {
  let content;
  try { content = new TextDecoder('utf-8', {fatal: true}).decode(bytes).replace(/^﻿/, ''); }
  catch (e) { content = CP1250.decode(bytes); }
  const names = new Map();
  for (const line of content.split(/\r\n|\r|\n/)) {
    const parts = line.split(';');
    if (parts.length >= 7 && /^\d+$/.test(parts[6].trim())) {
      const name = parts[3].trim() || parts[2].trim() || (parts[0] + ' ' + parts[1]).trim();
      if (name) names.set(+parts[6].trim(), name);
      continue;
    }
    const m = line.match(/^\s*(\d+)\s*[=;:,\t]\s*(.+?)\s*$/);
    if (m) names.set(+m[1], m[2]);
  }
  return names;
}

function imageMime(b) {
  const s = String.fromCharCode(...b.subarray(0, 8));
  if (s.startsWith('GIF87a') || s.startsWith('GIF89a')) return 'image/gif';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (s === '\x89PNG\r\n\x1a\n') return 'image/png';
  if (s.startsWith('BM')) return 'image/bmp';
  return null;
}
