// ===== Analizy archiwum: statystyki, ranking osób, słowa, język i emotki, muzyka, linki, galeria,
// kalendarz, mapa znajomych oraz (opcjonalnie) wspomnienia z pliku wspomnienia.json =====
// Odwołania do wiadomości mają postać [ci, k]: numer rozmowy i numer wiadomości w tej rozmowie.

const A_PL = {'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z'};
const aNorm = s => s.toLowerCase().replace(/[ąćęłńóśźż]/g, c => A_PL[c]);
const WORD_RE = /[a-ząćęłńóśźż]{3,}/g;
const URL_ONE = /(?:https?:\/\/|www\.)[^\s<>"']+/i;
const URL_ALL = /(?:https?:\/\/|www\.)[^\s<>"']+/gi;
const PASTED_LOG = /\d{1,2}:\d{2}:\d{2}\s*$|\(\d{1,2}:\d{2}\)\s*$/m;
const GG_CODE = /<([a-z0-9_]{2,15})>/g;
const NOT_WORD = '(?![\\p{L}\\p{N}_])';
const SMILEY = new RegExp('(?<![\\p{L}\\p{N}_:;])(:-?D+|;-?D+|:-?\\)+|;-?\\)+|:-?P+|:-?p+|:-?\\(+|:-?\\*|:-?\\]+|;-?\\]+|:-?/|:-?>|:-?o'
  + NOT_WORD + '|:-?O' + NOT_WORD + '|[xX]D+' + NOT_WORD + '|<3)', 'gu');

// Emotki tekstowe GG ("<piwo>") pokazywane jako emoji; w przeglądarce te same kody zamieniane są w treści.
const EMOJI_MAP = {
  serducho: '❤️', serce: '❤️', serduszka: '💕', sex: '😏', yes: '👍', tak: '👍', lol: '😂', lol2: '😆',
  ok: '👌', okok: '👌', cmok: '😘', buziak: '😘', buzki: '😘', calus: '😘', hahaha: '🤣', haha: '😄',
  rotfl: '🤣', rotfl3: '🤣', papa: '👋', papa2: '👋', papapa: '👋', heej: '👋', dupa: '🍑',
  przytul: '🤗', pocieszacz: '🤗', spoko: '😎', jupi: '🥳', hura: '🎉', onajego: '💑', beczy: '😭',
  kot: '🐱', zakochany: '😍', kocham: '😍', wow: '😮', zdziwiony: '😲', piwo: '🍺', piwosz: '🍻',
  winko: '🍷', drinkuje: '🍹', brawo: '👏', mniam: '😋', obiad: '🍽️', paker: '💪', strong: '💪',
  zawstydzony: '😳', skromny: '😊', kwiatek: '🌸', bukiet: '💐', killer: '😈', radocha: '😄',
  wesoly: '😀', mruga: '😉', cfaniak: '😏', olaboga: '😱', nie: '🙅', nonono: '☝️', usta: '💋',
  prysznic: '🚿', tuptup: '🚶', boks: '🥊', zalamka: '😩', smutny: '😢', zdenerwowany: '😠',
  sciana: '🧱', glupek: '🤪', gool: '⚽', dresik: '🧢', list: '✉️', kwiatki: '🌷', aniol: '😇',
  diabel: '😈', kawa: '☕', pizza: '🍕', auto: '🚗', telefon: '📞', muza: '🎵', impreza: '🎉',
  spi: '😴', spioch: '😴', zly: '😠', chory: '🤒', okulary: '😎', kciuk: '👍', foch: '😤',
};
const SMILEY_NORM = [[':D', /^[:;]-?D+$/], [':)', /^:-?\)+$/], [';)', /^;-?\)+$/], [':P', /^:-?[Pp]+$/],
  [':(', /^:-?\(+$/], [':*', /^:-?\*$/], [':]', /^[:;]-?\]+$/], [':/', /^:-?\/$/],
  [':>', /^:-?>$/], [':o', /^:-?[oO]$/], ['xD', /^[xX]D+$/], ['<3', /^<3$/]];

