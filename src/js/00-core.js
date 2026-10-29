// ===== Dane i narzędzia wspólne dla wszystkich widoków =====
const X = DATA.x || {};
const ME = DATA.me;

const store = {
  get(key, def) {
    try { const v = localStorage.getItem('ggArchiwum.' + key); return v == null ? def : JSON.parse(v); } catch (e) { return def; }
  },
  set(key, value) {
    try { localStorage.setItem('ggArchiwum.' + key, JSON.stringify(value)); } catch (e) {}
  },
};
let saved = store.get('nazwy.' + ME, {});

const ICONS = {
  menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z',
  search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  close: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  left: 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z',
  right: 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z',
  check: 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
  person: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  group: 'M16 11c1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 3-1.34 3-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
  phone: 'M15.5 1h-8A2.5 2.5 0 0 0 5 3.5v17A2.5 2.5 0 0 0 7.5 23h8a2.5 2.5 0 0 0 2.5-2.5v-17A2.5 2.5 0 0 0 15.5 1zm-4 21c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4.5-4H7V4h9v14z',
  forum: 'M21 6h-2v9H6v2c0 .55.45 1 1 1h11l4 4V7c0-.55-.45-1-1-1zm-4 6V3c0-.55-.45-1-1-1H3c-.55 0-1 .45-1 1v14l4-4h10c.55 0 1-.45 1-1z',
  home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
  chart: 'M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z',
  book: 'M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z',
  explore: 'M12 10.9c-.61 0-1.1.49-1.1 1.1s.49 1.1 1.1 1.1c.61 0 1.1-.49 1.1-1.1s-.49-1.1-1.1-1.1zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm2.19 12.19L6 18l3.81-8.19L18 6l-3.81 8.19z',
  game: 'M21.58 16.09l-1.09-7.66C20.21 6.46 18.52 5 16.53 5H7.47C5.48 5 3.79 6.46 3.51 8.43l-1.09 7.66C2.2 17.63 3.39 19 4.94 19c.68 0 1.32-.27 1.8-.75L9 16h6l2.25 2.25c.48.48 1.13.75 1.8.75 1.56 0 2.75-1.37 2.53-2.91zM11 11H9v2H8v-2H6v-1h2V8h1v2h2v1zm4-1c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm2 3c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z',
  print: 'M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z',
  shuffle: 'M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
  open: 'M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z',
  music: 'M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z',
  link: 'M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z',
  image: 'M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z',
  event: 'M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z',
  star: 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
  hide: 'M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78 3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z',
  show: 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z',
  table: 'M10 10.02h5V21h-5zM17 21h3c1.1 0 2-.9 2-2v-9h-5v11zm3-18H5c-1.1 0-2 .9-2 2v3h19V5c0-1.1-.9-2-2-2zM3 19c0 1.1.9 2 2 2h3V10H3v9z',
  download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
  dark: 'M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z',
  light: 'M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0a.996.996 0 0 0 0-1.41l-1.06-1.06zm1.06-10.96a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z',
  sun: 'M6.76 4.84l-1.8-1.79-1.41 1.41 1.79 1.79 1.42-1.41zM4 10.5H1v2h3v-2zm9-9.95h-2V3.5h2V.55zm7.45 3.91l-1.41-1.41-1.79 1.79 1.41 1.41 1.79-1.79zm-3.21 13.7l1.79 1.8 1.41-1.41-1.8-1.79-1.4 1.4zM20 10.5v2h3v-2h-3zm-8-5c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm-1 16.95h2V19.5h-2v2.95zm-7.45-3.91l1.41 1.41 1.79-1.8-1.41-1.41-1.79 1.8z',
  cake: 'M12 6c1.11 0 2-.9 2-2 0-.38-.1-.73-.29-1.03L12 0l-1.71 2.97c-.19.3-.29.65-.29 1.03 0 1.1.9 2 2 2zm4.6 9.99-1.07-1.07-1.08 1.07c-1.3 1.3-3.58 1.31-4.89 0l-1.07-1.07-1.09 1.07C6.75 16.64 5.88 17 4.96 17c-.73 0-1.4-.23-1.96-.61V21c0 .55.45 1 1 1h16c.55 0 1-.45 1-1v-4.61c-.56.38-1.23.61-1.96.61-.92 0-1.79-.36-2.44-1.01zM18 9h-5V7h-2v2H6c-1.66 0-3 1.34-3 3v1.54c0 1.08.88 1.96 1.96 1.96.52 0 1.02-.2 1.38-.57l2.14-2.13 2.13 2.13c.74.74 2.03.74 2.77 0l2.14-2.13 2.13 2.13c.37.37.86.57 1.38.57 1.08 0 1.96-.88 1.96-1.96V12C21 10.34 19.66 9 18 9z',
  bolt: 'M7 2v11h3v9l7-12h-4l4-8z',
  moon: 'M9.5 2c-1.82 0-3.53.5-5 1.35 2.99 1.73 5 4.95 5 8.65s-2.01 6.92-5 8.65c1.47.85 3.18 1.35 5 1.35 5.52 0 10-4.48 10-10S15.02 2 9.5 2z',
  timer: 'M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61 1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.962 8.962 0 0 0 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z',
  history: 'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
  quote: 'M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z',
};
const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const num = n => Math.round(n).toLocaleString('pl-PL');
const pct = x => Math.round(x * 100) + '%';
const date = ts => new Date(ts * 1000);
const F = {
  day: new Intl.DateTimeFormat('pl-PL', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}),
  time: new Intl.DateTimeFormat('pl-PL', {hour: '2-digit', minute: '2-digit'}),
  short: new Intl.DateTimeFormat('pl-PL', {day: 'numeric', month: 'short', year: 'numeric'}),
  shortTime: new Intl.DateTimeFormat('pl-PL', {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'}),
  month: new Intl.DateTimeFormat('pl-PL', {month: 'long', year: 'numeric'}),
  monthName: new Intl.DateTimeFormat('pl-PL', {month: 'long'}),
  dm: new Intl.DateTimeFormat('pl-PL', {day: 'numeric', month: 'long'}),
};
const MONTHS_SHORT = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
const WEEKDAYS = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'];
const plural = (n, one, few, many) => n === 1 ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const msgWord = n => plural(n, 'wiadomość', 'wiadomości', 'wiadomości');
const PL = {'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z'};
const norm = s => s.toLowerCase().replace(/[ąćęłńóśźż]/g, c => PL[c]);
const ymLabel = i => MONTHS_SHORT[i % 12] + ' ' + Math.floor(i / 12);
const ymLong = i => F.month.format(new Date(Math.floor(i / 12), i % 12, 1));

// ---- rozmowy i nazwy ----
const convs = DATA.convs.map((c, i) => ({...c, i, count: c.m.length, first: c.m[0][0], last: c.m[c.m.length - 1][0]}));
const byUin = new Map();
convs.forEach(c => { if (c.k === 'gg' && c.u.length === 1) byUin.set(c.u[0], c); });
const personOf = new Map((X.people || []).map(p => [p.ci, p]));
const nameOf = u => saved[u] || DATA.names[u] || '';
const labelOf = u => u === ME ? 'Ty' : (nameOf(u) || 'GG ' + u);
function title(c) {
  if (c.k === 'sms') return 'SMS: ' + c.n;
  if (c.u.length === 1) return labelOf(c.u[0]);
  return 'Konferencja: ' + c.u.map(labelOf).join(', ');
}
const whoName = (c, who) => who === 0 ? 'Ty' : (c.k === 'gg' ? labelOf(c.u[who - 1]) : '?');
function years(c) {
  const a = date(c.first).getFullYear(), b = date(c.last).getFullYear();
  return a === b ? String(a) : a + '–' + b;
}
function initials(name) {
  const parts = name.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0] || '?')[0] + (parts.length > 1 ? parts[1][0] : '')).toUpperCase();
}
function avatar(c, cls = '') {
  let inner, tone;
  if (!c) return `<div class="avatar ${cls} tone1">${icon('person')}</div>`;
  if (c.k === 'sms') { inner = icon('phone'); tone = 2; }
  else if (c.u.length > 1) { inner = icon('group'); tone = 1; }
  else { inner = nameOf(c.u[0]) ? esc(initials(nameOf(c.u[0]))) : icon('person'); tone = c.u[0] % 3; }
  return `<div class="avatar ${cls} tone${tone}">${inner}</div>`;
}

