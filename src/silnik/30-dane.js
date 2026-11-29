// ===== Dane dla widoków: rozmowy w zwartej postaci, obrazki, nazwy, wyniki analiz =====
// Wiadomość: [czas, kto (0 = Ty, 1.. = kolejny rozmówca), treść, {s: czas wysłania, f: formatowanie}?]

// `names` — nazwy z pliku kontaktów; `labels` — te same plus nadane w czytniku (do statystyk i mapy)
async function buildData(loaded, names, mem, imageUrl, step, labels = names) {
  const {me, convs, images} = loaded;
  const out = convs.map(c => {
    const conv = c.kind === 'gg' ? {k: 'gg', u: c.key.slice(), m: []} : {k: 'sms', n: c.key, m: []};
    const whoOf = new Map(c.kind === 'gg' ? c.key.map((u, i) => [u, i + 1]) : []);
    for (const m of c.msgs) {
      const who = m.sender === me ? 0 : (whoOf.get(m.sender) || 0);
      const extra = {};
      if (who && m.sent && Math.abs(m.ts - m.sent) > 300) extra.s = m.sent;
      if (m.fmt) extra.f = m.fmt;
      conv.m.push(Object.keys(extra).length ? [m.ts, who, m.text, extra] : [m.ts, who, m.text]);
    }
    return conv;
  });
  const img = {};
  for (const [key, {name, bytes}] of images) {
    const mime = imageMime(bytes);
    img[key] = {n: name, d: mime ? imageUrl(bytes, mime) : null};
  }
  const x = await analyze(me, convs, labels, mem, step);
  // surowe obrazki zostają do eksportu pojedynczej rozmowy
  return {me, names: Object.fromEntries(names), convs: out, img, imgRaw: images, x};
}