const STOP = new Set(`a aby ach acz aczkolwiek ale albo ani az aż bardzo bez bo bowiem by byc być byl był byla była bylo było byli byly były
bede będę bedzie będzie bedziesz będziesz beda będą chce chcę chcesz chyba ci cie cię ciebie co cos coś czy czyli czesc cześć dla do
dobra dobrze dzis dziś dzieki dzięki gdy gdyz gdyż gdzie go i ich ile im inny inna inne ja jak jakas jakaś jakby jaki jakie jakis
jakiś jako jakos jakoś je jednak jego jej jemu jesli jeśli jest jestem jestes jesteś jeszcze juz już kiedy kto ktora która ktore
które ktory który ktos ktoś ku lub ma mam masz mi mie mnie moj mój moja moje moze może mozesz możesz mu musze muszę my na nad nam
nas nasz nasza nawet nic nich nie niech niej nim no o od oni ona one ono oraz po pod poza przed przez przy sa są sie się sobie
sa tak taki taka takie tam te tego tej ten teraz też tez to tobie toba tobą tu twoj twój twoja tych tylko tym u w was wam we
wiec więc wiem wiesz wszystko wy z za ze że zeby żeby the and you for that this are not with your have was but what all can
http www com html php jpg pl org net gif htm asp aspx mp3 avi zip rar exe swf
ok okej oki aha acha hmm hm eee yyy no noo nom pa papa ale ale tez też tylko troche trochę bardziej wiecej więcej mniej
moze może chyba pewnie wlasnie właśnie wogole wogóle ogole ogóle juz już jeszcze potem pozniej później wczesniej wcześniej
wczoraj jutro teraz zaraz dzisiaj kiedys kiedyś czemu dlaczego bo bylem byłem bylam byłam bylo było mial miał miala miała
mialem miałem mozna można trzeba bedzie będzie sam sama samo swoj swój swoja swoje sobie siebie ten tamten tamta ktore które
ktorego którego ktorej której ktorym którym jakie jakiej jakim jakiego dobra dobry dobre fajnie fajny fajne spoko narazie
haha hahaha hehe heh hihi buahaha lol xd nei sei jzu tzn itp itd etc moge mogę mogl mógł mogla mogła mozemy możemy ide idę idziesz idzie idziemy zrobic zrobić zrobie zrobię zrobil zrobił robic robić robie robię robisz
jakies jakieś jakis jakiś jakiegos razie raz razy dziala działa dzialac działać duzo dużo chodzi chodzic chodzić daj dac dać dam dasz mamy macie maja mają
miec mieć musi musisz musimy czas czasu wez weź widze widzę widzisz widzialem widziałem tyle zawsze zobacz zobaczyc zobaczyć zobaczymy gdzies gdzieś
znaczy znac znać caly cały cala cała cale całe mowi mówi mowie mówię mowisz mówisz powiedz powiedziec powiedzieć czekaj aaa aha dokladnie dokładnie
dopiero jasne lepiej mysle myślę myslisz myślisz naprawde naprawdę niego niej nich niz niż niezle nieźle ostatnio pisze piszę piszesz napisz napisac
napisać przeciez przecież raczej rano rozumiem rzeczy sumie takiego takze także wtedy wszystkie wszyscy wyglada wygląda bedziemy będziemy spadam
super hej siema dzien dzień dnia noc nocy wieczorem jutra pozno późno wczesnie wcześnie trzeba mozna można chcialem chciałem chcialbym chciałbym
wiedziec wiedzieć wiecie wiadomo pewno sprawdz sprawdź sprawdze sprawdzę zaraz chwile chwilę chwila moment ktos ktoś cos coś nikt nic tez też
znowu znow znów oczywiscie oczywiście chyba bardzo wlasciwie właściwie generalnie zreszta zresztą calkiem całkiem wcale troche trochę
ktorym którym ktorej której ktory który dlatego bylby byłby bylaby byłaby beda będą jestesmy jesteśmy jestescie jesteście byles byłeś bylismy byliśmy
ten tamto tamten tego temu tej tych tym takze także albo czyli czy poza obok podczas bym czego czym dalej jaka jaki jakiej jeden jedna jedno kilka malo mało min prosze proszę prostu razem roku dni mowil mówił powiem powiedzial powiedział znam isc iść jade jadę choc choć chcial chciał myslalem myślałem podoba robi pytanie zle źle wracam widziales widziałeś koles koleś stary inaczej wiecej więcej tak nawet tylu dzisiaj juz już ktoregos jakoś`
  .split(/\s+/).map(aNorm));

// ---- drobne narzędzia ----
const inc = (map, key, by = 1) => map.set(key, (map.get(key) || 0) + by);
const mostCommon = map => [...map].sort((a, b) => b[1] - a[1]);      // stabilnie: remisy w kolejności dodania
const top1 = map => { let best = null; for (const e of map) if (!best || e[1] > best[1]) best = e; return best; };
const sumOf = map => { let s = 0; for (const v of map.values()) s += v; return s; };
const round = (x, n) => { const p = 10 ** n; return Math.round(x * p) / p; };
const pad2 = n => String(n).padStart(2, '0');
// dzień kalendarzowy (czas lokalny) jako liczba dni — kolejne dni różnią się o 1
const dayNumber = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
const dayText = dn => { const d = new Date(dn * 864e5); return pad2(d.getUTCDate()) + '.' + pad2(d.getUTCMonth() + 1) + '.' + d.getUTCFullYear(); };
function bisectLeft(a, x) { let lo = 0, hi = a.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (a[mid] < x) lo = mid + 1; else hi = mid; } return lo; }
function bisectRight(a, x) { let lo = 0, hi = a.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (x < a[mid]) hi = mid; else lo = mid + 1; } return lo; }

// Wspólne dane: rozmowy z numerami, tokeny wiadomości, odwzorowanie numerów GG na rozmowy, daty lokalne.
class Ctx {
  constructor(me, convs, names) {
    this.me = me; this.convs = convs; this.names = names;
    this.one = new Map();                     // uin -> ci (rozmowy 1:1)
    convs.forEach((c, ci) => { if (c.kind === 'gg' && c.key.length === 1) this.one.set(c.key[0], ci); });
    this.ts = convs.map(c => c.msgs.map(m => m.ts));
    this.surface = new Map();
    this.tokens = [];
    for (const c of convs) {
      const convTokens = [];
      for (const m of c.msgs) {
        const d = new Date(m.ts * 1000);
        m.dn = dayNumber(d); m.hour = d.getHours(); m.wd = (d.getDay() + 6) % 7; m.year = d.getFullYear(); m.ym = m.year * 12 + d.getMonth();
        const words = [];
        if (!URL_ONE.test(m.text) || m.text.length < 400) {
          for (const w of m.text.toLowerCase().match(WORD_RE) || []) {
            const n = aNorm(w);
            if (!STOP.has(n)) {
              words.push(n);
              if (!this.surface.has(n)) this.surface.set(n, new Map());
              inc(this.surface.get(n), w);
            }
          }
        }
        convTokens.push(words);
      }
      this.tokens.push(convTokens);
    }
  }
  label(u) { return u === this.me ? 'Ty' : (this.names.get(u) || 'GG ' + u); }
  show(w) { const s = this.surface.get(w); return s ? top1(s)[0] : w; }
  // wiadomość w rozmowie 1:1 najbliższa (od) podanego czasu
  ref(uin, ts) {
    const ci = this.one.get(uin);
    if (ci == null) return null;
    return [ci, Math.min(bisectLeft(this.ts[ci], ts), this.ts[ci].length - 1)];
  }
  title(ci) {
    const c = this.convs[ci];
    if (c.kind === 'sms') return 'SMS: ' + c.key;
    if (c.key.length === 1) return this.label(c.key[0]);
    return 'konferencja (' + (c.key.length + 1) + ' osób)';
  }
}