// ---- treść wiadomości: formatowanie GG, linki, obrazki, emotki ----
const EMOJI = X.emoji || {};
const URL_RE = /\b((?:https?:\/\/|ftp:\/\/|www\.)[^\s<>"]+[^\s<>".,;:!?)\]'])/gi;
const stamp = ts => { const d = date(ts); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };
const wayback = (url, ts) => `https://web.archive.org/web/${stamp(ts)}/${url}`;
function linkify(html, ts) {
  html = html.replace(URL_RE, u => {
    const href = u.startsWith('www.') ? 'http://' + u : u;
    return `<a href="${href}" target="_blank" rel="noopener noreferrer">${u}</a>`;
  });
  return html.replace(/&lt;([a-z0-9_]{2,15})&gt;/g, (m, code) => EMOJI[code] ? `<span class="emo" title="&lt;${code}&gt;">${EMOJI[code]}</span>` : m);
}
function imageHTML(key) {
  const img = DATA.img[key];
  if (img && img.d) return `<img src="${img.d}" alt="${esc(img.n || 'obrazek')}" title="${esc(img.n || '')}" loading="lazy" data-img="${esc(key)}">`;
  return `<span class="missing">[${img ? 'plik: ' + esc(img.n) : 'obrazek niezachowany w archiwum'}]</span>`;
}
function segment(text, style, ts) {
  if (!text) return '';
  const html = linkify(esc(text), ts);
  if (!style) return html;
  const [, flags, color] = style;
  const cls = [];
  if (flags & 1) cls.push('f-b');
  if (flags & 2) cls.push('f-i');
  if (flags & 4) cls.push('f-u');
  const colored = flags & 8 && color && color !== '000000';
  if (colored) cls.push('f-c');
  if (!cls.length) return html;
  return `<span class="${cls.join(' ')}"${colored ? ` style="--fc:#${color}"` : ''}>${html}</span>`;
}
function renderText(text, fmt, ts) {
  if (!fmt) return linkify(esc(text), ts);
  const runs = fmt.slice().sort((a, b) => a[0] - b[0]);
  let out = '', cur = 0, style = null;
  for (const r of runs) {
    const pos = Math.min(Math.max(r[0], cur), text.length);
    out += segment(text.slice(cur, pos), style, ts);
    cur = pos;
    if (r[1] & 0x80) out += imageHTML(r[2]);
    else style = r;
  }
  return out + segment(text.slice(cur), style, ts);
}
// Krótki podgląd tekstu (bez formatowania), z emotkami
const preview = (text, max = 160, ts) => linkify(esc(text.length > max ? text.slice(0, max) + '…' : text), ts);
// Krótkie imię/ksywa do cytatów: „Zosia”, „Zenek”; nieznany numer zostaje „GG 123”
function shortName(u) {
  const full = labelOf(u);
  if (u === ME || full.startsWith('GG ')) return full;
  const plain = full.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\?/g, '').trim();
  return plain.split(/\s+/)[0] || full;
}