// Słowa nadreprezentowane w `target` względem `rest` (log-odds z priorem, Monroe i in. 2008).
function characteristic(target, rest, nTarget, nRest, show, limit, minCount = 3) {
  const total = nTarget + nRest;
  const out = [];
  for (const [w, y] of target) {
    if (y < minCount) continue;
    const r = rest.get(w) || 0;
    const prior = (y + r) / total * 500 + 0.01;
    const d = Math.log((y + prior) / (nTarget + 500 - y - prior)) - Math.log((r + prior) / (nRest + 500 - r - prior));
    const z = d / Math.sqrt(1 / (y + prior) + 1 / (r + prior));
    if (z > 1.5) out.push([z, w]);
  }
  out.sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0));
  return out.slice(0, limit).map(([z, w]) => [show(w), round(z, 1)]);
}

function stats(ctx) {
  const {convs, me} = ctx;
  const every = [];
  convs.forEach((c, ci) => c.msgs.forEach((m, k) => every.push([m.ts, ci, k, m])));
  every.sort((a, b) => a[0] - b[0]);
  const months = new Map(), monthsMe = new Map(), years = new Map(), days = new Map();
  const heat = [...Array(7)].map(() => Array(24).fill(0));
  let mine = 0, words = 0;
  for (const [, ci, , m] of every) {
    inc(months, m.ym);
    heat[m.wd][m.hour]++;
    if (!years.has(m.year)) years.set(m.year, [0, 0, new Set()]);
    const y = years.get(m.year);
    y[0]++;
    if (m.sender === me) { inc(monthsMe, m.ym); y[1]++; mine++; }
    y[2].add(ci);
    inc(days, m.dn);
    words += (m.text.match(/\S+/g) || []).length;
  }
  const m0 = Math.min(...months.keys()), m1 = Math.max(...months.keys());
  const first = every[0], last = every[every.length - 1];
  const yearsOut = {};
  for (const y of [...years.keys()].sort((a, b) => a - b)) yearsOut[y] = [years.get(y)[0], years.get(y)[1], years.get(y)[2].size];
  const monthList = [];
  for (let i = m0; i <= m1; i++) monthList.push([months.get(i) || 0, monthsMe.get(i) || 0]);
  return {
    total: every.length, mine, days: days.size,
    first: first[0], last: last[0], firstRef: [first[1], first[2]], lastRef: [last[1], last[2]],
    people: ctx.one.size, conferences: convs.filter(c => c.kind === 'gg' && c.key.length > 1).length,
    sms: convs.filter(c => c.kind === 'sms').reduce((s, c) => s + c.msgs.length, 0),
    words, m0, months: monthList, heat, years: yearsOut,
    records: records(ctx, every, days),
  };
}