// ---- dymek z podpowiedzią (wspólny dla wykresów) ----
const tip = $('#tooltip');
function placeTip(x, y) {
  const r = tip.getBoundingClientRect();
  let left = x + 14, top = y + 14;
  if (left + r.width > innerWidth - 8) left = x - r.width - 14;
  if (top + r.height > innerHeight - 8) top = y - r.height - 14;
  tip.style.left = Math.max(8, left) + 'px';
  tip.style.top = Math.max(8, top) + 'px';
}
document.addEventListener('pointerover', e => {
  const t = e.target.closest && e.target.closest('[data-tip]');
  if (!t) return;
  tip.innerHTML = t.dataset.tip;
  tip.hidden = false;
  placeTip(e.clientX, e.clientY);
});
document.addEventListener('pointermove', e => { if (!tip.hidden) placeTip(e.clientX, e.clientY); });
document.addEventListener('pointerout', e => { if (e.target.closest && e.target.closest('[data-tip]')) tip.hidden = true; });
document.addEventListener('focusin', e => {
  const t = e.target.closest && e.target.closest('[data-tip]');
  if (!t) { tip.hidden = true; return; }
  tip.innerHTML = t.dataset.tip;
  tip.hidden = false;
  const r = t.getBoundingClientRect();
  placeTip(r.left + r.width / 2, r.bottom);
});
document.addEventListener('scroll', () => { tip.hidden = true; }, true);

// ---- drobne komponenty ----
const tile = (label, value, detail = '', cls = '') =>
  `<div class="tile ${cls}"><div class="lab">${esc(label)}</div><div class="val">${value}</div>${detail ? `<div class="det">${detail}</div>` : ''}</div>`;
const chip = (label, on, attrs = '', count) =>
  `<button class="chip${on ? ' on' : ''}" ${attrs}>${on ? icon('check') : ''}<span>${esc(label)}</span>${count != null ? `<span class="cnt">${num(count)}</span>` : ''}</button>`;
const msgRef = (ci, k) => `data-open="${ci}:${k}"`;
function miniChat(c, a, b, max = 14) {
  let out = '';
  for (let k = a; k < Math.min(b, a + max); k++) {
    const m = c.m[k];
    const who = m[1] === 0 ? 'Ty' : (c.k === 'gg' ? shortName(c.u[m[1] - 1]) : '?');
    out += `<div class="ln${m[1] === 0 ? ' me' : ''}"><b>${esc(who)}:</b> ${preview(m[2], 400, m[0])}</div>`;
  }
  return `<div class="mini-chat">${out}</div>`;
}

// ---- nawigacja między widokami ----
const VIEWS = {};
const ORDER = [];
const pages = {};
let currentView = null;
function registerView(id, label, iconName, def) {
  VIEWS[id] = {id, label, icon: iconName, ...def};
  ORDER.push(id);
}
function go(id, sub, opts = {}) {
  const v = VIEWS[id];
  if (!v) return;
  if (!pages[id]) {
    const el = document.createElement('section');
    el.className = 'page' + (v.full ? ' full' : '');
    el.dataset.view = id;
    $('#view').appendChild(el);
    pages[id] = el;
    v.init && v.init(el);
  }
  for (const [k, el] of Object.entries(pages)) el.hidden = k !== id;
  currentView = id;
  $$('#rail button').forEach(b => b.classList.toggle('active', b.dataset.go === id));
  v.show && v.show(pages[id], sub, opts);
  const hash = '#' + id + (sub ? '/' + sub : '');
  if (location.hash !== hash && !opts.noHash) history.replaceState(null, '', hash);
  document.body.classList.remove('nav-open');
  $('#scrim').hidden = true;
  tip.hidden = true;
}
// Otwarcie konkretnej wiadomości w rozmowie (z każdego widoku)
let openConvAt = () => {};
function openMessage(ci, k) {
  go('rozmowy', null, {noHash: false});
  openConvAt(convs[ci], k);
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-open]');
  if (t) {
    e.preventDefault();
    const [ci, k] = t.dataset.open.split(':').map(Number);
    openMessage(ci, k);
    return;
  }
  const p = e.target.closest('[data-person]');
  if (p) { e.preventDefault(); go('osoby', p.dataset.person); return; }
  const img = e.target.closest('img[data-img]');
  if (img && !e.target.closest('#lightbox')) { e.preventDefault(); openLightbox(img.src, img.closest('[data-ref]')?.dataset.ref); }
});

// ---- podgląd obrazka ----
let lightboxRef = null;
function openLightbox(src, ref) {
  lightboxRef = ref || null;
  $('#lightbox img').src = src;
  $('#lb-open').hidden = !ref;
  $('#lightbox').showModal();
}
$('#lb-close').addEventListener('click', () => $('#lightbox').close());
$('#lightbox img').addEventListener('click', () => $('#lightbox').close());
$('#lb-open').addEventListener('click', () => {
  $('#lightbox').close();
  if (lightboxRef) { const [ci, k] = lightboxRef.split(':').map(Number); openMessage(ci, k); }
});

// ---- motyw ----
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  $('#theme-btn').innerHTML = icon(t === 'dark' ? 'light' : 'dark');
}
applyTheme(store.get('motyw', 'light'));
$('#theme-btn').addEventListener('click', () => {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  store.set('motyw', t);
  applyTheme(t);
  window.dispatchEvent(new Event('themechange'));
});

// ---- szerokość dostępna dla wykresów; przerysowanie po zmianie rozmiaru ----
const resizeHandlers = new Set();
let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => resizeHandlers.forEach(f => f()), 150);
});
const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