function records(ctx, every, days) {
  const {convs, me} = ctx;
  const rec = [];
  const when = (ci, k) => dayText(convs[ci].msgs[k].dn);
  const [bestDay, n] = top1(days);
  const per = new Map();
  for (const [, ci, , m] of every) if (m.dn === bestDay) inc(per, ci);
  const bci = top1(per)[0];
  const bk = every.find(([, c, , m]) => c === bci && m.dn === bestDay)[2];
  rec.push({t: 'Najbardziej gadatliwy dzień', v: n + ' wiadomości', d: dayText(bestDay) + ', najwięcej z: ' + ctx.title(bci), r: [bci, bk]});

  let best = [0, null], longest = [0, null], night = [0, null], burst = [0, null], streak = [0, null], silence = [0, null];
  convs.forEach((c, ci) => {
    const msgs = c.msgs;
    if (!msgs.length) return;
    const perDay = new Map();
    for (const m of msgs) inc(perDay, m.dn);
    const [d, cnt] = top1(perDay);
    if (cnt > best[0]) best = [cnt, [ci, d]];
    // sesje: przerwa > 30 min zaczyna nową rozmowę
    let start = 0;
    for (let k = 1; k <= msgs.length; k++) {
      if (k === msgs.length || msgs[k].ts - msgs[k - 1].ts > 1800) {
        const dur = msgs[k - 1].ts - msgs[start].ts;
        if (dur > longest[0] && k - start >= 50) longest = [dur, [ci, start, k - start]];
        let late = 0;
        for (let j = start; j < k; j++) if (msgs[j].hour < 6) late++;
        if (late > night[0]) night = [late, [ci, start, k - start]];
        start = k;
      }
    }
    let j = 0;
    for (let k = 0; k < msgs.length; k++) {
      while (msgs[k].ts - msgs[j].ts > 60) j++;
      if (k - j + 1 > burst[0]) burst = [k - j + 1, [ci, j]];
    }
    if (c.kind === 'gg' && c.key.length === 1 && msgs.length >= 200) {
      const ds = [...perDay.keys()].sort((a, b) => a - b);
      let run = 1, runStart = ds[0];
      for (let i = 1; i < ds.length; i++) {
        if (ds[i] - ds[i - 1] === 1) {
          run++;
          if (run > streak[0]) streak = [run, [ci, runStart, ds[i]]];
        } else { run = 1; runStart = ds[i]; }
      }
      for (let k = 1; k < msgs.length; k++) {
        const gap = msgs[k].ts - msgs[k - 1].ts;
        if (gap > silence[0]) silence = [gap, [ci, k]];
      }
    }
  });
  {
    const [cnt, [ci, d]] = best;
    const k = convs[ci].msgs.findIndex(m => m.dn === d);
    rec.push({t: 'Rekord z jedną osobą', v: cnt + ' wiadomości', d: ctx.title(ci) + ', ' + dayText(d), r: [ci, k]});
  }
  if (longest[1]) {
    const [dur, [ci, k, cnt]] = longest;
    rec.push({t: 'Najdłuższa rozmowa bez przerwy', v: Math.floor(dur / 3600) + ' h ' + pad2(Math.floor(dur % 3600 / 60)) + ' min',
      d: ctx.title(ci) + ', ' + cnt + ' wiadomości, ' + when(ci, k), r: [ci, k]});
  }
  if (night[1]) {
    const [late, [ci, k]] = night;
    rec.push({t: 'Najdłuższa nocna rozmowa', v: late + ' wiadomości po północy', d: ctx.title(ci) + ', ' + when(ci, k), r: [ci, k]});
  }
  {
    const [cnt, [ci, k]] = burst;
    rec.push({t: 'Najszybsza wymiana', v: cnt + ' wiadomości w minutę', d: ctx.title(ci) + ', ' + when(ci, k), r: [ci, k]});
  }
  if (streak[1]) {
    const [run, [ci, a, b]] = streak;
    const k = convs[ci].msgs.findIndex(m => m.dn === a);
    rec.push({t: 'Najdłuższa seria dzień po dniu', v: run + ' dni z rzędu', d: ctx.title(ci) + ', ' + dayText(a) + ' – ' + dayText(b), r: [ci, k]});
  }
  if (silence[1]) {
    const [gap, [ci, k]] = silence;
    rec.push({t: 'Najdłuższa cisza i powrót', v: Math.floor(gap / 86400) + ' dni przerwy', d: ctx.title(ci) + ', odezwaliście się ' + when(ci, k), r: [ci, k]});
  }
  let longestMsg = null;
  for (const [, ci, k, m] of every) {
    if (m.sender !== me || URL_ONE.test(m.text) || PASTED_LOG.test(m.text)) continue;
    const cand = [m.text.length, ci, k];
    if (!longestMsg || cand[0] > longestMsg[0] || (cand[0] === longestMsg[0] && (cand[1] > longestMsg[1] || (cand[1] === longestMsg[1] && cand[2] > longestMsg[2])))) longestMsg = cand;
  }
  if (longestMsg) {
    const [cnt, ci, k] = longestMsg;
    rec.push({t: 'Twoja najdłuższa wiadomość', v: cnt + ' znaków', d: ctx.title(ci) + ', ' + when(ci, k), r: [ci, k]});
  }
  return rec;
}

function people(ctx) {
  const {convs, me} = ctx;
  const all = new Map();
  const convCounts = ctx.tokens.map(toks => {
    const c = new Map();
    for (const words of toks) for (const w of words) { inc(c, w); inc(all, w); }
    return c;
  });
  const nAll = sumOf(all);
  const out = [];
  for (const [u, ci] of ctx.one) {
    const msgs = convs[ci].msgs;
    if (msgs.length < 20) continue;
    const days = [...new Set(msgs.map(m => m.dn))].sort((a, b) => a - b);
    let mine = 0, sessions = 0, started = 0, night = 0, len = 0;
    msgs.forEach((m, k) => {
      if (m.sender === me) mine++;
      if (k === 0 || m.ts - msgs[k - 1].ts > 3600) { sessions++; if (m.sender === me) started++; }
      if (m.hour < 5) night++;
      len += m.text.length;
    });
    let run = 1, best = 1;
    for (let i = 1; i < days.length; i++) { run = days[i] - days[i - 1] === 1 ? run + 1 : 1; best = Math.max(best, run); }
    const months = new Map();
    for (const m of msgs) inc(months, m.ym);
    const entry = {
      ci, u, n: msgs.length, mine, days: days.length,
      first: msgs[0].ts, last: msgs[msgs.length - 1].ts, init: round(started / sessions, 3),
      night: round(night / msgs.length, 3), streak: best, sessions,
      avg: round(len / msgs.length, 1),
      mon: [...months].sort((a, b) => a[0] - b[0]),
    };
    if (msgs.length >= 60) {
      const c = convCounts[ci], nC = sumOf(c);
      const rest = new Map();
      for (const [w, y] of c) rest.set(w, all.get(w) - y);
      entry.words = characteristic(c, rest, nC, nAll - nC, w => ctx.show(w), 40, msgs.length < 1000 ? 3 : 5);
    }
    out.push(entry);
  }
  out.sort((a, b) => b.n - a.n);
  return out;
}

function words(ctx) {
  const total = new Map(), mine = new Map(), byYear = new Map();
  ctx.convs.forEach((c, ci) => c.msgs.forEach((m, k) => {
    const toks = ctx.tokens[ci][k];
    if (!byYear.has(m.year)) byYear.set(m.year, new Map());
    const y = byYear.get(m.year);
    for (const w of toks) {
      inc(total, w);
      if (m.sender === ctx.me) inc(mine, w);
      inc(y, w);
    }
  }));
  const show = w => ctx.show(w);
  const out = {top: mostCommon(total).slice(0, 120).map(([w, c]) => [show(w), c]),
    mineTop: mostCommon(mine).slice(0, 120).map(([w, c]) => [show(w), c])};
  const nAll = sumOf(total);
  const theirs = new Map();
  for (const [w, c] of total) { const t = c - (mine.get(w) || 0); if (t > 0) theirs.set(w, t); }
  out.mine = characteristic(mine, theirs, sumOf(mine), sumOf(theirs), show, 80, 20);
  out.years = {};
  for (const y of [...byYear.keys()].sort((a, b) => a - b)) {
    const c = byYear.get(y), n = sumOf(c);
    const rest = new Map();
    for (const [w, v] of c) rest.set(w, total.get(w) - v);
    // w latach z małą liczbą wiadomości wystarczy rzadsze słowo
    out.years[y] = characteristic(c, rest, n, nAll - n, show, 80, n >= 20000 ? 5 : 2);
  }
  return out;
}

const SLANG = ['spoko', 'wypas', 'narka', 'nara', 'siema', 'elo', 'kminie', 'ziom', 'ziomal', 'zajebiscie', 'zajebiste',
  'kurde', 'kurcze', 'masakra', 'sorki', 'pozdro', 'thx', 'git', 'czad', 'mega', 'wporzo', 'spox', 'kwerwa',
  'luzik', 'jaja', 'lipa', 'ziomek', 'dzieks', 'dzieki', 'papa', 'narazie', 'buziaki', 'lol', 'oki', 'okej',
  'heh', 'hehe', 'haha', 'buahaha', 'wogole', 'nom', 'cze', 'yo', 'czesc', 'siemka', 'dobranoc', 'branoc'];
const SLANG_SET = new Set(SLANG);

function language(ctx) {
  const me = ctx.me;
  const gg = new Map(), sm = new Map(), slang = new Map(), yearTokens = new Map();
  const count = (map, key, mine, y) => {
    if (!map.has(key)) map.set(key, [0, 0, new Map()]);
    const e = map.get(key);
    e[0]++;
    if (mine) e[1]++;
    inc(e[2], y);
  };
  for (const c of ctx.convs) {
    for (const m of c.msgs) {
      const y = m.year, mine = m.sender === me;
      for (const [, code] of m.text.toLowerCase().matchAll(GG_CODE)) if (code in EMOJI_MAP) count(gg, code, mine, y);
      for (const [s] of m.text.matchAll(SMILEY)) {
        const hit = SMILEY_NORM.find(([, pat]) => pat.test(s));
        if (hit) count(sm, hit[0], mine, y);
      }
      if (mine) {
        const toks = aNorm(m.text).match(/[a-z]+/g) || [];
        inc(yearTokens, y, toks.length);
        for (const t of toks) {
          if (SLANG_SET.has(t)) {
            if (!slang.has(t)) slang.set(t, new Map());
            inc(slang.get(t), y);
          }
        }
      }
    }
  }
  const years = [...yearTokens.keys()].sort((a, b) => a - b).filter(y => yearTokens.get(y) >= 5000);
  const trend = [];
  for (const w of SLANG) {
    const s = slang.get(w) || new Map();
    const total = years.reduce((a, y) => a + (s.get(y) || 0), 0);
    if (total >= 40) trend.push([w, total, years.map(y => round((s.get(y) || 0) / yearTokens.get(y) * 10000, 1))]);
  }
  trend.sort((a, b) => b[1] - a[1]);
  const pack = map => [...map].map(([k, v]) => [k, v[0], v[1], Object.fromEntries([...v[2]].sort((a, b) => a[0] - b[0]))])
    .sort((a, b) => b[1] - a[1]);
  return {gg: pack(gg), smileys: pack(sm), years, slang: trend.slice(0, 24)};
}

function music(ctx) {
  const found = new Map();
  const pat = /([^\n\/\\|"<>]{4,140}?)\.(?:mp3|wma|ogg)(?![\p{L}\p{N}_])/giu;
  ctx.convs.forEach((c, ci) => c.msgs.forEach((m, k) => {
    for (const [, raw] of m.text.matchAll(pat)) {
      let t = raw.replaceAll('_', ' ').replaceAll('%20', ' ');
      t = t.replace(/^\s*(renamed |nowy folder |\d{1,3}[\s.\-]+)/i, '');
      t = t.replace(/\(?\s*(www\.)?[\p{L}\p{N}_\-]+\.(com|pl|net|ru|org|info)[^)]*\)?/giu, '');
      t = t.replace(/\(\d\)$|\[[^\]]*\]/g, '');
      t = t.replace(/\s+/g, ' ').replace(/^[ \-.]+|[ \-.]+$/g, '');
      if (!t.includes(' - ') || t.length < 6 || t.length > 110) continue;
      const key = aNorm(t);
      if (!found.has(key)) found.set(key, [t, 0, m.ts, ci, k, m.sender === ctx.me ? 1 : 0]);
      found.get(key)[1]++;
    }
  }));
  return [...found.values()].sort((a, b) => b[1] - a[1] || a[2] - b[2]).slice(0, 250);
}

// Wszystkie linki z wiadomości: [adres z http://, ci, k, wiadomość]
function* iterLinks(convs) {
  for (let ci = 0; ci < convs.length; ci++) {
    const msgs = convs[ci].msgs;
    for (let k = 0; k < msgs.length; k++) {
      for (let [u] of msgs[k].text.matchAll(URL_ALL)) {
        u = u.replace(/[.,;:!?)\]'"]+$/, '');
        if (u.length < 8) continue;
        if (!u.toLowerCase().startsWith('http')) u = 'http://' + u;
        yield [u, ci, k, msgs[k]];
      }
    }
  }
}

// Lista linków: [adres, ile razy, kiedy pierwszy raz, ci, k, czy Twój]
function links(ctx) {
  const found = new Map();
  for (const [u, ci, k, m] of iterLinks(ctx.convs)) {
    const key = u.toLowerCase();
    if (!found.has(key)) found.set(key, [u, 0, m.ts, ci, k, m.sender === ctx.me ? 1 : 0]);
    found.get(key)[1]++;
  }
  return [...found.values()].sort((a, b) => a[2] - b[2]);
}

function gallery(ctx) {
  const seen = new Map();
  ctx.convs.forEach((c, ci) => c.msgs.forEach((m, k) => {
    for (const f of m.fmt || []) {
      if (!(f[1] & 0x80)) continue;
      if (!seen.has(f[2])) seen.set(f[2], [f[2], ci, k, m.ts, m.sender === ctx.me ? 1 : 0, 0]);
      seen.get(f[2])[5]++;
    }
  }));
  return [...seen.values()].sort((a, b) => a[3] - b[3]);
}

const MONTH_NAMES = {stycznia: 1, lutego: 2, marca: 3, kwietnia: 4, maja: 5, czerwca: 6, lipca: 7, sierpnia: 8,
  wrzesnia: 9, pazdziernika: 10, listopada: 11, grudnia: 12};

// Urodziny i imieniny wyłapane z życzeń i z tego, co ktoś sam napisał ("mam dziś urodziny").
function calendar(ctx) {
  const me = ctx.me;
  const wish = /(najlepszego|sto lat|zycze|zyczymy|zyczenia|happy birthday|wszystkiego dobrego)/;
  const holiday = /(swiat|swieta|swiateczn|nowego roku|nowy rok|wielkan|sylwest|mikolaj|walentyn)/;
  const todaySelf = /(mam dzis(?:iaj)? (urodziny|imieniny)|dzis(?:iaj)? mam (urodziny|imieniny)|dzis(?:iaj)? (?:sa )?moje (urodziny|imieniny))/;
  const explicit = new RegExp('(?:mam|moje) urodziny (?:w dniu |dnia )?(\\d{1,2})[ .\\-](\\d{1,2}|' + Object.keys(MONTH_NAMES).join('|') + ')');
  const found = new Map();   // "uin|rodzaj" -> MM-DD -> odwołania
  const add = (u, kind, md, ref) => {
    const id = u + '|' + kind;
    if (!found.has(id)) found.set(id, {u, kind, by: new Map()});
    const by = found.get(id).by;
    if (!by.has(md)) by.set(md, []);
    by.get(md).push(ref);
  };
  const mdOf = ts => { const d = new Date(ts * 1000); return pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
  for (const [u, ci] of ctx.one) {
    const msgs = ctx.convs[ci].msgs;
    const texts = msgs.map(m => aNorm(m.text));
    msgs.forEach((m, k) => {
      const t = texts[k];
      if (t.length > 400) return;
      let mm = t.match(todaySelf);
      if (mm) {
        add(m.sender, mm[0].includes('imienin') ? 'imieniny' : 'urodziny', mdOf(m.ts), [ci, k, m.ts]);
        return;
      }
      if (wish.test(t)) {
        const parts = [];
        for (let j = Math.max(0, k - 15); j < Math.min(msgs.length, k + 6); j++) if (msgs[j].dn === m.dn) parts.push(texts[j]);
        const window = parts.join(' ');
        if (holiday.test(window)) return;
        let kind;
        if (window.includes('imienin')) kind = 'imieniny';
        else if (/urodzin|happy birthday|osiemnast|18(stk|ka|tka)/.test(window)) kind = 'urodziny';
        else return;
        add(m.sender === me ? u : me, kind, mdOf(m.ts), [ci, k, m.ts]);
      }
      mm = t.match(explicit);
      if (mm && m.sender !== me) {
        const d = +mm[1];
        const mo = /^\d+$/.test(mm[2]) ? +mm[2] : MONTH_NAMES[mm[2]];
        if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) add(u, 'urodziny', pad2(mo) + '-' + pad2(d), [ci, k, m.ts]);
      }
    });
  }
  const yearOf = r => new Date(r[2] * 1000).getFullYear();
  const dates = [];
  for (const {u, kind, by} of found.values()) {
    let best = null, bestScore = null;
    for (const [md, refs] of by) {
      const score = [new Set(refs.map(yearOf)).size, refs.length];
      if (!best || score[0] > bestScore[0] || (score[0] === bestScore[0] && score[1] > bestScore[1])) { best = [md, refs]; bestScore = score; }
    }
    const [md, refs] = best;
    dates.push({u, ci: ctx.one.has(u) ? ctx.one.get(u) : -1, kind, md, n: refs.length,
      years: [...new Set(refs.map(yearOf))].sort((a, b) => a - b), r: refs[0].slice(0, 2)});
  }
  dates.sort((a, b) => (a.md < b.md ? -1 : a.md > b.md ? 1 : 0));
  return {dates};
}

// słowa z nazw kontaktów, które nie wskazują konkretnej osoby (nie łączą ludzi na mapie)
const GENERIC_NAME_WORDS = new Set(['drugi', 'numer', 'inny', 'nowy', 'brat', 'siostra', 'grupa', 'sklep', 'kuzyn', 'kuzynka',
  'studia', 'promotor', 'wspolny', 'reklama', 'pani', 'pan', 'ciocia', 'wujek', 'lider', 'kolega', 'kolezanka',
  'praca', 'szkola', 'liceum', 'mama', 'tata', 'babcia', 'dziadek', 'patrz', 'stary', 'stara', 'nowa', 'domowy', 'komorka']);

function graph(ctx, groupNames) {
  const {convs, names} = ctx;
  let nodes = [...ctx.one].filter(([u, ci]) => names.has(u) && convs[ci].msgs.length >= 100).map(([u]) => u);
  const idx = new Map(nodes.map((u, i) => [u, i]));
  const w = new Map();
  const link = (a, b, weight) => {
    if (idx.has(a) && idx.has(b) && a !== b) {
      const [x, y] = [idx.get(a), idx.get(b)].sort((p, q) => p - q);
      inc(w, x + ',' + y, weight);
    }
  };
  for (const c of convs) {
    if (c.kind === 'gg' && c.key.length > 1) {
      for (let i = 0; i < c.key.length; i++) for (let j = i + 1; j < c.key.length; j++) link(c.key[i], c.key[j], 2 + c.msgs.length / 50);
    }
  }
  const numRe = /(?<!\d)(\d{5,9})(?!\d)/g;
  const df = new Map();
  for (const toks of ctx.tokens) for (const x of new Set(toks.flat())) inc(df, x);
  const nConv = convs.length;
  const tok2node = new Map();
  for (const v of nodes) {
    const toks = new Set((names.get(v).match(/[\p{L}\p{N}_]+/gu) || []).map(aNorm));
    for (const t of toks) {
      if (t.length < 4 || GENERIC_NAME_WORDS.has(t) || (df.get(t) || 0) >= nConv * 0.15) continue;
      if (!tok2node.has(t)) tok2node.set(t, []);
      tok2node.get(t).push(v);
    }
  }
  for (const [u, ci] of ctx.one) {
    if (!idx.has(u)) continue;
    const mentions = new Map();
    convs[ci].msgs.forEach((m, k) => {
      for (const [, n] of m.text.matchAll(numRe)) if (idx.has(+n)) inc(mentions, +n, 3);
      for (const t of new Set(ctx.tokens[ci][k])) for (const v of tok2node.get(t) || []) if (v !== u) inc(mentions, v);
    });
    for (const [v, c] of mentions) if (c >= 5) link(u, v, Math.log2(c));
  }
  let edges = [...w].filter(([, x]) => x >= 2).map(([key, x]) => [...key.split(',').map(Number), round(x, 2)]);
  // osoby bez żadnych powiązań nie trafiają na mapę (rozpychałyby układ) — pokazujemy je osobno
  const degree = new Map();
  for (const [a, b] of edges) { inc(degree, a); inc(degree, b); }
  const keep = nodes.map((_, i) => i).filter(i => degree.get(i));
  const isolated = nodes.filter((_, i) => !degree.get(i)).map(u => ctx.one.get(u));
  const remap = new Map(keep.map((old, i) => [old, i]));
  nodes = keep.map(i => nodes[i]);
  edges = edges.map(([a, b, x]) => [remap.get(a), remap.get(b), x]);
  const label = louvain(nodes.length, edges);
  const size = new Map();
  for (const l of label) inc(size, l);
  const groups = mostCommon(size).filter(([, n]) => n >= 3).slice(0, 7).map(([g]) => g);
  const gid = new Map(groups.map((g, i) => [g, i]));
  const groupOf = label.map(l => (gid.has(l) ? gid.get(l) : groups.length));
  const groupList = groups.map(g => {
    const members = nodes.filter((_, i) => label[i] === g);
    const named = members.find(u => groupNames && groupNames[String(u)]);
    return {name: named != null ? groupNames[String(named)] : 'Grupa', members: members.map(u => ctx.one.get(u))};
  });
  groupList.push({name: 'Pozostali', members: []});
  const pos = layout(nodes.length, edges, groupOf);
  return {nodes: nodes.map((u, i) => [ctx.one.get(u), round(pos[i][0], 1), round(pos[i][1], 1), groupOf[i]]),
    edges, groups: groupList, isolated};
}

// Podział na grupy metodą Louvain (maksymalizacja modularności).
function louvain(n, edges) {
  let cur = [...Array(n)].map(() => new Map());
  for (const [a, b, x] of edges) { inc(cur[a], b, x); inc(cur[b], a, x); }
  let members = [...Array(n)].map((_, i) => [i]);
  for (;;) {
    const size = cur.length;
    const deg = cur.map(sumOf);
    const m2 = deg.reduce((a, b) => a + b, 0);
    if (!m2) break;
    const comm = [...Array(size).keys()];
    const tot = deg.slice();
    let moved = false, improved = true;
    while (improved) {
      improved = false;
      for (let i = 0; i < size; i++) {
        const c0 = comm[i];
        const links = new Map();
        for (const [j, x] of cur[i]) if (j !== i) inc(links, comm[j], x);
        tot[c0] -= deg[i];
        let best = c0, gain = (links.get(c0) || 0) - tot[c0] * deg[i] / m2;
        for (const [c, x] of links) {
          const g = x - tot[c] * deg[i] / m2;
          if (g > gain + 1e-9) { best = c; gain = g; }
        }
        tot[best] += deg[i];
        if (best !== c0) { comm[i] = best; improved = moved = true; }
      }
    }
    if (!moved) break;
    const ids = new Map([...new Set(comm)].sort((a, b) => a - b).map((c, i) => [c, i]));
    const newMembers = [...Array(ids.size)].map(() => []);
    const next = [...Array(ids.size)].map(() => new Map());
    for (let i = 0; i < size; i++) {
      const ci = ids.get(comm[i]);
      newMembers[ci].push(...members[i]);
      for (const [j, x] of cur[i]) inc(next[ci], ids.get(comm[j]), x);
    }
    members = newMembers; cur = next;
  }
  const label = Array(n).fill(0);
  members.forEach((ms, c) => { for (const i of ms) label[i] = c; });
  return label;
}

// Układ siłowy (Fruchterman–Reingold) w kwadracie 1000×1000; grupy zaczynają w osobnych miejscach.
function layout(n, edges, groupOf, iters = 300) {
  if (!n) return [];
  let seed = 7;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const uniform = (a, b) => a + (b - a) * rnd();
  const k = Math.sqrt(1000 * 1000 / n) * 0.9;
  const ng = Math.max(...groupOf) + 1;
  const pos = [];
  for (let i = 0; i < n; i++) {
    const a = 2 * Math.PI * groupOf[i] / ng;
    pos.push([500 + 250 * Math.cos(a) + uniform(-60, 60), 500 + 250 * Math.sin(a) + uniform(-60, 60)]);
  }
  let t = 80;
  for (let it = 0; it < iters; it++) {
    const disp = pos.map(() => [0, 0]);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = pos[i][0] - pos[j][0], dy = pos[i][1] - pos[j][1];
        const d = Math.hypot(dx, dy) || 0.01, f = k * k / d;
        disp[i][0] += dx / d * f; disp[i][1] += dy / d * f;
        disp[j][0] -= dx / d * f; disp[j][1] -= dy / d * f;
      }
    }
    for (const [a, b, x] of edges) {
      const dx = pos[a][0] - pos[b][0], dy = pos[a][1] - pos[b][1];
      const d = Math.hypot(dx, dy) || 0.01, f = d * d / k * Math.min(1 + Math.log1p(x) * 0.5, 3);
      disp[a][0] -= dx / d * f; disp[a][1] -= dy / d * f;
      disp[b][0] += dx / d * f; disp[b][1] += dy / d * f;
    }
    for (let i = 0; i < n; i++) {
      disp[i][0] += (500 - pos[i][0]) * 0.02 * k / 10;
      disp[i][1] += (500 - pos[i][1]) * 0.02 * k / 10;
      const d = Math.hypot(...disp[i]) || 0.01;
      pos[i][0] += disp[i][0] / d * Math.min(d, t);
      pos[i][1] += disp[i][1] / d * Math.min(d, t);
    }
    t = Math.max(2, t * 0.985);
  }
  const xs = pos.map(p => p[0]), ys = pos.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sx = (x1 - x0) || 1, sy = (y1 - y0) || 1;
  return pos.map(p => [40 + (p[0] - x0) / sx * 920, 40 + (p[1] - y0) / sy * 620]);
}

// Historie i podsumowania lat z wspomnienia.json (jeśli jest w folderze), z odwołaniami do konkretnych wiadomości.
function memories(ctx, data) {
  const stories = [];
  for (const s of data.historie || []) {
    const ci = ctx.one.get(s.uin);
    if (ci == null) continue;
    const a = bisectLeft(ctx.ts[ci], s.od), b = bisectRight(ctx.ts[ci], s.do);
    if (a >= b) continue;
    stories.push({ci, a, b, tytul: s.tytul, opis: s.opis || '', ocena: s.ocena ?? 5, kategoria: s.kategoria || 'życie'});
  }
  stories.sort((x, y) => y.ocena - x.ocena || ctx.convs[x.ci].msgs[x.a].ts - ctx.convs[y.ci].msgs[y.a].ts);
  const years = {};
  for (const [y, info] of Object.entries(data.lata || {})) {
    const events = (info.wydarzenia || []).map(e => {
      const [, Y, M, D, h, mi] = e.kiedy.match(/(\d+)-(\d+)-(\d+) (\d+):(\d+)/).map(Number);
      const ts = new Date(Y, M - 1, D, h, mi).getTime() / 1000;
      return {ts, opis: e.opis, r: e.uin ? ctx.ref(e.uin, ts) : null};
    });
    years[y] = {tytul: info.tytul || y, podsumowanie: info.podsumowanie || '', wydarzenia: events};
  }
  return {historie: stories, lata: years};
}

// Wszystkie analizy naraz; `step` pozwala pokazać postęp i oddać przeglądarce czas na odświeżenie ekranu.
async function analyze(me, convs, names, mem, step = async () => {}) {
  await step('Przygotowuję słowa');
  const ctx = new Ctx(me, convs, names);
  const out = {};
  for (const [key, label, fn] of [
    ['stats', 'Liczę statystyki', () => stats(ctx)],
    ['people', 'Porównuję rozmowy z ludźmi', () => people(ctx)],
    ['words', 'Szukam ulubionych słów', () => words(ctx)],
    ['lang', 'Liczę emotki', () => language(ctx)],
    ['music', 'Szukam muzyki i linków', () => music(ctx)],
    ['links', null, () => links(ctx)],
    ['gallery', null, () => gallery(ctx)],
    ['calendar', 'Szukam urodzin i imienin', () => calendar(ctx)],
    ['graph', 'Rysuję mapę znajomych', () => graph(ctx, (mem && mem.grupy) || {})],
    ['memories', null, () => memories(ctx, mem || {})],
  ]) {
    if (label) await step(label);
    out[key] = fn();
  }
  out.emoji = EMOJI_MAP;
  return out;
}
